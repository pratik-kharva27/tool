# RemoteConnect feature and release plan

See the [updated 17-item implementation status](qa-output/STATUS-17.md) for local coverage and remaining acceptance work.

Release decision: hold. Native Android and iOS apps are excluded by request. Mobile browser compatibility stays in scope. This inventory combines the 12 requested capabilities, the comparison checklist and the product categories. A listed task remains open until its acceptance evidence exists. Run the isolated database and React suite first, then the browser and device procedures in STAGING.md. See qa-output/results.json for individual assertions.

## Local implementation progress

| Area | Implemented and exercised locally | Still open |
|---|---|---|
| A | Computer name directory, favorites, support view of personal session history | Fleet management and the live remote workflows in 4A and 4B |
| B | Scheduling, calendar export with alarm, attendance CSV, room feedback, waiting room with host decisions, polls and quizzes | Calendar sync, host workflow expansion, actual capture and media tests, 2A through 2D |
| C | Opt-in saved meeting chat with latest 100 messages, edit own saved messages and search loaded messages, shared meeting notes with draft conflict handling, organization conversations per [batch 1](PLAN-27.md) | Retention management, team chat browser and load tests and the remaining work in 3A and 3B |
| D | Flat private folders, recycle and restore, bounded text and JSON preview, storage usage, interrupted chunk upload and byte comparison, shared folders, expiring links and version restore per [remaining plan](PLAN-20.md) | Large-file version uploads, real-browser resume and retention tests, transfer and preview expansion |
| E | Existing organization roster, viewer/member/manager role changes, sign-in and role audit list, plan display, refresh API test | Invitations and enrollment, billing, account recovery, email verification, MFA verification, SSO, broader auditing and independent review |
| F | Mobile web navigation changes, web and Windows renderer builds and local test walkthrough | Real browser matrix, signed desktop installers, live infrastructure and load testing |

Adoption requires migrations 002 through 008. The latest local evidence is in [the QA report](qa-output/REPORT.md). Do not use the Windows renderer built with the placeholder origin for release.

## Delivery order

| Phase | Work to deliver | Acceptance evidence |
|---|---|---|
| 1A | Immediate and future meetings, local date and time, duration, shareable invitations, upcoming list, calendar file and reminder, host attendance export | Schedule across time zones, reject past dates, import event and verify start, end and alarm, compare exported rows with attendance. |
| 1B | Raise and lower hand, live emoji reactions, in-room message search, mobile navigation, accessible controls, storage usage, file preview | Two users see matching room state, filtering clears, byte totals match stored files and preview is bounded. Check mobile layout with keyboard and screen reader. |
| 2A | Reliable meeting audio and video, voice-only calls, guest entry, meeting links, mute and camera state sync, screen share start, stop and camera restoration, reconnect and participant lifecycle | Two physical devices across networks, audio-only fallback, browser permission refusal, late join, repeated sharing, network change and clean departure. |
| 2B | Host and co-host controls, waiting room and admission, moderation, breakout rooms, polls, quizzes, webinar registration and presenter mode, attendee reports | Verify guest, attendee, host and co-host journeys, isolation between rooms, moderation persistence, duplicate votes and reports. |
| 2C | Local recording playback with consent and audio, recording library, cloud recording, retention and deletion, live captions, multilingual captions, transcription, virtual backgrounds and blur | Check recorded file playback, notice and cancellation, deletion, supported languages, device resource use and unsupported-browser fallback. |
| 2D | Calendar synchronization, recurring schedules, reschedule, cancellation, email invitations, in-app reminders and notification center | Verify time zones, daylight-saving changes, updates across clients and no duplicate notifications. Choose calendar and email providers before integration. |
| 3A | Persistent meeting chat, private and group messages, team channels and communities, contacts, file attachments, message reactions, edits, search, mentions, read receipts and notifications | Verify history after reload, audience boundaries, delivery ordering, offline recovery and retention with two organizations. |
| 3B | Shared whiteboard replay and synchronization, collaborative notes and document editing, document sharing and version conflicts | Verify late join, drawing, erasing, clearing, concurrent edits and recovery. |
| 3C | Large file chunking and retry, pause and resume, folder management, shared folders, version history, expiring links, recycle bin, storage quotas and broader preview formats | Interrupt and resume supported sizes, verify final byte equality, permissions, expiry, restore and storage accounting. |
| 4A | Remote computer connection, attended support, desktop display, keyboard and mouse, clipboard, monitor selection, system audio, remote support chat, direct device file transfer, connection quality, low-latency multimedia | Independent safety and privacy review. Validate authorized, supervised sessions on paired test devices with explicit consent, visible status, immediate local stop and no remaining control after departure. Session record tests alone do not qualify. |
| 4B | Device address book, favorites, inventory, technician console, support history, unattended-access requirements and mobile-to-PC requirements | Require a separate product and safety review for unattended operation. Define device ownership, opt-in, accountability and revocation requirements. This plan does not authorize unattended operation. |
| 5A | Organization and user administration, role assignment, audit log collection and viewer, device oversight, policies, MFA enrollment and recovery, token renewal, email verification, password recovery, SSO | Verify account lifecycle, least privilege, organization isolation, audit retention, independent security and privacy assessment. Choose identity and mail providers. |
| 5B | Subscription plans, billing lifecycle, usage and storage analytics, business reports, custom branding | Test trial, plan changes, cancellation, invoices and quotas in a provider sandbox. |
| 5C | Workspace email, business telephone integration, AI summaries, action items and searchable meeting archive | Select providers, obtain processing consent, verify deletion, cost limits, accuracy and fallback when providers are unavailable. |
| 6A | Windows installer, signed updates, macOS and Linux distribution, and mobile web | Sign and test install, upgrade, restart and uninstall on supported devices. Verify app links, keyboard navigation, permission prompts and touch targets. |
| 6B | Self-hosted deployment, HTTPS, Redis, TURN relay, multi-party media server capacity, shared room state, backups, monitoring, CI and rollback | Run release candidate on staging. Verify restart, restored backup, cross-network calls, relay traffic, 2, 5, 10, 20 and 50 participant loads before advertising capacity. Record p95 response time, resource use, disconnects and failed joins. |

## Engineering rules for each phase

- Reuse the existing React, Node, MySQL and Socket.IO stack. Measure compressed JS and CSS against the initial 106.5 kB and 5.21 kB. Load optional heavyweight features only when used.
- Use plain user-facing labels, visible recovery actions, status announcements and keyboard-accessible controls. Verify narrow screens, zoom, touch, desktop and current Chrome, Edge, Firefox and Safari.
- Pair every workflow with success, invalid input, cancellation and recovery tests. Track simulated media separately. Do not report an untested platform as supported.
- Deploy to isolated staging first. Follow DEPLOYMENT.md and STAGING.md. Release only features with evidence and documented limits. Record remaining blockers and retest after changes.
