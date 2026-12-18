# RemoteConnect feature audit | 17 December 2026

Scope follows the original six checklists, excluding only native Android and iOS. Counts are checklist rows, including meeting passwords under both B and E. No competitor parity score is implied.

|Area|Rows|Local check|Partial|Missing|Unverified|Pending gate|
|---|---:|---:|---:|---:|---:|---:|
|A Remote desktop and support|18|8|8|1|0|1|
|B Video meetings|35|17|9|0|9|0|
|C Chat and collaboration|16|13|2|0|1|0|
|D File sharing and storage|18|14|2|0|2|0|
|E Security and administration|20|11|7|0|1|1|
|F Platform support|8|2|4|0|0|2|
|Total|115|65|32|1|13|4|

Local check means the specific behavior described passed locally. Partial means only part of a workflow exists. Missing means no usable workflow was found in the application. Unverified means implementation exists but the necessary test is outstanding. Pending gates are measurements, external assessments or deployment checks. Each row has one status. The missing count excludes partial features.

[Individual test results](results.json) - [Test procedure](REPORT.md) - [Staging checklist](../STAGING.md)

The rerun used compiled web and Windows renderer assets, jsdom, a disposable MySQL database, HTTP and Socket.IO. The suite simulates media, canvas and browser downloads. Upload resumption uses a fetch adapter. No independent assessment, live service, physical devices or installed Electron package were exercised.

## A Remote desktop and support

[Toolbar.jsx](../frontend/src/components/Remote/Toolbar.jsx), [RemoteSession.jsx](../frontend/src/pages/RemoteSession.jsx), [screen-capture.js](../desktop/src/screen-capture.js), [session.routes.js](../backend/src/routes/session.routes.js)

|Feature|Status|Evidence or limitation|
|---|---|---|
|Remote connection interface|Local check|Support page opened in compiled UI|
|Session access code|Local check|Second account joined the correct session by generated code. No desktop control test.|
|Session creation API|Local check|POST sessions|
|Session history|Local check|List API and personal history view|
|Session termination API|Local check|End endpoint|
|Live remote screen|Partial|Canvas and signaling exist, no complete host stream demonstrated|
|Keyboard and mouse control|Partial|Input events only, no confirmed host operation|
|Remote support chat|Local check|Active partner received temporary message via Socket.IO. Post-end send rejected|
|Clipboard integration|Partial|Socket event exists, toolbar action empty|
|Multiple monitors|Partial|Capture components exist, monitor selector empty|
|Connection quality|Partial|Selector emits events, adaptive delivery incomplete|
|Remote computer audio|Partial|Opt-in computer audio in an attended meeting replaces mic, no desktop session audio|
|Device address book|Local check|Personal computer labels only, no pairing|
|Favourite computers|Local check|Save and favorite tested|
|Technician dashboard|Partial|Personal history only, no fleet view|
|Mobile-to-PC operation|Partial|View-only meeting with admission. No input control or physical mobile verification|
|Unattended access|Missing|No unattended control implemented|
|Verified low latency|Pending gate|No device latency measurements|

## B Video meetings

[Meeting.jsx](../frontend/src/pages/Meeting.jsx), [MeetingTools.jsx](../frontend/src/components/Meeting/MeetingTools.jsx), [meeting-tools.routes.js](../backend/src/routes/meeting-tools.routes.js), [useMeetingRecording.js](../frontend/src/hooks/useMeetingRecording.js)

