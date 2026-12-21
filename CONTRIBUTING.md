# Contributing to tallyfox

Thanks for your interest in contributing! This guide covers local setup, development commands, project conventions, and how to land a change.

## Prerequisites

- **Node.js ≥ 24.20** — required by the root `engines` field.
- **pnpm 11.24.0** — pinned in `package.json`. Enable it with [Corepack](https://nodejs.org/api/corepack.html) if it is not already available:

```bash
corepack enable
```

## Getting started

```bash
git clone "REPOSITORY_URL" tallyfox
cd tallyfox
pnpm install --frozen-lockfile
```

## Development

```bash
pnpm dev
```

Open the [web app](http://localhost:5173) or the [Astro docs site](http://localhost:4321). For packaged desktop builds, see [Installation](README.md#install).

The app is local-first: data lives in the browser's IndexedDB through Dexie. Fresh databases are seeded with a demo workspace so first-time visitors can explore the app. To wipe and reseed it from the browser console (dev server only), run:

```js
await resetTallyfoxToSeed();
```

## Commands

Run these from the repository root:

| Command       | Description                                               |
| ------------- | --------------------------------------------------------- |
| `pnpm dev`    | Start Vite and Astro.                                     |
| `pnpm build`  | Check and build the web app and documentation site.       |
| `pnpm lint`   | Run ESLint across the workspace.                          |
| `pnpm test`   | Run all Vitest suites.                                    |
| `pnpm format` | Format TypeScript, TSX, and Markdown files with Prettier. |

Run the web tests and the Python desktop browser test separately.

```bash
pnpm --filter web test
python scripts/test_browser.py
```

## Project layout

- `apps/web/` — the local-first app with React 19, Vite, TanStack Router, Tailwind CSS 4, PWA.
  - `src/routes/` — TanStack Router file-based routes. `src/routeTree.gen.ts` is generated; never edit it by hand.
  - `src/lib/db/` — the Dexie data layer. All reads and writes go through here.
  - `src/lib/editor/` — TipTap rich text.
  - `src/lib/backup/` — export/import.
  - `src/components/` — feature components and shadcn/ui primitives.
  - `src/store/` — Zustand stores.
- `apps/site/content/docs/` holds the MDX guides. Add new pages to the relevant `meta.json` and check them with `pnpm --filter site build`.
- `scripts/` contains desktop launchers and the local HTTP service.
- `packaging/` contains Debian and Windows installer sources.
- `packages/` — shared ESLint and TypeScript config.
- `docs/agents/` — notes for agent workflows (issue tracker and domain docs).

## Development guidelines

- **Stay local-first.** Do not add network calls or server state. Persistence belongs in `apps/web/src/lib/db/`.
- **Never edit generated files.** `apps/web/src/routeTree.gen.ts` is produced by the TanStack Router plugin.
- **Keep type safety strict.** The project enables `noUnusedLocals`, `noUnusedParameters`, and `noImplicitReturns`.
- **Web tests run in Node.** `fake-indexeddb` replaces IndexedDB via `apps/web/src/lib/db/test-db.ts`. The Vitest config intentionally does not reuse `vite.config.ts`.
- **Mind the PWA precache.** Chunks over 400 kB — the Excalidraw/whiteboard subtree — are excluded from install-time precache and served through CacheFirst runtime caching. Read the comment in `apps/web/vite.config.ts` before changing Workbox options.
- **Theme with CSS variables.** Dark mode tokens live in `apps/web/src/index.css`.

## Environment variables

No environment variables are required to run or build the app.

`VITE_APP_ENABLE_PWA=true` is optional and only enables PWA behavior in the dev server:

```bash
VITE_APP_ENABLE_PWA=true pnpm dev
```

Do not commit `.env` files; they are gitignored.

## Submitting a pull request

1. For non-trivial changes, open an issue first so the approach can be discussed.
2. Fork the repository and create a branch from `main`.
3. Keep each pull request focused on one problem. Avoid unrelated refactors or formatting-only churn.
4. Include tests and documentation updates when the change warrants them.
5. Run `pnpm lint`, `pnpm test`, and `pnpm build` before pushing.
6. Open the pull request against `main` with a clear description of the problem and solution.

## Releases

Publishing a release or prerelease with a tag such as `v1.2.3` or `v1.2.3-rc.1` runs [Desktop installers](.github/workflows/installers.yml). GitHub Actions builds the web app, checks its bundle budget, tests the desktop browser handler and smoke-tests both packages before attaching the DEB, Windows EXE and SHA-256 checksums to the release. It also publishes the installers to GitHub Packages as versioned OCI artifacts and checks the downloaded files against the same checksums. Before tagging, update the app version in `apps/web/package.json` and the versioned download links in the README.

For a test build, choose **Actions > Desktop installers > Run workflow** and leave `mirror_tag` empty. Download the `linux` and `windows` artifacts from the run. Manual builds on branches use version `0.0.0` and leave releases unchanged. To republish the existing package files without rebuilding them, enter a release tag in `mirror_tag`. The workflow downloads both release assets, checks their hashes and mirrors them to GitHub Packages. Check that the repository sidebar lists both packages, since GitHub can omit the linked repository from private package API responses. Pushing to `main` does not publish the app or docs site.

## Release signing

For a signed release, push a version tag, then run `gh workflow run installers.yml --ref v1.4.0` with the intended tag. Download the tested `windows` and `linux` artifacts for that run. Sign the EXE locally using your code-signing certificate. Keep its private key on the signing machine.

Verify the signature and generate `SHA256SUMS` from the final DEB and signed EXE, in that order, using `sha256sum *.deb *.exe > SHA256SUMS` in the download directory. Attach both installers and the checksum file to the draft before publishing. The release workflow preserves staged files when the checksum manifest exists, checks both hashes and mirrors those exact files to GitHub Packages. Without staged files, it builds and uploads unsigned installers.

Tallyfox 1.4.0 uses the self-signed Tallyfox Private Builds certificate with SHA-256 fingerprint `EC56976ABB2F302EE46E8CAF8796AE6CD93BFB60D1AC2E7DB00AB0D60E451C1D`. Windows does not trust this certificate by default.

## macOS desktop

The macOS launcher uses Chrome, Edge or Chromium in a dedicated profile under `~/Library/Application Support/Tallyfox/profile`. The app includes its own Python runtime and uses the same loopback address as the Windows and Linux packages. Quit the dedicated browser to stop the service. File links require confirmation.

On a Mac with Xcode and Python 3.12, build the web app and use an isolated Python environment from the repo root.

```sh
pnpm --filter web build
python3.12 -m venv .scratch/mac-build
source .scratch/mac-build/bin/activate
python3 -m pip install -r packaging/macos-requirements.txt
bash packaging/macos.sh --test
```

The test mounts a temporary DMG, checks the packaged app and discards the image. Manual runs of **Desktop installers** repeat this on Apple silicon and Intel. No test DMG is uploaded.

### Signing a Mac release

Use a Mac with a **Developer ID Application** identity and private key in Keychain. Configure a Keychain profile using `xcrun notarytool store-credentials tallyfox`. Keep credentials out of the checkout. Follow [Apple's notarization guide](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution).

```sh
export MACOS_SIGN_IDENTITY="Developer ID Application: Your Name (TEAMID)"
export MACOS_NOTARY_PROFILE=tallyfox
bash packaging/macos.sh --release
```

Build once on each target architecture. Only release mode writes a DMG to `out/`. It requires successful signing, notarization, ticket stapling and Gatekeeper assessment of both the app and disk image. Verify the downloaded image on a clean Mac before distributing it. Mac downloads are separate from the Windows and Linux release workflow.

## Reporting bugs and requesting features

Include a clear description, reproduction steps, and any relevant screenshots or console output.

## License

Tallyfox is released under the [MIT License](./LICENSE). By contributing, you agree that your contributions will be licensed under the same terms.
