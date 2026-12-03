import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { FormDialog } from "@/components/FormDialog";
import { MonthFilter } from "@/components/MonthFilter";
import { pageHead } from "@/lib/head";
import { actions, fmtKwh, useDB } from "@/lib/store";
import { consumoMensal, mesAtual } from "@/lib/energy";

export const Route = createFileRoute("/comodos")({
  head: pageHead("Cômodos", "Cadastre os cômodos monitorados da sua casa."),
  component: Comodos,
});

function Comodos() {
  const db = useDB();
  const [mes, setMes] = useState(mesAtual);
  const dados = consumoMensal(db, mes);
  return (
    <AppShell title="Cômodos" subtitle="Locais da casa onde o consumo é monitorado"
      actions={<FormDialog title="Novo cômodo" trigger={<Button><Plus className="h-4 w-4" /> Novo cômodo</Button>}
        fields={[{ name: "nome", label: "Nome" }, { name: "descricao", label: "Descrição" }]}
        onSubmit={async (v) => { const e = await actions.addLocal({ nome: v.nome, descricao: v.descricao }); if (e) return e; toast.success("Cômodo cadastrado"); return null; }} />}>
      <div className="mb-5"><MonthFilter mes={mes} onChange={setMes} /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {dados.map((l) => {
          const n = db.equipamentos.filter((e) => e.id_local === l.id_local).length;
          return (
            <div key={l.id_local} className="rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex items-start justify-between">
                <div><h3 className="text-lg font-semibold">{l.nome}</h3><p className="text-sm text-muted-foreground">{l.descricao}</p></div>
                <Button variant="ghost" size="icon" aria-label={`Remover ${l.nome}`}
                  onClick={async () => { const e = await actions.removerLocal(l.id_local); if (e) toast.error(e); else toast.success("Removido"); }}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <p className="mt-4 font-display text-2xl font-bold">{fmtKwh(l.kwh)}</p>
              <p className="text-xs text-muted-foreground">no mês · {n} equipamento(s) · {l.medidor ? l.medidor.origem : "Manual"}</p>
              <Link to="/medidores" className="mt-3 inline-block text-sm text-primary underline">{l.medidor ? "Ver medidor" : "Adicionar medidor"}</Link>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
