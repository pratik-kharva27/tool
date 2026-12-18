# RemoteConnect local QA and security coverage report

17 December 2026 | Windows | Local fixtures only

## Executive Summary

**Hold release.** Four toolbar clicks produced no action. A multi-user workflow sharing one client address stopped when the API enforced its request budget. The second run used a different test quota. Neither run demonstrates a working physical remote desktop. Security testing was outside the work performed.

Counts use product checklist rows, including overlapping requirements and release gates. A pass means at least one named local behavior worked, sometimes with simulated inputs. It does not certify the whole feature. A failure takes precedence across attempts. Tests count individual assertions, including repeated execution in both integration runs, six toolbar checks, five unit cases and one renderer smoke. HTTP requests are separate observations.

| Metric | Result |
|---|---|
| Total features discovered | 115 |
| Features tested | 88 |
| Features passed | 83 |
| Features failed | 5 |
| Total tests executed | 553 |
| Tests passed | 548 |
| Tests failed | 5 |
| Critical vulnerabilities | Unassessed |
| High vulnerabilities | Unassessed |
| Medium vulnerabilities | Unassessed |
| Low vulnerabilities | Unassessed |
| Performance issues | One quota interruption, no latency target evaluated |
| Untested areas | 27 rows without credited tests, plus partial coverage within tested rows |


## Project Architecture Overview

The React application starts in frontend/src/index.js and App.jsx. Express in backend/src/server.js serves the API and attaches Socket.IO. Routes coordinate MySQL persistence, upload storage and meeting state. Eight SQL migrations form the local fixture schema. Redis is optional in this setup. WebRTC handles peer media, with signaling.service.js handling room events. The file transfer and encryption services are separate modules. Desktop entry points include desktop/src/main.js and desktop/windows/main.cjs. Deployment inputs include docker-compose.yml, compose.production.yml, infrastructure, DEPLOYMENT.md and STAGING.md.

The audit covered selected source paths, the existing compiled UI and the first-party checklist. This is not a line-by-line review. External integrations include mail, identity provider sign-in, media traversal and summary generation. No live providers, scheduled worker execution or distributed services were validated.

## Technology Stack

Node 24.12.0, npm 11.6.2, Python 3.13.5, MySQL 8.0.39. Direct dependencies below use lockfile versions where present and package ranges otherwise.

**frontend**  
react 18.3.1, react-dom 18.3.1, react-router-dom 6.30.3, react-scripts 5.0.1, socket.io-client 4.8.3, simple-peer 9.11.1, zustand 4.5.7, axios 1.14.0, lucide-react 0.294.0, @headlessui/react 1.7.19, tailwindcss 3.4.19, autoprefixer 10.4.27, postcss 8.5.9

**backend**  
express 4.22.1, socket.io 4.8.3, mysql2 3.20.0, redis 4.7.1, jsonwebtoken 9.0.3, bcrypt 5.1.1, helmet 7.2.0, cors 2.8.6, dotenv 16.6.1, multer 1.4.5-lts.2, uuid 9.0.1, express-rate-limit 7.5.1, mediasoup 3.19.19, speakeasy 2.0.0, qrcode 1.5.4, morgan 1.10.1, compression 1.8.1, validator 13.15.35, nodemon 3.1.14, jest 29.7.0

**desktop**  
electron-updater ^6.1.0, electron-store ^8.1.0, node-global-key-listener ^0.3.0, screenshot-desktop ^1.15.0, robotjs ^0.6.0, socket.io-client ^4.7.0, simple-peer ^9.11.1, uuid ^9.0.0, cross-env ^7.0.3, electron ^28.0.0, electron-builder ^24.9.0

**desktop/windows**  
electron ^41.0.0, electron-builder ^26.0.0

Direct environment references in source, names only. Dynamic lookups may be absent.

CHUNK_SIZE, CORS_ORIGIN, DB_HOST, DB_NAME, DB_PASSWORD, DB_POOL_SIZE, DB_PORT, DB_USER, ENABLE_DESKTOP, ENCRYPTION_ALGORITHM, JWT_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN, JWT_REFRESH_SECRET, JWT_SECRET, MAIL_RELAY_KEY, MAIL_RELAY_URL, MAX_FILE_SIZE, NODE_ENV, PORT, PUBLIC_ORIGIN, REACT_APP_API_URL, REACT_APP_DESKTOP, REACT_APP_WS_URL, REDIS_HOST, REDIS_PASSWORD, REDIS_PORT, STUN_SERVER_URL, TRUST_PROXY_HOPS, TURN_PASSWORD, TURN_SERVER_URL, TURN_USERNAME, UPLOAD_DIR

## Feature Inventory

The final column preserves prior project notes from qa-output/Master-checklist.csv for context only. Results in the third column refer to this audit. Native Android and iOS are excluded. Mobile web remains in scope. “Open” includes absent, untested and insufficiently evidenced workflows.

