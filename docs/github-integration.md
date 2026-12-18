# GitHub account integration

Open **GitHub** below Pages in the sidebar. The dashboard shows authored open
pull requests, pending review requests, and assigned open issues across all
repositories available to the app and connected account. Each list has pagination and a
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

## Connect on desktop

1. An organization owner or authorized installer can [install Tallyfox Desktop](https://github.com/apps/tallyfox-desktop/installations/new) once for the organization and select repositories. Members can request installation where allowed. Repeat for each organization or personal account with private repositories.
2. Each teammate opens **GitHub** in Tallyfox desktop, selects **Connect GitHub account**, follows **Continue on GitHub** and enters the displayed code. Authorize Tallyfox Desktop with your own account. Complete organization SSO if required.
3. Select **Refresh**. Private results require both your existing access and an installation covering the repository. Use **Install or request access** if a repository is missing.

The shared GitHub.com app can only read issues, pull requests and repository metadata. No teammate needs a developer registration or personal token. Sign-in requires the desktop launcher and does not support GitHub Enterprise Server or the hosted web app.

Version 1.2.0 clears previous GitHub connections on first launch. Sign in again once. To retire old credentials, revoke the previous grant in [OAuth settings](https://github.com/settings/applications) or delete the [personal token](https://github.com/settings/tokens) if no other tool needs it.

Before sign-in the local bridge checks the public registration against app ID 6286036, owner ID 74437170 and the exact read-only permissions. Device authorization requests offline_access for [automatic token renewal](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens). No client secret is distributed.

## Disconnect

Tallyfox stores access and refresh tokens unencrypted in this browser profile and excludes them from workspace backups. **Disconnect** removes them from this device. To revoke your authorization, open [Authorized GitHub Apps](https://github.com/settings/apps/authorizations). Organization owners manage installations separately.
