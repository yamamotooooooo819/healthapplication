$ErrorActionPreference = "Stop"

$ModelDir = Join-Path $PSScriptRoot "models"
New-Item -ItemType Directory -Force -Path $ModelDir | Out-Null

$Models = @(
  @{
    Name = "GroundingDINO SwinT OGC"
    Url = "https://github.com/IDEA-Research/GroundingDINO/releases/download/v0.1.0-alpha/groundingdino_swint_ogc.pth"
    Path = Join-Path $ModelDir "groundingdino_swint_ogc.pth"
  },
  @{
    Name = "MobileSAM vit_t"
    Url = "https://github.com/ChaoningZhang/MobileSAM/raw/master/weights/mobile_sam.pt"
    Path = Join-Path $ModelDir "mobile_sam.pt"
  }
)

foreach ($Model in $Models) {
  if (Test-Path $Model.Path) {
    Write-Host "$($Model.Name) already exists: $($Model.Path)"
    continue
  }

  Write-Host "Downloading $($Model.Name)..."
  Invoke-WebRequest -Uri $Model.Url -OutFile $Model.Path
  Write-Host "Saved: $($Model.Path)"
}

Write-Host "Model download complete."
