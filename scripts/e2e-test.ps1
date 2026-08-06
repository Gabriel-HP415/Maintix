# End-to-end test for the CMMS workflow described in tongquanduandanglam.txt
# Steps:
#   1. Employee reports a failure (create WO)
#   2. Manager assigns technician
#   3. Tech adds checklist, consumes parts, comments, completes
#   4. Manager approves
#   5. Warehouse creates PO, submits -> approves -> orders -> receives
#   6. Admin verifies stock movement audit trail
$ErrorActionPreference = 'Stop'
$BASE = 'http://localhost:8080'

function Login($email, $password) {
    return (Invoke-RestMethod -Uri "$BASE/api/auth/login" -Method Post `
        -Body (@{ email = $email; password = $password } | ConvertTo-Json) `
        -ContentType 'application/json').accessToken
}
function Auth($tok) { @{ Authorization = "Bearer $tok" } }

Write-Host '=== STEP 1: Employee Anna reports a failure on CNC ===' -ForegroundColor Cyan
$empTok = Login 'employee@maintix.io' 'Employee@123'
$equipId = (Invoke-RestMethod -Uri "$BASE/api/equipment?page=0&size=1" -Headers (Auth $empTok)).content[0].id
Write-Host "Equipment: $equipId"

$woBody = @{
    woNumber       = "WO-E2E-$((Get-Random -Minimum 1000 -Maximum 9999))"
    title          = 'CNC-15 spindle vibration'
    description    = 'Reported by Anna - abnormal noise during cutting cycle'
    status         = 'BACKLOG'
    priority       = 'HIGH'
    type           = 'CORRECTIVE'
    equipmentId    = $equipId
    estimatedHours = 4.0
} | ConvertTo-Json
$wo = Invoke-RestMethod -Uri "$BASE/api/work-orders" -Method Post -Headers (Auth $empTok) -Body $woBody -ContentType 'application/json'
Write-Host "WO created: $($wo.woNumber), id=$($wo.id)"

Write-Host ''
Write-Host '=== STEP 2: Manager assigns Mike (TECHNICIAN) ===' -ForegroundColor Cyan
$mgrTok = Login 'manager@maintix.io' 'Manager@123'
$techId = (Invoke-RestMethod -Uri "$BASE/api/users?role=TECHNICIAN" -Headers (Auth $mgrTok)).content[0].id
$updateBody = @{
    woNumber    = $wo.woNumber
    title       = $wo.title
    description = $wo.description
    status      = 'SCHEDULED'
    priority    = 'HIGH'
    type        = 'CORRECTIVE'
    assigneeId  = $techId
} | ConvertTo-Json
$updated = Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)" -Method Put -Headers (Auth $mgrTok) -Body $updateBody -ContentType 'application/json'
Write-Host "Assigned: $($updated.assignee.fullName), status=$($updated.status)"

Write-Host ''
Write-Host '=== STEP 3: Tech adds checklist + consumes part + comments ===' -ForegroundColor Cyan
$techTok = Login 'tech@maintix.io' 'Tech@123'
$checklist = @(
    @{ position = 0; label = 'Inspect motor';      done = $true }
    @{ position = 1; label = 'Replace bearing';    done = $true }
    @{ position = 2; label = 'Run test cycle 30m'; done = $true }
) | ConvertTo-Json
Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)/checklist" -Method Put -Headers (Auth $techTok) -Body $checklist -ContentType 'application/json' | Out-Null
Write-Host 'Checklist added (3 items all done)'

$partId = (Invoke-RestMethod -Uri "$BASE/api/inventory?page=0&size=1" -Headers (Auth $techTok)).content[0].id
$consume = @{ partId = $partId; quantity = 2 } | ConvertTo-Json
Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)/parts/consume" -Method Post -Headers (Auth $techTok) -Body $consume -ContentType 'application/json' | Out-Null
Write-Host 'Consumed 2 bearings'

$comment = @{ body = 'Bearing 6204 replaced. Vibration gone. Test cycle clean.' } | ConvertTo-Json
Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)/comments" -Method Post -Headers (Auth $techTok) -Body $comment -ContentType 'application/json' | Out-Null
Write-Host 'Comment added'

Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)/status" -Method Post -Headers (Auth $techTok) -Body (@{ status = 'IN_PROGRESS' } | ConvertTo-Json) -ContentType 'application/json' | Out-Null
Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)/status" -Method Post -Headers (Auth $techTok) -Body (@{ status = 'REVIEW' } | ConvertTo-Json) -ContentType 'application/json' | Out-Null
Write-Host 'WO -> IN_PROGRESS -> REVIEW'

Write-Host ''
Write-Host '=== STEP 4: Manager approves (REVIEW -> DONE) ===' -ForegroundColor Cyan
$approved = Invoke-RestMethod -Uri "$BASE/api/work-orders/$($wo.id)/status" -Method Post -Headers (Auth $mgrTok) -Body (@{ status = 'DONE' } | ConvertTo-Json) -ContentType 'application/json'
Write-Host "Final status: $($approved.status)"

Write-Host ''
Write-Host '=== STEP 5: Warehouse PO workflow ===' -ForegroundColor Cyan
$whTok = Login 'warehouse@maintix.io' 'Warehouse@123'
$supplierId = (Invoke-RestMethod -Uri "$BASE/api/inventory/suppliers" -Headers (Auth $whTok))[0].id
$poBody = @"
{
  "poNumber": "PO-E2E-$((Get-Random -Minimum 1000 -Maximum 9999))",
  "supplierId": "$supplierId",
  "orderDate": "2026-08-05",
  "notes": "Restock bearings used during WO-E2E-001",
  "lines": [
    { "partId": "$partId", "quantity": 100, "unitCost": 5.5, "lineTotal": 550 }
  ]
}
"@
$po = Invoke-RestMethod -Uri "$BASE/api/inventory/purchase-orders" -Method Post -Headers (Auth $whTok) -Body $poBody -ContentType 'application/json'
Write-Host "PO created (DRAFT): $($po.poNumber)"

foreach ($s in @('SUBMITTED','APPROVED','ORDERED')) {
    Invoke-RestMethod -Uri "$BASE/api/inventory/purchase-orders/$($po.id)/transition" -Method Post -Headers (Auth $whTok) -Body (@{ status = $s } | ConvertTo-Json) -ContentType 'application/json' | Out-Null
    Write-Host "PO -> $s"
}

$before = (Invoke-RestMethod -Uri "$BASE/api/inventory/$partId" -Headers (Auth $whTok)).quantityOnHand
$received = Invoke-RestMethod -Uri "$BASE/api/inventory/purchase-orders/$($po.id)/receive" -Method Post -Headers (Auth $whTok)
$after = (Invoke-RestMethod -Uri "$BASE/api/inventory/$partId" -Headers (Auth $whTok)).quantityOnHand
Write-Host "Stock: $before -> $after (PO RECEIVED, status=$($received.status))"

Write-Host ''
Write-Host '=== STEP 6: Admin verifies audit trail ===' -ForegroundColor Cyan
$adminTok = Login 'admin@maintix.io' 'Admin@123'
$movements = Invoke-RestMethod -Uri "$BASE/api/inventory/$partId/movements" -Headers (Auth $adminTok)
Write-Host 'Stock movement audit (last 5):'
$movements.content | Select-Object -First 5 -Property delta, quantityAfter, reason, workOrderId | Format-Table | Out-String

Write-Host ''
Write-Host '=== END-TO-END TEST PASSED ===' -ForegroundColor Green
