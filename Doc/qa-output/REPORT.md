# RemoteConnect functional retest

All 285 integration checks passed on Node 24.12 and MySQL 8.0.39. The production React build succeeded. The final Node test runner exited with status 0. The baseline had 47 passing checks out of 51. See baseline.json for the original failures and results.json for the latest run.

The Windows renderer also compiled against a placeholder origin and passed a separate jsdom smoke check. The suite verifies the desktop origin preflight. Electron, the installer, Playwright and live HTTPS were not exercised. See [the staging guide](../STAGING.md).

## Current release decision

Hold public release. Compiled web assets are 124.45 kB JS and 5.6 kB CSS compressed, compared with 106.5 and 5.21 kB before this phase. No runtime dependencies added. The Windows renderer built at 124 kB JS and 5.6 kB CSS. No native Android or iOS apps are planned in this phase.

Two transcript tests passed for speaker and keyword search, WebVTT cue timing and escaping. Three additional tests in calendar.test.mjs passed for timestamps across midnight, alarm and URL, and escaped and folded calendar text. The offline UI walkthrough contains 23 captured frames. These are captured React DOM states, not browser screenshots. The development seed and eight migrations ran against a disposable database. Existing deployments must run npm run migrate from backend against the intended database after taking a backup. Development Compose initialization scripts apply only to empty database volumes.

## New workflows tested

- Added checks for bcrypt password storage on a test account, access code generation and session selection, SHA-256 integrity, file search, clipboard URL formation and participant list rendering.

[Outcomes for the 17 outstanding requests](STATUS-17.md)

- The test suite used a local mail receiver and a disposable signed test identity. It checked confirmation, code consumption, password reset and login, gateway mapping and manual subscription request withdrawal. No external messages, provider logins or payments.
- An active support partner received a message and sending after session end was rejected. Webinars and breakout invitations were checked at API level. The browser harness simulated speech recognition, summary generation, camera blur constraints and media. It verified caption delivery, transcript download request, upload of a seven-byte recording, list rendering and playback source assignment. Real AV quality, background compositing, media isolation, model accuracy and actual playback remain outstanding.

- The library API checks cover shared folder listing and bytes, moving files, reader removal, public download, manual revocation, expiry simulated by changing the database timestamp, version replacement and restore, storage totals, bin and restore. The compiled UI showed history, generated a URL and opened the shared folder panel. Full browser use, real-time expiry, proxy validation and production storage are pending. File requests now have a separate 100 per 15 minute budget from meeting actions.

- Team chat uses three local accounts with organization membership set by the test fixture. Private conversations, groups and channels were created through HTTP. The UI opened a private thread, rendered a receipt, mention and attachment, and sent a message. API checks cover reaction changes, attachment bytes and removal, mention badges and visibility by membership. Simultaneous real-browser delivery, mobile layouts and provider services still require staging.

- Host admission, rejection, retry and simulated media timing in a waiting room.
- A concurrent draft survives a remote save until the author chooses to reload. Shared plain text has one saved revision at a time.
- Start a quiz, announce it to a second participant, record one vote, disable a second selection, close voting and reveal the correct answer. The current poll is replaced when the next one begins.

- Schedule a future meeting, reject invalid dates and duration, list upcoming meetings and request a calendar download. Calendar reminders depend on import into an external calendar.
- Raise and lower a hand, receive applause, filter chat, edit a saved message, reload as another participant, and verify the message is still present. History is opt-in. The latest 100 messages load. Storage retention and participant disclosure need product review before rollout.
- Export host attendance for both test participants. CSV rows are latest attendance per user, not a chronology of every reconnect.
- Save and favorite private computer names. The dashboard uses the user's recent 20 sessions. It is not a fleet-wide technician console.
- Verify file bytes, storage counting, text preview, folder placement and removal, moving to the bin, restoring and deleting permanently. The bin retains data and uses space until an authorized user purges it. Flat folders only. Preview is for text and JSON up to 256 KiB.
- Refresh through the API and test the organization panel, updating a seeded member's role and reading the audit entry. Organization membership enrollment and independent review remain outstanding.

- The upload helper ran with a fetch adapter and in-memory storage against the real API. An 8 MiB plus 17 byte file was interrupted after part one. A malformed retry was rejected, a duplicate was idempotent, and resumption sent only part two. The download matched byte for byte. Cancellation removed a pending upload. Actual file picker behavior, persistence across browser restarts, large batches and slow networks remain open.
- Walkthrough navigation and the embedded test count passed in jsdom.

## Fixes verified

