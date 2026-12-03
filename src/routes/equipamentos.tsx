import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, Button, Panel } from "@/components/AppShell";
import { FormDialog } from "@/components/FormDialog";
import { pageHead } from "@/lib/head";
import { actions, fmtKwh, useDB } from "@/lib/store";
import { consumoPorDia, consumoPorEquipamento } from "@/lib/calc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/equipamentos")({
  head: pageHead("Equipamentos", "Aparelhos da casa e seu consumo de energia."),
  component: Equipamentos,
});

function Equipamentos() {
  const db = useDB();
  const lista = consumoPorEquipamento(db, 30);
  const [sel, setSel] = useState<number | null>(null);
  const atual = lista.find((e) => e.id_equipamento === sel);
  return (
    <AppShell title="Equipamentos" subtitle="Clique em um aparelho para ver os detalhes"
      actions={<FormDialog title="Novo equipamento" trigger={<Button><Plus className="h-4 w-4" /> Novo equipamento</Button>}
        fields={[{ name: "nome", label: "Nome" }, { name: "tipo", label: "Tipo" }, { name: "potencia", label: "Potência (W)", type: "number" },
          { name: "id_local", label: "Cômodo", type: "select", options: db.locais.map((l) => ({ value: String(l.id_local), label: l.nome })) }]}
        onSubmit={async (v) => {
          const p = Number(v.potencia); if (!(p > 0)) return "Potência deve ser maior que zero.";
          const e = await actions.addEquipamento({ nome: v.nome, tipo: v.tipo, potencia: p, id_local: Number(v.id_local) }); if (e) return e; toast.success("Equipamento cadastrado"); return null;
        }} />}>
      <Panel>
        <Table>
          <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Tipo</TableHead><TableHead>Cômodo</TableHead><TableHead>Potência</TableHead><TableHead>30 dias</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>
            {lista.map((e) => (
              <TableRow key={e.id_equipamento} className="cursor-pointer" data-state={sel === e.id_equipamento ? "selected" : undefined} onClick={() => setSel(e.id_equipamento)}>
                <TableCell className="font-medium">{e.nome}</TableCell><TableCell>{e.tipo}</TableCell><TableCell>{e.local}</TableCell>
                <TableCell>{e.potencia} W</TableCell><TableCell>{fmtKwh(e.kwh)}</TableCell>
                <TableCell><button aria-label="Remover" className="text-muted-foreground hover:text-destructive"
                  onClick={async (ev) => { ev.stopPropagation(); const r = await actions.removerEquipamento(e.id_equipamento); if (r) toast.error(r); else toast.success("Removido"); }}><Trash2 className="h-4 w-4" /></button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
      {atual && (
        <Panel title={`${atual.nome} · consumo diário`} className="mt-6">
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={consumoPorDia(db, 14, atual.id_equipamento)}>
                <XAxis dataKey="dia" fontSize={12} /><YAxis fontSize={12} /><Tooltip />
                <Bar dataKey="kwh" name="kWh" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}
    </AppShell>
  );
}
