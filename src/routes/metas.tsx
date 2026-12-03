import { createFileRoute } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { FormDialog } from "@/components/FormDialog";
import { pageHead } from "@/lib/head";
import { actions, fmtKwh, useDB } from "@/lib/store";
import { progressoMetas } from "@/lib/calc";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/metas")({
  head: pageHead("Metas", "Defina limites de consumo por cômodo e período."),
  component: Metas,
});

function Metas() {
  const db = useDB();
  const metas = progressoMetas(db);
  return (
    <AppShell title="Metas de consumo" subtitle="Limite máximo de kWh por cômodo e período"
      actions={<FormDialog title="Nova meta" trigger={<Button><Plus className="h-4 w-4" /> Nova meta</Button>}
        fields={[
          { name: "id_local", label: "Cômodo", type: "select", options: db.locais.map((l) => ({ value: String(l.id_local), label: l.nome })) },
          { name: "consumo_maximo", label: "Consumo máximo (kWh)", type: "number" },
          { name: "periodo", label: "Período", type: "select", options: ["Mensal", "Semanal", "Diário"].map((p) => ({ value: p, label: p })) },
        ]}
        onSubmit={async (v) => {
          const c = Number(v.consumo_maximo); if (!(c > 0)) return "O limite deve ser maior que zero.";
          const e = await actions.addMeta({ id_local: Number(v.id_local), consumo_maximo: c, periodo: v.periodo }); if (e) return e; toast.success("Meta definida"); return null;
        }} />}>
      <div className="grid gap-4 md:grid-cols-2">
        {metas.map((m) => (
          <div key={m.id_meta} className="rounded-2xl border bg-card p-5 shadow-soft">
            <div className="flex justify-between">
              <div><h3 className="text-lg font-semibold">{m.local}</h3><p className="text-sm text-muted-foreground">Meta {m.periodo.toLowerCase()}</p></div>
              <button aria-label="Remover" className="text-muted-foreground hover:text-destructive" onClick={() => actions.removerMeta(m.id_meta)}><Trash2 className="h-4 w-4" /></button>
            </div>
            <p className="mt-4 font-display text-2xl font-bold">{fmtKwh(Math.round(m.usado))} <span className="text-base font-normal text-muted-foreground">de {m.consumo_maximo} kWh</span></p>
            <Progress className="mt-3" value={Math.min(m.pct, 100)} />
            <p className={`mt-2 text-sm ${m.pct > 100 ? "text-destructive" : "text-muted-foreground"}`}>
              {m.pct > 100 ? `Meta ultrapassada em ${Math.round(m.pct - 100)}%` : `${Math.round(m.pct)}% utilizado`}
            </p>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
