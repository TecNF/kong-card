import { useEffect, useState, type FormEvent } from "react";
import { CloudCheck, CloudOff, LogOut, RefreshCw } from "lucide-react";
import { cloudReady, deleteAccount, errorText, loadCloud, resetPassword, signInEmail, signInGoogle, signUpEmail, storeBase } from "../lib/cloud";
import type { useCloud } from "../lib/useCloud";
import { uniqueOwned, type SaveData } from "../lib/gacha";
import Modal from "./Modal";

type Sdk = Awaited<ReturnType<typeof loadCloud>>;

export default function AccountDialog({ cloud, save, leaving, onClose }: { cloud: ReturnType<typeof useCloud>; save: SaveData; leaving: boolean; onClose: () => void }) {
  const signedIn = !!cloud.account;
  return (
    <Modal title={signedIn ? "我的帳戶" : leaving ? "走之前，儲存收藏？" : "登入同步收藏"} onClose={onClose}>
      {!cloudReady ? (
        <p className="text-sm leading-relaxed text-white/80">
          帳戶功能未啟用。網站管理員完成 <b>docs/ACCOUNTS-SETUP.md</b> 嘅步驟之後，玩家就可以喺呢度登入。訪客睇唔到呢個按鈕，只有開發預覽會顯示。
        </p>
      ) : signedIn ? (
        <SignedIn cloud={cloud} save={save} onClose={onClose} />
      ) : (
        <SignIn save={save} leaving={leaving} onClose={onClose} />
      )}
    </Modal>
  );
}

const field = "h-12 w-full rounded-xl border border-white/20 bg-white/[0.06] px-3.5 text-base outline-none placeholder:text-white/50 focus:border-pink-400";

function SignIn({ save, leaving, onClose }: { save: SaveData; leaving: boolean; onClose: () => void }) {
  const [sdk, setSdk] = useState<Sdk | null>(null);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const n = uniqueOwned(save);

  useEffect(() => {
    loadCloud().then(setSdk, (e) => setMsg(errorText(e)));
  }, []);

  const run = async (job: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    setMsg("");
    try {
      await job();
      if (done) setMsg(done);
    } catch (e) {
      setMsg(errorText(e));
    }
    setBusy(false);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (sdk) void run(() => (mode === "in" ? signInEmail : signUpEmail)(sdk, email.trim(), pw));
  };

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-white/80">
        {n > 0 ? <>你嘅 <b className="text-amber-200">{n.toLocaleString()} 款卡</b>同 <b className="text-amber-200">{save.points} pts</b> 而家只存喺呢個瀏覽器。</> : null}
        登入之後，喺手機、電腦都可以打開同一個收藏。
      </p>
      <button
        onClick={() => sdk && run(() => signInGoogle(sdk))}
        disabled={!sdk || busy}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-white text-base font-bold text-[#1f1f1f] hover:bg-white/90 disabled:opacity-60"
      >
        <GoogleMark /> 用 Google 登入
      </button>
      <form onSubmit={submit} className="space-y-2.5 border-t border-white/12 pt-4">
        <input className={field} type="email" required autoComplete="email" aria-label="電郵" placeholder="電郵" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input
          className={field}
          type="password"
          required
          minLength={6}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          aria-label="密碼"
          placeholder="密碼（最少 6 個字元）"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
        />
        <button disabled={!sdk || busy} className="btn-primary h-12 w-full rounded-xl text-base font-black text-white">
          {busy ? "處理緊…" : mode === "in" ? "用電郵登入" : "開新帳戶"}
        </button>
        <div className="flex justify-between text-sm text-pink-200">
          <button type="button" className="py-2 underline underline-offset-4" onClick={() => setMode(mode === "in" ? "up" : "in")}>
            {mode === "in" ? "未有帳戶？開新帳戶" : "已有帳戶？登入"}
          </button>
          {mode === "in" && (
            <button
              type="button"
              className="py-2 underline underline-offset-4"
              onClick={() => (email.includes("@") && sdk ? run(() => resetPassword(sdk, email.trim()), "如果呢個電郵有帳戶，重設密碼嘅連結已經寄出。") : setMsg("先填電郵，再撳忘記密碼。"))}
            >
              忘記密碼
            </button>
          )}
        </div>
      </form>
      <p role="status" className={`text-sm font-bold text-amber-200 ${msg ? "" : "hidden"}`}>
        {msg}
      </p>
      <button onClick={onClose} className="btn-ghost h-12 w-full rounded-xl text-sm font-bold text-white/85">
        {leaving ? "唔使，保留喺呢個瀏覽器" : "繼續做訪客"}
      </button>
    </div>
  );
}

function SignedIn({ cloud, save, onClose }: { cloud: ReturnType<typeof useCloud>; save: SaveData; onClose: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const { account, state, error } = cloud;
  const bad = state === "error";

  const out = async () => {
    setBusy(true);
    const ok = await cloud.signOut().catch(() => false);
    setBusy(false);
    if (ok) onClose();
    else setMsg("未能上載最新收藏，所以未登出。請檢查網絡再試。");
  };
  const remove = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      storeBase(null);
      onClose();
    } catch (e) {
      setMsg(errorText(e));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="truncate text-lg font-black">{account!.name || account!.email}</p>
        {account!.name && <p className="truncate text-sm text-white/70">{account!.email}</p>}
      </div>
      <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${bad ? "border-amber-300/50" : "border-emerald-400/40"}`}>
        {bad ? <CloudOff size={20} className="text-amber-200" /> : <CloudCheck size={20} className="text-emerald-300" />}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black">{bad ? "未同步" : state === "syncing" ? "同步緊…" : "已同步"}</span>
          <span className="block text-xs text-white/75">{bad ? error : `${uniqueOwned(save).toLocaleString()} 款卡 · ${save.points} pts`}</span>
        </span>
        <button onClick={() => cloud.sync(true)} disabled={state === "syncing"} aria-label="即刻同步" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 disabled:opacity-50">
          <RefreshCw size={18} />
        </button>
      </div>
      <p className="text-sm leading-relaxed text-white/75">喺其他裝置用同一個帳戶登入，就會見到呢個收藏。登出之後，呢個瀏覽器會變返空白訪客，收藏會留喺帳戶。</p>
      <p role="status" className={`text-sm font-bold text-amber-200 ${msg ? "" : "hidden"}`}>
        {msg}
      </p>
      <button onClick={out} disabled={busy} className="btn-ghost flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-black">
        <LogOut size={16} /> 登出
      </button>
      {confirm ? (
        <div className="rounded-xl border border-red-400/50 p-4 text-sm">
          <p>永久刪除帳戶同雲端收藏？呢個瀏覽器入面嘅卡會保留。</p>
          <div className="mt-3 flex gap-2">
            <button onClick={remove} disabled={busy} className="h-11 flex-1 rounded-xl bg-red-600 font-black disabled:opacity-60">
              刪除帳戶
            </button>
            <button onClick={() => setConfirm(false)} className="btn-ghost h-11 flex-1 rounded-xl font-bold">
              取消
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setConfirm(true)} className="w-full py-2 text-sm text-white/65 underline underline-offset-4">
          刪除帳戶
        </button>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.500 13.700 17.700 9.500 24 9.500z" />
      <path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.300 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.600z" />
      <path fill="#FBBC05" d="M10.500 28.600c-.5-1.500-.8-3-.8-4.600s.3-3.200.8-4.600l-8-6.200C.9 16.500 0 20.100 0 24s.9 7.500 2.600 10.800l7.900-6.200z" />
      <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z" />
    </svg>
  );
}