| ID | Feature | This audit | Prior project note |
|---|---|---|---|
| A01 | Remote connection interface | Local pass | Support page opened in compiled UI |
| A02 | Session access code | Local pass | Second account joined the correct session by generated code. No desktop control test. |
| A03 | Session creation API | Local pass | POST sessions |
| A04 | Session history | Open | List API and personal history view |
| A05 | Session termination API | Local pass | End endpoint |
| A06 | Live remote screen | Open | Canvas and signaling exist, no complete host stream demonstrated |
| A07 | Keyboard and mouse control | Open | Input events only, no confirmed host operation |
| A08 | Remote support chat | Local pass | Active partner received temporary message via Socket.IO. Post-end send rejected |
| A09 | Clipboard integration | Fail | Socket event exists, toolbar action empty |
| A10 | Multiple monitors | Fail | Capture components exist, monitor selector empty |
| A11 | Connection quality | Fail | Selector emits events, adaptive delivery incomplete |
| A12 | Remote computer audio | Open | Opt-in computer audio in an attended meeting replaces mic, no desktop session audio |
| A13 | Device address book | Local pass | Personal computer labels only, no pairing |
| A14 | Favourite computers | Local pass | Save and favorite tested |
| A15 | Technician dashboard | Local pass | Personal history only, no fleet view |
| A16 | Mobile-to-PC operation | Open | View-only meeting with admission. No input control or physical mobile verification |
| A17 | Unattended access | Open | No unattended control implemented |
| A18 | Verified low latency | Open | No device latency measurements |
| B01 | Create meeting | Local pass | Creation API and UI |
| B02 | Join meeting | Local pass | Host and guest |
| B03 | Meeting code | Local pass | Code used to join |
| B04 | Password protection | Local pass | Protected room prompt |
| B05 | Incorrect password retry | Local pass | Correct retry succeeds |
| B06 | Invite link | Local pass | Copied URL matched origin and meeting code using simulated clipboard. External opening untested. |
| B07 | Multiple participants | Local pass | Two accounts only |
| B08 | Participant list | Local pass | Guest saw both participants and the host name in the People panel. |
| B09 | Leave meeting | Local pass | Both departures persisted |
| B10 | End meeting API | Local pass | Ended state persisted |
| B11 | Automatic reconnection | Local pass | Signaling tested, media recovery outstanding |
| B12 | Audio calls | Open | Media simulated |
| B13 | Video calls | Open | Media simulated |
| B14 | Mute and unmute | Local pass | Simulated track only |
| B15 | Camera on and off | Local pass | Simulated track only |
| B16 | Screen sharing | Open | Display capture code, physical screen untested |
| B17 | Meeting recording | Local pass | Local tab capture excludes microphone, download simulated |
| B18 | Scheduling | Local pass | Upcoming meeting and validation |
| B19 | Whiteboard | Open | Canvas visible, shared drawing unverified |
| B20 | Waiting room | Local pass | Decline, retry, admit and simulated capture timing |
| B21 | Raise hand | Local pass | Raise and lower across two users |
| B22 | Emoji reactions | Local pass | Meeting applause delivered |
| B23 | Live captions | Local pass | Opt-in speech input and real socket delivery with simulated recognition. Real speech pending |
| B24 | Virtual background | Open | Green screen compositing only. Requires solid green backdrop |
| B25 | Background blur | Local pass | Optional native camera constraint, simulated enable and disable |
| B26 | Breakout rooms | Local pass | Invitation and entry tested. Media isolation pending. A member host lacks permission to close the room. |
| B27 | Polls and quizzes | Local pass | Shared voting flow tested with quiz |
| B28 | Webinar mode | Local pass | Audience settings and receive-only code. Presenter promotion and capacity pending |
| B29 | Calendar integration | Local pass | ICS export only |
| B30 | Meeting reminders | Open | ICS alarm only |
| B31 | AI meeting summary | Open | Browser Summarizer interface exercised with a simulated model. Output quality unverified |
| B32 | Meeting transcription | Local pass | Simulated speech exported as timestamped text. Search and WebVTT unit tests passed. Real accuracy untested. |
| B33 | Recording playback library | Fail | Fixture loaded into player. Real decoding and seeking pending. Member role lacks Move to bin permission. |
| B34 | Cloud recording | Local pass | Opt-in upload after recording to existing Files server. No independent cloud capture |
| B35 | Attendance report export | Local pass | CSV includes two departures |
| C01 | Real-time meeting chat | Local pass | Socket delivery |
| C02 | Send and receive | Local pass | Echo and guest receipt |
| C03 | Multi-user messaging | Local pass | Two people within meeting |
| C04 | Whiteboard drawing interface | Local pass | Canvas rendered only |
| C05 | Whiteboard synchronization | Open | Draw and clear events wired, rendering across clients untested |
| C06 | Persistent chat history | Local pass | Opt-in, latest 100 reload |
| C07 | Private messaging | Local pass | Private history and UI reply, third member excluded |
| C08 | Group chat outside meetings | Local pass | Named group with three members, third received message |
| C09 | Team channels | Local pass | Organization channel visible to colleague, message delivered |
| C10 | Message reactions | Local pass | Like, replace with heart, remove in team chat |
| C11 | Message editing | Local pass | Saved edit reached guest |
| C12 | Chat attachments | Local pass | Owned file attached, recipient bytes compared |
| C13 | Message search | Local pass | Current loaded messages only |
| C14 | Read receipts | Local pass | Open-thread position visible to sender |
| C15 | User mentions | Local pass | Recipient badge, rendered mention and read clearing |
| C16 | Collaborative document editing | Local pass | Shared plain text notes with revision conflicts, no simultaneous document editor |
| D01 | Upload files | Local pass | Multipart API |
| D02 | Download files | Local pass | Bytes retrieved |
| D03 | Delete files | Local pass | Soft and permanent |
| D04 | File list | Local pass | List contains upload |
| D05 | Download integrity verification | Local pass | SHA-256 of downloaded bytes matched the original and upload checksum. Resumed transfer also matched byte for byte. |
| D06 | File search | Local pass | UI hid nonmatching files and matched a filename regardless of case. Limited to loaded files. |
| D07 | Upload progress | Open | Progress callbacks, display unverified |
| D08 | Drag-and-drop upload | Local pass | Drop handler, native drag untested |
| D09 | Large-file chunking | Local pass | 8 MiB plus 17 bytes |
| D10 | Resume interrupted uploads | Local pass | Helper and API, in-memory storage, no browser restart |
| D11 | Direct PC-to-PC transfer | Fail | Progress service and empty Files toolbar action, no peer delivery |
| D12 | Folder management | Local pass | Flat private folders only |
| D13 | Shared folders | Local pass | Read-only organization sharing, move and revoke |
| D14 | File preview | Local pass | Text and JSON up to 256 KiB |
| D15 | File version history | Local pass | Same-name replacement and restore with byte comparison |
| D16 | Expiring sharing links | Local pass | Public download, simulated expiry, manual revocation and recycle checks |
| D17 | Recycle bin | Local pass | Restore and purge |
| D18 | Storage usage dashboard | Local pass | Count and bytes |
| E01 | Registration | Local pass | API and duplicate check |
| E02 | Login | Local pass | Two accounts |
| E03 | Logout | Local pass | API response |
| E04 | Password hashing | Local pass | A test registration stored a bcrypt hash matching the synthetic password. No independent assessment. |
| E05 | JWT authentication | Local pass | Authenticated API calls |
| E06 | Protected pages | Local pass | Signed-out redirect |
| E07 | Meeting passwords | Local pass | Also counted in B as requested |
| E08 | Role permission definitions | Open | RBAC middleware present, full matrix untested |
| E09 | MFA | Open | Backend setup and verification, incomplete enrollment UI |
| E10 | Token refresh | Local pass | API response only |
| E11 | Organization management | Local pass | Existing members only |
| E12 | Device management | Open | Database foundation only |
| E13 | Audit logs | Local pass | Recent sign-ins and role changes only |
| E14 | User administration dashboard | Open | Organization roster, incomplete lifecycle controls |
| E15 | Role management interface | Local pass | Viewer, member and manager changes with audit |
| E16 | Password recovery | Local pass | Local mail relay, single-use code and new login. External delivery pending |
| E17 | Email verification | Local pass | Test mailbox and confirmed status. No mandatory verification policy |
| E18 | Enterprise single sign-on | Local pass | Assigned account sign-in via simulated company gateway. Live provider setup and sign-out pending |
| E19 | Subscription management interface | Local pass | Manual plan and cancellation requests with withdrawal. No billing fulfillment |
| E20 | Independent production security assessment | Open | No independent report |
| F01 | Web application | Local pass | Compiled React app exercised in jsdom |
| F02 | Windows renderer | Local pass | Rebuilt for a placeholder origin. Desktop asset and sign-in smoke checks passed, installer untested. |
| F03 | Windows EXE installer | Open | Configuration only, no verified installation |
| F04 | macOS application | Open | Build targets only |
| F05 | Linux application | Open | Build targets only |
| F06 | Mobile browser compatibility | Open | No physical browser matrix |
| F07 | Self-hosted deployment | Open | Compose configuration only |
| F08 | Live production deployment | Open | No live deployment verified |


