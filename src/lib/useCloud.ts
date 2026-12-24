import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { cloudReady, errorText, loadBase, pushPull, signOutAccount, storeBase, watchAccount, type Account } from "./cloud";
import { award } from "./achievements";
import { SAVE_KEY, emptySave, parseSave, persist, type SaveData } from "./gacha";
import { canonical, merge3 } from "./merge";

export type SyncState = "idle" | "syncing" | "synced" | "error";

function stored(): SaveData | null {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

async function oneTabAtATime(job: () => Promise<boolean>): Promise<boolean> {
  return navigator.locks ? await navigator.locks.request("hkcard.sync", job) : job();
}

export function useCloud(save: SaveData, setSave: Dispatch<SetStateAction<SaveData>>) {
  const [account, setAccount] = useState<Account | null>(null);
  const [state, setState] = useState<SyncState>("idle");
  const [error, setError] = useState("");
  const latest = useRef(save);
  latest.current = save;
  const uid = useRef<string | null>(null);
  const running = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    if (!cloudReady) return;
    return watchAccount((a) => {
      uid.current = a?.uid ?? null;
      setAccount(a);
      if (!a) setState("idle");
    });
  }, []);

  const sync = useCallback(
    async (pull: boolean): Promise<boolean> => {
      while (running.current) await running.current;
      const who = uid.current;
      if (!who) return false;
      // Tabs of one browser share the save, so only one may sync at a time, and
      // each reads the stored copy: its own may be a moment behind.
      const job = oneTabAtATime(async () => {
        const base = loadBase() ?? emptySave();
        const sent = stored() ?? latest.current;
        if (!pull && canonical(sent) === canonical(base)) return true;
        setState("syncing");
        try {
          const merged = await pushPull(who, sent, base);
          if (uid.current !== who) return false;
          // anything drawn while the request was running is kept on top
          const now = stored() ?? latest.current;
          const next = award(merge3(sent, now, merged));
          persist(next);
          storeBase(merged);
          if (canonical(next) !== canonical(latest.current)) {
            latest.current = next;
            setSave(next);
          }
          setError("");
          setState("synced");
          return true;
        } catch (e) {
          setError(errorText(e));
          setState("error");
          return false;
        }
      });
      running.current = job;
      const ok = await job;
      running.current = null;
      return ok;
    },
    [setSave],
  );

  // on sign-in, on returning to the page, and when the connection is back
  const id = account?.uid;
  useEffect(() => {
    if (!id) return;
    void sync(true);
    let last = Date.now();
    const onShow = () => {
      if (document.visibilityState === "hidden") return void sync(false);
      if (Date.now() - last < 3000) return;
      last = Date.now();
      void sync(true);
    };
    const onOnline = () => void sync(true);
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", onShow);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", onShow);
      window.removeEventListener("online", onOnline);
    };
  }, [id, sync]);

  // shortly after a change
  useEffect(() => {
    if (!id) return;
    const t = window.setTimeout(() => void sync(false), 2500);
    return () => window.clearTimeout(t);
  }, [id, save, sync]);

  /** Upload, then return this browser to a clean visitor save. False if the upload failed. */
  const signOut = useCallback(async () => {
    if (!(await sync(false))) return false;
    await signOutAccount();
    uid.current = null;
    storeBase(null);
    const fresh = emptySave();
    latest.current = fresh;
    persist(fresh);
    setSave(fresh);
    return true;
  }, [setSave, sync]);

  return { account, state, error, sync, signOut };
}
