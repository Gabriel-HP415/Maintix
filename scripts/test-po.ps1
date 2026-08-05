$tok = (Invoke-RestMethod -Uri "http://localhost:8080/api/auth/login" -Method Post -Body (@{ email = "warehouse@maintix.io"; password = "Warehouse@123" } | ConvertTo-Json) -ContentType "application/json").accessToken
$h = @{ Authorization = "Bearer $tok" }
$supplierId = (Invoke-RestMethod -Uri "http://localhost:8080/api/inventory/suppliers" -Headers $h)[0].id
$partId = (Invoke-RestMethod -Uri "http://localhost:8080/api/inventory?page=0&size=1" -Headers $h).content[0].id
Write-Host "supplierId = $supplierId"
Write-Host "partId = $partId"

$json = @"
{
  "poNumber": "PO-00001",
  "supplierId": "$supplierId",
  "status": "DRAFT",
  "orderDate": "2026-08-05",
  "totalCost": 0,
  "notes": "Restock bearings",
  "lines": [
    { "partId": "$partId", "quantity": 100, "unitCost": 5.5, "lineTotal": 550 }
  ]
}
"@
Write-Host "Body:"
Write-Host $json

try {
    $r = Invoke-RestMethod -Uri "http://localhost:8080/api/inventory/purchase-orders" -Method Post -Headers $h -Body $json -ContentType "application/json"
    Write-Host "Created PO:"
    $r | ConvertTo-Json -Depth 4
} catch {
    Write-Host "ERROR: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        Write-Host "Body: $($reader.ReadToEnd())"
    }
}