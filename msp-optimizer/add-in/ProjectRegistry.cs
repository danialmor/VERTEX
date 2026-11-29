using System;
using System.IO;
using System.Collections.Generic;
using System.Web.Script.Serialization;
namespace UniversalMspOptimizer {
internal sealed class ProjectRegistry {
 readonly string file=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"VERTEX","MSPOptimizer","projects.json");
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 public string Identify(string path) {
 if(string.IsNullOrWhiteSpace(path)||!Path.IsPathRooted(path)||!File.Exists(path)) throw new InvalidOperationException("Save the MPP locally before sharing.");
 path=Path.GetFullPath(path);
 Directory.CreateDirectory(Path.GetDirectoryName(file));
 using(var mutex=new System.Threading.Mutex(false,@"Local\VERTEX.MSP.ProjectRegistry")) {
 bool held=false;
 try {
 try { held=mutex.WaitOne(5000); } catch(System.Threading.AbandonedMutexException) { held=true; }
 if(!held) throw new IOException("Project registry busy.");
 var entries=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
 if(File.Exists(file)) foreach(var item in json.Deserialize<Dictionary<string,string>>(File.ReadAllText(file))) entries.Add(item.Key,item.Value);
 string id;
 if(entries.TryGetValue(path,out id)) return id;
 id=Guid.NewGuid().ToString("D"); entries.Add(path,id);
 string temp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
 try { File.WriteAllText(temp,json.Serialize(entries)); if(File.Exists(file)) File.Replace(temp,file,null); else File.Move(temp,file); }
 finally { if(File.Exists(temp)) File.Delete(temp); }
 return id;
 } finally { if(held) mutex.ReleaseMutex(); }
 }
 }
}
}
