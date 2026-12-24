import { execFile, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { promisify } from 'node:util'

export async function listCaptureWindows() {
  const script = `
 [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
 $ErrorActionPreference = 'Stop'
 Add-Type -TypeDefinition @'
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class WindowList {
 delegate bool Visit(IntPtr h, IntPtr data);
 [DllImport("user32.dll")] static extern bool EnumWindows(Visit fn, IntPtr data);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h,StringBuilder title,int length);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int attr,out int value,int size);
 struct Rect { public int left,top,right,bottom; }
 struct Point { public int x,y; }
 [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
 [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h,ref Point point);
 [DllImport("dwmapi.dll",EntryPoint="DwmGetWindowAttribute")] static extern int GetBounds(IntPtr h,int attr,out Rect rect,int size);
 public int width,height,top;
 public string id;
 public string title;
 public static WindowList[] Read(){
   SetThreadDpiAwarenessContext(new IntPtr(-4));
   var result=new List<WindowList>();
   EnumWindows(delegate(IntPtr h,IntPtr unused){
     uint pid;
     int hidden;
     if(!IsWindowVisible(h)||GetWindowThreadProcessId(h,out pid)==0)return true;
     if(DwmGetWindowAttribute(h,14,out hidden,4)==0 && hidden!=0)return true;
     var name=new StringBuilder(1024);
     if(GetWindowText(h,name,name.Capacity)>0)
     {
       var item=new WindowList{id=h.ToInt64()+":"+pid,title=name.ToString()};
       Rect r;
       var origin=new Point();
       if(GetBounds(h,9,out r,16)==0 && ClientToScreen(h,ref origin)){
         item.width=r.right-r.left;
         item.height=r.bottom-r.top;
         item.top=Math.Max(0,origin.y-r.top);
       }
       result.Add(item);
     }
     return true;
   },IntPtr.Zero);
   return result.ToArray();
 }
}
'@
 ConvertTo-Json -InputObject ([WindowList]::Read()) -Compress
 `
  const { stdout } = await promisify(execFile)(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { windowsHide: true, timeout: 5000 },
  )
  return JSON.parse(stdout) as {
    id: string
    title: string
    width: number
    height: number
    top: number
  }[]
}

const script = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class CapturePointer {
 [DllImport("user32.dll")] static extern int GetSystemMetrics(int n);
 [DllImport("user32.dll")] static extern bool GetCursorPos(out Point point);
 [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
 [DllImport("user32.dll")] static extern void mouse_event(uint flags,uint x,uint y,uint data,UIntPtr info);

 struct Rect { public int left,top,right,bottom; }
 struct Point { public int x,y; }
 [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int attr,out Rect rect,int size);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
 [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h,uint flags);
 static bool Matches(IntPtr h,uint pid){
   uint current;
   return GetWindowThreadProcessId(h,out current)!=0 && current==pid;
 }
 static bool Parked(IntPtr h){
   Rect r;
   return IsIconic(h)||!GetWindowRect(h,out r)||r.right<=GetSystemMetrics(76);
 }
 static bool Focus(IntPtr h,uint pid){
   if(!Matches(h,pid))return false;
   if(Parked(h)){
     // The capture helper owns the saved position. Wait for it before mapping a tap.
     try {
       using(var wake=System.Threading.EventWaitHandle.OpenExisting("HaloryRestore-"+pid+"-"+h))
         wake.Set();
     } catch(System.Threading.WaitHandleCannotBeOpenedException) {}
   }
   for(int i=0;i<50;i++){
     if(!Matches(h,pid))return false;
     if(!Parked(h)&&GetForegroundWindow()!=h&&i%5==0){
       // Start the remote mouse gesture without displacing the physical cursor.
       mouse_event(1,0,0,0,UIntPtr.Zero);
       SetForegroundWindow(h);
     }
     if(GetForegroundWindow()==h&&!Parked(h)&&IsWindowVisible(h))return true;
     System.Threading.Thread.Sleep(20);
   }
   return false;
 }
 static bool OnTarget(IntPtr h,uint pid,Point p){
   return Matches(h,pid)&&GetForegroundWindow()==h&&!Parked(h)&&GetAncestor(WindowFromPoint(p),2)==h;
 }
 [DllImport("user32.dll")] static extern void keybd_event(byte vk,byte scan,uint flags,UIntPtr info);
 [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);
 [DllImport("user32.dll")] static extern uint MapVirtualKeyW(uint code,uint mode);
 static void Key(byte vk,bool release){
   uint flags=(vk>=33&&vk<=40)||vk==45||vk==46||vk==91?1u:0u;
   keybd_event(vk,(byte)MapVirtualKeyW(vk,0),flags|(release?2u:0u),UIntPtr.Zero);
 }
 static bool Press(IntPtr h,uint pid,bool window,string[] fields){
   if(fields.Length<2||fields.Length>5)return false;
   if(window&&!Focus(h,pid))return false;
   var target=GetForegroundWindow();
   if(target==IntPtr.Zero||(window&&target!=h))return false;
   foreach(int vk in new int[]{16,17,18,91,92})if(GetAsyncKeyState(vk)<0)return false;
   var keys=new byte[fields.Length-1];
   for(int i=0;i<keys.Length;i++){
     if(!byte.TryParse(fields[i+1],out keys[i])||GetAsyncKeyState(keys[i])<0)return false;
   }
   int held=0;
   try {
     while(held<keys.Length){
       if(GetForegroundWindow()!=target||(window&&!Matches(h,pid)))return false;
       Key(keys[held++],false);
     }
     System.Threading.Thread.Sleep(65);
     return true;
   }finally{
     while(held>0)Key(keys[--held],true);
   }
 }
 static bool Dispatch(IntPtr h,uint pid,bool window,string[] fields){
   if(fields[0]=="keys")return Press(h,pid,window,fields);
   Rect r=new Rect();
   if(window){
     if(!Focus(h,pid)||DwmGetWindowAttribute(h,9,out r,16)!=0)return false;
   }else{
     r.left=GetSystemMetrics(76);
     r.top=GetSystemMetrics(77);
     r.right=r.left+GetSystemMetrics(78);
     r.bottom=r.top+GetSystemMetrics(79);
   }
   if(r.right<=r.left||r.bottom<=r.top)return false;
   Point p=new Point();
   p.x=r.left+(int)Math.Round(int.Parse(fields[0])*(r.right-r.left-1)/100000.0);
   p.y=r.top+(int)Math.Round(int.Parse(fields[window?4:1])*(r.bottom-r.top-1)/100000.0);
   if(window&&!OnTarget(h,pid,p))return false;
   if(!SetCursorPos(p.x,p.y))return false;
   uint flag=uint.Parse(fields[2]);
   if(flag!=2&&flag!=8)return true;
   int clicks=fields[3]=="2"&&flag==2?2:1;
   for(int i=0;i<clicks;i++){
     System.Threading.Thread.Sleep(i==0?25:65);
     Point actual;
     if(!GetCursorPos(out actual)||actual.x!=p.x||actual.y!=p.y||(window&&!OnTarget(h,pid,p)))return false;
     mouse_event(flag,0,0,0,UIntPtr.Zero);
     try {System.Threading.Thread.Sleep(40);}
     finally {mouse_event(flag*2,0,0,0,UIntPtr.Zero);}
   }
   return true;
 }
 public static void Run(){
   string[] target=Console.ReadLine().Split(':');
   IntPtr h=new IntPtr(long.Parse(target[0]));
   uint pid=uint.Parse(target[1]);
   bool window=h!=IntPtr.Zero;
   SetThreadDpiAwarenessContext(new IntPtr(-4));
   if(window&&!Matches(h,pid))return;
   Console.WriteLine("ready");
   string line;
   while((line=Console.ReadLine())!=null)
     Console.WriteLine(Dispatch(h,pid,window,line.Split(' '))?"ok":"blocked");
 }
}
'@
[CapturePointer]::Run()
`

export function createCaptureMouse(target = '0:0') {
  const child = spawn(
    'powershell.exe',
    [
      '-NoProfile',
      '-NonInteractive',
      '-EncodedCommand',
      Buffer.from(script, 'utf16le').toString('base64'),
    ],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] },
  )
  let active = false
  const pending: Array<(ok: boolean) => void> = []
  function close() {
    active = false
    clearTimeout(deadline)
    child.stdin.end()
    for (const resolve of pending.splice(0)) resolve(false)
  }
  const deadline = setTimeout(() => {
    close()
    child.kill()
  }, 8000)
  const ready = new Promise<boolean>((resolve) => {
    const finish = () => {
      close()
      resolve(false)
    }
    child.once('error', finish)
    child.once('close', finish)
    child.stdin.on('error', finish)
    createInterface({ input: child.stdout }).on('line', (line) => {
      if (line === 'ready') {
        clearTimeout(deadline)
        active = !child.stdin.writableEnded
        resolve(active)
      } else pending.shift()?.(line === 'ok')
    })
    child.stdin.write(target + '\n')
  })
  function dispatch(line: string) {
    if (!active || child.stdin.destroyed || child.stdin.writableNeedDrain || pending.length)
      return false
    return new Promise<boolean>((resolve) => {
      pending.push(resolve)
      child.stdin.write(line + '\n')
    })
  }
  return {
    press: (keys: number[]) => dispatch('keys ' + keys.join(' ')),
    ready,
    close,
    available: () => active && !child.stdin.destroyed && !child.stdin.writableNeedDrain,
    send(
      action: 'move' | 'left' | 'doubleLeft' | 'right' | 'check',
      x: number,
      y: number,
      top = 0,
    ) {
      if (!active || child.stdin.destroyed || child.stdin.writableNeedDrain) return false
      if (action === 'check') return true
      return dispatch(
        [
          Math.round(x * 100000),
          Math.round(y * 100000),
          action === 'left' || action === 'doubleLeft' ? 2 : action === 'right' ? 8 : 0,
          action === 'doubleLeft' ? 2 : 1,
          Math.round((top + (1 - top) * y) * 100000),
        ].join(' '),
      )
    },
  }
}
