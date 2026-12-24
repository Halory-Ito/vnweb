import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'

import { keepGameRendering } from './background-game-window'
import { gameWindowLookup } from './game-window-lookup'

import type { NativeCaptureOptions } from './capture-options'

const runtime = globalThis as typeof globalThis & {
  __captureLaunch?: { key: string; pid: number; created: number }
}
export function issueCaptureKey(pid: number) {
  const key = randomUUID()
  runtime.__captureLaunch = { key, pid, created: Date.now() }
  return key
}

// Binary frames: JPEG length, HWND, PID, top inset (little-endian uint32), JPEG.
const script = `
$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.IO;
using System.Threading;
public class GameWindow {
 ${gameWindowLookup}
 struct Rect { public int left,top,right,bottom; }
 struct Point { public int x,y; }
 [StructLayout(LayoutKind.Sequential)]
 struct CursorInfo { public int size,flags; public IntPtr cursor; public Point position; }
 [StructLayout(LayoutKind.Sequential)]
 struct IconInfo { public int icon,xHotspot,yHotspot; public IntPtr mask,color; }
 [DllImport("user32.dll")] static extern bool GetCursorInfo(ref CursorInfo info);
 [DllImport("user32.dll")] static extern bool GetIconInfo(IntPtr icon,out IconInfo info);
 [DllImport("user32.dll")] static extern bool DrawIconEx(IntPtr dc,int x,int y,IntPtr icon,int width,int height,uint step,IntPtr brush,uint flags);
 [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr obj);
 static readonly string cursor=Environment.GetEnvironmentVariable("VN_CAPTURE_CURSOR");
 static void DrawCursor(IntPtr dc,Rect outer,Rect bounds){
  var info=new CursorInfo();
  info.size=Marshal.SizeOf(typeof(CursorInfo));
  // Respect games and scalers that hide the system cursor to render their own.
  if(cursor=="never"||!GetCursorInfo(ref info)||info.cursor==IntPtr.Zero)return;
  if(cursor=="auto"&&info.flags!=1)return;
  int x=info.position.x,y=info.position.y;
  if(x<bounds.left||x>=bounds.right||y<bounds.top||y>=bounds.bottom)return;
  IconInfo icon;
  if(!GetIconInfo(info.cursor,out icon))return;
  try {
   // PrintWindow writes the outer rectangle. DWM border trimming happens after this.
   DrawIconEx(dc,x-outer.left-icon.xHotspot,y-outer.top-icon.yHotspot,info.cursor,0,0,0,IntPtr.Zero,3);
  } finally {
   if(icon.mask!=IntPtr.Zero)DeleteObject(icon.mask);
   if(icon.color!=IntPtr.Zero)DeleteObject(icon.color);
  }
 }
 [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h,ref Point p);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h,IntPtr dc,uint flags);
 [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int attr,out Rect r,int size);
 public static void Run(int id,long launched){
  SetThreadDpiAwarenessContext(new IntPtr(-4));
  var interval=1000.0/int.Parse(Environment.GetEnvironmentVariable("VN_CAPTURE_FPS"));
  var clock=Stopwatch.StartNew();
  var codec=Array.Find(ImageCodecInfo.GetImageEncoders(),c=>c.FormatID==ImageFormat.Jpeg.Guid);
  using(var options=new EncoderParameters(1))
  using(var game=Process.GetProcessById(id))
  using(var writer=new BinaryWriter(Console.OpenStandardOutput())){
   if(game.StartTime.ToUniversalTime()>new DateTime(1970,1,1).AddMilliseconds(launched+1000))return;

   options.Param[0]=new EncoderParameter(Encoder.Quality,long.Parse(Environment.GetEnvironmentVariable("VN_CAPTURE_QUALITY")));
   while(!game.HasExited){
    clock.Restart();
    IntPtr h=FindGameWindow(game);
    uint pid;
    if(h==IntPtr.Zero || GetWindowThreadProcessId(h,out pid)==0 || pid!=id){
      Thread.Sleep(180);continue;
    }
    // Wait for the background helper to restore a drawable surface.
    Rect outer,bounds;
    if(IsIconic(h)||!GetWindowRect(h,out outer)||DwmGetWindowAttribute(h,9,out bounds,16)!=0){
      Thread.Sleep(100);continue;
    }
    Point client=new Point();
    int top=ClientToScreen(h,ref client)?Math.Max(0,client.y-bounds.top):0;
    int w=bounds.right-bounds.left, height=bounds.bottom-bounds.top;
    int ow=outer.right-outer.left,oh=outer.bottom-outer.top;
    if(w<32||height<32||ow<w||oh<height||(long)ow*oh>35000000){Thread.Sleep(180);continue;}

    using(var raw=new Bitmap(ow,oh,PixelFormat.Format24bppRgb)){
     bool ok;
     using(var g=Graphics.FromImage(raw)){
      IntPtr dc=g.GetHdc();
      try {
       ok=PrintWindow(h,dc,2);
       if(ok)DrawCursor(dc,outer,bounds);
      } finally {g.ReleaseHdc(dc);}
     }
     if(!ok){Thread.Sleep(150);continue;}
     var rect=new Rectangle(bounds.left-outer.left,bounds.top-outer.top,w,height);
     rect.Intersect(new Rectangle(0,0,ow,oh));
     if(rect.Width<1||rect.Height<1)return;
     using(var frame=raw.Clone(rect,raw.PixelFormat))
     using(var bytes=new MemoryStream()){
      frame.Save(bytes,codec,options);
      writer.Write((int)bytes.Length);
      writer.Write((uint)h.ToInt64());
      writer.Write(pid);
      writer.Write(top);
      writer.Write(bytes.GetBuffer(),0,(int)bytes.Length);
      writer.Flush();
     }
    }
    Thread.Sleep(Math.Max(0,(int)(interval-clock.ElapsedMilliseconds)));
   }
  }
 }
}
'@
[GameWindow]::Run([int]$env:VN_GAME_PID,[long]$env:VN_GAME_CREATED)
`

export function openGameCapture(key: string, signal: AbortSignal, options: NativeCaptureOptions) {
  const launch = runtime.__captureLaunch
  if (!launch || launch.key !== key || Date.now() - launch.created > 30000 || signal.aborted)
    return null
  delete runtime.__captureLaunch
  const child = spawn(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(script, 'utf16le').toString('base64'),
    ],
    {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
      env: {
        ...process.env,
        ...options,
        VN_GAME_PID: String(launch.pid),
        VN_GAME_CREATED: String(launch.created),
      },
    },
  )
  const restore = keepGameRendering(launch.pid, '0', launch.created)
  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    restore()
    if (!child.killed) child.kill()
  }
  signal.addEventListener('abort', stop, { once: true })
  child.once('error', () => child.stdout.destroy())
  child.stdout.once('close', () => {
    signal.removeEventListener('abort', stop)
    stop()
  })
  return Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>
}