## Functional QA Results

The integrated suite used synthetic accounts, a local mailbox, database assertions and the compiled React client. Checks covered registration, recovery, organization changes, plan request and withdrawal, messages and file versions. UI cases included missing start time, retrying meeting entry, admission after decline, duplicate vote prevention, conflict handling for notes, persisted chat, recording controls and return navigation. Numbers below refer to one-based assertion positions in the first run.

* 1–34 cover setup, account and organization actions plus concurrent reads.
* 35–77 cover devices, contacts, conversations and receipts.
* 78–122 cover files, sharing, recovery and content comparisons.
* 123–168 cover session codes, chat, meeting signaling, storage and breakout metadata.
* 169–196 cover navigation, file drop, search, preview, favorites and scheduling.
* 197–245 cover two-user meeting UI and password retry. Assertion 246 interrupted the run.

Support dashboard coverage means rendering. Breakouts and webinar coverage means metadata only. Calendar coverage means generating a file. Document coverage means persisted notes and draft conflicts. Meeting recording, captions, blur and playback use test doubles. Cloud recording coverage means local server storage. Search coverage is scoped to the meeting chat. Subscription coverage ends at plan requests.

## Remote Connectivity Test Results

Local checks included session creation, joining by generated code, support message delivery and the end API. Meeting socket admission, transport loss and rejoin, explicit leave persistence and return were exercised. These checks concern signaling. No physical display frames, host input, computer sound, remote clipboard synchronization, monitor switching or peer file bytes were verified. No unattended workflow was evidenced. A successful callback does not establish a quality change on the wire.

