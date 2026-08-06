$tok = (Invoke-RestMethod -Uri 'http://localhost:8080/api/auth/login' -Method Post -Body (@{ email = 'tech@maintix.io'; password = 'Tech@123' } | ConvertTo-Json) -ContentType 'application/json').accessToken
$wos = (Invoke-RestMethod -Uri 'http://localhost:8080/api/work-orders?page=0&size=1' -Headers @{ Authorization = "Bearer $tok" }).content
$woId = $wos[0].id
Write-Host "WO id: $woId"

$body = @{ body = 'Test comment' } | ConvertTo-Json
try {
    Invoke-RestMethod -Uri "http://localhost:8080/api/work-orders/$woId/comments" -Method Post -Headers @{ Authorization = "Bearer $tok" } -Body $body -ContentType 'application/json'
} catch {
    Write-Host "ERROR: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $stream = $_.Exception.Response.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($stream)
        Write-Host "Body: $($reader.ReadToEnd())"
    }
}