using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Extensibility;
using Microsoft.Office.Core;
using MSP = Microsoft.Office.Interop.MSProject;
namespace UniversalMspOptimizer {
[ComVisible(true), Guid("8B5F014E-CC5D-4B43-981A-6B73E5B2B112"), ProgId("UniversalMspOptimizer.Connect"), ClassInterface(ClassInterfaceType.AutoDispatch)]
public class Connect : IDTExtensibility2, IRibbonExtensibility {
 private MSP.Application app;
 private bool busy;
 private LocalBridge bridge;
 private SnapshotForm panel;
 private string HostVersion(){try{return Convert.ToString(app.Version);}catch{return "Unknown";}}
 private LocalBridge CreateBridge(){return new LocalBridge(version:HostVersion());}
 private void ResumeConnection(){if(bridge!=null)return;try{if(DeviceToken.CanReconnect())bridge=CreateBridge();}catch{/* No automatic sharing or repeated prompts; Get Token can retry. */}}
 private void CloseBridge(){if(bridge!=null){bridge.Dispose();bridge=null;}}
 private void ConnectExplicitly(){if(bridge==null)bridge=CreateBridge();DeviceToken.AllowReconnect();}
 private ProjectSnapshot ReadShared() {
 var p=app.ActiveProject;
 string id=new ProjectRegistry().Identify(p.FullName);
 var data=SnapshotReader.Read(p,true,app);
 data.ProjectId=id; data.CapturedUtc=DateTime.UtcNow.ToString("o");
 return data;
 }
 public void ShowProjects(IRibbonControl control) {
 if(bridge==null) { MessageBox.Show("Start sharing first."); return; }
 using(var form=new Form { Text="VERTEX - Shared projects", Width=720, Height=400 }) {
 var list=new ListBox { Dock=DockStyle.Fill };
 var entries=new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<System.Collections.Generic.Dictionary<string,System.Collections.Generic.Dictionary<string,object>>>(bridge.ListProjects());
 foreach(var item in entries) list.Items.Add(item.Value["Name"]+" | "+item.Key+" | "+item.Value["CapturedUtc"]);
 form.Controls.Add(list); form.ShowDialog();
 }
 }
 public void OnConnection(object Application, ext_ConnectMode ConnectMode, object AddInInst, ref Array custom) { app = (MSP.Application)Application; }
 public void OnDisconnection(ext_DisconnectMode RemoveMode, ref Array custom) { CloseBridge(); if(panel != null && !panel.IsDisposed) panel.Close(); panel=null; app=null; }
 public void OnAddInsUpdate(ref Array custom) {}
 public void OnStartupComplete(ref Array custom) { ResumeConnection(); UpdateChecker.Check(false); RibbonConfig.Refresh(); }
 public void OnBeginShutdown(ref Array custom) { CloseBridge(); if(panel != null && !panel.IsDisposed) panel.Close(); }
 public string GetCustomUI(string RibbonID) { return RibbonConfig.Filter(@"<customUI xmlns=""http://schemas.microsoft.com/office/2009/07/customui""><ribbon><tabs><tab id=""vertexOptimizer"" label=""VERTEX MSP""><group id=""snapshotGroup"" label=""Data &amp; Inspect""><button id=""inspectProject"" label=""Inspect project"" imageMso=""FileOpen"" screentip=""Read active project"" size=""large"" onAction=""InspectProject""/><button id=""refreshData"" label=""Refresh Data"" imageMso=""RefreshAll"" size=""large"" onAction=""RefreshData""/></group><group id=""connectionGroup"" label=""Connection""><button id=""getToken"" label=""Get Token"" imageMso=""FileOpen"" size=""large"" onAction=""GetToken""/><button id=""connectionStatus"" label=""Connection Status"" onAction=""ConnectionStatus""/></group><group id=""projectsGroup"" label=""Projects""><button id=""registerProject"" label=""Register Project"" imageMso=""FileSaveAs"" size=""large"" onAction=""RegisterProject""/><button id=""startBridge"" label=""Sync Project"" imageMso=""RefreshAll"" size=""large"" onAction=""StartBridge""/><button id=""projectManager"" label=""Shared projects"" onAction=""ShowProjects""/></group><group id=""securityGroup"" label=""Sharing &amp; Security""><button id=""stopBridge"" label=""Stop sharing"" imageMso=""CancelRequest"" size=""large"" onAction=""StopBridge""/><button id=""revokeToken"" label=""Revoke token"" onAction=""RevokeToken""/></group><group id=""lockGroup"" label=""WBS targets""><button id=""saveLock"" label=""Save WBS target"" imageMso=""FileSave"" size=""large"" onAction=""SaveLock""/><button id=""trialLock"" label=""Trial target"" imageMso=""CalculateNow"" size=""large"" onAction=""TrialLock""/></group><group id=""updateGroup"" label=""Updates""><button id=""updatePlugin"" label=""Update Plugin"" imageMso=""RefreshAll"" size=""large"" onAction=""UpdatePlugin""/><button id=""rollbackPlugin"" label=""Rollback Plugin"" onAction=""RollbackPlugin""/></group><group id=""aboutGroup"" label=""About""><button id=""aboutVertex"" label=""About VERTEX"" imageMso=""FileOpen"" size=""large"" onAction=""ShowAbout""/></group></tab></tabs></ribbon></customUI>"); }
 public void StopBridge(IRibbonControl control) { CloseBridge();try{DeviceToken.DisableReconnect();}catch(Exception ex){MessageBox.Show("Connection stopped, but could not save the stop preference: "+ex.Message);} }
 public void RevokeToken(IRibbonControl control) { if(busy)return; CloseBridge(); try { DeviceToken.Revoke(); MessageBox.Show("Token revoked. Share again to create a new token."); } catch(Exception ex){MessageBox.Show("Revocation failed: "+ex.Message);} }
 public void GetToken(IRibbonControl control) {
 if(busy)return;
 try { ConnectExplicitly();
 using(var dialog=new Form { Text="VERTEX - Device token", Width=620, Height=150, StartPosition=FormStartPosition.CenterScreen }) {
 dialog.Controls.Add(new TextBox { Text=bridge.Token, ReadOnly=true, Dock=DockStyle.Top });
 dialog.Controls.Add(new Label { Text="Copy token into VERTEX. This enables local status; no project is shared.", Dock=DockStyle.Bottom }); dialog.ShowDialog(); }
 } catch(Exception ex){MessageBox.Show("Connection failed: "+ex.Message);}
 }
 public void ConnectionStatus(IRibbonControl control){MessageBox.Show(bridge==null?"Local bridge stopped.":"Local bridge running. Dashboard receipt is not verified.");}
 public void RegisterProject(IRibbonControl control){
 if(busy||app==null)return;
 try {if(app.Projects.Count==0)throw new InvalidOperationException("Open a saved project first.");
 var p=app.ActiveProject;
 if(MessageBox.Show("Register "+p.Name+" locally? Identity is path-based in this build.","VERTEX",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
 MessageBox.Show("Registered: "+p.Name+" | "+new ProjectRegistry().Identify(p.FullName));
 }catch(Exception ex){MessageBox.Show(ex.Message);}
 }
 public void StartBridge(IRibbonControl control) {
 if(busy || app==null) return;
 if(MessageBox.Show("Share an extended read-only snapshot (including custom fields, notes, costs and formulas) with VERTEX on this computer?","VERTEX",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
 busy=true;
 try {if(app.Projects.Count==0)throw new InvalidOperationException("Open a project first.");
 var data=ReadShared(); ConnectExplicitly(); bridge.Refresh(data);
 MessageBox.Show("Snapshot available locally: "+data.Name+". Dashboard receipt is not verified.");
 }catch(Exception ex){MessageBox.Show("Sync failed: "+ex.Message);}finally{busy=false;}
 }
 public void SaveLock(IRibbonControl control) {
 if(busy || app==null) return; busy=true;
 try {
 if(app.Projects.Count==0) throw new InvalidOperationException("Open a saved MPP first.");
 var project=app.ActiveProject;
 string path=project.FullName;
 if(!System.IO.Path.IsPathRooted(path) || !System.IO.File.Exists(path)) throw new InvalidOperationException("Save the local MPP first.");
 var rows=SnapshotReader.Read(project).Tasks.FindAll(t=>t.Summary && t.UniqueId>0);
 using(var dialog=new Form { Text="Save WBS target (no schedule edits)", Width=650, Height=220, StartPosition=FormStartPosition.CenterScreen }) {
 var list=new ComboBox { Dock=DockStyle.Top, DropDownStyle=ComboBoxStyle.DropDownList };
 foreach(var row in rows) list.Items.Add(row.UniqueId+" | "+row.Wbs+" | "+row.Name);
 var date=new DateTimePicker { Dock=DockStyle.Top, Format=DateTimePickerFormat.Custom, CustomFormat="yyyy-MM-dd HH:mm", Value=DateTime.Today.AddHours(17) };
 var save=new Button { Dock=DockStyle.Bottom, Text="Save target", DialogResult=DialogResult.OK };
 dialog.Controls.Add(date); dialog.Controls.Add(list); dialog.Controls.Add(save); dialog.AcceptButton=save;
 if(rows.Count==0) throw new InvalidOperationException("No summary tasks.");
 list.SelectedIndex=0;
 if(dialog.ShowDialog()==DialogResult.OK) {
 new LockProfiles().Save(new WbsLock { ProjectPath=path, SummaryUniqueId=rows[list.SelectedIndex].UniqueId, TargetFinish=date.Value, Enabled=false });
 MessageBox.Show("Target saved locally. Automatic enforcement is not yet available.");
 }
 }
 } catch(Exception ex) { MessageBox.Show("Target save failed: "+ex.Message); } finally { busy=false; }
 }
 public void TrialLock(IRibbonControl control) {
 if(busy || app==null) return; busy=true;
 try {
 if(app.Projects.Count==0) throw new InvalidOperationException("Open a disposable saved MPP copy.");
 var p=app.ActiveProject;
 var profiles=new LockProfiles().Read().FindAll(x=>string.Equals(x.ProjectPath,p.FullName,StringComparison.OrdinalIgnoreCase));
 if(profiles.Count==0) throw new InvalidOperationException("Save a WBS target first.");
 using(var dialog=new Form { Text="Experimental trial — disposable MPP only", Width=650, Height=180 }) {
 var list=new ComboBox { Dock=DockStyle.Top, DropDownStyle=ComboBoxStyle.DropDownList };
 foreach(var item in profiles) list.Items.Add(item.SummaryUniqueId+" | "+item.TargetFinish.ToString("yyyy-MM-dd HH:mm"));
 list.SelectedIndex=0;
 var run=new Button { Dock=DockStyle.Bottom, Text="Run trial and restore", DialogResult=DialogResult.OK };
 dialog.Controls.Add(list);dialog.Controls.Add(run);
 if(dialog.ShowDialog()!=DialogResult.OK)return;
 if(MessageBox.Show("Trial changes the open schedule temporarily. Confirm this is a disposable saved copy with no unsaved work.","Experimental trial",MessageBoxButtons.YesNo,MessageBoxIcon.Warning)!=DialogResult.Yes)return;
 CloseBridge();
 MessageBox.Show(ScheduleOptimizer.Run(app,profiles[list.SelectedIndex],false));
 }
 } catch(Exception ex){MessageBox.Show(ex.Message);} finally {busy=false;}
 }
 public void ShowAbout(IRibbonControl control) { AboutForm.Show(); }
 public void UpdatePlugin(IRibbonControl control) { RibbonConfig.Refresh(); UpdateChecker.Check(true); }
 public void RollbackPlugin(IRibbonControl control) { try{UpdateChecker.LaunchUpdater("--rollback");}catch(Exception ex){MessageBox.Show("Rollback unavailable: "+ex.Message);} }
 public void RefreshData(IRibbonControl control) {
 if(busy || app==null) return; busy=true;
 try {
 if(app.Projects.Count==0) throw new InvalidOperationException("Open a project first.");
 var data=SnapshotReader.Read(app.ActiveProject);
 if(bridge!=null) {
 if(MessageBox.Show("Refresh the shared extended snapshot, including custom fields and notes, with the active project?","VERTEX MSP",MessageBoxButtons.YesNo)!=DialogResult.Yes) return;
 data=ReadShared(); bridge.Refresh(data);
 }
 if(panel==null || panel.IsDisposed) panel=new SnapshotForm();
 panel.LoadSnapshot(data); if(!panel.Visible) panel.Show(); panel.Activate();
 } catch(Exception ex) { MessageBox.Show("Refresh failed: "+ex.Message); } finally {busy=false;}
 }
 public void InspectProject(IRibbonControl control) {
 if(busy || app==null) return;
 busy=true;
 try { if(app.Projects.Count==0) { MessageBox.Show("Open a project first."); return; }
 var snapshot=SnapshotReader.Read(app.ActiveProject);
 if(panel==null || panel.IsDisposed) panel=new SnapshotForm();
 panel.LoadSnapshot(snapshot); if(!panel.Visible) panel.Show(); panel.Activate();
 } catch(Exception ex) { MessageBox.Show("Read failed: "+ex.Message); } finally { busy=false; }
 }
}
}