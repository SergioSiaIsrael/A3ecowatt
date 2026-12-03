import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Lightbulb } from "lucide-react";
import { AppShell, Panel, Stat } from "@/components/AppShell";
import { pageHead } from "@/lib/head";
import { TARIFA, fmtKwh, fmtReais, useDB } from "@/lib/store";
import { consumoPorDia, consumoPorEquipamento } from "@/lib/calc";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/relatorios")({
  head: pageHead("Relatórios", "Análise do consumo e dicas de economia."),
  component: Relatorios,
});

const cores = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function Relatorios() {
  const db = useDB();
  const [dias, setDias] = useState(30);
  const eqs = consumoPorEquipamento(db, dias);
  const total = eqs.reduce((a, e) => a + e.kwh, 0);
  const serie = consumoPorDia(db, dias);
  const pico = serie.reduce((m, d) => (d.kwh > m.kwh ? d : m), serie[0] ?? { dia: "-", kwh: 0 });
  const maior = eqs[0];
  return (
    <AppShell title="Relatórios" subtitle="Informações para ajudar a economizar"
      actions={<div className="flex gap-2">{[7, 15, 30].map((d) => <Button key={d} size="sm" variant={dias === d ? "default" : "outline"} onClick={() => setDias(d)}>{d} dias</Button>)}</div>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat tone="accent" label="Consumo total" value={fmtKwh(Math.round(total))} hint={`Custo estimado ${fmtReais(total * TARIFA)}`} />
        <Stat label="Média diária" value={fmtKwh(Math.round((total / dias) * 10) / 10)} />
        <Stat label="Dia de pico" value={pico.dia} hint={fmtKwh(pico.kwh)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Participação por equipamento">
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={eqs} dataKey="kwh" nameKey="nome" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {eqs.map((e, i) => <Cell key={e.id_equipamento} fill={cores[i % cores.length]} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Dicas de economia">
          <ul className="space-y-3 text-sm">
            {maior && <li className="flex gap-3"><Lightbulb className="h-5 w-5 shrink-0 text-warning" />
              <span><b>{maior.nome}</b> representa {Math.round((maior.kwh / (total || 1)) * 100)}% do consumo ({fmtReais(maior.kwh * TARIFA)}). Reduzir 20% do uso economiza ≈ {fmtReais(maior.kwh * TARIFA * 0.2)}.</span></li>}
            <li className="flex gap-3"><Lightbulb className="h-5 w-5 shrink-0 text-warning" /><span>Banhos de 5 minutos a menos por dia economizam cerca de 14 kWh por mês.</span></li>
            <li className="flex gap-3"><Lightbulb className="h-5 w-5 shrink-0 text-warning" /><span>Mantenha o ar-condicionado em 23 °C: cada grau a menos aumenta o consumo em ~8%.</span></li>
          </ul>
          <table className="mt-6 w-full text-sm">
            <thead><tr className="text-left text-muted-foreground"><th>Equipamento</th><th>kWh</th><th className="text-right">Custo</th></tr></thead>
            <tbody>{eqs.map((e) => <tr key={e.id_equipamento} className="border-t"><td className="py-1">{e.nome}</td><td>{e.kwh}</td><td className="text-right">{fmtReais(e.kwh * TARIFA)}</td></tr>)}</tbody>
          </table>
        </Panel>
      </div>
    </AppShell>
  );
}
