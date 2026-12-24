# Switch on accounts and sync

Until you do this, Kong-Card works as a visitor-only site and shows no sign-in button.
You need a Google account. Firebase has a free quota that needs no billing (see the limits below).

Menu names in the Firebase console change from time to time, so look for the closest match.

## 1. Create the project

1. Open https://console.firebase.google.com and click **Add project** (or **Create a project**).
2. Name it, for example `kong-card`. Google Analytics is not needed.

## 2. Turn on sign-in

1. Open **Security > Authentication** and click **Get started**.
2. In **Sign-in method**, enable **Google**, choose a support email, then **Save**.
3. Enable **Email/Password** too, then **Save**. Leave "Email link" off.
4. In **Settings > Authorized domains**, click **Add domain** and enter `YOUR-USERNAME.github.io`
   (only the domain: no `https://` and no `/hk-card/`). For this repository that is `tecnf.github.io`;
   `localhost` is already there for local development.

## 3. Create the database

1. Open **Databases & Storage > Firestore** and click **Create database**.
2. Choose the Standard edition, a location near your players (`asia-east2` is Hong Kong), and **Production mode**.
   Choose carefully: the location cannot be changed later.
3. Open the **Rules** tab, delete what is there, paste everything from `firestore.rules`, then **Publish**.
   Do not skip this. The rules let each player open only their own save.

## 4. Connect the site

1. Open **Project settings** (the gear icon). Under **Your apps**, click the web icon `</>`.
2. Enter a nickname and register the app. You do not need Firebase Hosting.
3. Copy `apiKey`, `authDomain`, `projectId` and `appId` into `src/firebase.config.ts`.
   These four values are meant to be public, so committing them to GitHub is fine —
   but the key still needs the restrictions in section 6 below.
4. Commit and push. The round account button appears once the site has been republished.

## 5. Check it

1. Sign in on your computer and draw a card. Wait until the account window says **已同步**.
2. Sign in with the same account on your phone. The same cards should appear.

## 6. Secure the public API key (and the security alert)

`apiKey` in `src/firebase.config.ts` starts with `AIza`, so GitHub Secret Scanning and Google Cloud
may report it as an exposed "Google API key". This is expected: a Firebase **web** API key is public
by design and is shipped in the browser's JavaScript to every player. It only identifies the project;
it does **not** grant access to data. Do not try to hide it in a `VITE_` environment variable
(Vite still bundles it into the site) or rewrite git history to erase it.

What actually protects the project is the restrictions on that key plus your rules:

1. **Restrict the key in Google Cloud:** open **APIs & Services > Credentials** and edit the
   `AIza…` browser key.
   - **API restrictions:** choose **Restrict key** and allow only the Firebase APIs this site uses
     (Identity Toolkit / Token Service, Firebase Installations, and Firestore/Datastore if your SDK
     version requires it). Never leave it on **Don't restrict key**, and never include the
     Generative Language / Gemini API — anyone with the key could bill those calls to you.
   - **Application restrictions:** choose **HTTP referrers (websites)** and add
     `https://tecnf.github.io/*` (or your own Pages domain) and `http://localhost:5173/*`.
     Referrers can be spoofed by scripts outside a browser, so treat this as friction, not the
     security boundary.
2. **Check Authentication:** in **Authentication > Settings > Authorized domains**, keep only your
   Pages domain and `localhost`; in **Sign-in method**, keep only the providers the site uses.
3. **Publish the rules:** step 3 of this guide. `firestore.rules` is deny-by-default and allows
   each signed-in player to reach only `/saves/{uid}`.
4. **Turn on App Check:** in **Build > App Check**, register the web app with reCAPTCHA Enterprise
   (or reCAPTCHA v3), then enforce it for Firestore (and Authentication where supported). This
   stops scripts that copy the public key from calling your backend freely.
5. **Close the alert:** after the restrictions are in place, resolve the GitHub secret-scanning
   alert as **false positive / won't fix** with that reason. `.github/secret_scanning.yml` already
   ignores `src/firebase.config.ts` so it will not fire again; keep real secrets out of that file
   (the ignore also exempts it from push protection).
6. **Rotate only if necessary:** if the key was unrestricted, used with other APIs, or you see
   abuse, create a new restricted browser key, replace `apiKey` in `src/firebase.config.ts`,
   redeploy, then disable and delete the old key. Rotating does not remove the old value from git
   history — it just makes it stop working.

**Kill switch:** setting `apiKey` or `projectId` to `""` in `src/firebase.config.ts` turns accounts
off and returns the site to visitor-only mode without deleting any local or cloud saves.

## 7. Troubleshooting

- **Blank page after deploying:** first check the deploy run in **Actions** — the workflow must pass
  `npm ci`, `npm run build`, `upload-pages-artifact` and `deploy-pages`, and the Pages site status
  must be `built`. Then open the browser's DevTools Console: a blank React screen means an uncaught
  startup error or a JS file that failed to load. Check that the served `index.html` is the full
  ~1.5 MB single-file bundle.
- **Need to recover immediately:** use GitHub's **Revert** button on the merged PR, or set
  `apiKey: ""` in `src/firebase.config.ts` as a kill switch. Both bring back the site without
  deleting local or cloud saves; Pages republishes from `main` within a couple of minutes.
- **`auth/unauthorized-domain` ("網站嘅登入設定未完成"):** add the exact host (for example
  `tecnf.github.io`, no `https://` or path) under **Authentication > Settings > Authorized domains**.
- **`permission-denied` ("帳戶資料庫未設定好"):** `firestore.rules` has not been published, or the
  write does not match the per-uid `/saves/{uid}` rule. Re-publish the rules from `firestore.rules`.
- **`auth/requires-recent-login` when deleting an account:** sign out, sign in again, then delete.
- **Local development:** use `VITE_FIREBASE_EMULATOR=1 npm run dev` so tests do not write to the
  live Firestore database.

## Good to know

- **Free limits:** 50,000 reads and 20,000 writes a day, and 1 GiB stored. Each sync uses one read and up to one write.
  If you go over without billing enabled, sync stops until the daily reset; the game itself keeps working.
- **When it syncs:** a few seconds after a change, when the page is hidden, and when the player returns to it.
- **Deleting an account:** players can do this themselves in the account window.
- **Privacy:** signed-in players' email addresses are stored in your Firebase project, so you are responsible for them.
