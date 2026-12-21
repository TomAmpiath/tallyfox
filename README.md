<h1 align="center">
  <img src="apps/web/public/pwa-192x192.png" width="72" height="72" alt="Tallyfox app icon">
  <br>
  Tallyfox
</h1>

<p align="center">
  <a href="https://github.com/TomAmpiath/tallyfox/releases/latest/download/Tallyfox-windows-x64-setup.exe"><img src="https://img.shields.io/badge/Download-Windows%20x64%20%28.exe%29-1769C2?style=for-the-badge" alt="Download the latest Tallyfox for Windows x64 (.exe)"></a>
  <a href="https://github.com/TomAmpiath/tallyfox/releases/latest/download/tallyfox_all.deb"><img src="https://img.shields.io/badge/Download-Debian%20%2F%20Ubuntu%20%28.deb%29-A61E4D?style=for-the-badge" alt="Download the latest Tallyfox for Debian or Ubuntu (.deb)"></a>
</p>

Plan a project on a Kanban board, schedule its tasks, and keep sketches and notes alongside the work. Tallyfox runs locally on your computer. You can start without an account.

![Website relaunch tasks grouped by status above a mountain lake in Alpine dark mode](docs/screenshots/board.png)

[Installation](#install) · [First project](#your-first-project) · [Backups](#backups-and-updates) · [Development](#development)

## Features

- **Home** shows the week's deadlines and progress across projects.
- **Board, list, calendar and timeline** show the same tasks from different angles. Filter by priority, status, label or due date.
- **Task details** bring together rich text, subtasks, dates and linked resources.
- **Pages and Whiteboard** give each project room for longer notes and diagrams. Use **Stickies** for quick reminders across projects.
- **APIs** lets you work with HTTP requests inside a project.
- **GitHub** optionally brings together your open pull requests, review requests and assigned issues.

## Install

Close Tallyfox before upgrading.

- **Windows x64** requires Edge or Chrome. Run the `Tallyfox-…-windows-x64-setup.exe` installer. The 1.4.1 installer is unsigned. Windows may show an unknown publisher warning. Verify the release checksums before installation. It includes Python and adds Start menu and desktop shortcuts for your account.
- **Debian or Ubuntu** requires Python 3.10 or newer and Chrome or Chromium. From the download folder, run `sudo apt install ./tallyfox_all.deb` using the actual filename. APT resolves the dependencies. Open **Tallyfox** from the applications menu or run `tallyfox`.

For automated downloads, the same files are available as Linux and Windows OCI packages. After signing in to GitHub Container Registry with package read access, run `oras pull ghcr.io/tomampiath/tallyfox-linux:1.4.1` or `oras pull ghcr.io/tomampiath/tallyfox-windows:1.4.1`.

Both packages start the local service automatically and register the `tallyfox-file:` link handler. Your workspace stays in your browser profile.

## Build from source

Install Git, Node.js 24.20 or newer and pnpm 11.24.0. Desktop integrations also use Python 3.10 or newer. If you already have Node and need pnpm, run `npm install --global pnpm@11.24.0`.

Build the web app once from PowerShell or a terminal.

```sh
git clone "REPOSITORY_URL" tallyfox
cd tallyfox
pnpm install --frozen-lockfile
pnpm --filter web build
```

### Windows

Install Edge or Chrome and Python with Tk. From the repository root in PowerShell, run the installer for your Windows account.

```powershell
.\scripts\install-windows.ps1
```

Open **Tallyfox** from Start or the desktop. The shortcut starts the local service and opens a dedicated browser profile. Keep the checkout in place and rerun the installer if you move it. Set `TALLYFOX_BROWSER` to the full browser executable path to override the default.

The installer also registers `tallyfox-file:` links. Check the displayed path before opening a file.

### Linux

Install Google Chrome or Chromium. On Debian and Ubuntu, install `python3-gi`, `gir1.2-gtk-3.0`, `desktop-file-utils`, `xdg-utils` and `wmctrl` for desktop integration.

```sh
# Optional, once per user
python3 scripts/install-local-file-handler.py

# Start the local service
python3 scripts/serve-local.py apps/web/dist
```

Leave the server running and open a second terminal in the repository root. Choose the command for your browser.

```sh
# Google Chrome
bash scripts/launch-desktop.sh

# Chromium
TALLYFOX_BROWSER="$(command -v chromium)" bash scripts/launch-desktop.sh
```

On subsequent launches, start the server and run the browser command again. Stop the server with Ctrl+C when finished.

### macOS

Use the browser build below and install the [PWA](apps/site/content/docs/data-and-privacy/offline-pwa.mdx) for a standalone window. A signed Mac download is not yet available. The [macOS desktop build](CONTRIBUTING.md#macos-desktop) is for development and testing.

### Browser only

After building, run `pnpm --filter web preview` and open the local URL printed by Vite.

Use the same browser profile, hostname and port each time to access the same workspace. The desktop launchers use separate profiles and a local service at `http://127.0.0.1:47831` for desktop integrations.

## Your first project

1. Open **Home** to explore the sample projects. Choose **Add project** in the sidebar to create your own.
2. Open the project and select **Backlog**. Use **+** in a column to add a task. Drag its card to another column as work progresses.
3. Open a card to set its priority and dates. Break a larger task into subtasks or use **Add existing** to link work already on the board.

![Task details showing dates, priority and three linked subtasks](docs/screenshots/task.png)

Use the view icons at the top right of **Backlog** to switch to **Calendar**. Tasks with dates appear on the month grid. Use **Today** to return to the current month.

![December calendar with scheduled tasks](docs/screenshots/calendar.png)

Open **Pages** for a project brief or **Whiteboard** for a sketch. Return to **Home** to see what is due across all projects.

![Home showing the current week and progress for two projects](docs/screenshots/home.png)

### Choose a theme

Open **Settings → Preferences → Theme** to choose from twelve palettes. Try **Slate** for a neutral workspace, **Alpine** for a mountain lake, or **Dune** for a desert sunset. The illustrations appear only on Kanban boards and work offline. Use the sun and moon switch in the sidebar to change between light and dark while keeping your palette.

![Website relaunch board with the Dune sunset in light mode](docs/screenshots/dune.png)

<details>
<summary>Preview four more illustrated themes</summary>

| Harbor · Dark                                                        | Blossom · Light                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Harbor lighthouse and sailboats](docs/screenshots/harbor.png)      | ![Blossom cherry flowers and pagoda](docs/screenshots/blossom.png) |
| **Aurora · Dark**                                                    | **Meadow · Light**                                                 |
| ![Aurora northern lights above a cabin](docs/screenshots/aurora.png) | ![Meadow windmill on rolling hills](docs/screenshots/meadow.png)   |

</details>

### Connect GitHub

[Install Tallyfox Desktop](https://github.com/apps/tallyfox-desktop/installations/new) once per organization for the selected repositories. Each teammate opens **GitHub** on desktop and selects **Connect GitHub account** to authorize read-only access to issues, pull requests and repository metadata.

Tallyfox stores the token unencrypted in the current browser profile and excludes it from workspace backups. Only connect on a trusted device. GitHub and external API requests require network access.

## Backups and updates

Tallyfox saves your workspace in the browser's IndexedDB. Clearing site data or deleting the profile can erase your work. Backups include API request credentials and history. Keep passphrase protection enabled for sensitive workspaces. Use **Local data** in the sidebar to export a backup. To move between computers or profiles, open **Settings → Data** in the destination workspace and restore the backup.

Existing installations keep their original profile folder. Leave it in place when upgrading.

The default desktop profiles live in `%LOCALAPPDATA%\Tallyfox\profile` on Windows and `~/.local/share/tallyfox/chrome-profile` on Linux.

Before updating, export a backup and close the app. For a packaged installation, install the newer release over the current version. For a source checkout, run the following commands and reopen Tallyfox.

```sh
git pull --ff-only
pnpm install --frozen-lockfile
pnpm --filter web build
```

## Documentation

- [GitHub sign-in and permissions](docs/github-integration.md)
- [Link local files in Pages](docs/local-file-links.md)
- [Contributing and release builds](CONTRIBUTING.md#releases)

Run `pnpm --filter site dev` to read the [full guides locally](http://localhost:4321/docs/). Publishing a desktop release leaves hosting the web app and docs site up to you.

## Development

To ship installers, publish a GitHub release or prerelease using a numeric version tag such as `v1.2.3` or `v1.2.3-rc.1`. The **Desktop installers** workflow attaches both packages after their smoke tests pass. Draft releases and tag pushes alone do not trigger it. Use **Actions → Desktop installers → Run workflow** on a branch to build test artifacts at version `0.0.0` without publishing. Dispatching against a version tag builds installers for that version. See [release signing](CONTRIBUTING.md#release-signing).

| Command                  | Purpose                                     |
| ------------------------ | ------------------------------------------- |
| `pnpm --filter web dev`  | Run the React app at http://localhost:5173  |
| `pnpm --filter web test` | Run the web tests with Vitest               |
| `pnpm --filter web lint` | Check the web source with ESLint            |
| `pnpm --filter site dev` | Run the Astro site at http://localhost:4321 |

The app lives in [apps/web](apps/web), the static site in [apps/site](apps/site), and the desktop launchers in [scripts](scripts).

[MIT license](LICENSE)
