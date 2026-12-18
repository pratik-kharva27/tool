# Remaining 20 features | Delivery and acceptance plan

See the [updated 17-item implementation status](qa-output/STATUS-17.md) for local coverage and remaining acceptance work.

The numbers match the latest 20-item list. Original IDs are in PLAN-27.md. No native apps. Keep the 24 partial workflows separate. Each batch must finish code, UI and migration work before testing. Run its acceptance checks and the full local regression suite, record failures, fix and rerun. Require independent browser, live service and device evidence before release. A local pass is not a release approval.

## 1. File sharing

Local checks only. See [test report](qa-output/REPORT.md) and [staging checks](STAGING.md). Folder readers are organization colleagues. Public links last one hour, one day or seven days. Versions are uploaded with matching filenames.

- [x] 14. Shared folders. Grant and revoke access and check visibility of files moved into and out of flat folders.
- [x] 15. File versions. Replace, list and restore with byte comparisons.
- [x] 16. Expiring links. Verify download before expiration and denial after revocation or expiry.

## 2. Captions and meeting records

- [ ] 5. Live captions. Verify consent, synchronized text and stop across two microphones.
- [ ] 11. Transcription. Export speaker and timestamp text, verify consent and deletion.
- [ ] 10. AI summaries. Use configured provider only after consent. Check action items against transcript and failure fallback.
- [ ] 12. Playback library. Save, seek, replay after restart and delete.
- [ ] 13. Cloud recording. Verify consent, private storage, playback, retention and deletion with configured storage.

## 3. Meeting controls and camera effects

- [ ] 6. Virtual backgrounds. Verify camera foreground and user-selected image across two devices.
- [ ] 7. Background blur. Measure CPU, frame rate and toggle recovery on low-end hardware.
- [ ] 8. Breakout rooms. Assign, isolate audio and chat, return and reconnect.
- [ ] 9. Webinar mode. Check audience restrictions, presenter changes and capacity.

## 4. Account services

- [ ] 18. Email verification. Check delivery and single-use expiry in test mailbox.
- [ ] 17. Password recovery. Check delivery, expiry, reset and subsequent login.
- [ ] 19. Enterprise SSO. Verify tenant identity mapping and sign-out with a test identity provider.
- [ ] 20. Subscription management. Verify plan changes, cancellation and billing events in provider sandbox.

## 5. Support and device workflows

- [ ] 1. Remote support chat. Check two authorized session members, isolation and session end.
- [ ] 2. Remote computer audio. Verify explicit sharing, stop and device compatibility.
- [ ] 3. Mobile browser to PC. Validate consent, usability and disconnect on real devices.
- [ ] 4. Unattended access. Requires independent product and security review of enrollment, revocation and audit requirements. No unattended control implementation in this pass.

## Dependencies and final checks

Use a test mailbox, identity provider, billing sandbox, consented speech and AI processing, private recording storage and physical browsers where applicable. No live rollout or real billing during local checks. For unattended access only requirements and independent review are in scope here. Keep it open.

Before release verify backup and restore, existing database upgrades, retention, concurrent use, mobile browser layouts, network interruption, installer operation and rollback on staging. Record evidence for every row in the audit.
