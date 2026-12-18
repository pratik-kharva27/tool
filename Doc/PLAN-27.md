# Delivery plan for all 27 missing features

See the [updated 17-item implementation status](qa-output/STATUS-17.md) for local coverage and remaining acceptance work.

Scope follows the numbered missing list in FEATURE-AUDIT.md. Native apps excluded. Keep the other 24 partial workflows in IMPLEMENTATION-PLAN.md. No release until every row has evidence. Implement each batch, then test it before moving on. After all batches, repeat regressions and run the full real-device and staging matrix. No placeholder counts as done.

## Batch 1 | Organization conversations

Checked rows indicate local implementation and functional checks only. See [test evidence](qa-output/REPORT.md) and [staging steps](STAGING.md). Membership is pre-existing. Attachments reference personal files. Reads apply to open threads. Mentions are in-app. Meeting chat is separate.
- [x] 14 Private messaging. Two colleagues exchange messages and reopen history. Other members cannot open the thread.
- [x] 15 Group chat outside meetings. Three selected members share one persistent conversation.
- [x] 16 Team channels. Organization members discover and post to named channels.
- [x] 17 Message reactions. Add, replace and remove a reaction, verify counts on another client.
- [x] 18 Chat attachments. Share an owned file, verify recipient bytes and unavailable-file behavior after removal.
- [x] 19 Read receipts. Opening a visible thread updates sender view. Closed threads stay unread.
- [x] 20 Mentions. Select a member and verify a recipient-specific alert and highlight.

## Batch 2 | File lifecycle
- [x] 21 Shared folders. Grant and revoke access and check file visibility in flat folders.
- [x] 22 File versions. Replace, list and restore with byte comparisons.
- [x] 23 Expiring links. Verify download before expiration and denial after revocation or expiry.

## Batch 3 | Meetings
- [ ] 5 Live captions. Verify consent, synchronized text and stop across two microphones.
- [ ] 11 Transcription. Export speaker and timestamp text, verify consent and deletion.
- [ ] 10 AI summaries. Use configured provider only after consent. Check action items against transcript and failure fallback.
- [ ] 12 Playback library. Save, seek, replay after restart and delete.
- [ ] 13 Cloud recording. Verify consent, private storage, playback, retention and deletion with configured storage.
- [ ] 6 Virtual backgrounds. Verify camera foreground and user-selected image across two devices.
- [ ] 7 Background blur. Measure CPU, frame rate and toggle recovery on low-end hardware.
- [ ] 8 Breakout rooms. Assign, isolate audio and chat, return and reconnect.
- [ ] 9 Webinar mode. Check audience restrictions, presenter changes and capacity.

## Batch 4 | Account services
- [ ] 25 Email verification. Check delivery and single-use expiry in test mailbox.
- [ ] 24 Password recovery. Check delivery, expiry, reset and subsequent login.
- [ ] 26 Enterprise SSO. Verify tenant identity mapping and sign-out with a test identity provider.
- [ ] 27 Subscription management. Verify plan changes, cancellation and billing events in provider sandbox.

## Batch 5 | Support and devices
- [ ] 1 Remote support chat. Check two authorized session members, isolation and session end.
- [ ] 2 Remote computer audio. Verify explicit sharing, stop and device compatibility.
- [ ] 3 Mobile browser to PC. Validate consent, usability and disconnect on real devices.
- [ ] 4 Unattended access. Requires independent product and security review of enrollment, revocation and audit requirements. No unattended control implementation in this pass.

## Release evidence
Record exact test scope and failures per batch. Validate migrations on clean and upgraded databases, run compiled UI checks, real browser and desktop tests, provider sandboxes and a staged deployment with rollback. Never infer production readiness from simulated media or local HTTP results.
