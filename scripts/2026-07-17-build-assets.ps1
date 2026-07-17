$ErrorActionPreference = 'Stop'

$python = 'C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
$source = 'src\assets\2026-07-17-family-characters.png'
$output = 'src\assets\2026-07-17-family-characters.webp'
$htmlOutput = 'src\2026-07-17-CharacterAsset.html'

if (-not (Test-Path -LiteralPath $python)) {
  $python = (Get-Command python -ErrorAction Stop).Source
}

& $python 'scripts\2026-07-17-convert-character.py' $source $output $htmlOutput
if ($LASTEXITCODE -ne 0) { throw '캐릭터 WebP 변환 실패' }