- A protected meeting prompts for a password, retains login after an incorrect attempt and admits the user after a correct retry.
- Two users leave through the UI and both database rows change to left. Socket reconnection after a forced transport loss also passed. Rejoining clears the previous departure time.
- The host starts a simulated recording, the guest sees a notice, and stopping requests a download and updates the database. The test substitutes a seven-byte fixture for browser recording output. Playback and actual download behavior require real-browser verification.
- The database migration and development seed both ran twice without duplicating their records.

The compiled UI ran in jsdom with real HTTP and Socket.IO traffic. Redis was unavailable. The tests use simulated media tracks, peer connections, capture, downloads and canvas. See ../DEPLOYMENT.md for the remaining release gates. Docker Compose YAML was parsed only.

## Scope

The checks below include HTTP status checks and UI rendering checks. Session records do not verify remote control. Camera and microphone toggles were tested on simulated tracks. Whiteboard coverage is limited to canvas presence. Actual media transfer, screen sharing, recording files, remote desktop operation, Electron packaging, MFA, real-browser upload resumption, Redis, Docker, TURN and production deployment remain unverified.

## Rerunning locally

From the project root on Windows with the project dependencies installed, use a new empty qa-output/db directory location and free ports 3000, 3001, 33877 and 33999. This runner expects an isolated local test environment. It starts and shuts down a disposable MySQL server. It returns a nonzero status on failed checks.

    Push-Location frontend
    $env:BUILD_PATH='../qa-output/build'
    npm.cmd run build
    Pop-Location
    & 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe' --no-defaults --initialize-insecure --console "--datadir=$PWD/qa-output/db"
    $env:UI_TOUR = "1"
    node qa-output/dom.cjs
    node --test qa-output/calendar.test.mjs
    node qa-output/make-tour.cjs
    node qa-output/tour-smoke.cjs
    node qa-output/renderer-smoke.cjs  # requires a desktop renderer build

## Assertions

[Filterable master report](Master-checklist.html) and [CSV](Master-checklist.csv)

