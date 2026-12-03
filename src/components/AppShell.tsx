import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { LayoutDashboard, Home, Plug, Gauge, BellRing, Target, Users, BarChart3, LogOut, Zap, History } from "lucide-react";
import { actions, hydrateStore, recarregar, useDB } from "@/lib/store";
import { Button } from "@/components/ui/button";

const nav = [
  { to: "/painel", label: "Painel", icon: LayoutDashboard },
  { to: "/comodos", label: "Cômodos", icon: Home },
  { to: "/medidores", label: "Medidores", icon: Gauge },
  { to: "/equipamentos", label: "Equipamentos", icon: Plug },
  { to: "/medicoes", label: "Medições", icon: Gauge },
  { to: "/historico", label: "Histórico", icon: History },
  { to: "/alertas", label: "Alertas", icon: BellRing },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/moradores", label: "Moradores", icon: Users },
] as const;

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 font-display text-xl font-bold ${className}`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-accent-foreground"><Zap className="h-5 w-5" /></span>
      EcoWatt
    </div>
  );
}

export function AppShell({ title, subtitle, actions: acts, children }: { title: string; subtitle?: string; actions?: ReactNode; children: ReactNode }) {
  const db = useDB();
  const navigate = useNavigate();
  useEffect(() => { hydrateStore(); }, []);
  const ready = db.carregado;
  useEffect(() => { if (ready && db.sessao == null) navigate({ to: "/" }); }, [ready, db.sessao, navigate]);
  const user = db.moradores.find((m) => m.id_funcionario === db.sessao);
  const pendentes = db.alertas.filter((a) => a.status === "Pendente").length;
  if (db.erro && !user) return <div className="flex min-h-screen items-center justify-center gap-4 bg-background p-6"><p role="alert">{db.erro}</p><Button onClick={() => void recarregar()}>Tentar novamente</Button></div>;
  if (!ready || !user) return <div className="min-h-screen bg-background" />;

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar p-5 text-sidebar-foreground md:flex">
        <Logo className="mb-8 text-sidebar-accent-foreground" />
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent"
              activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground font-semibold hover:bg-sidebar-primary" }}>
              <Icon className="h-4 w-4" /> {label}
              {to === "/alertas" && pendentes > 0 && (
                <span className="ml-auto rounded-full bg-destructive px-2 text-xs text-destructive-foreground">{pendentes}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border pt-4">
          <p className="text-sm font-semibold text-sidebar-accent-foreground">{user.nome}</p>
          <p className="text-xs opacity-70">{user.cargo} · {user.email}</p>
          <button onClick={() => actions.logout()} className="mt-3 flex items-center gap-2 text-sm opacity-80 hover:opacity-100">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex gap-2 overflow-x-auto bg-sidebar p-3 md:hidden">
          {nav.map(({ to, label }) => (
            <Link key={to} to={to} className="whitespace-nowrap rounded-md px-3 py-1 text-sm text-sidebar-foreground"
              activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground" }}>{label}</Link>
          ))}
        </div>
        <main className="mx-auto max-w-6xl p-6 md:p-10">
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">{title}</h1>
              {subtitle && <p className="mt-1 text-muted-foreground">{subtitle}</p>}
            </div>
            {acts}
          </header>
          {children}
          {db.erro && <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 text-sm text-destructive">{db.erro}<Button variant="outline" size="sm" onClick={() => void recarregar()}>Tentar novamente</Button></div>}
        </main>
      </div>
    </div>
  );
}

export function Stat({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "accent" | "danger" }) {
  const cls = tone === "accent" ? "bg-primary text-primary-foreground" : tone === "danger" ? "bg-destructive/10 text-destructive" : "bg-card";
  return (
    <div className={`rounded-2xl border p-5 shadow-soft ${cls}`}>
      <p className="text-sm opacity-80">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs opacity-70">{hint}</p>}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border bg-card p-5 shadow-soft ${className}`}>
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export { Button };
