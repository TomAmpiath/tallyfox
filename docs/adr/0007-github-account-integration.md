# 0007 — Opt-in GitHub account integration

- Status: accepted

## Decision

The requested GitHub dashboard is an explicit exception to ADR-0001's no-network
and no-account rules, alongside the project API sender. Task data remains local.
Connecting permits requests to GitHub for identity, authored open PRs, requested
reviews, and assigned open issues. The dashboard is read-only and requires a
connection; it does not create or synchronize Tallyfox tasks.

Desktop authorization uses GitHub OAuth Device Flow through the existing
origin-checked loopback HTTP bridge. A registered OAuth app with Device Flow
enabled supplies its public client ID; no client secret is required. Hosted
installs have no OAuth bridge and offer a personal access token connection.

Desktop sign-in requests `offline_access` to enable renewal. When GitHub returns
a refresh token, the connection stores it with the access token, public client
ID and access token expiry. Dashboard requests share a Web Lock across tabs
because each refresh token can be spent only once. Both tokens rotate together.

Credentials are stored as plain device-local IndexedDB data in `githubConnections`,
accessed through the data layer and deliberately excluded from workspace backups.
Disconnect removes local credentials. Revoking access is a separate GitHub action.
Dashboard responses are held in memory, fetched only while visiting GitHub, and
never written to response history or service-worker caches. OAuth requests ask
for `repo read:org` to include private repositories and organization review access;
these OAuth scopes confer broader permissions than the dashboard uses.

GitHub visibility is limited by the authorized account's repository permissions,
organization policies and SSO grants. Results are paginated, with GitHub's search
limit of 1,000 per query made visible rather than silently hiding the limit.
