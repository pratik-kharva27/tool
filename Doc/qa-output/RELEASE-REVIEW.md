# Release decision | 17 December 2026

**Hold production release.** Use synthetic data for internal demonstrations only. The local tests cover collaboration, file management and parts of meeting administration. Evidence for reliable remote control, live meetings, production integrations and desktop distribution is incomplete.

[27 reference entries with vendor sources](COMPARISON.md) | [Feature audit](FEATURE-AUDIT.md) | [Test log summary](REPORT.md) | [UI walkthrough](UI-walkthrough.html)

## Results of this run

|Test|Result|Boundary|
|---|---|---|
|Integration|285 passed, zero failed|Compiled UI in jsdom with local HTTP, Socket.IO and disposable MySQL. Includes individual assertions on the same workflows|
|Migrations|Eight applied, repeat run checked|Fresh database only|
|Transcript|Two passed|Search and WebVTT export functions|
|Calendar|Three passed|Time conversion, reminders and escaping. No two-way sync|
|Web build|Passed|124.45 kB main JavaScript and 5.6 kB CSS compressed. No CPU, memory or load benchmark|
|Windows renderer|Built and smoke test passed|Placeholder HTTPS origin, assets, login and routing. No installer execution|
|UI walkthrough|23 frames and assertion count passed|DOM snapshots, no pixel or browser layout test|
|Deployment|Both Compose files parsed|Docker and Nginx unavailable. No running stack or public HTTPS endpoint validated|

## Additional findings outside the automated suite

1. [Remote toolbar](../frontend/src/components/Remote/Toolbar.jsx) has empty handlers for Monitors, Clipboard and Files. The meeting demonstration is view-only. Test two real computers and a phone before claiming remote desktop support.
2. [Role definitions](../backend/src/middleware/rbac.js) evaluated locally give a member meeting:create and meeting:record but deny meeting:manage and file:delete. Managers and organization admins have all four. The [breakout UI](../frontend/src/components/Meeting/Breakouts.jsx) offers the host Close, while the [end route](../backend/src/routes/meeting.routes.js) requires meeting:manage. The [library](../frontend/src/components/Meeting/RecordingLibrary.jsx) offers Move to bin, while [file deletion](../backend/src/routes/file.routes.js) requires file:delete. These findings combine direct permission checks and code review. Reproduce as a regular member in a browser and align UI with intended permissions. Preserve owner checks.
3. Simulated recognition, summary, media and a seven-byte test recording cannot establish real quality, playback, latency, meeting capacity or isolation between rooms. Email and identity tests used local fixtures. Subscription requests have no automated fulfillment.
4. No live deployment URL was supplied. No TLS certificate pair was present in the local Compose mount. No Playwright staging run, real TURN connectivity, backup recovery, sustained load test, signed desktop installation or independent security review was demonstrated.

## Acceptance order

- Resolve the visible workflow gaps. Add regression checks for regular members and administrators.
- Run [staging checks](../STAGING.md) over HTTPS with real accounts, devices on different networks and relay connectivity. Include browser and mobile layouts, recovery after a network interruption, actual recordings and end-to-end audio.
- Verify upgrade and rollback from a populated database, restore uploaded files, test provider sandboxes, installer lifecycle and load at intended concurrency. Complete independent review before accepting customer data.
- Repeat this release decision using recorded evidence. The 115 checklist rows include overlapping capabilities. The passed assertion count is not a feature completion percentage.
