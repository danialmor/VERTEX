param(
 [Parameter(Mandatory=$true)][string]$PayloadPath,
 [Parameter(Mandatory=$true)][string]$PrivateKeyPath,
 [Parameter(Mandatory=$true)][string]$OutputPath
)
$ErrorActionPreference='Stop'
$key=(Resolve-Path -LiteralPath $PrivateKeyPath).Path
$repo=(Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
if($key.StartsWith($repo+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Keep private key outside repository'}
if(Test-Path -LiteralPath $OutputPath){throw 'Use a new output file'}
$bytes=[IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $PayloadPath).Path)
if($bytes.Length -gt 32768){throw 'Payload exceeds limit'}
$d=[Text.Encoding]::UTF8.GetString($bytes)|ConvertFrom-Json
if($d.schemaVersion -ne 1 -or $d.t -le 0 -or !$d.plugins.msp){throw 'Invalid DPA control payload'}
$expiry=[DateTimeOffset]::Parse($d.expiresUtc,[Globalization.CultureInfo]::InvariantCulture)
if($expiry -le [DateTimeOffset]::UtcNow -or $expiry -gt [DateTimeOffset]::UtcNow.AddDays(90)){throw 'Invalid expiry'}
$rsa=New-Object System.Security.Cryptography.RSACryptoServiceProvider
$rsa.PersistKeyInCsp=$false
try {
 $rsa.FromXmlString([IO.File]::ReadAllText($key))
 if($rsa.KeySize -lt 3072 -or $rsa.PublicOnly){throw 'RSA private key >=3072 bits required'}
 $checker=Get-Content -Raw (Join-Path $PSScriptRoot '..\add-in\UpdateChecker.cs')
 if(!$checker.Contains('const string TrustedPublicKey="'+$rsa.ToXmlString($false)+'";')){throw 'Key does not match pinned verification key'}
 $sig=$rsa.SignData($bytes,[Security.Cryptography.CryptoConfig]::MapNameToOID('SHA256'))
 if(!$rsa.VerifyData($bytes,[Security.Cryptography.CryptoConfig]::MapNameToOID('SHA256'),$sig)){throw 'Signature self-test failed'}
 $envelope=[ordered]@{t=$d.t;plugins=$d.plugins;payload=[Convert]::ToBase64String($bytes);signature=[Convert]::ToBase64String($sig)}
 $json=$envelope|ConvertTo-Json -Compress -Depth 16
 if([Text.Encoding]::UTF8.GetByteCount($json) -gt 65536){throw 'Control envelope exceeds limit'}
 [IO.File]::WriteAllText($OutputPath,$json,(New-Object Text.UTF8Encoding($false)))
 Write-Host 'Signed control envelope staged; no server write.'
}finally{$rsa.Dispose()}