Socket leave was tested independently of the unexercised HTTP leave route. No conclusions on DNS, certificates, timeout deadlines, unreachable hosts, malformed upstream replies, full connection cleanup, sustained concurrent desktops, reconnection across networks, latency or endpoint trust. These require a separate controlled environment.

## API Testing Results

Static method declarations and normalized request observations. Parameter patterns are grouped by route. A hit includes rejected requests and does not imply contract coverage. Dynamic registrations may be missed. Status counts include UI traffic. A and B denote default and extended test quota.

Run A matched 56 of 70 declarations. All responses included 200 x 122, 201 x 30, 202 x 3, 204 x 111, 400 x 4, 403 x 2, 404 x 7, 409 x 4, 429 x 8.

Run B matched 65 of 70 declarations. All responses included 200 x 156, 201 x 32, 202 x 4, 204 x 116, 400 x 5, 403 x 2, 404 x 11, 409 x 5.

| Method | Pattern | Source | A | B |
|---|---|---|---|---|
| GET | /api/shared/:code | backend/src/server.js#L77 | 200 x 1, 404 x 3 | 200 x 1, 404 x 5 |
| GET | /health | backend/src/server.js#L83 | 200 x 2 | 200 x 2 |
| GET | /api/account/status | backend/src/routes/account.routes.js#L10 | 200 x 1 | 200 x 1 |
| POST | /api/account/:purpose/:step | backend/src/routes/account.routes.js#L15 | 202 x 1, 204 x 1, 400 x 1 | 202 x 2, 204 x 2, 400 x 2 |
| POST | /api/auth/enterprise | backend/src/routes/auth.routes.js#L41 | No hit | 200 x 1 |
| POST | /api/auth/register | backend/src/routes/auth.routes.js#L68 | 201 x 3, 400 x 1, 409 x 1 | 201 x 3, 400 x 1, 409 x 1 |
| POST | /api/auth/login | backend/src/routes/auth.routes.js#L121 | 200 x 3 | 200 x 4 |
| POST | /api/auth/mfa/verify | backend/src/routes/auth.routes.js#L187 | No hit | No hit |
| POST | /api/auth/mfa/setup | backend/src/routes/auth.routes.js#L230 | No hit | No hit |
| POST | /api/auth/mfa/enable | backend/src/routes/auth.routes.js#L251 | No hit | No hit |
| POST | /api/auth/refresh | backend/src/routes/auth.routes.js#L280 | 200 x 1 | 200 x 1 |
| POST | /api/auth/logout | backend/src/routes/auth.routes.js#L313 | No hit | 200 x 1 |
| GET | /api/conversations | backend/src/routes/conversations.routes.js#L17 | 200 x 8 | 200 x 8 |
| POST | /api/conversations | backend/src/routes/conversations.routes.js#L32 | 201 x 3 | 201 x 3 |
| GET | /api/conversations/:room | backend/src/routes/conversations.routes.js#L71 | 200 x 9, 404 x 1 | 200 x 9, 404 x 1 |
| POST | /api/conversations/:room | backend/src/routes/conversations.routes.js#L79 | 201 x 5 | 201 x 5 |
| GET | /api/conversations/:room/:seq/file | backend/src/routes/conversations.routes.js#L93 | 200 x 1 | 200 x 1, 404 x 1 |
| POST | /api/conversations/:room/:seq/:action | backend/src/routes/conversations.routes.js#L100 | 204 x 6 | 204 x 6 |
| POST | /api/files/upload | backend/src/routes/file.routes.js#L68 | 201 x 4 | 201 x 4 |
| POST | /api/files/upload/start | backend/src/routes/file.routes.js#L105 | No hit | 201 x 2 |
| PUT | /api/files/upload/:uploadId/:index | backend/src/routes/file.routes.js#L123 | No hit | 200 x 3, 409 x 1 |
| DELETE | /api/files/upload/:uploadId | backend/src/routes/file.routes.js#L181 | No hit | 204 x 1 |
| GET | /api/files/:id/download | backend/src/routes/file.routes.js#L195 | 200 x 5 | 200 x 8 |
| GET | /api/files | backend/src/routes/file.routes.js#L246 | 200 x 8 | 200 x 13 |
| POST | /api/files/folders | backend/src/routes/file.routes.js#L279 | 201 x 1 | 201 x 1 |
| DELETE | /api/files/folders/:id | backend/src/routes/file.routes.js#L292 | No hit | 204 x 1 |
| PATCH | /api/files/:id/folder | backend/src/routes/file.routes.js#L299 | 204 x 3 | 204 x 3 |
| POST | /api/files/:id/restore | backend/src/routes/file.routes.js#L314 | No hit | 204 x 1 |
| DELETE | /api/files/:id | backend/src/routes/file.routes.js#L322 | 200 x 2 | 200 x 11 |
| GET | /api/files/upload/:uploadId/progress | backend/src/routes/file.routes.js#L353 | No hit | 200 x 1, 404 x 1 |
| GET | /api/files/library/shared | backend/src/routes/library.routes.js#L27 | 200 x 2 | 200 x 2 |
| GET | /api/files/library/shared/:folder | backend/src/routes/library.routes.js#L30 | 200 x 1, 404 x 1 | 200 x 1, 404 x 1 |
| GET | /api/files/library/shared/:folder/:file | backend/src/routes/library.routes.js#L36 | 200 x 1, 404 x 2 | 200 x 1, 404 x 2 |
| GET | /api/files/library/folders/:folder/readers | backend/src/routes/library.routes.js#L49 | 200 x 1 | 200 x 1 |
| POST | /api/files/library/folders/:folder/readers | backend/src/routes/library.routes.js#L52 | 204 x 1 | 204 x 1 |
| DELETE | /api/files/library/folders/:folder/readers/:reader | backend/src/routes/library.routes.js#L60 | 204 x 1 | 204 x 1 |
| GET | /api/files/library/manage/:file | backend/src/routes/library.routes.js#L70 | 200 x 4 | 200 x 4 |
| POST | /api/files/library/manage/:file/links | backend/src/routes/library.routes.js#L75 | 201 x 5 | 201 x 5 |
| DELETE | /api/files/library/manage/:file/links/:id | backend/src/routes/library.routes.js#L84 | 204 x 1 | 204 x 1 |
| POST | /api/files/library/manage/:file/versions | backend/src/routes/library.routes.js#L109 | 204 x 1 | 204 x 1 |
| POST | /api/files/library/manage/:file/versions/:version | backend/src/routes/library.routes.js#L120 | 204 x 1 | 204 x 1 |
| GET | /api/meetings/library/recordings | backend/src/routes/meeting.routes.js#L15 | 200 x 3, 429 x 1 | 200 x 4 |
| POST | /api/meetings | backend/src/routes/meeting.routes.js#L27 | 201 x 5, 400 x 2 | 201 x 5, 400 x 2 |
| GET | /api/meetings/:id/breakouts | backend/src/routes/meeting.routes.js#L98 | 200 x 4, 429 x 2 | 200 x 6 |
| POST | /api/meetings/:id/breakouts | backend/src/routes/meeting.routes.js#L109 | 201 x 1 | 201 x 1 |
| POST | /api/meetings/join | backend/src/routes/meeting.routes.js#L132 | 200 x 9, 202 x 2, 403 x 2, 409 x 1 | 200 x 9, 202 x 2, 403 x 2, 409 x 1 |
| POST | /api/meetings/:id/leave | backend/src/routes/meeting.routes.js#L234 | No hit | No hit |
| POST | /api/meetings/:id/end | backend/src/routes/meeting.routes.js#L248 | 200 x 2 | 200 x 3 |
| GET | /api/meetings/:id/attendance | backend/src/routes/meeting.routes.js#L293 | No hit | 200 x 1 |
| GET | /api/meetings/:id | backend/src/routes/meeting.routes.js#L313 | 200 x 1 | 200 x 1 |
| GET | /api/meetings | backend/src/routes/meeting.routes.js#L343 | 200 x 8, 429 x 2 | 200 x 10 |
| POST | /api/meetings/:id/recording | backend/src/routes/meeting.routes.js#L372 | 200 x 4 | 200 x 4 |
| GET | /api/meetings/:id/lobby | backend/src/routes/meeting-tools.routes.js#L15 | 200 x 6 | 200 x 6 |
| POST | /api/meetings/:id/lobby/:request | backend/src/routes/meeting-tools.routes.js#L23 | 204 x 2 | 204 x 2 |
| DELETE | /api/meetings/:id/lobby/:request | backend/src/routes/meeting-tools.routes.js#L39 | No hit | No hit |
| GET | /api/meetings/:id/tools | backend/src/routes/meeting-tools.routes.js#L67 | 200 x 11, 429 x 2 | 200 x 13 |
| POST | /api/meetings/:id/tools | backend/src/routes/meeting-tools.routes.js#L73 | 200 x 4 | 200 x 4 |
| GET | /api/organization | backend/src/routes/organization.routes.js#L13 | 200 x 5 | 200 x 5 |
| POST | /api/organization/plan | backend/src/routes/organization.routes.js#L28 | 204 x 2 | 204 x 2 |
| PATCH | /api/organization/members/:id | backend/src/routes/organization.routes.js#L39 | 204 x 2 | 204 x 2 |
| POST | /api/sessions/:id/messages | backend/src/routes/session.routes.js#L16 | 204 x 1, 409 x 1 | 204 x 1, 409 x 1 |
| GET | /api/sessions/book | backend/src/routes/session.routes.js#L31 | 200 x 5 | 200 x 5 |
| POST | /api/sessions/book | backend/src/routes/session.routes.js#L39 | 201 x 2, 409 x 1 | 201 x 2, 409 x 1 |
| PATCH | /api/sessions/book/:id | backend/src/routes/session.routes.js#L52 | 204 x 2 | 204 x 2 |
| DELETE | /api/sessions/book/:id | backend/src/routes/session.routes.js#L61 | 204 x 1 | 204 x 1 |
| POST | /api/sessions | backend/src/routes/session.routes.js#L69 | 201 x 1 | 201 x 1 |
| POST | /api/sessions/join | backend/src/routes/session.routes.js#L109 | 200 x 1 | 200 x 1 |
| GET | /api/sessions/:id | backend/src/routes/session.routes.js#L156 | 200 x 1 | 200 x 1 |
| POST | /api/sessions/:id/end | backend/src/routes/session.routes.js#L183 | 200 x 1 | 200 x 1 |
| GET | /api/sessions | backend/src/routes/session.routes.js#L201 | 200 x 7, 429 x 1 | 200 x 8 |

