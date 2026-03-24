# Regenerates js/projects-data.js by scanning project folders next to index.html.
# Run from project root (next to index.html): powershell -ExecutionPolicy Bypass -File .\scripts\generate-projects.ps1
# Excludes: css, js, scripts, assets (add more if needed)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
if (-not $root) { $root = Get-Location }

$exclude = @("css", "js", "scripts", "assets", "node_modules", ".git", "Receipt-Voucher")

function Get-AllImages {
    param([string]$dir)
    $patterns = @("*.jpg", "*.jpeg", "*.png", "*.webp", "*.gif")
    $list = New-Object System.Collections.Generic.List[string]
    foreach ($pat in $patterns) {
        Get-ChildItem -LiteralPath $dir -File -Filter $pat -ErrorAction SilentlyContinue | ForEach-Object { [void]$list.Add($_.Name) }
    }
    # Build a real string[] so a single filename does not cast to char[] or scalar string.
    $out = New-Object System.Collections.Generic.List[string]
    foreach ($n in ($list | Sort-Object -Unique)) {
        [void]$out.Add([string]$n)
    }
    return $out.ToArray()
}

function Get-AllPdfs {
    param([string]$dir)
    $files = Get-ChildItem -LiteralPath $dir -File -Filter "*.pdf" -ErrorAction SilentlyContinue | Sort-Object Name
    $out = New-Object System.Collections.Generic.List[string]
    foreach ($f in $files) {
        [void]$out.Add($f.Name)
    }
    return $out.ToArray()
}


function Folder-ToTitle {
    param([string]$name)
    $map = @{
        "Legend-From-Another-Land" = "Legend from Another Land"
        "Additional-Design-Collection" = "Additional Design Collection"
        "Hisan-Real-Estate" = "Hisan Real Estate"
        "Receipt-Voucher" = "Receipt Voucher"
        "Qumam-Al-Ajyal-Library" = "Qumam Al-Ajyal Library"
        "Al-Waala security and Safety Company" = "Al-Waala Security & Safety Company"
        "Infinity high Tech" = "Infinity High Tech"
        "BURGER KING" = "Burger King"
        "CAPTAIN STAR" = "Captain Star"
        "Coffee Journey" = "Coffee Journey"
        "NIKE" = "Nike"
        "FIKRA" = "FIKRA"
        "Apple-Store-Showcase" = "Apple Store Showcase"
        "Fanta" = "Fanta"
    }
    if ($map.ContainsKey($name)) { return $map[$name] }
    # Title Case words separated by hyphen or space
    $t = $name -replace "-", " "
    return (Get-Culture).TextInfo.ToTitleCase($t.ToLower())
}

function Get-Description {
    param([string]$folder, [string]$title)
    $d = @{
        "Al-Waala security and Safety Company" = "Corporate identity and visual materials for a security and safety company."
        "Arwd" = "Brand-focused graphics and layout exploration for the Arwd project."
        "BURGER KING" = "Campaign-style visuals inspired by Burger King brand language."
        "CAPTAIN STAR" = "Bold promotional graphics for the Captain Star concept."
        "Coffee Journey" = "Coffee branding journey including PDF presentation and supporting visuals."
        "Delicious" = "Appetizing food visuals with clean composition and color balance."
        "FIKRA" = "Creative layouts and imagery developed for the FIKRA brand."
        "Infinity high Tech" = "Technology-oriented graphics with a modern, high-tech feel."
        "NIKE" = "Athletic-inspired visuals echoing Nike energy and motion."
        "Tefal" = "Product-led design set showcasing kitchen and lifestyle aesthetics."
        "Legend-From-Another-Land" = "Conceptual artwork for the Legend from Another Land series."
        "Additional-Design-Collection" = "A curated set of miscellaneous design explorations."
        "Hisan-Real-Estate" = "Real estate branding and marketing collateral for Hisan."
        "Receipt-Voucher" = "Print-ready voucher layout with clear hierarchy and readability."
        "Qumam-Al-Ajyal-Library" = "Educational library branding and promotional graphics."
        "Apple-Store-Showcase" = "Retail-inspired visual concept exploring layout, lighting, and brand atmosphere."
        "Fanta" = "Vibrant beverage campaign visuals with bold color and playful energy."
    }
    if ($d.ContainsKey($folder)) { return $d[$folder] }
    return "Professional graphic design work: $($title)."
}

$dirs = Get-ChildItem -LiteralPath $root -Directory | Where-Object { $exclude -notcontains $_.Name } | Sort-Object Name

$items = @()
foreach ($dir in $dirs) {
    $raw = Get-AllImages $dir.FullName
    if ($null -eq $raw) { continue }
    if ($raw -is [System.Array]) {
        $images = $raw
    } else {
        $images = @($raw)
    }

    $pdfsRaw = Get-AllPdfs $dir.FullName
    if ($pdfsRaw -is [System.Array]) {
        $pdfs = $pdfsRaw
    } else {
        $pdfs = @($pdfsRaw)
    }

    if ($images.Count -eq 0 -and $pdfs.Count -eq 0) { continue }

    $folderName = $dir.Name
    $title = Folder-ToTitle $folderName
    $desc = Get-Description $folderName $title

    if ($images.Count -eq 0) {
        $thumb = ""
        $images = @()
    } else {
        $thumb = $images[0]
    }

    $items += [ordered]@{
        folder = $folderName
        title  = $title
        image  = $thumb
        images = @($images)
        pdfs   = @($pdfs)
        description = $desc
        liveUrl = $null
        githubUrl = $null
    }
}

$jsDir = Join-Path $root "js"
if (-not (Test-Path $jsDir)) { New-Item -ItemType Directory -Path $jsDir | Out-Null }

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine("// AUTO-GENERATED by scripts/generate-projects.ps1. Re-run after adding folders or images.")
[void]$sb.AppendLine("window.PORTFOLIO_PROJECTS = ")
$json = $items | ConvertTo-Json -Depth 5 -Compress
[void]$sb.AppendLine($json + ";")

$out = Join-Path $jsDir "projects-data.js"
[System.IO.File]::WriteAllText($out, $sb.ToString(), [System.Text.UTF8Encoding]::new($false))
Write-Host "Wrote $out ($($items.Count) projects)."
