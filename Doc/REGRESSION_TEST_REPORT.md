# Phase 2 regression evidence

**321 final checks passed, 0 failed.** This is a sum of test cases and integration assertions, not distinct features. Count each suite once at its final revision. Earlier diagnostic failures are recorded below.

| Suite | Passed | Failed | Scope |
| --- | ---: | ---: | --- |
| Original toolbar | 6 | 0 | Four triggers, High callback, Disconnect callback |
| New controls | 7 | 0 | Unsupported disclosures, Escape, quality selection, focus, loss of connection, fullscreen refusal |
| Budget and permissions | 5 | 0 | One real loopback middleware budget case and four positive permission cases |
| Calendar | 3 | 0 | Conversion, alarm and export |
| Transcript | 2 | 0 | Search and cue output |
| Windows renderer | 1 | 0 | Existing renderer assets and login smoke only |
| Isolated integration | 297 | 0 | Existing 295 assertions plus two concurrent dashboard rounds |

Before changes, the unchanged toolbar suite failed four of six cases. A new control test initially asserted immediately after render before a React effect settled. Wrapping render and focus updates in React.act preserved the assertion and eliminated test-environment warnings on rerun. No prior suite was removed or weakened. The first audit's quota failure remains in the original report.

## Local conditions and results

Windows, Node 24.12.0, MySQL 8.0.39 in a fresh data directory, Node test runner, Jest, React DOM and jsdom. A new optimized browser build compiled successfully. The Express and Socket.IO server ran with test environment variables on loopback using the actual new limiter module. No extended quota, external production traffic or real media. The local harness exercised synthetic sign-in, email fixtures, roles, sharing, chat, meeting tools, support-session creation, join and end, meeting transport interruption and rejoin, storage, recording library, resumed upload, restored bytes, password recovery and logout. See qa-phase2/checks.json. Simulated devices, captions, playback and summary responses do not verify real integrations.

| Measurement | Observed |
| --- | --- |
| Route declarations matched | 65 of 70, including non-success responses |
| Finished responses | 344 including preflights |
| Sessions, meetings and organization combined | 122, zero 429s |
| Whole integration run | Zero 429s and zero 5xx responses |
| Median / p95 / maximum | 12.19 / 273.35 / 1076.32 ms |
| Process sample span from observer startup to last finish | 104.97 seconds |
| Cumulative API process CPU | 15.219 seconds |
| First / peak / last sampled RSS | 117.6 / 121.6 / 87.1 MiB |
| Two users, three simultaneous dashboard reads each | 62 ms and 72 ms for two complete rounds |
| Three concurrent empty file reads | 89 ms |

HTTP times are server request-to-finish, nearest ranks, with synchronous observation overhead. Measurements in qa-phase2/metrics.ndjson, burst.json and dashboard.ndjson. The separate fixture in budget.test.cjs sent exactly 102 sequential localhost reads. Request 101 returned 429 and a positive Retry-After matching the response body. A second fixture identity retained its own allowance. No full-window expiry wait or automatic retry claim. The synthetic dashboard rounds check response status and list shapes.

Unmeasured areas include desktop session concurrency, host cleanup, browser layout, database pool return, socket leak counts, sustained memory growth, large production-scale payloads, long-running calls and multi-instance rate accounting. Chunk interruption tests use fixture bytes. No benchmark threshold was supplied. Warnings included Node DEP0176 for fs.F_OK, stale Browserslist data and MySQL MY-010068 for the disposable local CA. No dependency update was applied.

## Commands

Run each block from the repository root in a fresh PowerShell session. Use a disposable copy without previous generated db, build, compiled, metrics.ndjson, dashboard.ndjson, burst.json or checks.json outputs. Keep the original archived evidence. The harness needs local dependencies and free loopback ports 3000, 3001, 33877 and 33999.

~~~powershell
node qa-audit/toolbar.cjs
node --test qa-phase2/controls.test.cjs
node --test qa-phase2/budget.test.cjs
node --test qa-output/calendar.test.mjs; if($LASTEXITCODE){exit 1}; node qa-output/renderer-smoke.cjs; if($LASTEXITCODE){exit 1}; Set-Location frontend; $env:CI='true'; npm.cmd test -- --watchAll=false --runInBand
~~~

~~~powershell
Set-Location frontend; $env:BUILD_PATH='../qa-phase2/compiled'; $env:GENERATE_SOURCEMAP='false'; npm.cmd run build *> ../qa-phase2/build.log; exit $LASTEXITCODE
~~~

~~~powershell
if(Test-Path qa-phase2/db){throw 'db exists'}
& 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe' --no-defaults --initialize-insecure --console "--datadir=$PWD/qa-phase2/db" *> $null; exit $LASTEXITCODE
~~~

~~~powershell
Remove-Item Env:QA_EXTENDED -ErrorAction SilentlyContinue; node qa-phase2/run-local.cjs *> qa-phase2/run.log; exit $LASTEXITCODE
~~~

After the test process exits, export the normalized assertion record. Keep raw logs local and dispose of the test database and generated copies after verification.

~~~powershell
node -e "const fs=require('fs');let r=require('./qa-phase2/results.json');fs.writeFileSync('qa-phase2/checks.json',JSON.stringify(r.map(({name,ok})=>({name:/^(GET|POST|PUT|PATCH|DELETE) /.test(name)?name.split(' ')[0]+' API check':name,ok})),null,2))"
~~~

See QA_PHASE2_REMEDIATION_REPORT.md for source changes and the other phase reports for security and hardware exclusions.