Method permutations, content types, size limits, independent validation, negative cases and concurrency were not exhaustively checked for each endpoint. OPTIONS and unmatched traffic appear as other in metrics. Raw request bodies and URLs are not retained in metrics.

## Authentication and Authorization Audit

Functional observations include bcrypt fixture comparison, token refresh response fields, redirect to sign-in, role updates, saved audit entries and email verification. JWT, membership and role middleware are part of the architecture. These observations do not establish security properties, invalidation guarantees or access isolation.

## OWASP Security Audit

Scope limited to documenting existing controls. Express configures Helmet, CORS, body limits and request quotas. Security effectiveness was not evaluated. No penetration testing, vulnerability discovery, credential testing or exploit simulation was performed. Access control, cryptography, injection, design, configuration, dependencies, identity, software integrity, monitoring and remote destination handling all remain unassessed. No secrets review or independent production assessment was completed.

## Frontend QA Results

Pages inventoried under frontend/src/pages include Register, Login, Dashboard, Conversations, FileManager, JoinMeeting, Meeting, RemoteConnect and RemoteSession. The integrated UI used jsdom. The toolbar test transpiled the current JSX and rendered it independently in React. It checks DOM changes and callback delivery without CSS layout. The High option was clicked programmatically. Native dragging, browser rendering, touch, keyboard traversal, assistive technology and responsive breakpoints remain open. The Windows renderer smoke does not launch Electron.

