using System;
using System.IO;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;
using System.Security.Principal;
using UniversalMspOptimizer;
internal static class Program {
 static string Root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"VERTEX","MSPOptimizer");
 static string Recovery=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"VERTEX","MSPRecovery");
 static void SafeDir(string path){
 for(var d=new DirectoryInfo(path);d!=null;d=d.Parent)if(d.Exists&&(d.Attributes&FileAttributes.ReparsePoint)!=0)throw new IOException("Reparse point rejected");
 Directory.CreateDirectory(path);
 var acl=Directory.GetAccessControl(path);
 foreach(System.Security.AccessControl.FileSystemAccessRule rule in acl.GetAccessRules(true,true,typeof(SecurityIdentifier))){
 if(rule.AccessControlType!=System.Security.AccessControl.AccessControlType.Allow || (rule.PropagationFlags&System.Security.AccessControl.PropagationFlags.InheritOnly)!=0)continue;
 var sid=rule.IdentityReference.Value;
 var dangerous=System.Security.AccessControl.FileSystemRights.Write|System.Security.AccessControl.FileSystemRights.Delete|System.Security.AccessControl.FileSystemRights.ChangePermissions|System.Security.AccessControl.FileSystemRights.TakeOwnership|System.Security.AccessControl.FileSystemRights.DeleteSubdirectoriesAndFiles;
 if((rule.FileSystemRights&dangerous)!=0 && sid!="S-1-5-18" && sid!="S-1-5-32-544" && sid!="S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464")throw new IOException("Unsafe directory permissions: "+path);
 }
 }
 static void WaitClosed(){while(Process.GetProcessesByName("WINPROJ").Length!=0){if(MessageBox.Show("Save and close all Microsoft Project windows, then click Retry.","VERTEX MSP",MessageBoxButtons.RetryCancel)!=DialogResult.Retry)throw new OperationCanceledException();}}
 static int Install(string file){WaitClosed();using(var p=Process.Start(new ProcessStartInfo(file,"/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /DIR=\""+Root+"\""){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(file)})){p.WaitForExit();return p.ExitCode;}}
 static string Pending=Path.Combine(Recovery,"pending.txt"),Last=Path.Combine(Recovery,"last.txt");
 static void CheckFile(string path){if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new IOException("Reparse file rejected");}
 static byte[] ReadBounded(string path,int max){CheckFile(path);using(var f=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read)){if(f.Length>max)throw new IOException("Recovery file too large");var b=new byte[(int)f.Length];int offset=0;while(offset<b.Length){int n=f.Read(b,offset,b.Length-offset);if(n==0)throw new EndOfStreamException();offset+=n;}return b;}}
 static void SaveJournal(string path,string value){
 string tmp=Path.Combine(Recovery,Guid.NewGuid().ToString("N")+".tmp");
 UpdateChecker.WriteNew(tmp,System.Text.Encoding.UTF8.GetBytes(value));
 if(File.Exists(path)){CheckFile(path);File.Replace(tmp,path,null);}else File.Move(tmp,path);
 }
 static string[] LoadJournal(string path){
 var a=System.Text.Encoding.UTF8.GetString(ReadBounded(path,512)).Split('\n');Guid id;Version v;int beta;
 if(a.Length!=3||!Guid.TryParseExact(a[0],"N",out id)||!UpdateChecker.ParseTag(a[1],out v,out beta)||!UpdateChecker.ParseTag(a[2],out v,out beta)||UpdateChecker.CompareTags(a[2],a[1])<=0)throw new IOException("Invalid recovery journal");
 return a;
 }
 static string VerifiedInstaller(string directory,string tag){
 SafeDir(directory);
 string file=Path.Combine(directory,"VERTEX-MSP-Setup.exe");
 UpdateChecker.VerifyPackage(tag,ReadBounded(Path.Combine(directory,"msp-manifest.json"),65536),ReadBounded(Path.Combine(directory,"msp-manifest.sig"),8192),ReadBounded(file,200000000));
 return file;
 }
 static int Restore(string journal){
 var a=LoadJournal(journal);string transaction=Path.Combine(Recovery,a[0]);SafeDir(transaction);
 int code=Install(VerifiedInstaller(Path.Combine(transaction,"previous"),a[1]));
 if(code==0){if(File.Exists(Pending))File.Delete(Pending);if(File.Exists(Last))File.Delete(Last);}
 return code;
 }
 [STAThread] static void Main(string[] args){
 try{
 if(!new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator))throw new InvalidOperationException("Administrator approval required");
 SafeDir(Path.GetDirectoryName(Root));SafeDir(Root);SafeDir(Recovery);
 string requested=args.Length==1?args[0]:"";Version parsed;int beta;
 if(requested!=""&&requested!="--rollback"&&!UpdateChecker.ParseTag(requested,out parsed,out beta))throw new ArgumentException("Invalid update request");
 string self=Path.GetFullPath(System.Reflection.Assembly.GetExecutingAssembly().Location);
 if(string.Equals(self,Path.Combine(Root,"VertexUpdater.exe"),StringComparison.OrdinalIgnoreCase)){
 string dir=Path.Combine(Recovery,Guid.NewGuid().ToString("N"));SafeDir(dir);string worker=Path.Combine(dir,"VertexUpdater.exe");File.Copy(self,worker,false);
 Process.Start(new ProcessStartInfo(worker,requested){UseShellExecute=false,WorkingDirectory=dir});return;
 }
 if(!string.Equals(Path.GetDirectoryName(Path.GetDirectoryName(self)),Recovery,StringComparison.OrdinalIgnoreCase))throw new IOException("Invalid worker location");
 using(var mutex=new Mutex(false,@"Global\VERTEX-MSP-Update")){
 bool acquired=false;try{acquired=mutex.WaitOne(0);}catch(AbandonedMutexException){acquired=true;}
 if(!acquired)throw new InvalidOperationException("Another update is running");
 try{
 if(File.Exists(Pending)){
 if(MessageBox.Show("An interrupted update was detected. Restore the verified previous version now?","VERTEX MSP recovery",MessageBoxButtons.YesNo)==DialogResult.Yes){int code=Restore(Pending);MessageBox.Show("Recovery installer exit code: "+code);}
 return;
 }
 if(requested=="--rollback"){
 if(!File.Exists(Last)){MessageBox.Show("No verified previous package is recorded.");return;}
 if(MessageBox.Show("Restore the previous verified version?","VERTEX MSP rollback",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
 var a=LoadJournal(Last);if(a[2]!="msp-v"+UpdateChecker.Build)throw new IOException("Rollback journal does not match installed build");
 SaveJournal(Pending,string.Join("\n",a));int code=Restore(Pending);MessageBox.Show("Rollback installer exit code: "+code);return;
 }
 string current="msp-v"+UpdateChecker.Build,tag=UpdateChecker.FindLatest();
 if(tag==null){MessageBox.Show("No newer release.");return;}
 if(requested!=tag&&MessageBox.Show("Install "+tag+"? A signed recovery package is required.","VERTEX MSP",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
 WaitClosed();
 string dir=Path.GetDirectoryName(self),previous=Path.Combine(dir,"previous"),next=Path.Combine(dir,"next");
 SafeDir(previous);SafeDir(next);
 UpdateChecker.StagePackage(current,previous);UpdateChecker.StagePackage(tag,next);
 string journal=Path.GetFileName(dir)+"\n"+current+"\n"+tag;
 SaveJournal(Pending,journal);
 int result=Install(VerifiedInstaller(next,tag));
 if(result!=0){int rollback=Restore(Pending);MessageBox.Show("Update failed ("+result+"). Recovery installer exit code: "+rollback+". Verify Project before use.");}
 else {SaveJournal(Last,journal);File.Delete(Pending);MessageBox.Show("Installer completed. Reopen Project and verify the ribbon and connection. Use Rollback Plugin if needed.");}
 }finally{mutex.ReleaseMutex();}
 }
 }catch(OperationCanceledException){}catch(Exception ex){MessageBox.Show(ex.Message,"VERTEX MSP update stopped");}
 }
}
