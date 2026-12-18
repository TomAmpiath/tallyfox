# 0007 — Opt-in GitHub account integration

- Status: accepted

## Decision

The requested GitHub dashboard is an explicit exception to ADR-0001's no-network
and no-account rules, alongside the project API sender. Task data remains local.
Connecting permits requests to GitHub for identity, authored open PRs, requested
reviews, and assigned open issues. The dashboard is read-only and requires a
connection; it does not create or synchronize Tallyfox tasks.

Desktop authorization uses the public Tallyfox Desktop GitHub App and device
flow through the origin-checked loopback HTTP bridge. The client verifies
the app and owner IDs and the read-only Issues, Pull requests and Metadata
permissions before sign-in. Each organization selects repositories once.
Each user authorizes separately. Hosted sign-in is unavailable.
Schema 12 clears legacy connections to retire broader permissions locally.

Desktop sign-in requests `offline_access` to enable renewal. When GitHub returns
a refresh token, the connection stores it with the access token, public client
ID and access token expiry. Dashboard requests share a Web Lock across tabs
because each refresh token can be spent only once. Both tokens rotate together.

Credentials are stored as plain device-local IndexedDB data in `githubConnections`,
accessed through the data layer and deliberately excluded from workspace backups.
Disconnect removes local credentials. Revoking access is a separate GitHub action.
Dashboard responses are held in memory, fetched only while visiting GitHub, and
never written to response history or service-worker caches.

GitHub visibility is limited by the authorized account's repository permissions,
organization policies and SSO grants. Results are paginated, with GitHub's search
limit of 1,000 per query made visible rather than silently hiding the limit.
