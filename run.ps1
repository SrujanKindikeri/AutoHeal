# MovieFlow - All-In-One Application Runner
$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir
python (Join-Path $ScriptDir "run.py") @args
