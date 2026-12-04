param([string]$BaseUrl = 'http://localhost:8080')
$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')
$uri = [uri]$BaseUrl
if ($uri.Scheme -ne 'https' -and $uri.Host -notin @('localhost','127.0.0.1')) { throw 'Use HTTPS para el backend remoto.' }
$secure = Read-Host 'Token del diagnóstico (no se muestra)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
try {
 $response = Invoke-WebRequest -UseBasicParsing -Uri "$BaseUrl/api/v1/diagnostico" -Method Post -Headers @{Authorization="Bearer $token"} -TimeoutSec 120
 $body = $response.Content
} catch {
 $r = $_.Exception.Response
 if ($null -eq $r) { throw }
 if ($_.ErrorDetails.Message) { $body = $_.ErrorDetails.Message } else { $reader=New-Object IO.StreamReader($r.GetResponseStream());try {$body=$reader.ReadToEnd()}finally{$reader.Dispose()} }
} finally { Remove-Variable token -ErrorAction SilentlyContinue }
$result = $body | ConvertFrom-Json
$result | ConvertTo-Json -Depth 8
if ($result.proyecto -eq 'MUNINEXUS') {
 $dir = Join-Path $PSScriptRoot '../../docs/evidence/fase01'
 New-Item -ItemType Directory -Force -Path $dir | Out-Null
 $name = 'diagnostico_' + (Get-Date -Format 'yyyyMMdd_HHmmss') + '.json'
 $body | Set-Content -Encoding UTF8 (Join-Path $dir $name)
}
if ($result.estado -ne 'OK') { Write-Warning 'Fase no validada.'; exit 1 }
