import { spawn } from 'node:child_process'

import { gameWindowLookup } from './game-window-lookup'

// Keep window recovery independent of PrintWindow, which can block inside the game.
const script = `
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
public class BackgroundGame {
 ${gameWindowLookup}
 struct Rect {public int left,top,right,bottom;}
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect rect);
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
 [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
 [DllImport("user32.dll")] static extern int GetSystemMetrics(int n);
 [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int cmd);
 [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,uint flags);
 static bool Matches(IntPtr h,int id){
   uint pid;
   return h!=IntPtr.Zero && GetWindowThreadProcessId(h,out pid)!=0 && pid==id;
 }
 static bool Outside(Rect r){return r.right<=GetSystemMetrics(76);}
 static volatile bool done;
 public static void Run(int id,long handle,int parentId,long created){
   SetThreadDpiAwarenessContext(new IntPtr(-4));
   var parent=Process.GetProcessById(parentId);
   var game=Process.GetProcessById(id);
   if(game.StartTime.ToUniversalTime()>new DateTime(1970,1,1).AddMilliseconds(created+1000))return;
   var reader=new Thread(delegate(){Console.ReadLine();done=true;});
   reader.IsBackground=true;
   reader.Start();
   IntPtr h=IntPtr.Zero;
   Rect saved=new Rect(),r;
   bool parked=false;
   EventWaitHandle wake=null;
   const uint flags=0x15; // no resize, no z-order change, no activation
   try {
    while(!done&&!game.HasExited&&!parent.HasExited){
     Thread.Sleep(100);
     if(!Matches(h,id)){
       h=handle==0?FindGameWindow(game):new IntPtr(handle);
       parked=false;
       if(!Matches(h,id))continue;
       if(wake!=null)wake.Dispose();
       wake=new EventWaitHandle(false,EventResetMode.AutoReset,"HaloryRestore-"+id+"-"+h);
     }
     if(IsIconic(h)){
       ShowWindow(h,4); // SW_SHOWNOACTIVATE restores the render surface.
       if(!GetWindowRect(h,out r)||IsIconic(h)||r.right<=r.left)continue;
       if(!Outside(r))saved=r;
       if(saved.right<=saved.left)continue;
       parked=SetWindowPos(h,IntPtr.Zero,GetSystemMetrics(76)-(r.right-r.left)-80,r.top,0,0,flags);
     }else if(parked&&GetWindowRect(h,out r)){
       if(!Outside(r))parked=false;
       else if(wake.WaitOne(0)||GetForegroundWindow()==h)
         parked=!SetWindowPos(h,IntPtr.Zero,saved.left,saved.top,0,0,flags);
     }
    }
   } finally {
    if(wake!=null)wake.Dispose();
    if(parked&&Matches(h,id)&&GetWindowRect(h,out r)&&Outside(r))
      SetWindowPos(h,IntPtr.Zero,saved.left,saved.top,0,0,flags);
   }
 }
}
'@
[BackgroundGame]::Run([int]$env:VN_GAME_PID,[long]$env:VN_GAME_HWND,[int]$env:VN_HOST_PID,[long]$env:VN_GAME_CREATED)
`

export function keepGameRendering(pid: number, handle = '0', created = Date.now()) {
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
      stdio: ['pipe', 'ignore', 'ignore'],
      env: {
        ...process.env,
        VN_GAME_PID: String(pid),
        VN_GAME_HWND: handle,
        VN_HOST_PID: String(process.pid),
        VN_GAME_CREATED: String(created),
      },
    },
  )
  child.on('error', () => {})
  child.stdin.on('error', () => {})
  return () => child.stdin.end()
}
