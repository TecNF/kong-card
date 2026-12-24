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
   (only the domain: no `https://` and no `/hk-card/`).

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
   These four values are meant to be public, so committing them to GitHub is fine.
4. Commit and push. The round account button appears once the site has been republished.

## 5. Check it

1. Sign in on your computer and draw a card. Wait until the account window says **已同步**.
2. Sign in with the same account on your phone. The same cards should appear.

## Good to know

- **Free limits:** 50,000 reads and 20,000 writes a day, and 1 GiB stored. Each sync uses one read and up to one write.
  If you go over without billing enabled, sync stops until the daily reset; the game itself keeps working.
- **When it syncs:** a few seconds after a change, when the page is hidden, and when the player returns to it.
- **Deleting an account:** players can do this themselves in the account window.
- **Privacy:** signed-in players' email addresses are stored in your Firebase project, so you are responsible for them.
