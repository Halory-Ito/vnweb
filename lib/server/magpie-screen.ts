import { spawn } from 'node:child_process'
import { Readable } from 'node:stream'

import type { NativeCaptureOptions } from './capture-options'

// Magpie renders a pointer in the framebuffer. Copy the selected display without
// compositing the separate Windows cursor plane, even on Chromium without cursor constraints.
const script = `
$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies System.Drawing,System.Windows.Forms -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
public class MagpieScreen {
 [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
 [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
 [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h,IntPtr dc);
 [DllImport("gdi32.dll")] static extern bool BitBlt(IntPtr dest,int x,int y,int width,int height,IntPtr source,int left,int top,uint op);
 static bool CopyScreen(Graphics graphics,Rectangle r){
   IntPtr src=GetDC(IntPtr.Zero);
   if(src==IntPtr.Zero)return false;
   try {
     IntPtr dst=graphics.GetHdc();
     try {
       // SRCCOPY | CAPTUREBLT includes layered overlays.
       return BitBlt(dst,0,0,r.Width,r.Height,src,r.Left,r.Top,0x40CC0020);
     } finally {graphics.ReleaseHdc(dst);}
   } finally {ReleaseDC(IntPtr.Zero,src);}
 }
 [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int command);
 [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
 static Screen Pick(){
   using(var dialog=new Form()){
     dialog.Text=Environment.GetEnvironmentVariable("VN_CAPTURE_MAGPIE")=="1"?"Halory · 选择 Magpie 所在的整个屏幕":"Halory · 选择要捕获的整个屏幕";
     dialog.StartPosition=FormStartPosition.CenterScreen;
     dialog.FormBorderStyle=FormBorderStyle.FixedDialog;
     dialog.MaximizeBox=false;
     dialog.MinimizeBox=false;
     dialog.TopMost=true;
     // windowsHide suppresses the first ShowWindow call, including WinForms dialogs.
     // Keep PowerShell hidden and explicitly show only the picker once its loop starts.
     dialog.Shown+=delegate{
       dialog.BeginInvoke(new Action(delegate{
         ShowWindow(dialog.Handle,5);
         SetForegroundWindow(dialog.Handle);
       }));
     };
     dialog.AutoScaleMode=AutoScaleMode.Dpi;
     dialog.AutoScaleDimensions=new SizeF(96,96);
     var screens=Screen.AllScreens;
     dialog.ClientSize=new Size(380,16+screens.Length*48);
     for(int i=0;i<screens.Length;i++){
       var screen=screens[i];
       var r=screen.Bounds;
       var button=new Button();
       button.SetBounds(16,12+48*i,348,40);
       button.Text=screen.DeviceName.Substring(4)+"   "+r.Width+" × "+r.Height+(screen.Primary?"   主显示器":"");
       button.Click+=delegate{dialog.Tag=screen;dialog.DialogResult=DialogResult.OK;};
       dialog.Controls.Add(button);
     }
     return dialog.ShowDialog()==DialogResult.OK?(Screen)dialog.Tag:null;
   }
 }
 public static void Run(){
   SetThreadDpiAwarenessContext(new IntPtr(-4));
   var screen=Pick();
   if(screen==null){Console.OpenStandardOutput().Write(new byte[16],0,16);return;}
   var r=screen.Bounds;
   var desktop=SystemInformation.VirtualScreen;
   if(r.Width<=0||r.Height<=0||(long)r.Width*r.Height>35000000)return;
   using(var writer=new BinaryWriter(Console.OpenStandardOutput()))
   using(var frame=new Bitmap(r.Width,r.Height,PixelFormat.Format24bppRgb))
   using(var graphics=Graphics.FromImage(frame))
   using(var data=new MemoryStream())
   using(var options=new EncoderParameters(1)){
     var codec=Array.Find(ImageCodecInfo.GetImageEncoders(),c=>c.FormatID==ImageFormat.Jpeg.Guid);
     options.Param[0]=new EncoderParameter(Encoder.Quality,long.Parse(Environment.GetEnvironmentVariable("VN_CAPTURE_QUALITY")));
     var interval=1000.0/int.Parse(Environment.GetEnvironmentVariable("VN_CAPTURE_FPS"));
     var clock=System.Diagnostics.Stopwatch.StartNew();
     var cursor=Environment.GetEnvironmentVariable("VN_CAPTURE_CURSOR");
     while(true){
       clock.Restart();
       Application.DoEvents();
       var current=Array.Find(Screen.AllScreens,s=>s.DeviceName==screen.DeviceName);
       if(current==null||current.Bounds!=r||SystemInformation.VirtualScreen!=desktop)return;
       if(!CopyScreen(graphics,r))return;
       if(cursor!="never"){
         var pos=Cursor.Position;
         var icon=Cursor.Current;
         if(icon==null&&cursor=="always")icon=Cursors.Default;
         if(icon!=null&&r.Contains(pos)){
           pos.Offset(-r.Left-icon.HotSpot.X,-r.Top-icon.HotSpot.Y);
           icon.Draw(graphics,new Rectangle(pos,icon.Size));
         }
       }
       data.SetLength(0);
       frame.Save(data,codec,options);
       writer.Write((int)data.Length);
       // Reuse the 16-byte frame header. Map screen-local touches to the virtual desktop.
       writer.Write((int)(r.Left-desktop.Left));
       writer.Write((int)(r.Top-desktop.Top));
       writer.Write(checked((ushort)desktop.Width));
       writer.Write(checked((ushort)desktop.Height));
       writer.Write(data.GetBuffer(),0,(int)data.Length);
       writer.Flush();
       Thread.Sleep(Math.Max(0,(int)(interval-clock.ElapsedMilliseconds)));
     }
   }
 }
}
'@
[MagpieScreen]::Run()
`

export function openMagpieScreen(signal: AbortSignal, options: NativeCaptureOptions) {
  const child = spawn(
    'powershell.exe',
    [
      '-NoProfile',
      '-STA',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(script, 'utf16le').toString('base64'),
    ],
    { env: { ...process.env, ...options }, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
  )
  const stop = () => {
    if (!child.killed) child.kill()
  }
  signal.addEventListener('abort', stop, { once: true })
  if (signal.aborted) stop()
  child.once('error', () => child.stdout.destroy())
  child.stdout.once('close', () => {
    signal.removeEventListener('abort', stop)
    stop()
  })
  return Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>
}
