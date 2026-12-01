using System;
using System.IO;
using System.Net;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Diagnostics;
using System.Security.Cryptography;
namespace UniversalMspOptimizer {
internal static class UpdateChecker {
 internal const string Build="1.8.0-beta.1";
 internal const bool AutoCheck=true, AutoDownload=true, KeepPreviousVersion=true;
 internal const string CheckInterval="startup";
 // Owner-provisioned V2 public verification key; private key stays offline.
 const string TrustedPublicKey="<RSAKeyValue><Modulus>uq/R0z+7Uaw9FeGuQCtdsoM8mA0WmEKz1I5+nYHe/jj6KGjm+wGsDVjz17xHADsp3msvK0bSB6wmlSuwdJxZBD1Y6wCcEcNkpuF5w1DGYZ1hhCQeODtZ5U5gHQXazOpK4VV0fHMhWrzprJyrABzqOolEvbimL/I4iDr9lCzBcdcVgaKSa24+ZHRLhIXngg5ssn/Fxxy+Xa7FVA9CDT4O21jnpZEYjqW9/UU/S6m3WJWmwQB4g0sYTWjxO4ocOGh7ZtWfJhhXeGM5Kma5ppfO4IAFuDQ63pWd3fhr+W+zd4Gc44i9q1Jqu5oRQJIvud7sSmjXBSuXOL8fYp2N0qOCQKB+97k5EXe0+dIXPXKsba0YML4A7ZMF3GrjffIXCwSbcbvIwKQpQTvfQ5FfqvglsBBR2X4l/Gh9QFq3mghshOMz6MSDvnog2eJKkXE5f5FtvPubnfulhetD2Qxhly5ns19pPQb8iD7HdYvHyckIFVfwDkMnPyHb2SNim+zZRdMF</Modulus><Exponent>AQAB</Exponent></RSAKeyValue>";
 const string Root="https://github.com/danialmor/VERTEX/releases/download/";
 static int running;
 internal static volatile string Status="Not checked";
 internal static volatile string AvailableVersion=null;
 internal static byte[] Get(string url,int max) {
 for(int redirects=0;redirects<6;redirects++){
 var u=new Uri(url); if(u.Scheme!="https" || !u.IsDefaultPort || u.UserInfo!="" || !(u.Host=="github.com" || u.Host=="api.github.com" || u.Host=="release-assets.githubusercontent.com" || u.Host=="objects.githubusercontent.com")) throw new InvalidOperationException("Untrusted download host");
 var q=(HttpWebRequest)WebRequest.Create(u); q.AllowAutoRedirect=false;q.Timeout=30000;q.ReadWriteTimeout=30000;q.UserAgent="VERTEX-MSP/"+Build;
 using(var r=(HttpWebResponse)q.GetResponse()){
 int code=(int)r.StatusCode;if(code>=300&&code<400){url=new Uri(u,r.Headers["Location"]).AbsoluteUri;continue;}
 if(code!=200||r.ContentLength>max)throw new IOException("Invalid download");
 using(var s=r.GetResponseStream())using(var m=new MemoryStream()){byte[] b=new byte[65536];int n;while((n=s.Read(b,0,b.Length))>0){if(m.Length+n>max)throw new IOException("Download too large");m.Write(b,0,n);}return m.ToArray();}
 }
 }throw new IOException("Too many redirects");
 }
 static string Hex(byte[] b){return BitConverter.ToString(b).Replace("-","").ToLowerInvariant();}
 // A stable installation never opts into prereleases. Beta builds may upgrade to
 // a newer beta or stable build; stable wins over beta at the same numeric version.
 internal static bool ParseTag(string tag,out Version version,out int beta){
 version=null;beta=0;
 var m=System.Text.RegularExpressions.Regex.Match(tag??"",@"\Amsp-v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-beta\.([1-9][0-9]*))?\z");
 if(!m.Success||!Version.TryParse(m.Groups[1].Value+"."+m.Groups[2].Value+"."+m.Groups[3].Value,out version))return false;
 if(m.Groups[4].Success&&(!int.TryParse(m.Groups[4].Value,out beta)||beta<=0))return false;
 return true;
 }
 internal static int CompareTags(string left,string right){
 Version a,b;int x,y;
 if(!ParseTag(left,out a,out x)||!ParseTag(right,out b,out y))throw new ArgumentException("Invalid MSP release tag");
 int c=a.CompareTo(b);if(c!=0)return c;
 if(x==y)return 0;if(x==0)return 1;if(y==0)return -1;return x.CompareTo(y);
 }
 internal static bool IsEligible(string current,string candidate,bool draft,bool prerelease){
 Version a,b;int x,y;
 if(draft||!ParseTag(current,out a,out x)||!ParseTag(candidate,out b,out y)||prerelease!=(y>0))return false;
 return (x>0||y==0)&&CompareTags(candidate,current)>0;
 }
 internal static string FindLatest(){
 var js=new JavaScriptSerializer{MaxJsonLength=4000000};
 var releases=js.Deserialize<List<Dictionary<string,object>>>(System.Text.Encoding.UTF8.GetString(Get("https://api.github.com/repos/danialmor/VERTEX/releases?per_page=100",4000000)));
 string current="msp-v"+Build,best=null;
 foreach(var r in releases){string t=Convert.ToString(r["tag_name"]);if(IsEligible(current,t,Convert.ToBoolean(r["draft"]),Convert.ToBoolean(r["prerelease"]))&&(best==null||CompareTags(t,best)>0))best=t;}
 return best;
 }
 internal static void VerifySignature(byte[] payload,byte[] signature){
 using(var rsa=new RSACryptoServiceProvider()){rsa.PersistKeyInCsp=false;rsa.FromXmlString(TrustedPublicKey);if(!rsa.VerifyData(payload,CryptoConfig.MapNameToOID("SHA256"),signature))throw new CryptographicException("Invalid signature");}
 }
 internal static void VerifyPackage(string tag,byte[] manifest,byte[] signature,byte[] data){
 Version parsed;int beta;if(!ParseTag(tag,out parsed,out beta))throw new IOException("Invalid tag");
 if(manifest.Length>65536||signature.Length>8192||data.Length>200000000)throw new IOException("Package exceeds limits");
 var js=new JavaScriptSerializer{MaxJsonLength=65536};
 VerifySignature(manifest,signature);
 var m=js.Deserialize<Dictionary<string,object>>(System.Text.Encoding.UTF8.GetString(manifest));
 if(Convert.ToString(m["tag"])!=tag||Convert.ToString(m["asset"])!="VERTEX-MSP-Setup.exe")throw new IOException("Manifest mismatch");
 using(var sha=SHA256.Create()){if(!string.Equals(Hex(sha.ComputeHash(data)),Convert.ToString(m["sha256"]),StringComparison.OrdinalIgnoreCase))throw new CryptographicException("Package hash mismatch");}
 }
 internal static void StagePackage(string tag,string directory){
 Version parsed;int beta;if(!ParseTag(tag,out parsed,out beta))throw new IOException("Invalid tag");
 string baseUrl=Root+tag+"/";byte[] manifest=Get(baseUrl+"msp-manifest.json",65536),signature=Get(baseUrl+"msp-manifest.sig",8192),data=Get(baseUrl+"VERTEX-MSP-Setup.exe",200000000);
 VerifyPackage(tag,manifest,signature,data);
 WriteNew(Path.Combine(directory,"msp-manifest.json"),manifest);WriteNew(Path.Combine(directory,"msp-manifest.sig"),signature);WriteNew(Path.Combine(directory,"VERTEX-MSP-Setup.exe"),data);
 }
 internal static void WriteNew(string path,byte[] data){using(var f=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None)){f.Write(data,0,data.Length);f.Flush(true);}}
 internal static void LaunchUpdater(string argument){
 var helper=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"VERTEX","MSPOptimizer","VertexUpdater.exe");
 Process.Start(new ProcessStartInfo(helper,argument){UseShellExecute=true,Verb="runas"});
 }
 internal static async void Check(bool interactive){
 if(!interactive&&(!AutoCheck||CheckInterval!="startup"))return;
 if(Interlocked.Exchange(ref running,1)!=0)return;
 try{Status="Checking";var tag=await Task.Run(()=>FindLatest());AvailableVersion=tag==null?null:tag.Substring(5);if(tag!=null){Status="Update available: "+tag;if(interactive && MessageBox.Show("Install "+tag+"? Save and close all Project windows when requested. A verified recovery installer is required.","VERTEX MSP",MessageBoxButtons.YesNo)==DialogResult.Yes){LaunchUpdater(tag);}}else {Status="No newer MSP release";if(interactive)MessageBox.Show(Status);}}
 catch(Exception ex){AvailableVersion=null;Status="Update unavailable";if(interactive)MessageBox.Show(Status+": "+ex.Message);}
 finally{Interlocked.Exchange(ref running,0);}
 }
}
}
