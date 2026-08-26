$ErrorActionPreference = 'Continue'
$base = 'http://localhost:3000'
$tests = @(
  @{ name = '/api/health';            path = '/api/health' },
  @{ name = '/api/metrics (first 600)'; path = '/api/metrics' },
  @{ name = '/';                      path = '/' },
  @{ name = '/dashboard';             path = '/dashboard' },
  @{ name = '/consumption';           path = '/consumption' },
  @{ name = '/forecast';              path = '/forecast' },
  @{ name = '/recommendations';       path = '/recommendations' },
  @{ name = '/crisis';                path = '/crisis' },
  @{ name = '/simulator';             path = '/simulator' },
  @{ name = '/experiments';           path = '/experiments' },
  @{ name = '/settings';              path = '/settings' }
)
foreach ($t in $tests) {
  $url = $base + $t.path
  Write-Host ('--- {0} ---' -f $t.name) -ForegroundColor Cyan
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30
    $body = $r.Content
    if ($t.path -like '/api/metrics') {
      $body = $body.Substring(0, [Math]::Min(600, $body.Length))
    } elseif ($body.Length -gt 200) {
      $body = $body.Substring(0, 200) + '...[truncated]'
    }
    Write-Host ('Status: {0}  Bytes: {1}' -f $r.StatusCode, $r.Content.Length) -ForegroundColor Green
    Write-Host $body
  } catch {
    $code = $null
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    Write-Host ('FAIL: {0}' -f $_.Exception.Message) -ForegroundColor Red
    if ($code) { Write-Host ('HTTP {0}' -f $code) -ForegroundColor Red }
  }
  Write-Host ''
}