|Feature|Status|Evidence or limitation|
|---|---|---|
|Create meeting|Local check|Creation API and UI|
|Join meeting|Local check|Host and guest|
|Meeting code|Local check|Code used to join|
|Password protection|Local check|Protected room prompt|
|Incorrect password retry|Local check|Correct retry succeeds|
|Invite link|Local check|Copied URL matched origin and meeting code using simulated clipboard. External opening untested.|
|Multiple participants|Local check|Two accounts only|
|Participant list|Local check|Guest saw both participants and the host name in the People panel.|
|Leave meeting|Local check|Both departures persisted|
|End meeting API|Local check|Ended state persisted|
|Automatic reconnection|Partial|Signaling tested, media recovery outstanding|
|Audio calls|Unverified|Media simulated|
|Video calls|Unverified|Media simulated|
|Mute and unmute|Unverified|Simulated track only|
|Camera on and off|Unverified|Simulated track only|
|Screen sharing|Unverified|Display capture code, physical screen untested|
|Meeting recording|Partial|Local tab capture excludes microphone, download simulated|
|Scheduling|Local check|Upcoming meeting and validation|
|Whiteboard|Partial|Canvas visible, shared drawing unverified|
|Waiting room|Local check|Decline, retry, admit and simulated capture timing|
|Raise hand|Local check|Raise and lower across two users|
|Emoji reactions|Local check|Meeting applause delivered|
|Live captions|Unverified|Opt-in speech input and real socket delivery with simulated recognition. Real speech pending|
|Virtual background|Partial|Green screen compositing only. Requires solid green backdrop|
|Background blur|Unverified|Optional native camera constraint, simulated enable and disable|
|Breakout rooms|Partial|Invitation and entry tested. Media isolation pending. A member host lacks permission to close the room.|
|Polls and quizzes|Local check|Shared voting flow tested with quiz|
|Webinar mode|Partial|Audience settings and receive-only code. Presenter promotion and capacity pending|
|Calendar integration|Partial|ICS export only|
|Meeting reminders|Partial|ICS alarm only|
|AI meeting summary|Unverified|Browser Summarizer interface exercised with a simulated model. Output quality unverified|
|Meeting transcription|Local check|Simulated speech exported as timestamped text. Search and WebVTT unit tests passed. Real accuracy untested.|
|Recording playback library|Unverified|Fixture loaded into player. Real decoding and seeking pending. Member role lacks Move to bin permission.|
|Cloud recording|Partial|Opt-in upload after recording to existing Files server. No independent cloud capture|
|Attendance report export|Local check|CSV includes two departures|

## C Chat and collaboration

[Conversations.jsx](../frontend/src/pages/Conversations.jsx), [conversations.routes.js](../backend/src/routes/conversations.routes.js), [ChatPanel.jsx](../frontend/src/components/Meeting/ChatPanel.jsx), [Whiteboard.jsx](../frontend/src/components/Meeting/Whiteboard.jsx), [signaling.service.js](../backend/src/services/signaling.service.js)

|Feature|Status|Evidence or limitation|
|---|---|---|
|Real-time meeting chat|Local check|Socket delivery|
|Send and receive|Local check|Echo and guest receipt|
|Multi-user messaging|Local check|Two people within meeting|
|Whiteboard drawing interface|Local check|Canvas rendered only|
|Whiteboard synchronization|Unverified|Draw and clear events wired, rendering across clients untested|
|Persistent chat history|Local check|Opt-in, latest 100 reload|
|Private messaging|Local check|Private history and UI reply, third member excluded|
|Group chat outside meetings|Local check|Named group with three members, third received message|
|Team channels|Local check|Organization channel visible to colleague, message delivered|
|Message reactions|Local check|Like, replace with heart, remove in team chat|
|Message editing|Local check|Saved edit reached guest|
|Chat attachments|Local check|Owned file attached, recipient bytes compared|
|Message search|Partial|Current loaded messages only|
|Read receipts|Local check|Open-thread position visible to sender|
|User mentions|Local check|Recipient badge, rendered mention and read clearing|
|Collaborative document editing|Partial|Shared plain text notes with revision conflicts, no simultaneous document editor|

## D File sharing and storage

[Library.jsx](../frontend/src/components/Library.jsx), [library.routes.js](../backend/src/routes/library.routes.js), [FileManager.jsx](../frontend/src/pages/FileManager.jsx), [upload.js](../frontend/src/services/upload.js), [file.routes.js](../backend/src/routes/file.routes.js), [resume.cjs](../qa-output/resume.cjs)

