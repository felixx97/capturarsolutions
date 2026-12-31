"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível entrar.");
        setLoading(false);
        return;
      }

      if (nextPath) {
        router.push(nextPath);
      } else if (data.user.role === "MASTER") {
        router.push("/master");
      } else if (data.user.role === "RESTAURANT_ADMIN") {
        router.push(`/${data.user.restaurantSlug || "bertola"}/admin`);
      } else {
        router.push(`/${data.user.restaurantSlug || "bertola"}/cozinha`);
      }
      router.refresh();
    } catch {
      setError("Erro de conexão ao autenticar.");
      setLoading(false);
    }
  }

  function fillCredentials(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#E8D8C7] flex flex-col justify-between p-6">
      <div className="mx-auto w-full max-w-md pt-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-[#E8D8C7]/70 transition hover:text-[#C17A47]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para Capturar Solutions
        </Link>
      </div>

      <div className="mx-auto my-10 w-full max-w-md rounded-3xl border border-[#C17A47]/25 bg-[#141414] p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7A1F16] text-[#E8D8C7]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="font-montserrat text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C17A47]">
              Capturar Solutions
            </p>
            <h1 className="font-playfair text-2xl font-bold text-[#E8D8C7]">
              Acesso Restrito
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#E8D8C7]/70">
          Acesso individual por e-mail institucional ou Gmail autorizado para
          gestão do cardápio, cozinha, caixa e painel master.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D8C7]/75">
              E-mail
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#C17A47]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@bertolaparrilla.com"
                className="w-full rounded-xl border border-[#E8D8C7]/15 bg-[#0B0B0B] py-3 pl-10 pr-4 text-sm text-[#E8D8C7] outline-none transition focus:border-[#C17A47]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D8C7]/75">
              Senha
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#C17A47]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E8D8C7]/15 bg-[#0B0B0B] py-3 pl-10 pr-4 text-sm text-[#E8D8C7] outline-none transition focus:border-[#C17A47]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#7A1F16] bg-[#7A1F16]/25 px-4 py-3 text-xs text-[#E8D8C7]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#7A1F16] py-3.5 text-sm font-semibold text-[#E8D8C7] transition hover:bg-[#8e251b] disabled:opacity-60"
          >
            {loading ? "Entrando..." : "Entrar no Painel"}
          </button>
        </form>

        {/* Atalhos de teste local */}
        <div className="mt-7 border-t border-[#E8D8C7]/10 pt-5">
          <p className="mb-3 flex items-center gap-1.5 font-montserrat text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C17A47]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Contas de teste local (1 clique para preencher)
          </p>
          <div className="grid gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                fillCredentials("admin@bertolaparrilla.com", "bertola2026")
              }
              className="flex items-center justify-between rounded-xl border border-[#E8D8C7]/10 bg-[#0B0B0B]/70 px-3.5 py-2.5 text-left transition hover:border-[#C17A47]"
            >
              <span className="font-medium text-[#E8D8C7]">Admin Bertola</span>
              <span className="text-[11px] text-[#E8D8C7]/60">
                admin@bertolaparrilla.com
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                fillCredentials("cozinha@bertolaparrilla.com", "cozinha2026")
              }
              className="flex items-center justify-between rounded-xl border border-[#E8D8C7]/10 bg-[#0B0B0B]/70 px-3.5 py-2.5 text-left transition hover:border-[#C17A47]"
            >
              <span className="font-medium text-[#E8D8C7]">
                Cozinha / Caixa Bertola
              </span>
              <span className="text-[11px] text-[#E8D8C7]/60">
                cozinha@bertolaparrilla.com
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                fillCredentials("master@capturarsolutions.com", "capturar2026")
              }
              className="flex items-center justify-between rounded-xl border border-[#E8D8C7]/10 bg-[#0B0B0B]/70 px-3.5 py-2.5 text-left transition hover:border-[#C17A47]"
            >
              <span className="font-medium text-[#C17A47]">
                Master Capturar Solutions
              </span>
              <span className="text-[11px] text-[#E8D8C7]/60">
                master@capturarsolutions.com
              </span>
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-[#E8D8C7]/45">
        Capturar Solutions • Autenticação pronta para e-mail institucional e Google OAuth
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0B0B0B]" />}>
      <LoginForm />
    </Suspense>
  );
}
