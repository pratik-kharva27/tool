# RemoteConnect web deployment candidate

This configuration targets one backend instance behind one Nginx proxy. The socket room registry and attendance grace period are process-local. Do not scale the backend horizontally without shared room coordination. Electron distribution is separate.

## Staging setup

1. Use a Docker Compose host with ports 80 and 443 available. Copy production.env.example to .env.production and fill every field with deployment-specific values. Use distinct random secrets and database passwords. PUBLIC_ORIGIN is the exact HTTPS origin without a trailing slash. It is compiled into the frontend. Rebuild after changing it.
2. Provide infrastructure/ssl/cert.pem and infrastructure/ssl/key.pem for that origin. Supply a reachable external TURN service. Production Compose does not launch the development relay.
3. Back up existing databases and uploaded files before upgrades. This stack uses separate named volumes and does not import remoteconnect.sql. For existing installations, compare the existing tables with the initial migration before using the migration ledger. CREATE TABLE IF NOT EXISTS does not reconcile schema differences.
4. Validate the configuration and start the stack in staging.

    docker compose --env-file .env.production -f compose.production.yml config --quiet
    docker compose --env-file .env.production -f compose.production.yml up --build -d
    docker compose --env-file .env.production -f compose.production.yml ps
    docker compose --env-file .env.production -f compose.production.yml exec nginx nginx -t

The production backend runs migrations before startup. Existing development installations must run npm run migrate in backend before starting the new application. The new tables store the computer directory, optional meeting chat, folders and recycle bin. Back up both the database and uploaded files first. Recycle bin items retain disk space. Opt-in saved messages are retained until removed from storage. Decide retention and deletion policies before public rollout. MySQL DDL can commit independently. Review partial migrations before retrying. Redis is required for production startup. Only the edge proxy publishes host ports. For local development with existing MySQL volumes, changing Compose environment values does not change existing accounts.

## Release gates

- Validate HTTPS and deep links, /health, login, token refresh, MFA, logout, and intended role permissions on the deployed origin.
- Use two real browsers on different networks. Verify bidirectional audio and video, reconnect, screen sharing and camera restoration, chat and whiteboard synchronization. Verify the configured relay under real network conditions.
- Get participant consent before recording. Only the host starts a local download. Choose the meeting tab with tab audio enabled. The microphone is not mixed in separately. The capture stops around 200 MB and buffers in memory. Check the recording notice, stop, downloaded file, playback, cancellation and closing during capture. A completed database row means the browser reported output bytes. It cannot establish that the user saved the file. Interrupted clients may leave stale recording state.
- Test file limits and resumable transfers, and verify backups by restoring to a disposable environment.
- Validate desktop packaging and remote desktop behavior separately before offering those features. Test meeting load at expected concurrency and arrange an independent security and privacy review before public exposure.

## Rollback

Keep previous image versions and a consistent backup of MySQL and the uploads volume. If staging checks fail, stop the candidate stack, restore compatible data where required and redeploy the prior version. Avoid deleting named volumes.
