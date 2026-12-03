import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { FormDialog } from "@/components/FormDialog";
import { pageHead } from "@/lib/head";
import { actions, fmtData, useDB } from "@/lib/store";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/alertas")({
  head: pageHead("Alertas", "Alertas de consumo acima do esperado."),
  component: Alertas,
});

function Alertas() {
  const db = useDB();
  const [filtro, setFiltro] = useState<"Pendente" | "Resolvido" | "Todos">("Pendente");
  const lista = db.alertas.filter((a) => filtro === "Todos" || a.status === filtro).sort((a, b) => b.data_hora.localeCompare(a.data_hora));
  return (
    <AppShell title="Alertas" subtitle="Gerados automaticamente quando o consumo passa do esperado ou da meta">
      <div className="mb-4 flex gap-2">
        {(["Pendente", "Resolvido", "Todos"] as const).map((f) => (
          <Button key={f} size="sm" variant={filtro === f ? "default" : "outline"} onClick={() => setFiltro(f)}>{f}</Button>
        ))}
      </div>
      <div className="space-y-3">
        {lista.map((a) => {
          const eq = db.equipamentos.find((e) => e.id_equipamento === a.id_equipamento);
          const quem = db.moradores.find((m) => m.id_funcionario === a.id_funcionario);
          return (
            <div key={a.id_alerta} className={`rounded-2xl border bg-card p-5 shadow-soft border-l-4 ${a.status === "Pendente" ? "border-l-destructive" : "border-l-success"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><h3 className="font-semibold">{a.tipo_alerta}</h3>
                    <Badge variant={a.status === "Pendente" ? "destructive" : "secondary"}>{a.status}</Badge></div>
                  <p className="mt-1 text-sm text-muted-foreground">{a.mensagem}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{eq?.nome} · {fmtData(a.data_hora)}</p>
                  {a.status === "Resolvido" && (
                    <p className="mt-2 text-sm"><CheckCircle2 className="mr-1 inline h-4 w-4 text-success" />{a.resolucao} — {quem?.nome ?? "?"}, {a.data_hora_resolucao && fmtData(a.data_hora_resolucao)}</p>
                  )}
                </div>
                {a.status === "Pendente" && (
                  <FormDialog title="Resolver alerta" trigger={<Button size="sm">Resolver</Button>}
                    fields={[{ name: "resolucao", label: "O que foi feito?" }]}
                    onSubmit={async (v) => { const e = await actions.resolverAlerta(a.id_alerta, v.resolucao); if (e) return e; toast.success("Alerta resolvido"); return null; }} />
                )}
              </div>
            </div>
          );
        })}
        {!lista.length && <p className="text-muted-foreground">Nenhum alerta aqui.</p>}
      </div>
    </AppShell>
  );
}
