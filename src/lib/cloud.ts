import { firebaseConfig } from "../firebase.config";
import { parseSave, type SaveData } from "./gacha";
import { canonical, merge3 } from "./merge";

const emulator = import.meta.env.VITE_FIREBASE_EMULATOR === "1";
export const cloudReady = emulator || !!(firebaseConfig.apiKey && firebaseConfig.projectId);

export interface Account {
  uid: string;
  name: string;
  email: string;
}

type Sdk = Awaited<ReturnType<typeof start>>;
let sdk: Promise<Sdk> | null = null;

async function start() {
  const [app, auth, db] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore/lite")]);
  const a = app.initializeApp(emulator ? { apiKey: "demo", projectId: "demo-kong", authDomain: "localhost", appId: "demo" } : firebaseConfig);
  const user = auth.getAuth(a);
  const store = db.getFirestore(a);
  if (emulator) {
    auth.connectAuthEmulator(user, "http://127.0.0.1:9099", { disableWarnings: true });
    db.connectFirestoreEmulator(store, "127.0.0.1", 8085);
  }
  user.languageCode = "zh-HK";
  return { auth, db, user, store };
}

/** Load the account code. Call before showing a sign-in button, so the pop-up opens straight from the click. */
export function loadCloud(): Promise<Sdk> {
  sdk ??= start().catch((e) => {
    sdk = null;
    throw e;
  });
  return sdk;
}

export function watchAccount(cb: (a: Account | null) => void): () => void {
  let stop = () => {};
  let dead = false;
  loadCloud().then(
    ({ auth, user }) => {
      if (!dead) stop = auth.onAuthStateChanged(user, (u) => cb(u && { uid: u.uid, name: u.displayName ?? "", email: u.email ?? "" }));
    },
    () => !dead && cb(null),
  );
  return () => {
    dead = true;
    stop();
  };
}

export const signInGoogle = ({ auth, user }: Sdk) => auth.signInWithPopup(user, new auth.GoogleAuthProvider());
export const signInEmail = ({ auth, user }: Sdk, email: string, pw: string) => auth.signInWithEmailAndPassword(user, email, pw);
export const signUpEmail = ({ auth, user }: Sdk, email: string, pw: string) => auth.createUserWithEmailAndPassword(user, email, pw);
export const resetPassword = ({ auth, user }: Sdk, email: string) => auth.sendPasswordResetEmail(user, email);

export async function signOutAccount() {
  const { auth, user } = await loadCloud();
  await auth.signOut(user);
}

/** Delete the stored save, then the account itself. */
export async function deleteAccount() {
  const { auth, db, user, store } = await loadCloud();
  const u = user.currentUser;
  if (!u) return;
  // Firebase refuses to delete an account after an old sign-in; find out before removing the save
  const age = Date.now() - Date.parse(u.metadata.lastSignInTime ?? "0");
  if (age > 4 * 60_000) throw Object.assign(new Error(), { code: "auth/requires-recent-login" });
  await db.deleteDoc(db.doc(store, "saves", u.uid));
  await auth.deleteUser(u);
}

// ── sync ───────────────────────────────────────────────────────

const BASE_KEY = "hkcard.base.v1";

/** The save this browser last agreed with the account. */
export function loadBase(): SaveData | null {
  try {
    return parseSave(localStorage.getItem(BASE_KEY));
  } catch {
    return null;
  }
}
export function storeBase(s: SaveData | null) {
  try {
    if (s) localStorage.setItem(BASE_KEY, JSON.stringify(s));
    else localStorage.removeItem(BASE_KEY);
  } catch {
    /* ignore */
  }
}

/** Merge this browser's changes into the account and return the result. */
export async function pushPull(uid: string, local: SaveData, base: SaveData): Promise<SaveData> {
  const { db, store } = await loadCloud();
  const ref = db.doc(store, "saves", uid);
  return db.runTransaction(store, async (tx) => {
    const snap = await tx.get(ref);
    const remote = snap.exists() ? parseSave(snap.data().data) : null;
    const merged = remote ? merge3(base, local, remote) : local;
    if (!remote || canonical(merged) !== canonical(remote)) tx.set(ref, { data: JSON.stringify(merged), updatedAt: db.serverTimestamp() });
    return merged;
  });
}

export function errorText(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code)) return "";
  if (/popup-blocked/.test(code)) return "瀏覽器封鎖咗彈出視窗。請允許彈出視窗再試。";
  if (/invalid-credential|wrong-password|user-not-found/.test(code)) return "電郵或密碼唔啱。";
  if (/email-already-in-use/.test(code)) return "呢個電郵已經有帳戶，請直接登入。";
  if (/weak-password/.test(code)) return "密碼最少要 6 個字元。";
  if (/invalid-email/.test(code)) return "電郵格式唔啱。";
  if (/too-many-requests/.test(code)) return "試得太多次，請等一陣再試。";
  if (/requires-recent-login/.test(code)) return "為咗安全，請先登出再登入一次，然後再刪除帳戶。";
  if (/unauthorized-domain|operation-not-allowed|configuration-not-found/.test(code)) return "網站嘅登入設定未完成，請通知網站管理員。";
  if (/permission-denied/.test(code)) return "帳戶資料庫未設定好，請通知網站管理員。";
  return "連線有問題，請檢查網絡再試。";
}
