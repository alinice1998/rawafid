# Script to fetch Quran & Tafsir data using PowerShell's Invoke-WebRequest

$DataDir = "data"
$QuranComApi = "https://api.quran.com/api/v4"
$CdnApi = "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir"

# Create directories if they don't exist
$dirs = @(
    "$DataDir",
    "$DataDir/quran",
    "$DataDir/tafsir",
    "$DataDir/tafsir/ibn-kathir",
    "$DataDir/tafsir/jalalayn",
    "$DataDir/tafsir/sa-di",
    "$DataDir/tafsir/muyassar",
    "$DataDir/tafsir/baghawi",
    "$DataDir/tafsir/wasit"
)

foreach ($dir in $dirs) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
    }
}

Write-Host "Fetching chapters..."
try {
    $chaptersResponse = Invoke-RestMethod -Uri "$QuranComApi/chapters"
    $chaptersJson = $chaptersResponse.chapters | ConvertTo-Json -Depth 10
    Set-Content -Path "$DataDir/chapters.json" -Value $chaptersJson -Encoding UTF8
    Write-Host "Saved chapters.json successfully."
} catch {
    Write-Host "Failed to fetch chapters: $_"
    exit
}

# Define target chapters to fetch (start with Al-Fatihah, Al-Ikhlas, Al-Falaq, An-Nas for testing)
# To fetch all 114, change this to 1..114
$targetChapters = @(1, 112, 113, 114)

foreach ($chapterId in $targetChapters) {
    Write-Host "`n--- Processing Chapter $chapterId ---"
    
    # 1. Fetch Quran Text
    Write-Host "Fetching Quran verses for chapter $chapterId..."
    try {
        $quranResponse = Invoke-RestMethod -Uri "$QuranComApi/quran/verses/uthmani?chapter_number=$chapterId"
        $quranJson = $quranResponse.verses | ConvertTo-Json -Depth 10
        Set-Content -Path "$DataDir/quran/$chapterId.json" -Value $quranJson -Encoding UTF8
    } catch {
        Write-Host "Failed to fetch Quran for chapter ${chapterId}: $_"
    }

    # 2. Fetch CDN Tafsirs (ibn-kathir, jalalayn, sa-di)
    $cdnTafsirs = @{
        "ibn-kathir" = "ar-tafsir-ibn-kathir";
        "jalalayn" = "ar-tafseer-al-jalalayn";
        "sa-di" = "ar-tafsir-al-sa-di"
    }

    foreach ($key in $cdnTafsirs.Keys) {
        $cdnName = $cdnTafsirs[$key]
        Write-Host "Fetching Tafsir $key..."
        try {
            $tafsirResponse = Invoke-RestMethod -Uri "$CdnApi/$cdnName/$chapterId.json"
            
            # Format to our schema: verse_key, text
            $formattedData = @()
            $index = 1
            foreach ($item in $tafsirResponse) {
                $formattedData += @{
                    verse_key = "${chapterId}:$index"
                    text = $item.text
                }
                $index++
            }
            
            $tafsirJson = $formattedData | ConvertTo-Json -Depth 10
            Set-Content -Path "$DataDir/tafsir/$key/${chapterId}.json" -Value $tafsirJson -Encoding UTF8
        } catch {
            Write-Host "Failed to fetch Tafsir $key for chapter ${chapterId}: $_"
        }
    }
}

Write-Host "`nData fetching process complete."
