// Shared by the frame reader and the background window helper. MainWindowHandle
// skips owned windows, which some launchers use for the actual game surface.
export const gameWindowLookup = `
 delegate bool VisitWindow(IntPtr window,IntPtr data);
 [DllImport("user32.dll")] static extern bool EnumWindows(VisitWindow visit,IntPtr data);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern int GetWindowLongW(IntPtr h,int index);
 [DllImport("dwmapi.dll",EntryPoint="DwmGetWindowAttribute")]
 static extern int GetCloaked(IntPtr h,int attribute,out int value,int size);
 static IntPtr FindGameWindow(Process game){
   game.Refresh();
   IntPtr main=game.MainWindowHandle;
   Rect bounds;
   if(main!=IntPtr.Zero && (IsIconic(main) || (GetWindowRect(main,out bounds) &&
      bounds.right-bounds.left>=32 && bounds.bottom-bounds.top>=32)))return main;
   IntPtr best=IntPtr.Zero;
   long area=0;
   EnumWindows(delegate(IntPtr h,IntPtr ignored){
     uint pid;
     int hidden;
     Rect r;
     if(GetWindowThreadProcessId(h,out pid)==0||pid!=game.Id||!IsWindowVisible(h)||
        (GetWindowLongW(h,-20)&0x80)!=0||!GetWindowRect(h,out r)||
        (GetCloaked(h,14,out hidden,4)==0&&hidden!=0))return true;
     int w=r.right-r.left,height=r.bottom-r.top;
     if(w>=32&&height>=32&&(long)w*height>area){area=(long)w*height;best=h;}
     return true;
   },IntPtr.Zero);
   return best;
 }
`