## Performance and Reliability Results

Server-side request start to response finish in milliseconds using nearest ranks. Includes request logging overhead, preflight and failed responses. RSS is the highest sampled process footprint. CPU is cumulative process time since preload. No external network, browser rendering or database profiling is represented.

| Run | Responses | p50 | p95 | Max | Peak RSS MiB | CPU ms | Three parallel reads ms |
|---|---|---|---|---|---|---|---|
| A | 291 | 10.58 | 213.93 | 1286.63 | 126.4 | 12500 | 57 |
| B | 331 | 11.26 | 250.13 | 1713.43 | 123.8 | 14548 | 89 |

Slowest observed route maxima in run B, including startup and cold requests.

| Method | Route | Count | p50 | p95 | Max |
|---|---|---|---|---|---|
| POST | /api/auth/login | 4 | 747.98 | 1713.43 | 1713.43 |
| PUT | /api/files/upload/:uploadId/:index | 4 | 98.03 | 1155.79 | 1155.79 |
| POST | /api/auth/register | 5 | 804.63 | 959.05 | 959.05 |
| POST | /api/account/:purpose/:step | 6 | 184.3 | 739.08 | 739.08 |
| POST | /api/meetings/join | 14 | 127.16 | 310.31 | 310.31 |

Run B logged MySQL warning MY-010068 about the local fixture CA certificate. Production TLS was not assessed. The parallel reads checked three empty responses. No saturation, soak, memory trend, production throughput, browser load time, large data volume or service-level conclusion follows.

