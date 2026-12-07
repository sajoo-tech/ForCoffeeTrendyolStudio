"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, ShieldCheck, Loader2, AlertCircle } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  useEffect(() => { setSetupRequired(new URLSearchParams(window.location.search).get("setup") === "required"); }, []);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Giriş yapılamadı.");
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  }


  return (
    <main className="adminLogin">
      <section className="adminLoginCard">
        <div className="adminLoginMark">FC</div>
        <div className="adminLoginEyebrow">FOR COFFEE · STORE STUDIO</div>
        <h1>Yönetici girişi</h1>
        <p className="adminLoginIntro">Mağaza operasyonlarına devam etmek için yönetici şifreni gir.</p>
        {setupRequired && <div className="adminLoginError"><AlertCircle size={17}/> Vercel ortam değişkenleri henüz yapılandırılmamış.</div>}
        <form onSubmit={submit}>
          <label htmlFor="admin-password">Yönetici şifresi</label>
          <div className="adminPasswordField">
            <LockKeyhole size={18}/>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Yönetici şifren"
              required
              minLength={1}
              maxLength={512}
              autoFocus
            />
          </div>
          {error && <div className="adminLoginError"><AlertCircle size={17}/>{error}</div>}
          <button type="submit" disabled={busy || !password}>
            {busy ? <Loader2 className="adminLoginSpinner" size={18}/> : <LockKeyhole size={17}/>}
            {busy ? "Kontrol ediliyor…" : "Güvenli giriş yap"}
          </button>
        </form>
        <div className="adminLoginFoot"><ShieldCheck size={16}/> Şifreli ve korumalı yönetici oturumu</div>
      </section>
    </main>
  );
}
