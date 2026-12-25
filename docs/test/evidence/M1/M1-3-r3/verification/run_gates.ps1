# T-007 / M1-3-r3 前端与后端质量门控可复跑脚本（Windows PowerShell 7）
# 说明：本机 D:\.nodejs\pnpm.exe 独立二进制固定使用同目录 Node v22.14.0 运行并注入子进程 PATH，
# 缺少 zlib.createZstdDecompress 会导致 undici@8.14.1 解压拦截器加载失败。
# 因此门控统一用 Node 24（D:\nvm\v24.22.3\node.exe）驱动 corepack pnpm@12.23.0，使 pnpm run 子进程也运行在 Node 24 下。
$ErrorActionPreference = 'Continue'
$env:COREPACK_ENABLE_DOWNLOAD_PROMPT = '0'
$env:PATH = 'D:\nvm\v24.22.3;' + $env:PATH

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$evDir = Split-Path -Parent $scriptDir
$repoRoot = (Resolve-Path (Join-Path $scriptDir '..\..\..\..\..\..')).Path
$gatesDir = Join-Path $evDir 'gates'
New-Item -ItemType Directory -Path $gatesDir -Force | Out-Null

$node24 = 'D:\nvm\v24.22.3\node.exe'
$corepackJs = 'D:\nvm\v24.22.3\node_modules\corepack\dist\corepack.js'

$results = [ordered]@{
  startedAt = (Get-Date).ToString('o')
  node24 = (& $node24 -v).Trim()
  gates = [ordered]@{}
}

function Invoke-Gate($id, $displayCommand, $cwd, [scriptblock]$block) {
  $global:LASTEXITCODE = 0
  $logPath = Join-Path $gatesDir "$id.log"
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $out = ''
  Push-Location $cwd
  try {
    $out = & $block 2>&1 | Out-String
    $code = $LASTEXITCODE
  } finally {
    Pop-Location
  }
  $sw.Stop()
  $out | Set-Content -Path $logPath -Encoding utf8
  $results.gates[$id] = [ordered]@{
    command = $displayCommand
    cwd = $cwd
    exitCode = $code
    durationMs = [int]$sw.ElapsedMilliseconds
    logFile = "gates/$id.log"
    lastLines = (($out -split "`n" | Where-Object { $_.Trim() -ne '' } | Select-Object -Last 6) -join "`n").Trim()
  }
  Write-Host "[$id] exit=$code ms=$($sw.ElapsedMilliseconds)"
}

$webDir = Join-Path $repoRoot 'web'
$serverDir = Join-Path $repoRoot 'server'

Invoke-Gate 'pnpm-via-node24-exec-node' 'corepack pnpm --dir web exec node -e <version/zstd probe>' $repoRoot {
  & $node24 $corepackJs pnpm --dir web exec node -e "console.log(process.version + ' ' + process.execPath + ' zstd=' + typeof require('zlib').createZstdDecompress)"
}
Invoke-Gate 'install-frozen' 'corepack pnpm --dir web install --frozen-lockfile' $repoRoot {
  & $node24 $corepackJs pnpm --dir web install --frozen-lockfile
}
Invoke-Gate 'pnpm-audit' 'corepack pnpm --dir web audit --registry=https://registry.npmjs.org' $repoRoot {
  & $node24 $corepackJs pnpm --dir web audit --registry=https://registry.npmjs.org
}
Invoke-Gate 'typecheck' 'pnpm --dir web typecheck (tsc --noEmit -p tsconfig.json)' $repoRoot {
  & $node24 $corepackJs pnpm --dir web typecheck
}
Invoke-Gate 'eslint' 'pnpm --dir web lint (eslint .)' $repoRoot {
  & $node24 $corepackJs pnpm --dir web lint
}
Invoke-Gate 'vitest' 'pnpm --dir web test (vitest run)' $repoRoot {
  & $node24 $corepackJs pnpm --dir web test
}
Invoke-Gate 'build' 'pnpm --dir web build (tsc --noEmit -p tsconfig.json && vite build)' $repoRoot {
  & $node24 $corepackJs pnpm --dir web build
}
Invoke-Gate 'vite-build-only' 'node24 node_modules/vite/bin/vite.js build' $webDir {
  & $node24 (Join-Path $webDir 'node_modules\vite\bin\vite.js') build
}
Invoke-Gate 'backend-pytest' 'uv run --locked pytest' $serverDir {
  uv run --locked pytest
}
Invoke-Gate 'backend-ruff' 'uv run --locked ruff check .' $serverDir {
  uv run --locked ruff check .
}
Invoke-Gate 'backend-mypy' 'uv run --locked mypy app' $serverDir {
  uv run --locked mypy app
}

$results.finishedAt = (Get-Date).ToString('o')
$results.allExitZero = ($results.gates.Values | Where-Object { $_.exitCode -ne 0 }).Count -eq 0
$results | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $evDir 'gate-results.json') -Encoding utf8
Write-Host "ALL_EXIT_ZERO=$($results.allExitZero)"
