import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import { pageHead } from "@/lib/head";
import { actions, fmtData, fmtKwh, useDB } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/medicoes")({
  head: pageHead("Registrar medição", "Registre o consumo em kWh dos aparelhos."),
  component: Medicoes,
});

const local = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

function Medicoes() {
  const db = useDB();
  const [eqSel, setEq] = useState("");
  const eq = eqSel || String(db.equipamentos[0]?.id_equipamento ?? "");
  const [kwh, setKwh] = useState("");
  const [dt, setDt] = useState(local);
  const ultimas = [...db.medicoes].sort((a, b) => b.data_hora.localeCompare(a.data_hora)).slice(0, 8);

  return (
    <AppShell title="Medições manuais" subtitle="Registros individuais de equipamentos">
      <div className="mb-6 border-y py-4 text-sm text-muted-foreground">Consumo por cômodo: <Link to="/medidores" className="font-medium text-primary underline">medidores simulados</Link>. Os registros manuais não são somados novamente aos cômodos com medidor.</div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Nova medição">
          <form className="space-y-4" onSubmit={async (e) => {
            e.preventDefault();
            const v = Number(kwh);
            if (!eq || !(v > 0)) { toast.error("Escolha o equipamento e informe um consumo maior que zero."); return; }
            const { erro, alertas: n } = await actions.registrarMedicao({ id_equipamento: Number(eq), consumo_kwh: v, data_hora: new Date(dt).toISOString() });
            if (erro) { toast.error(erro); return; }
            setKwh("");
            if (n) toast.warning(`Medição salva · ${n} alerta(s) gerado(s) pelo banco!`); else toast.success("Medição registrada");
          }}>
            <div className="space-y-2"><Label>Equipamento</Label>
              <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={eq} onChange={(e) => setEq(e.target.value)}>
                {db.equipamentos.map((e) => <option key={e.id_equipamento} value={e.id_equipamento}>{e.nome} — {db.locais.find((l) => l.id_local === e.id_local)?.nome}</option>)}
              </select></div>
            <div className="space-y-2"><Label>Consumo (kWh)</Label><Input type="number" step="0.01" value={kwh} onChange={(e) => setKwh(e.target.value)} placeholder="ex: 2,5" /></div>
            <div className="space-y-2"><Label>Data e hora</Label><Input type="datetime-local" value={dt} onChange={(e) => setDt(e.target.value)} /></div>
            <Button type="submit" className="w-full">Registrar</Button>
          </form>
        </Panel>
        <Panel title="Últimas medições">
          <ul className="divide-y">
            {ultimas.map((m) => (
              <li key={m.id_medicao} className="flex justify-between py-2 text-sm">
                <span>{db.equipamentos.find((e) => e.id_equipamento === m.id_equipamento)?.nome}<span className="block text-xs text-muted-foreground">{fmtData(m.data_hora)}</span></span>
                <span className="font-semibold">{fmtKwh(m.consumo_kwh)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </AppShell>
  );
}
