# GitHub account integration

Open **GitHub** below Pages in the sidebar. The dashboard shows authored open
pull requests, pending review requests, and assigned open issues across all
repositories visible to the connected account. Each list has pagination and a
Refresh action. GitHub search exposes at most 1,000 matches per query; the UI
identifies partial / capped results and links to GitHub to refine searches.

**Ready to Merge** lists your open, non-draft PRs that GitHub reports as
mergeable under the target branch's rules. GitHub can allow a merge while
some checks are pending or failing. Those PRs show **Checks not passing**.
Tallyfox rechecks pending merge statuses once. PRs that are still pending,
blocked, behind or in conflict stay in **My open PRs**. Use **Refresh** to
check again. If the merge status query returns a GraphQL error, the dashboard
shows all your open PRs together until you retry.

Each PR shows how many reviewers with write access currently approve it.
Each reviewer counts once. A later comment leaves an approval in place.
A dismissal or request for changes removes it. **Approvals unavailable**
means GitHub did not return a complete count. Use **Refresh** to try again.

## Configure desktop sign-in once

The [desktop installers](../README.md#install) start the local service automatically.
Enter a public OAuth client ID on the connection screen or use a personal access token.
To register your own OAuth app, follow these steps.

1. Open https://github.com/settings/developers and create an **OAuth App**.
   Set the homepage to the app's URL (desktop: `http://127.0.0.1:47831`).
   GitHub requires an authorization callback URL in the registration form;
   `http://127.0.0.1:47831/github` is suitable, although Device Flow does not use it.
2. Enable **Device Flow** in that OAuth app's settings.
3. Set `VITE_GITHUB_CLIENT_ID` in `apps/web/.env.local` before building the web
   app. This is the public client ID; never put a client secret into Vite env
   variables. Alternatively, enter the client ID on the connection screen.
4. Open Tallyfox from the desktop shortcut or applications menu.
   Select **Connect GitHub account**, follow the GitHub link, enter the displayed
   code, and authorize. The screen automatically loads the dashboard afterward.

Dashboard links use the default HTTPS browser on Windows and `xdg-open` on Linux.
If clicks fail, close Tallyfox, install the latest build and reopen it so the
updated local service starts. Check the system default browser setting.
Hosted installs use ordinary new-tab links.

GitHub Device Flow works through the desktop service's origin-checked HTTP
bridge, so no client secret or remote authentication server is needed. The
OAuth app requests `repo read:org` for private repositories and organization
access. These scopes include repository write permissions, even though this
feature only reads GitHub data. Organizations may require OAuth app approval
and SSO authorization. Code expiry, declined authorization, cancellation,
revoked tokens, offline errors, rate limits, and partial results are surfaced
in the UI.

Desktop sign-in also requests `offline_access` so GitHub can issue a refresh
token. When the dashboard needs data, Tallyfox renews the token pair shortly
before expiry or retries once after a 401. If you connected with an older
version that saved only the access token, disconnect and sign in again once.
You will also need to reconnect if GitHub revokes access or the refresh token
expires. See [GitHub's token renewal guide](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#refreshing-an-access-token-with-a-refresh-token).

## Hosted browser installs

GitHub's OAuth endpoints require an authentication bridge for browser sign-in.
The static hosted app does not have one. Use **Connect with a personal access
token**, or launch the desktop app for device authorization. A classic token
with `repo` and `read:org` scopes supports the complete dashboard; repository
and organization policies still apply. Public-only access can use a token
with fewer permissions, with correspondingly limited results.

## Storage and disconnect

The access token and any refresh token are saved unencrypted in the device's
IndexedDB, separately from task data and excluded from backups. Dashboard results stay
in memory and are not stored in API history or service-worker caches. Requests
occur while visiting the dashboard, paginating, retrying, or refreshing.

**Disconnect** deletes the local credentials and clears the dashboard. To revoke the
OAuth grant, use https://github.com/settings/applications; revoke personal
access tokens at https://github.com/settings/tokens. Workspace restore does not
replace or disconnect the device's GitHub connection.

Protocol references:

- https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow
- https://docs.github.com/en/search-github/searching-on-github/searching-issues-and-pull-requests
