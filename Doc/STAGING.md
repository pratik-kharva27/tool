# Staging and Windows acceptance

Run commands from the repository root in PowerShell. Use a network-enabled Windows build agent with Node 22 or 24. The staging hostname, TLS, TURN, test users and signing identity must belong to your deployment. Do not use the placeholder renderer endpoint for distribution.

## 1. Establish the staging baseline

Follow [deployment setup](DEPLOYMENT.md) on the staging host. Use the release candidate and an isolated database and uploads volume. Set PUBLIC_ORIGIN in the shell to your HTTPS origin without a trailing slash. The production Compose stack enables the desktop origin. For standalone servers set ENABLE_DESKTOP=true and restart the backend.

    node qa-output/staging/health.cjs

This read-only check requires HTTP 200 on /health and /login and a JavaScript response for the compiled main bundle. It does not check Redis or database readiness. Check Compose service health, startup logs and the migration ledger. Verify an upload survives a controlled staging restart. Restore a staging backup into a disposable environment and compare file contents and database counts.

## 2. Two-user browser test

Use disposable non-MFA staging accounts. HOST_EMAIL needs meeting creation and file deletion rights, such as an organization administrator. GUEST_EMAIL needs meeting join rights. Supply HOST_EMAIL, HOST_PASSWORD, GUEST_EMAIL and GUEST_PASSWORD through the test runner's environment. Keep them out of source control and chat. Independently set STAGING_TEST_ORIGIN to the intended test site. The script requires it to match PUBLIC_ORIGIN.

    npm.cmd --prefix qa-output/staging install
    Push-Location qa-output/staging
    npx.cmd playwright install chromium
    npm.cmd test
    Pop-Location

The test writes a uniquely named small file, checks the downloaded bytes, deletes that file, creates a password-protected meeting, joins in two isolated browser contexts, checks incoming video frame progression and a live audio track on both sides, exchanges chat and leaves. Synthetic media does not establish audible sound or cross-network connectivity. The meeting and attendance records remain for review. Check any failed run for an interrupted upload or active room. Do not run this write test on production.

## 3. Windows x64 installer

