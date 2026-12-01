using System;
using System.IO;
using System.Net;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace UniversalMspOptimizer {
internal static class RibbonConfig {
 const string Url="https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/doc/vxpl-control";
 const int Limit=65536;
 static readonly string Cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"VERTEX","MSPOptimizer","dpa-control.json");
 static readonly Dictionary<string,string> GroupKeys=new Dictionary<string,string>{{"snapshotGroup","inspect"},{"connectionGroup","conn"},{"projectsGroup","projects"},{"lockGroup","wbsopt"}};
 static int running;
 internal static volatile string Status="Local defaults";
 internal static long AppliedRevision {get;private set;}
 internal static string[] AppliedGroups {get;private set;}=new[]{"inspect","conn","projects","wbsopt","security","about"};
 sealed class Policy { internal long Revision;internal DateTimeOffset Expires;internal HashSet<string> Groups; }
 static byte[] ReadLimited(Stream stream){
 using(var output=new MemoryStream()){byte[] b=new byte[4096];int n;while((n=stream.Read(b,0,b.Length))>0){if(output.Length+n>Limit)throw new IOException("Control document exceeds limit");output.Write(b,0,n);}return output.ToArray();}
 }
 static Dictionary<string,object> Dict(object value){var d=value as Dictionary<string,object>;if(d==null)throw new FormatException("Invalid control object");return d;}
 static bool Enabled(Dictionary<string,object> d,string key){object v;return d.TryGetValue(key,out v)&&v is bool&&(bool)v;}
 static Policy Parse(byte[] document){
 if(document.Length>Limit)throw new IOException("Control document exceeds limit");
 var js=new JavaScriptSerializer{MaxJsonLength=Limit,RecursionLimit=16};
 var envelope=js.Deserialize<Dictionary<string,object>>(Encoding.UTF8.GetString(document));
 byte[] payload=Convert.FromBase64String((string)envelope["payload"]),sig=Convert.FromBase64String((string)envelope["signature"]);
 if(payload.Length>32768||sig.Length>8192)throw new IOException("Control payload exceeds limit");
 UpdateChecker.VerifySignature(payload,sig);
 var d=js.Deserialize<Dictionary<string,object>>(Encoding.UTF8.GetString(payload));
 if(Convert.ToInt32(d["schemaVersion"])!=1)throw new FormatException("Unknown control schema");
 long revision=Convert.ToInt64(d["t"]);
 if(revision<=0||revision!=Convert.ToInt64(envelope["t"]))throw new FormatException("Control revision mismatch");
 DateTimeOffset expires;if(!DateTimeOffset.TryParse((string)d["expiresUtc"],CultureInfo.InvariantCulture,DateTimeStyles.AssumeUniversal,out expires))throw new FormatException("Invalid expiry");
 var msp=Dict(Dict(d["plugins"])["msp"]);var f=Dict(msp["features"]);
 var allowed=new HashSet<string>(StringComparer.Ordinal);
 var raw=msp["ribbon"] as System.Collections.IEnumerable;if(raw==null||raw is string||raw is Dictionary<string,object>)throw new FormatException("Invalid ribbon");
 foreach(object item in raw){var k=item as string;if(k==null)throw new FormatException("Invalid ribbon item");if(k=="inspect"&&Enabled(f,"extract")||k=="conn"||k=="projects"&&(Enabled(f,"multi")||Enabled(f,"pm"))||k=="wbsopt"&&Enabled(f,"wbs"))allowed.Add(k);}
 return new Policy{Revision=revision,Expires=expires,Groups=allowed};
 }
 static Policy Load(){if(!File.Exists(Cache))return null;using(var f=File.OpenRead(Cache))return Parse(ReadLimited(f));}
 internal static string Filter(string xml){
 try{
 var policy=Load();if(policy==null)return xml;if(policy.Expires<=DateTimeOffset.UtcNow){Status="Signed control expired; local defaults";return xml;}
 var groups=new List<string>(policy.Groups);groups.Sort(StringComparer.Ordinal);groups.Add("security");groups.Add("about");
 AppliedRevision=policy.Revision;AppliedGroups=groups.ToArray();Status="Signed control applied";
 return Regex.Replace(xml,@"<group id=""(snapshotGroup|connectionGroup|projectsGroup|lockGroup)""[^>]*>.*?</group>",m=>policy.Groups.Contains(GroupKeys[m.Groups[1].Value])?m.Value:"",RegexOptions.Singleline);
 }catch{Status="Control rejected; local defaults";return xml;}
 }
 static void Fetch(){
 var req=(HttpWebRequest)WebRequest.Create(Url);req.AllowAutoRedirect=false;req.Timeout=15000;req.ReadWriteTimeout=15000;req.UserAgent="VERTEX-MSP/"+UpdateChecker.Build;req.Headers[HttpRequestHeader.CacheControl]="no-cache";
 byte[] data;using(var response=(HttpWebResponse)req.GetResponse()){if(response.StatusCode!=HttpStatusCode.OK||response.ContentLength>Limit)throw new IOException("Control unavailable");using(var stream=response.GetResponseStream())data=ReadLimited(stream);}
 var next=Parse(data);if(next.Expires<=DateTimeOffset.UtcNow||next.Expires>DateTimeOffset.UtcNow.AddDays(90))throw new IOException("Control expiry outside accepted window");
 Directory.CreateDirectory(Path.GetDirectoryName(Cache));
 using(var mutex=new Mutex(false,@"Local\VERTEX-MSP-DPA-Control-"+System.Security.Principal.WindowsIdentity.GetCurrent().User.Value)){
 bool held=false;try{try{held=mutex.WaitOne(5000);}catch(AbandonedMutexException){held=true;}if(!held)throw new IOException("Control cache busy");
 Policy current=null;try{current=Load();}catch{}if(current!=null&&next.Revision<=current.Revision){Status="No newer signed control";return;}
 string tmp=Cache+"."+Guid.NewGuid().ToString("N")+".tmp";
 try{UpdateChecker.WriteNew(tmp,data);if(File.Exists(Cache))File.Replace(tmp,Cache,null);else File.Move(tmp,Cache);}finally{if(File.Exists(tmp))File.Delete(tmp);}
 Status="Signed control downloaded; reopen Project to apply";
 }finally{if(held)mutex.ReleaseMutex();}
 }
 }
 internal static async void Refresh(){
 if(Interlocked.Exchange(ref running,1)!=0)return;
 try{await Task.Run(()=>Fetch());}catch{Status="Server control unavailable or unsigned; existing layout retained";}finally{Interlocked.Exchange(ref running,0);}
 }
}
}
