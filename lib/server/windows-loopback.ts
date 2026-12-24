import { spawn } from 'node:child_process'

// WASAPI shared render endpoint, 48 kHz stereo signed PCM. Never open a microphone.
const script = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Threading;
public class RenderAudio {
 [ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Devices {}
 [ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface Enumerator {
  void EnumEndpoints();
  void GetDefaultAudioEndpoint(int flow,int role,out Device device);
 }
 [ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface Device {
  void Activate(ref Guid iid,uint context,IntPtr param,[MarshalAs(UnmanagedType.IUnknown)] out object result);
 }
 [StructLayout(LayoutKind.Sequential,Pack=2)]
 struct Format {
  public ushort tag,channels;
  public uint rate,bytes;
  public ushort align,bits,extra;
 }
 [ComImport,Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface Client {
  void Initialize(int mode,uint flags,long duration,long period,ref Format format,IntPtr session);
  void GetBufferSize();void GetStreamLatency();void GetCurrentPadding();void IsFormatSupported();
  void GetMixFormat();void GetDevicePeriod();void Start();void Stop();void Reset();void SetEventHandle();
  void GetService(ref Guid iid,[MarshalAs(UnmanagedType.IUnknown)] out object result);
 }
 [ComImport,Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 interface Capture {
  void GetBuffer(out IntPtr buffer,out uint count,out uint flags,IntPtr device,IntPtr clock);
  void ReleaseBuffer(uint count);
  void GetNextPacketSize(out uint size);
 }
 public static void Run(int parentId){
  var parent=System.Diagnostics.Process.GetProcessById(parentId);
  Device device;
  ((Enumerator)new Devices()).GetDefaultAudioEndpoint(0,0,out device);
  object instance;
  Guid iid=typeof(Client).GUID;
  device.Activate(ref iid,23,IntPtr.Zero,out instance);
  Client client=(Client)instance;
  var format=new Format{tag=1,channels=2,rate=48000,bytes=192000,align=4,bits=16};
  client.Initialize(0,0x80020000,1000000,0,ref format,IntPtr.Zero);
  iid=typeof(Capture).GUID;
  client.GetService(ref iid,out instance);
  Capture capture=(Capture)instance;
  var output=Console.OpenStandardOutput();
  var bytes=new byte[19200];
  client.Start();
  try{
   while(!parent.HasExited){
    uint size;
    capture.GetNextPacketSize(out size);
    if(size==0){Thread.Sleep(5);continue;}
    uint frames,flags;
    IntPtr ptr;
    capture.GetBuffer(out ptr,out frames,out flags,IntPtr.Zero,IntPtr.Zero);
    int length=checked((int)frames*4);
    try{
     if(length>bytes.Length)bytes=new byte[length];
     if((flags&2)!=0)Array.Clear(bytes,0,length);
     else Marshal.Copy(ptr,bytes,0,length);
    } finally {capture.ReleaseBuffer(frames);}
    output.Write(bytes,0,length);
   }
  }finally{client.Stop();}
 }
}
'@
[RenderAudio]::Run([int]$env:VN_AUDIO_PARENT)
`

export function createLoopback() {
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
      env: { ...process.env, VN_AUDIO_PARENT: String(process.pid) },
    },
  )
  const listeners = new Set<ReadableStreamDefaultController<Uint8Array>>()
  let closed = false
  function close() {
    if (closed) return
    closed = true
    child.kill()
    for (const listener of listeners) listener.close()
    listeners.clear()
  }
  child.once('error', close)
  child.once('close', close)
  child.stdout.on('data', (chunk: Buffer) => {
    for (const listener of listeners) {
      if ((listener.desiredSize ?? 0) <= 0) {
        listeners.delete(listener)
        listener.close()
      } else listener.enqueue(chunk)
    }
    if (!listeners.size) close()
  })
  return {
    close,
    get closed() {
      return closed
    },
    subscribe(signal: AbortSignal) {
      let controller: ReadableStreamDefaultController<Uint8Array>
      function leave() {
        signal.removeEventListener('abort', abort)
        if (!listeners.delete(controller)) return false
        if (!listeners.size) close()
        return true
      }
      function abort() {
        if (leave()) controller.close()
      }
      return new ReadableStream<Uint8Array>(
        {
          start(c) {
            controller = c
            listeners.add(c)
            signal.addEventListener('abort', abort, { once: true })
            if (signal.aborted) abort()
          },
          cancel() {
            leave()
          },
        },
        new ByteLengthQueuingStrategy({ highWaterMark: 48000 }),
      )
    },
  }
}