## Automated Test Results

| Suite | Executed | Pass | Fail |
|---|---|---|---|
| Calendar | 3 | 3 | 0 |
| Transcript | 2 | 2 | 0 |
| Renderer | 1 | 1 | 0 |
| Remote toolbar | 6 | 2 | 4 |
| Integration A | 246 | 245 | 1 |
| Integration B | 295 | 295 | 0 |

Reproduction commands from the project root in PowerShell. Use a fresh audit data directory for each integration run. Keep qa-output/build, qa-output/dom.cjs and qa-output/resume.cjs available. The harness copies the existing assets, inserts the drop and concurrent read cases and binds the test API to loopback. Do not reuse an application database. Archive metrics and sanitized checks before repeating. Run B uses an in-memory test-only replacement of the first shared max setting from 100 to 300. Production files remain unchanged.

~~~powershell
node --test qa-output/calendar.test.mjs; if($LASTEXITCODE){exit 1}; node qa-output/renderer-smoke.cjs; if($LASTEXITCODE){exit 1}; Set-Location frontend; $env:CI='true'; npm.cmd test -- --watchAll=false --runInBand
Set-Location ..
node qa-audit/toolbar.cjs
if(Test-Path qa-audit/db){throw 'db exists'}
& 'C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe' --no-defaults --initialize-insecure --console "--datadir=$PWD/qa-audit/db" *> $null; if($LASTEXITCODE){exit 1}
node qa-audit/run-local.cjs *> qa-audit/run.log; exit $LASTEXITCODE
~~~

Run B in a separate shell after the same fresh initialization

~~~powershell
$env:QA_EXTENDED='1'; node qa-audit/run-local.cjs *> qa-audit/run.log; exit $LASTEXITCODE
~~~

Export checks in a new shell after each run. Prefix the first run files with first- before repeating. Then generate this report.

~~~powershell
node -e "const fs=require('fs');let r=require('./qa-audit/results.json');fs.writeFileSync('qa-audit/checks.json',JSON.stringify(r.map(({name,ok})=>({name:/^(GET|POST|PUT|PATCH|DELETE) /.test(name)?name.split(' ')[0]+' API check':name,ok})),null,2))"
python qa-audit/report.py
~~~

Source inspection used PowerShell file listings, Select-String, Get-Content, Import-Csv and Python route extraction. The commands above describe material test execution. Repeated diagnostic and inspection commands are excluded from totals.

## Confirmed Security Vulnerabilities

No vulnerability determination was made. Severity counts cannot be inferred from product QA.

## Functional Bugs

### [UI-01] Monitors click has no action

**Severity:** MEDIUM  
**Category:** Interaction  
**Affected file:** frontend/src/components/Remote/Toolbar.jsx lines 57-68  
**Affected feature:** A10  
**Status:** Confirmed component behavior  
**Evidence:** Empty click body and failed toolbar.cjs case 1  
**Reproduction steps:** Run node qa-audit/toolbar.cjs and activate Monitors in the connected fixture.  
**Expected result:** Open display selection or explain why the action is unavailable.  
**Actual result:** No DOM mutation or callback.  
**Impact:** Users cannot reach display selection by clicking this button.  
**Recommended fix:** Connect the button to a supported action or disable it with a reason.  
**Verification:** Reproduced locally. No fix applied. Verify in a real session before release.  

### [UI-02] Clipboard click has no action

**Severity:** MEDIUM  
**Category:** Interaction  
**Affected file:** frontend/src/components/Remote/Toolbar.jsx lines 57-68  
**Affected feature:** A09  
**Status:** Confirmed component behavior  
**Evidence:** Empty click body and failed toolbar.cjs case 2  
**Reproduction steps:** Run node qa-audit/toolbar.cjs and activate Clipboard in the connected fixture.  
**Expected result:** Open clipboard controls or explain why the action is unavailable.  
**Actual result:** No DOM mutation or callback.  
**Impact:** Users cannot reach clipboard controls by clicking this button.  
**Recommended fix:** Connect the button to a supported action or disable it with a reason.  
**Verification:** Reproduced locally. No fix applied. Verify in a real session before release.  

### [UI-03] Files click has no action

