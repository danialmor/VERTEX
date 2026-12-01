using System;
using UniversalMspOptimizer;
internal static class VersionTests {
 static void Check(bool ok,string name){if(!ok)throw new Exception(name);}
 static void Main(){
 Check(UpdateChecker.IsEligible("msp-v1.8.0-beta.1","msp-v1.8.0-beta.2",false,true),"beta upgrade");
 Check(UpdateChecker.IsEligible("msp-v1.8.0-beta.2","msp-v1.8.0",false,false),"stable promotion");
 Check(!UpdateChecker.IsEligible("msp-v1.8.0","msp-v1.9.0-beta.1",false,true),"stable isolation");
 Check(!UpdateChecker.IsEligible("msp-v1.8.0-beta.2","msp-v1.8.0-beta.1",false,true),"no downgrade");
 Check(!UpdateChecker.IsEligible("msp-v1.8.0-beta.1","msp-v1.8.0-beta.2",true,true),"no draft");
 Check(!UpdateChecker.IsEligible("msp-v1.8.0-beta.1","msp-v1.8.0-beta.2",false,false),"prerelease flag mismatch");
 Check(!UpdateChecker.IsEligible("msp-v1.8.0-beta.1","msp-v01.8.0",false,false),"reject noncanonical");
 Check(UpdateChecker.CompareTags("msp-v1.8.0-beta.10","msp-v1.8.0-beta.2")>0,"numeric beta ordering");
 Console.WriteLine("DPA version tests passed (8).");
 }
}
