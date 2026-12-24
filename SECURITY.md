# Security policy

## Supported deployment

Security updates apply to the current version deployed from `main` to GitHub Pages
(`https://tecnf.github.io/kong-card/`). The site is a static client-side app; there is no backend
server operated by this repository.

## Reporting a vulnerability

Please report suspected vulnerabilities privately using GitHub's
[private vulnerability reporting](https://github.com/TecNF/kong-card/security/advisories/new)
rather than opening a public issue. Include steps to reproduce and the affected commit or deploy.
Do not include real credentials in a report.

## Security model

- **Firebase web API key:** `src/firebase.config.ts` contains a Firebase **browser** API key
  (`AIza…`). This key is public by design and is bundled into the site's JavaScript; it identifies
  the project and does not authorize access to data. `.github/secret_scanning.yml` excludes this one
  file from secret scanning so the alert does not recur. Do **not** commit service-account keys,
  private keys, or admin credentials to this repository.
- **What protects data:** API and HTTP referrer restrictions on the browser key in Google Cloud,
  Firebase Authentication authorized domains, `firestore.rules` (deny-by-default; each signed-in
  user can read/write only `/saves/{uid}` with validated fields and size), and Firebase App Check.
  See `docs/ACCOUNTS-SETUP.md` §6 for the exact console settings.
- **Dependencies:** keep `npm audit` clean. Vite is pinned to 7.3.8 (fixes critical dev-server RCE
  GHSA-p4f5-76q4-ffq7 / CVE-2026-140097); `vite.config.ts` binds the dev server to `0.0.0.0` for
  previews, so an unpatched Vite dev server would be network-exposed.
- **Emergency switch:** setting `apiKey` or `projectId` to `""` in `src/firebase.config.ts` disables
  accounts and cloud sync without deleting any local or cloud saves.

## Out of scope

- Automated scanners flagging the public Firebase web API key by its `AIza…` prefix when the key
  is restricted as documented above.
- Content of third-party YouTube channel names, avatars and video thumbnails loaded at runtime.