**Severity:** MEDIUM  
**Category:** Interaction  
**Affected file:** frontend/src/components/Remote/Toolbar.jsx lines 57-68  
**Affected feature:** D11  
**Status:** Confirmed component behavior  
**Evidence:** Empty click body and failed toolbar.cjs case 3  
**Reproduction steps:** Run node qa-audit/toolbar.cjs and activate Files in the connected fixture.  
**Expected result:** Open a peer file transfer dialog or explain why the action is unavailable.  
**Actual result:** No DOM mutation or callback.  
**Impact:** Users cannot reach a peer file transfer dialog by clicking this button.  
**Recommended fix:** Connect the button to a supported action or disable it with a reason.  
**Verification:** Reproduced locally. No fix applied. Verify in a real session before release.  

### [UI-04] Quality click has no action

**Severity:** MEDIUM  
**Category:** Interaction  
**Affected file:** frontend/src/components/Remote/Toolbar.jsx lines 57-68  
**Affected feature:** A11  
**Status:** Confirmed component behavior  
**Evidence:** Empty click body and failed toolbar.cjs case 4  
**Reproduction steps:** Run node qa-audit/toolbar.cjs and activate Quality in the connected fixture.  
**Expected result:** Open the quality menu or explain why the action is unavailable.  
**Actual result:** No DOM mutation or callback. CSS offers hover access and High dispatches correctly.  
**Impact:** Users cannot reach the quality menu by clicking this button.  
**Recommended fix:** Use a keyboard-operable toggle with expanded state.  
**Verification:** Reproduced locally. No fix applied. Verify in a real session before release.  

### [REL-01] Shared request budget interrupts the integrated workflow

**Severity:** MEDIUM  
**Category:** Reliability  
**Affected file:** backend/src/server.js lines 60-62 and 94-96  
**Affected feature:** B33 and dashboard refresh  
**Status:** Confirmed test interruption, production frequency unknown  
**Evidence:** first-metrics.ndjson contains eight HTTP 429 responses. first-checks.json ends with failure 246.  
**Reproduction steps:** Run A from a clean fixture with the default quota and let the two-user meeting flow finish.  
**Expected result:** Recording library remains available during the supported workflow.  
**Actual result:** Requests for meeting tools, breakouts, lists and recordings hit the shared 100 per 15 minute limit.  
**Impact:** The test stopped before later assertions. Users sharing one address may see interrupted refreshes.  
**Recommended fix:** Measure actual client polling and duplicate refreshes, handle retry delays, and budget test scenarios separately. Keep production limits unchanged pending review.  
**Verification:** Run B completed all 295 assertions including recording retrieval, file recovery, resumed download equality, meeting end, password reset and local identity gateway sign-in. Changing the fixture budget is not a production fix.  


## Potential Risks

Real-device remote control and media quality are release blockers without acceptance evidence. The historical inventory lists unattended access as missing. Platform packaging is still unverified. These are coverage and delivery risks, not confirmed security findings.

## Failed Tests

UI-01 through UI-04 failed once each. Integration failures appear below. The eight HTTP 429 responses in A correspond to one failed assertion.

| Run | Assertion | Name |
|---|---|---|
| A | 246 | GET API check |


## Passed Tests

Calendar conversion, alarms and escaping, transcript matching and cue encoding, renderer smoke, High and Disconnect callbacks passed. See qa-audit/first-checks.json and checks.json for ordered assertion outcomes. API labels are generalized to avoid retaining identifiers. See the API matrix for normalized request evidence.

## Untested Features and Limitations

Open rows above have no credited pass or failure. No systematic all-field boundaries, malformed data, every button, duplicate submission, browser console audit, network shaping, service restart, provider delivery, production deployment, signed installer, native platform launch, live security assessment or full source coverage. Existing compiled assets were reused without a clean rebuild or source equivalence proof. Synthetic media and file events do not demonstrate device interoperability. No external systems were targeted.

## Remediation Recommendations

1. Resolve toolbar interactions and document supported host capabilities. Repeat component tests and two-device acceptance.
2. Repeat the integrated workflow with normal quotas and verify recovery after throttling.
3. Validate real media, browser accessibility, installers, deployment and recovery in a controlled release environment.
4. Obtain an independent security assessment before approval.

## Files Modified During Audit

Added QA_SECURITY_AUDIT_REPORT.md and qa-audit/{routes.json, observe.cjs, run-local.cjs, toolbar.cjs, report.py, first-checks.json, checks.json, first-metrics.ndjson, metrics.ndjson, first-burst.json, burst.json}. Temporary fixture databases, copied assets, uploads, harness copies and raw logs are disposable. No application code, authentication, schema, deployment or existing test file was edited.

## Final Risk Assessment

High release uncertainty due to missing real remote operation evidence, failed controls and interrupted default workflow. Security risk remains undetermined.

## Production Readiness Assessment

**No-go.** Require a clean default-settings run, working control paths, supported device and platform evidence, provider validation and independent security sign-off.
