import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, Panel, Stat } from "@/components/AppShell";
import { MonthFilter } from "@/components/MonthFilter";
import { pageHead } from "@/lib/head";
import { TARIFA, fmtKwh, fmtReais, useDB } from "@/lib/store";
import { consumoMensal, mesAtual, projecaoMensal, serieMensal } from "@/lib/energy";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/painel")({
  head: pageHead("Painel de consumo mensal", "Acompanhe o consumo mensal de energia por cômodo, leituras simuladas e metas no EcoWatt."),
  component: Painel,
});

function Painel() {
  const db = useDB();
  const [mes, setMes] = useState(mesAtual);
  const [comodo, setComodo] = useState("");
  const locais = consumoMensal(db, mes).filter((l) => !comodo || l.id_local === Number(comodo));
  const dias = serieMensal(db, mes, comodo ? Number(comodo) : undefined);
  const total = locais.reduce((a, l) => a + l.kwh, 0);
  const metas = locais.filter((l) => l.limite !== null);
  const excedidas = metas.filter((l) => l.pct > 100);
  const simulados = db.medidores.filter((m) => m.origem === "Simulado").length;

  return (
    <AppShell title="Consumo da casa" subtitle={`${simulados ? "Protótipo · medidores simulados" : "Medições manuais"} · mês ${mes.split("-").reverse().join("/")}`}
      actions={<div className="flex flex-wrap items-center gap-3"><select aria-label="Filtrar cômodo" className="h-9 max-w-full rounded-md border bg-background px-3 text-sm" value={comodo} onChange={(e) => setComodo(e.target.value)}><option value="">Toda a casa</option>{db.locais.map((l) => <option key={l.id_local} value={l.id_local}>{l.nome}</option>)}</select><MonthFilter mes={mes} onChange={setMes} /></div>}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="accent" label="Consumo do mês" value={fmtKwh(total)} hint={comodo ? locais[0]?.nome ?? "Cômodo" : "Todos os cômodos"} />
        <Stat label="Custo estimado" value={fmtReais(total * TARIFA)} hint="Tarifa de exemplo: R$ 0,85/kWh" />
        <Stat label="Projeção para o mês" value={fmtKwh(projecaoMensal(total, mes))} hint="Estimativa pelo consumo acumulado" />
        <Stat tone={excedidas.length ? "danger" : "default"} label="Cômodos acima da meta" value={String(excedidas.length)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Consumo diário do mês (kWh)" className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={dias}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} /><stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="dia" fontSize={12} stroke="var(--muted-foreground)" />
                <YAxis fontSize={12} stroke="var(--muted-foreground)" />
                <Tooltip />
                <Area dataKey="kwh" name="kWh" stroke="var(--chart-1)" strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Consumo por cômodo">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={locais} layout="vertical">
                <XAxis type="number" fontSize={12} hide />
                <YAxis type="category" dataKey="nome" fontSize={12} width={80} stroke="var(--muted-foreground)" />
                <Tooltip />
                <Bar dataKey="kwh" name="kWh" fill="var(--chart-2)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Metas mensais" className="lg:col-span-2">
          <div className="space-y-4">
            {metas.map((m) => (
              <div key={m.id_local}>
                <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm"><span className="font-medium">{m.nome}</span>
                  <span className={m.pct > 100 ? "text-destructive" : "text-muted-foreground"}>{fmtKwh(m.kwh)} / {m.limite} kWh</span></div>
                <Progress value={Math.min(m.pct, 100)} />
              </div>
            ))}
            {!metas.length && <p className="text-sm text-muted-foreground">Nenhuma meta definida.</p>}
          </div>
        </Panel>
        <Panel title="Atenção ao consumo">
          <ul className="space-y-3">
            {excedidas.map((l) => (
              <li key={l.id_local} className="rounded-lg border-l-4 border-destructive bg-destructive/5 p-3 text-sm">
                <p className="font-semibold">{l.nome} · meta excedida</p><p className="text-muted-foreground">{fmtKwh(l.kwh)} no mês, acima do limite de {fmtKwh(l.limite ?? 0)}.</p>
              </li>
            ))}
            {!excedidas.length && <p className="text-sm text-muted-foreground">Nenhuma meta mensal excedida.</p>}
          </ul>
          <Link to="/medidores" className="mt-4 inline-block text-sm font-medium text-primary underline">Ver medidores</Link>
        </Panel>
      </div>
    </AppShell>
  );
}
