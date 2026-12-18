# Original 27 missing features revisited

14 passed scoped local checks, 8 have partial workflows, 4 await realistic verification, and 1 is absent. The 24 items already partial before this work are outside this list. Plan checkboxes indicate acceptance work and are not a missing-feature count.

The prior 277 assertions predate the transcript search and WebVTT additions. A local check does not establish production readiness. See the [full audit](FEATURE-AUDIT.md) and [release review](RELEASE-REVIEW.md).

|Original ID|Feature|Status|Scope|
|---|---|---|---|
|1|Remote support chat|Local check|Active partner received temporary message via Socket.IO. Post-end send rejected|
|2|Remote computer audio|Partial|Opt-in computer audio in an attended meeting replaces mic, no desktop session audio|
|3|Mobile-to-PC operation|Partial|View-only meeting with admission. No input control or physical mobile verification|
|4|Unattended access|Missing|No unattended control implemented|
|5|Live captions|Unverified|Opt-in speech input and real socket delivery with simulated recognition. Real speech pending|
|6|Virtual background|Partial|Green screen compositing only. Requires solid green backdrop|
|7|Background blur|Unverified|Optional native camera constraint, simulated enable and disable|
|8|Breakout rooms|Partial|Invitation, entry and return code checked. Real media isolation and return flow pending|
|9|Webinar mode|Partial|Audience settings and receive-only code. Presenter promotion and capacity pending|
|10|AI meeting summary|Unverified|Browser Summarizer interface exercised with a simulated model. Output quality unverified|
|11|Meeting transcription|Local check|Timestamped transcript export from simulated caption events. Latest 2,000 lines only|
|12|Recording playback library|Unverified|Uploaded test fixture displayed in library and loaded by player. Real decoding and seeking pending|
|13|Cloud recording|Partial|Opt-in upload after recording to existing Files server. No independent cloud capture|
|14|Private messaging|Local check|Private history and UI reply, third member excluded|
|15|Group chat outside meetings|Local check|Named group with three members, third received message|
|16|Team channels|Local check|Organization channel visible to colleague, message delivered|
|17|Message reactions|Local check|Like, replace with heart, remove in team chat|
|18|Chat attachments|Local check|Owned file attached, recipient bytes compared|
|19|Read receipts|Local check|Open-thread position visible to sender|
|20|User mentions|Local check|Recipient badge, rendered mention and read clearing|
|21|Shared folders|Local check|Read-only organization sharing, move and revoke|
|22|File version history|Local check|Same-name replacement and restore with byte comparison|
|23|Expiring sharing links|Local check|Public download, simulated expiry, manual revocation and recycle checks|
|24|Password recovery|Local check|Local mail relay, single-use code and new login. External delivery pending|
|25|Email verification|Local check|Test mailbox and confirmed status. No mandatory verification policy|
|26|Enterprise single sign-on|Partial|Assigned account sign-in via simulated company gateway. Live provider setup and sign-out pending|
|27|Subscription management interface|Partial|Manual plan and cancellation requests with withdrawal. No billing fulfillment|