|Feature|Status|Evidence or limitation|
|---|---|---|
|Upload files|Local check|Multipart API|
|Download files|Local check|Bytes retrieved|
|Delete files|Local check|Soft and permanent|
|File list|Local check|List contains upload|
|Download integrity verification|Local check|SHA-256 of downloaded bytes matched the original and upload checksum. Resumed transfer also matched byte for byte.|
|File search|Local check|UI hid nonmatching files and matched a filename regardless of case. Limited to loaded files.|
|Upload progress|Unverified|Progress callbacks, display unverified|
|Drag-and-drop upload|Unverified|Drop handler, native drag untested|
|Large-file chunking|Local check|8 MiB plus 17 bytes|
|Resume interrupted uploads|Local check|Helper and API, in-memory storage, no browser restart|
|Direct PC-to-PC transfer|Partial|Progress service and empty Files toolbar action, no peer delivery|
|Folder management|Local check|Flat private folders only|
|Shared folders|Local check|Read-only organization sharing, move and revoke|
|File preview|Partial|Text and JSON up to 256 KiB|
|File version history|Local check|Same-name replacement and restore with byte comparison|
|Expiring sharing links|Local check|Public download, simulated expiry, manual revocation and recycle checks|
|Recycle bin|Local check|Restore and purge|
|Storage usage dashboard|Local check|Count and bytes|

## E Security and administration

[auth.routes.js](../backend/src/routes/auth.routes.js), [organization.routes.js](../backend/src/routes/organization.routes.js), [Organization.jsx](../frontend/src/components/Layout/Organization.jsx)

|Feature|Status|Evidence or limitation|
|---|---|---|
|Registration|Local check|API and duplicate check|
|Login|Local check|Two accounts|
|Logout|Local check|API response|
|Password hashing|Local check|A test registration stored a bcrypt hash matching the synthetic password. No independent assessment.|
|JWT authentication|Local check|Authenticated API calls|
|Protected pages|Local check|Signed-out redirect|
|Meeting passwords|Local check|Also counted in B as requested|
|Role permission definitions|Unverified|RBAC middleware present, full matrix untested|
|MFA|Partial|Backend setup and verification, incomplete enrollment UI|
|Token refresh|Local check|API response only|
|Organization management|Partial|Existing members only|
|Device management|Partial|Database foundation only|
|Audit logs|Partial|Recent sign-ins and role changes only|
|User administration dashboard|Partial|Organization roster, incomplete lifecycle controls|
|Role management interface|Local check|Viewer, member and manager changes with audit|
|Password recovery|Local check|Local mail relay, single-use code and new login. External delivery pending|
|Email verification|Local check|Test mailbox and confirmed status. No mandatory verification policy|
|Enterprise single sign-on|Partial|Assigned account sign-in via simulated company gateway. Live provider setup and sign-out pending|
|Subscription management interface|Partial|Manual plan and cancellation requests with withdrawal. No billing fulfillment|
|Independent production security assessment|Pending gate|No independent report|

## F Platform support

[package.json](../desktop/package.json), [package.json](../desktop/windows/package.json), [compose.production.yml](../compose.production.yml)

|Feature|Status|Evidence or limitation|
|---|---|---|
|Web application|Local check|Compiled React app exercised in jsdom|
|Windows renderer|Local check|Rebuilt for a placeholder origin. Desktop asset and sign-in smoke checks passed, installer untested.|
|Windows EXE installer|Partial|Configuration only, no verified installation|
|macOS application|Partial|Build targets only|
|Linux application|Partial|Build targets only|
|Mobile browser compatibility|Pending gate|No physical browser matrix|
|Self-hosted deployment|Partial|Compose configuration only|
|Live production deployment|Pending gate|No live deployment verified|