- PASS - migration
- PASS - migration applied once
- PASS - seed idempotent
- PASS - health
- PASS - desktop origin accepted for login
- PASS - POST auth/register
- PASS - POST auth/register
- PASS - POST auth/register
- PASS - POST auth/register
- PASS - registered password stored as valid bcrypt hash
- PASS - POST auth/login
- PASS - POST auth/refresh
- PASS - refresh returned access and refresh tokens
- PASS - POST account/verify/request
- PASS - POST account/verify/confirm
- PASS - GET account/status
- PASS - mail verification saved
- PASS - POST account/verify/confirm
- PASS - POST organization/plan
- PASS - GET organization
- PASS - plan request pending
- PASS - POST organization/plan
- PASS - GET organization
- PASS - plan request withdrawn
- PASS - GET organization
- PASS - organization lists member
- PASS - PATCH organization/members/58b1e77d-a362-4364-8b9f-57f934253dff
- PASS - GET organization
- PASS - role update and audit
- PASS - PATCH organization/members/58b1e77d-a362-4364-8b9f-57f934253dff
- PASS - POST sessions/book
- PASS - POST sessions/book
- PASS - PATCH sessions/book/f32800b4-9194-4634-85da-8c47ce136477
- PASS - GET sessions/book
- PASS - favorite saved
- PASS - DELETE sessions/book/f32800b4-9194-4634-85da-8c47ce136477
- PASS - GET sessions/book
- PASS - computer removed
- PASS - POST files/upload
- PASS - POST auth/register
- PASS - POST conversations
- PASS - POST conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - POST conversations
- PASS - POST conversations
- PASS - POST conversations/0aba97b0-547b-4d47-bab2-cfdf2a71e575
- PASS - GET conversations
- PASS - channel visible and private chat excluded
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - GET conversations/0aba97b0-547b-4d47-bab2-cfdf2a71e575
- PASS - group message visible to third member
- PASS - POST conversations/738edd25-a7db-423d-bbc7-0fd3b7113d5c
- PASS - GET conversations/738edd25-a7db-423d-bbc7-0fd3b7113d5c
- PASS - channel message visible to colleague
- PASS - GET conversations
- PASS - mention badge before opening
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba/1/file
- PASS - recipient attachment bytes
- PASS - POST conversations/4b670440-e4b2-4998-8070-975017265fba/1/read
- PASS - GET conversations
- PASS - read clears mention
- PASS - POST conversations/4b670440-e4b2-4998-8070-975017265fba/1/react
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - reaction like
- PASS - POST conversations/4b670440-e4b2-4998-8070-975017265fba/1/react
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - reaction heart
- PASS - POST conversations/4b670440-e4b2-4998-8070-975017265fba/1/react
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - reaction removed
- PASS - POST conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba
- PASS - sender sees numeric receipt
- PASS - sender sees reply
- PASS - POST files/folders
- PASS - PATCH files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/folder
- PASS - GET files?folder=c066c12d-7c0a-479b-bb2e-1b16ecb28edf
- PASS - folder contains uploaded file
- PASS - GET files
- PASS - uploaded file listed
- PASS - storage byte count
- PASS - GET files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/download
- PASS - download contents
- PASS - download integrity matches original and upload checksum
- PASS - POST files/library/folders/c066c12d-7c0a-479b-bb2e-1b16ecb28edf/readers
- PASS - GET files/library/folders/c066c12d-7c0a-479b-bb2e-1b16ecb28edf/readers
- PASS - owner sees reader
- PASS - GET files/library/shared
- PASS - recipient sees shared folder
- PASS - GET files/library/shared/c066c12d-7c0a-479b-bb2e-1b16ecb28edf
- PASS - recipient sees current file
- PASS - GET files/library/shared/c066c12d-7c0a-479b-bb2e-1b16ecb28edf/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - shared bytes match
- PASS - PATCH files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/folder
- PASS - GET files/library/shared/c066c12d-7c0a-479b-bb2e-1b16ecb28edf/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - PATCH files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/folder
- PASS - DELETE files/library/folders/c066c12d-7c0a-479b-bb2e-1b16ecb28edf/readers/58b1e77d-a362-4364-8b9f-57f934253dff
- PASS - GET files/library/shared/c066c12d-7c0a-479b-bb2e-1b16ecb28edf
- PASS - GET files/library/shared/c066c12d-7c0a-479b-bb2e-1b16ecb28edf/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - POST files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/links
- PASS - public link downloads exact bytes
- PASS - DELETE files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/links/f0d1c50b-d689-499e-bb9f-32114c249dde
- PASS - revoked public link unavailable
- PASS - POST files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/links
- PASS - expired public link unavailable
- PASS - POST files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/links
- PASS - POST files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/versions
- PASS - replacement revokes public links
- PASS - GET files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/download
- PASS - replacement bytes
- PASS - GET files
- PASS - usage includes older version
- PASS - GET files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - one archived version
- PASS - POST files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/versions/1
- PASS - GET files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/download
- PASS - version restore byte equality
- PASS - GET files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - replacement retained after restore
- PASS - POST files/library/manage/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/links
- PASS - POST sessions
- PASS - session generates a six-character code
- PASS - GET sessions
- PASS - GET sessions/ab7b35e7-3c95-4519-9597-d6fa7b005f42
- PASS - POST sessions/join
- PASS - access code joins intended session
- PASS - POST sessions/ab7b35e7-3c95-4519-9597-d6fa7b005f42/messages
- PASS - support partner receives message
- PASS - POST sessions/ab7b35e7-3c95-4519-9597-d6fa7b005f42/end
- PASS - POST sessions/ab7b35e7-3c95-4519-9597-d6fa7b005f42/messages
- PASS - POST meetings
- PASS - POST meetings
- PASS - GET meetings
- PASS - POST meetings
- PASS - POST meetings
- PASS - POST meetings
- PASS - GET meetings?upcoming=true
- PASS - upcoming date round trip
- PASS - POST meetings/join
- PASS - GET meetings/1fe073ef-ef02-47e9-b159-9296d90d416a
- PASS - socket admitted
- PASS - socket rejoined after transport loss
- PASS - explicit socket leave persisted
- PASS - POST meetings/join
- PASS - rejoin clears departure
- PASS - POST meetings/1fe073ef-ef02-47e9-b159-9296d90d416a/recording
- PASS - POST meetings/1fe073ef-ef02-47e9-b159-9296d90d416a/recording
- PASS - POST files/upload
- PASS - GET meetings/library/recordings
- PASS - host library includes uploaded recording
- PASS - DELETE files/b24285e0-0869-430d-a67d-26e8a52c247e
- PASS - GET meetings/library/recordings
- PASS - binned recording leaves library
- PASS - DELETE files/b24285e0-0869-430d-a67d-26e8a52c247e?permanent=true
- PASS - POST meetings
- PASS - POST meetings/join
- PASS - webinar guest settings
- PASS - POST meetings/join
- PASS - POST meetings/1fe073ef-ef02-47e9-b159-9296d90d416a/breakouts
- PASS - GET meetings/1fe073ef-ef02-47e9-b159-9296d90d416a/breakouts
- PASS - breakout invitation listed
- PASS - POST meetings/join
- PASS - breakout has main room return code
- PASS - POST meetings/1309726d-bdcc-48e9-94f6-a35ba21e1cae/end
- PASS - POST meetings/49ca7d2c-ea26-4fba-b770-070cff25369b/end
- PASS - signed out redirects
- PASS - registration form
- PASS - DOM login
- PASS - organization panel renders
- PASS - conversation list renders
- PASS - private history renders
- PASS - sender read receipt visible
- PASS - mention and attachment visible
- PASS - team chat send through UI
- PASS - UI /files
- PASS - folder picker shows saved folder
- PASS - file search hides nonmatches
- PASS - case insensitive file search finds match
- PASS - version history UI
- PASS - generated download URL shown
- PASS - shared folders UI
- PASS - preview shows text
- PASS - UI /remote/new
- PASS - support dashboard visible
- PASS - save computer via UI
- PASS - favorite via UI
- PASS - UI /meeting/new
- PASS - missing start time explained
- PASS - scheduled through UI
- PASS - invite URL uses same meeting code
- PASS - calendar download requested
- PASS - meeting opens
- PASS - guest login
- PASS - waiting room before media capture
- PASS - host sees pending guest
- PASS - decline ends request without capture
- PASS - guest can request again
- PASS - guest joined
- PASS - guest sees two participants including host
- PASS - admitted user requests media once
- PASS - concurrent draft preserved
- PASS - guest can reload saved notes
- PASS - quiz announced
- PASS - answer hidden before close
- PASS - guest vote confirmed
- PASS - second vote disabled
- PASS - quiz result delivered
- PASS - guest sees raised hand
- PASS - guest sees lowered hand
- PASS - guest receives applause
- PASS - mute disables audio
- PASS - unmute restores audio
- PASS - device blur requested
- PASS - device blur disabled
- PASS - camera toggle off
- PASS - camera toggle on
- PASS - chat panel
- PASS - chat message echoed
- PASS - guest received message
- PASS - chat search filters
- PASS - guest receives message edit
- PASS - history after reload
- PASS - guest receives simulated caption
- PASS - transcript export requested
- PASS - simulated summary rendered
- PASS - caption capture stopped
- PASS - record button creates recording entry
- PASS - guest sees recording notice
- PASS - recording saved to server through UI
- PASS - recording download requested
- PASS - recording finalized
- PASS - whiteboard canvas
- PASS - leave returns dashboard
- PASS - playback library entry renders
- PASS - playback control loads fixture
- PASS - leave updates database
- PASS - protected room prompts for password
- PASS - meeting password prompt preserves login
- PASS - incorrect password allows retry
- PASS - protected meeting opens after retry
- PASS - dashboard after protected meeting
- PASS - GET meetings/library/recordings
- PASS - DELETE files/3c1efa8b-861c-4710-979c-fff144592b88
- PASS - DELETE files/3c1efa8b-861c-4710-979c-fff144592b88?permanent=true
- PASS - notes and single vote persisted
- PASS - GET meetings/09259473-85b8-493a-9b7a-4f58f7b49050/attendance
- PASS - CSV contains two departures
- PASS - DELETE files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - GET files
- PASS - deleted file absent
- PASS - GET conversations/4b670440-e4b2-4998-8070-975017265fba/1/file
- PASS - trashed link unavailable
- PASS - GET files?bin=true
- PASS - recycle bin contains deleted file
- PASS - POST files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/restore
- PASS - restoring file keeps old link revoked
- PASS - GET files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f/download
- PASS - restored bytes match
- PASS - DELETE files/folders/c066c12d-7c0a-479b-bb2e-1b16ecb28edf
- PASS - GET files
- PASS - removing folder preserves file
- PASS - DELETE files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f
- PASS - DELETE files/4b3e2a72-c7d7-4fb6-8b19-e08d6ba2b85f?permanent=true
- PASS - GET files
- PASS - permanent deletion frees space
- PASS - POST files/upload/start
- PASS - interruption retains resume key
- PASS - wrong chunk length rejected
- PASS - duplicate chunk accepted once
- PASS - GET files/upload/a1fbea75-1654-47ea-be3d-337cc72588f4/progress
- PASS - resume sends only remaining part
- PASS - resumed download byte equality
- PASS - DELETE files/83e2289c-a7ef-4e41-b919-1eed0d5dbde7
- PASS - DELETE files/83e2289c-a7ef-4e41-b919-1eed0d5dbde7?permanent=true
- PASS - POST files/upload/start
- PASS - DELETE files/upload/8b0871d6-5b80-4cd0-a221-68616cb306ae
- PASS - GET files/upload/8b0871d6-5b80-4cd0-a221-68616cb306ae/progress
- PASS - POST meetings/09259473-85b8-493a-9b7a-4f58f7b49050/end
- PASS - meeting persisted ended
- PASS - POST account/reset/request
- PASS - POST account/reset/confirm
- PASS - POST account/reset/confirm
- PASS - POST auth/login
- PASS - reset login succeeds
- PASS - test gateway signs in assigned member
- PASS - POST auth/logout
