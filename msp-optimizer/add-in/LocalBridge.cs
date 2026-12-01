using System;
using System.Net;
using System.Text;
using System.Threading;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
namespace UniversalMspOptimizer {
internal sealed class LocalBridge : IDisposable {
 const string Origin="https://danialmor.github.io";
 readonly HttpListener listener=new HttpListener();
 readonly string token;
 readonly string hostVersion;
 readonly string instanceId=Guid.NewGuid().ToString("D");
 readonly string startedUtc=DateTime.UtcNow.ToString("o");
 volatile byte[] snapshot;
 readonly object gate=new object();
 readonly System.Collections.Generic.Dictionary<string,byte[]> projects=new System.Collections.Generic.Dictionary<string,byte[]>();
 readonly System.Collections.Generic.Dictionary<string,object> metadata=new System.Collections.Generic.Dictionary<string,object>();
 public string ActiveId { get; private set; }
 public string ListProjects() { lock(gate) return new JavaScriptSerializer().Serialize(metadata); }
 public string Token { get { return token; } }
 public LocalBridge(ProjectSnapshot data = null,string version = null) {
 hostVersion=version??"Unknown";
 token=DeviceToken.LoadOrCreate();
 if(data!=null) Refresh(data);
 listener.Prefixes.Add("http://127.0.0.1:18765/");
 try { listener.Start(); ThreadPool.QueueUserWorkItem(_=>Run()); } catch { listener.Close(); throw; }
 }
 public void Refresh(ProjectSnapshot data) {
 if(string.IsNullOrEmpty(data.ProjectId)) throw new InvalidOperationException("Project identity required.");
 var bytes=Encoding.UTF8.GetBytes(new JavaScriptSerializer { MaxJsonLength=64000000 }.Serialize(data));
 lock(gate) {
 long total=bytes.Length; foreach(var p in projects) if(p.Key!=data.ProjectId) total+=p.Value.Length;
 if(total>256L*1024*1024) throw new InvalidOperationException("Shared snapshot memory limit reached.");
 projects[data.ProjectId]=bytes;
 metadata[data.ProjectId]=new { data.ProjectId,data.Name,data.CapturedUtc,TaskCount=data.Tasks.Count };
 ActiveId=data.ProjectId; snapshot=bytes;
 }
 }
 bool Authorized(string value) {
 if(value==null || value.Length!=token.Length) return false;
 int diff=0; for(int i=0;i<token.Length;i++) diff|=value[i]^token[i]; return diff==0;
 }
 void Run() {
 while(listener.IsListening) {
 HttpListenerContext c; try { c=listener.GetContext(); } catch { break; }
 try { Handle(c); } catch { try { c.Response.StatusCode=500; } catch {} } finally { try { c.Response.Close(); } catch {} }
 }
 }
 void Handle(HttpListenerContext c) {
 var q=c.Request; var r=c.Response;
 r.Headers["Cache-Control"]="no-store";
 if(q.UserHostName!="127.0.0.1:18765" || q.Headers["Origin"]!=Origin) { r.StatusCode=403; return; }
 r.Headers["Access-Control-Allow-Origin"]=Origin;
 r.Headers["Vary"]="Origin";
 if(q.Url.AbsolutePath!="/v1/snapshot" && q.Url.AbsolutePath!="/v1/projects" && q.Url.AbsolutePath!="/v1/status") { r.StatusCode=404; return; }
 if(q.HttpMethod=="OPTIONS") {
 if(q.Headers["Access-Control-Request-Method"]!="GET") { r.StatusCode=405; return; }
 r.Headers["Access-Control-Allow-Methods"]="GET, OPTIONS";
 r.Headers["Access-Control-Allow-Headers"]="Authorization";
 if(q.Headers["Access-Control-Request-Private-Network"]=="true") r.Headers["Access-Control-Allow-Private-Network"]="true";
 r.StatusCode=204; return;
 }
 if(q.HttpMethod!="GET") { r.StatusCode=405; return; }
 if(!Authorized(q.Headers["Authorization"]!=null && q.Headers["Authorization"].StartsWith("Bearer ",StringComparison.Ordinal)?q.Headers["Authorization"].Substring(7):null)) { r.StatusCode=401; return; }
 r.ContentType="application/json; charset=utf-8"; byte[] bytes;
 lock(gate) {
 if(q.Url.AbsolutePath=="/v1/status") bytes=Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(new { schemaVersion=1, pluginId="msp", instanceId, pluginVersion=UpdateChecker.Build, availableVersion=UpdateChecker.AvailableVersion, hostApplication="Microsoft Project", hostVersion, connectionStatus="local-online", updateStatus=UpdateChecker.Status, startedUtc, observedUtc=DateTime.UtcNow.ToString("o"), sharedProjectCount=projects.Count, controlStatus=RibbonConfig.Status, controlRevision=RibbonConfig.AppliedRevision, ribbon=RibbonConfig.AppliedGroups, activeModules=new[]{"data-inspect","local-connection","projects","wbs-targets","full-package-update","rollback","about"} }));
 else if(q.Url.AbsolutePath=="/v1/projects") bytes=Encoding.UTF8.GetBytes(ListProjects());
 else if(q.QueryString["projectId"]!=null) { if(!projects.TryGetValue(q.QueryString["projectId"],out bytes)) { r.StatusCode=404; return; } }
 else { bytes=snapshot; if(bytes==null){r.StatusCode=404;return;} }
 }
 r.ContentLength64=bytes.Length; r.OutputStream.Write(bytes,0,bytes.Length);
 }
 public void Dispose() { listener.Close(); }
}
}