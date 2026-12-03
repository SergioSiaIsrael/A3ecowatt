import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Panel } from "@/components/AppShell";
import { pageHead } from "@/lib/head";
import { fmtData, fmtKwh, useDB } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/historico")({
  head: pageHead("Histórico", "Consulte medições anteriores de consumo."),
  component: Historico,
});

function Historico() {
  const db = useDB();
  const [eq, setEq] = useState("");
  const [ini, setIni] = useState("");
  const [fim, setFim] = useState("");
  const lista = db.medicoes
    .filter((m) => !eq || m.id_equipamento === Number(eq))
    .filter((m) => !ini || m.data_hora >= new Date(ini).toISOString())
    .filter((m) => !fim || m.data_hora <= new Date(fim + "T23:59:59").toISOString())
    .sort((a, b) => b.data_hora.localeCompare(a.data_hora));
  const total = lista.reduce((a, m) => a + m.consumo_kwh, 0);
  return (
    <AppShell title="Histórico de consumo" subtitle={`${lista.length} medições · total ${fmtKwh(Math.round(total * 100) / 100)}`}>
      <Panel>
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <select className="h-9 rounded-md border bg-background px-3 text-sm" value={eq} onChange={(e) => setEq(e.target.value)}>
            <option value="">Todos os equipamentos</option>
            {db.equipamentos.map((e) => <option key={e.id_equipamento} value={e.id_equipamento}>{e.nome}</option>)}
          </select>
          <Input type="date" value={ini} onChange={(e) => setIni(e.target.value)} />
          <Input type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
        </div>
        <div className="max-h-[600px] overflow-auto">
          <Table>
            <TableHeader><TableRow><TableHead>Data/hora</TableHead><TableHead>Equipamento</TableHead><TableHead>Cômodo</TableHead><TableHead className="text-right">Consumo</TableHead></TableRow></TableHeader>
            <TableBody>
              {lista.map((m) => {
                const e = db.equipamentos.find((x) => x.id_equipamento === m.id_equipamento);
                return (
                  <TableRow key={m.id_medicao}>
                    <TableCell>{fmtData(m.data_hora)}</TableCell><TableCell>{e?.nome}</TableCell>
                    <TableCell>{db.locais.find((l) => l.id_local === e?.id_local)?.nome}</TableCell>
                    <TableCell className="text-right font-medium">{fmtKwh(m.consumo_kwh)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </AppShell>
  );
}
