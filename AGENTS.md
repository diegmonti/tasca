# Preparing a Tasca release

These instructions apply throughout the repository. Run commands from the root with Node.js 22 or later. GitHub Pages publishes `docs/` directly from `main`.

## Choose a version

Check the current version with `npm pkg get version`. Follow semantic versioning (`MAJOR.MINOR.PATCH`). The examples start at 1.3.0.

| Increment | When to use it | Example |
| --- | --- | --- |
| `patch` | Backward-compatible fixes | 1.3.1 |
| `minor` | Backward-compatible features | 1.4.0 |
| `major` | Breaking changes for users or integrations | 2.0.0 |

Use the highest applicable increment once per release. Leave the app version unchanged for work limited to documentation, tests or CI.

## Prepare the release

1. Check `git status --short` and whether the release number has already changed. If needed, run `npm version patch --no-git-tag-version`, substituting `minor` or `major` as appropriate. This updates `package.json` and `package-lock.json` without creating a commit or tag. Check both the root `version` and `packages[""].version` in the lockfile.
2. Copy the exact version without a leading `v` into `#appVersion` in `docs/index.html`. At the top of **What’s new in Tasca**, add the same version and a short description of visible changes in English. Include the Italian translation in `docs/i18n.js`. Keep earlier entries.
3. Update affected instructions in `README.md`, including the version to check after updating. Preserve historical version references.
4. After the last change to published assets, run `node scripts/offline.cjs`. Include `docs/sw.js` in the same commit as the resources. Repeat the command before testing if you edit HTML, styles, scripts or other cached files again.

## Cache and card data

- File contents determine the cache revision. The generator owns the section of `docs/sw.js` through `// End of generated manifest`. Service worker logic follows that marker.
- The generator only handles files directly under `docs/` with extensions listed in `scripts/offline.cjs`. Extend the generator and tests when adding subfolders or new resource types needed offline. Keep `docs/.nojekyll` and `docs/CNAME`.
- The app version is independent of the data schema. Change storage keys in `docs/storage.js` and backup or link formats in `docs/wallet.js` only when the corresponding format changes. Provide migration, backward compatibility and restore tests. Keep original data until the new copy is saved successfully. Use only test cards in tests.

## Verify and publish

In a fresh environment run `npm ci` and `npx playwright install --with-deps chromium`. See [tests/README.md](tests/README.md) to use an existing browser or test Firefox and WebKit.

```sh
npm test
npm run test:browser
git diff --check
git status --short
```

`tests/offline.cjs` checks the npm version against the interface and detects a stale manifest. `tests/browser/updates.spec.cjs` checks upgrades between two releases, deferral and preservation of an open edit in another tab.

Include code, metadata, release notes, service worker and relevant tests in the release commit. Publish to `main` when requested. After pushing, verify GitHub Actions and the Pages deployment. On [Tasca](https://tasca.frugo.org/), open Help and settings, choose **Check for updates**, apply the release and verify the version, saved cards and offline reopening. Clients predating update notifications may need to close all Tasca windows after downloading and reopen the app.