The isolated desktop/windows project packages the meeting UI without the legacy native input bridge or updater. It uses a bundled hash-routed React renderer and a custom local origin. It uses default Electron branding. The original desktop package is unchanged. This is a meetings client, not a completed native remote desktop product.

    npm.cmd --prefix frontend ci
    npm.cmd --prefix desktop/windows install
    npm.cmd --prefix desktop/windows run build
    node qa-output/renderer-smoke.cjs
    Get-ChildItem desktop/windows/dist/*Setup.exe | Get-FileHash -Algorithm SHA256
    Get-ChildItem desktop/windows/dist/*Setup.exe | Get-AuthenticodeSignature

The build regenerates the renderer against PUBLIC_ORIGIN. Expected installer output is desktop/windows/dist/RemoteConnect-Meetings-1.0.0-x64-Setup.exe. The smoke test uses jsdom. First installs need npm, Electron and NSIS downloads. Retain and review both newly generated package lockfiles before using npm ci on future agents. Configure the organization's signing identity on the release runner. Require a valid signature with the expected publisher on both installer and installed executable before external distribution.

On a clean Windows VM, install as a standard user, launch from Start and inspect the login window. Close the app. In a fresh Windows profile set INSTALLED_CLIENT to the installed application executable, not the installer. With the staging variables above run the following.

    Push-Location qa-output/staging
    npx.cmd playwright test installed.spec.cjs --workers=1
    Pop-Location

The installed-client check logs in to staging. It expects a fresh profile and leaves login state on that VM. Sign out or discard the test profile. Verify restart, upgrade over the previous signed version, proper shutdown and uninstall separately.

## 4. Real-device acceptance

Use two physical machines on different networks, one installed client and one browser. Keep timestamped results with OS, browser, release identifier and build checksum. Use consenting testers and synthetic content.

| Case | Evidence required |
|---|---|
| Authentication | Login, MFA setup and challenge, refresh and logout behave as expected. |
| Meeting | Wrong password allows retry. Both participants hear and see one another. Mute and camera controls affect the other device. |
| Connectivity | Test Wi-Fi interruption and reconnection. Confirm relay use in a relay-required network. Both attendance rows become left on exit. |
| Collaboration | Chat, drawing and clear propagate both directions. Sharing starts only after source selection. Stop restores the camera. Test browser and Electron independently. |
| Recording | Obtain consent, record a browser tab with audio, verify the participant notice and check downloaded file playback. Check cancellation and interruption. Electron capture support remains unverified. |
| Files | Verify byte equality, interrupted transfer behavior and supported size limits. Document unsupported resume behavior. |
| Capacity | Increase staging concurrency to the planned peak. Record failed joins, latency, CPU, memory, dropped frames and relay traffic against agreed limits. |

Desktop sharing and native remote desktop require independent acceptance. The new installer provides no native remote input. Keep unverified functionality out of release claims. Preserve test results and resolve failures before public rollout. After rollout repeat only the read-only health check and approved production smoke checks. Use the rollback procedure in DEPLOYMENT.md if release gates fail.

## Meeting and upload acceptance for migration 004

Back up the intended database and run `npm run migrate` from backend before starting the new server. Deploy the matching web build. Older chunk clients using POST /upload/chunk must upgrade together. Use HTTPS for browser file hashing.

1. From two separate browser profiles, create a meeting with the waiting room enabled. Join as a guest. Check browser media indicators and the participant list before admission. Decline, request again and admit. Check that media starts only after admission and permission. Repeat with a password and with cancellation.
2. Edit notes in both profiles. Save in one. Confirm the second draft survives until the author explicitly reloads. Compare the downloaded text with the saved version.
3. Start a poll without a correct answer and a quiz with one. Check one vote per account across refresh, manual tally refresh, answer visibility after closing, and that only the host can start or close voting.
4. Pick a file over 8 MiB in a private folder. Stop after a completed part, reload, then choose the same file in that folder. Inspect the progress response and verify only missing parts transfer. Compare the original and downloaded SHA-256 values with Get-FileHash. Repeat near the configured maximum on a slow connection. Check the proxy request limits and timeouts.
5. Before public use, establish cleanup for abandoned uploads, storage quotas and retention for notes and poll votes. Measure rate limits with simultaneous users behind one network. Verify camera, microphone, meeting controls and file selection on supported mobile browsers.

## Organization conversations in migration 005

Before upgrading, back up the intended database and run `npm run migrate` from backend. Deploy the matching API and web client together. Use Chat in the main menu. This feature requires existing organization membership. The local integration fixture assigns accounts to an organization directly. Invitations are still outstanding.

Use three test accounts in one organization, plus one in a second organization. Confirm colleague names and membership before sending. The organization-wide channel includes future members. Private conversations have a fixed member list. Unread badges and @ mentions appear inside Chat. Opening a thread in a visible tab shares a read position for the entire thread. This is not proof that each message was individually viewed.

1. Create a private conversation and reopen it from the other account. Verify a live reply, read position and mention. Leave the tab hidden and check read status after returning.
2. Start a named private group and a channel. Check member lists and channel visibility across the two organizations. Exercise reconnect and refresh.
3. Attach an existing file from the latest 50 personal files. Compare the downloaded bytes, move it to the bin, verify that it becomes unavailable and test restoration. Removing a file cannot retract previously downloaded copies.
4. Verify add, replace and remove for all three reaction choices. Test long names and mobile browser widths.
5. Before rollout, agree on message retention, deletion, moderation and organization removal rules. Test more than 100 posts and reconnect under load. Only the latest 100 are currently displayed. Measure update fan-out and API request budgets in large channels.

## File library in migration 006

Back up MySQL and the file volume together. Run `npm run migrate` from backend. Validate Nginx configuration with `nginx -t` in staging. Set the web and renderer API origin to the public HTTPS service. Verify that reverse proxy, CDN and application logs omit public download codes.

1. Open Files, select a private folder, grant read access to a colleague by organization email. Verify Shared with me on the other account. Move files in and out, remove access and check that old download URLs stop working. These are flat folders with read-only access.
2. In Links and versions, create a link and copy it immediately. Open in a signed-out browser. Test revocation and real-time expiry with a one-hour link. Anyone possessing an active link can download its file. Links cannot retract prior downloads.
3. Replace a file using the same filename. Compare download hashes and usage. Restore a previous version. Confirm old public links stay unavailable. Check that existing chat attachments and folder readers see the current file. Test large uploads, non-ASCII names, concurrent replacements and recovery after a network outage. Version replacement currently uses multipart upload.
4. Move to bin and restore. Confirm old links remain unavailable. Permanently remove a disposable test file and check prior versions and disk space. Verify backup recovery and set storage quotas and cleanup policies before public rollout.

## Meeting, support and account additions in migrations 007 and 008

Back up the database and upload volume together. Run `npm run migrate` from backend before starting this API. Test upgrading a copy of the existing deployment separately from fresh database provisioning. The local test suite starts a loopback mail receiver and uses an ephemeral test gateway. Do not deploy those test services.

### Account integrations

- Configure MAIL_RELAY_URL as an operator-controlled HTTPS mail delivery endpoint and MAIL_RELAY_KEY as its service credential. The app posts JSON fields to, subject and text with bearer authentication. The relay must accept the message with a 2xx response. Never log the message body. Check actual delivery, code expiry after 15 minutes, retry limits and post-reset login. Verification records status and does not enforce verified-only sign-in.
- Enterprise gateway authentication requires a trusted proxy in front of the API. Set SSO_ISSUER, SSO_AUDIENCE, SSO_PUBLIC_KEY (PEM RSA public key) and SSO_BINDINGS (JSON array of objects containing subject, organizationId and userId). Use an identity-aware proxy that authenticates the employee, strips incoming assertion headers and supplies a fresh signed X-Enterprise-Assertion only for the assigned API endpoint. Validate issuer, audience, subject, timestamps and tenant mapping in a test environment. The proxy must use short-lived RS256 assertions with iat and exp. The standalone app does not implement a provider redirect, automatic provisioning or provider sign-out. Do not enable this route on an unreviewed public gateway.
- Subscription requests are manual. The organization panel stores a pending change or cancellation in plan_requests. Withdrawal removes it. No charges, billing messages or entitlement changes occur. A real provider and fulfillment workflow remain outstanding.

### Device and service checks

1. Verify support chat on two consenting accounts during an active support session. Check delivery, disconnect and end. Temporary messages have no persisted history. In Remote Control choose Start a view-only meeting for a phone viewer. Check admission, readable sizing, sound, stop sharing, and a full disconnect. Screen and audio require host interaction. Phone control and unattended access are not included.
2. Test host and audience webinar behavior on separate devices. Verify audience receives media without capture permissions and cannot broadcast. Host-only broadcast currently has no presenter promotion. Test invitation-only breakout groups, main-room return and re-admission. Ending rooms requires meeting management permission. Measure audio isolation, reconnect and moderation before rollout.
3. Test with a green backdrop and local JPEG or PNG. Compare preview and receiving browser while changing camera state, joining late and sharing a screen. The replacement uses green-screen compositing at 640 by 360 and 15 fps. Native blur requires camera track support. Measure CPU and battery impact. Verify system audio selection where available. Sharing computer audio temporarily replaces mic output. Captions are separate microphone recognition and need explicit speaker consent.
4. Enable each speaker independently in Captions and transcript. Speech recognition may use browser vendor services. Test muted audio and disconnect, caption delay, language and transcript timestamps. Only the most recent 2,000 lines per open client are kept. Verify a supported browser's Summarizer model on real speech and manually review the draft. Model download, unsupported browsers and long transcripts need checks.
5. Get participant agreement before recording. Select a meeting tab and tab audio. The recorder excludes the host microphone and stops at 200 MB. Check Save recording to my account to upload to the existing private Files service after local capture. Wait for confirmation before closing the tab. Verify the recording library on a second login with real MP4 or WebM, seek, reload, recycle and restore. Matching uses owner and original recording filename. This is not independent server-side capture. Check retention, storage limits and recovery after an interrupted upload.
