import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Gauge, Pause, Play, RefreshCw, Plus, Zap } from "lucide-react";
import { toast } from "sonner";
import { AppShell, Button } from "@/components/AppShell";
import { MonthFilter } from "@/components/MonthFilter";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { actions, fmtData, fmtKwh, fmtReais, TARIFA, useDB } from "@/lib/store";
import { consumoMensal, mesAtual } from "@/lib/energy";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/medidores")({
  head: pageHead("Medidores por cômodo", "Leituras simuladas e consumo mensal dos medidores de energia de cada cômodo no EcoWatt."),
  component: Medidores,
});

function Medidores() {
  const db = useDB();
  const [mes, setMes] = useState(mesAtual);
  const [ocupado, setOcupado] = useState(false);
  const dados = consumoMensal(db, mes);
  const ativos = db.medidores.filter((m) => m.ativo && m.origem === "Simulado").length;
  async function executar(acao: () => Promise<string | null>) {
    setOcupado(true);
    try { const erro = await acao(); if (erro) toast.error(erro); }
    catch { toast.error("Não foi possível atualizar o medidor."); }
    finally { setOcupado(false); }
  }
  return <AppShell title="Medidores por cômodo" subtitle="Protótipo · leituras simuladas, sem aparelhos físicos conectados" actions={<MonthFilter mes={mes} onChange={setMes} />}>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-y py-4">
      <div className="flex items-center gap-3"><Gauge className="h-6 w-6 text-primary" /><div><p className="font-semibold">{ativos ? `${ativos} medidor(es) em simulação` : "Simulação pausada"}</p><p className="text-sm text-muted-foreground">{ativos ? "Leituras a cada minuto enquanto o EcoWatt estiver aberto" : "Histórico de exemplo carregado"}</p></div></div>
      <Button variant="outline" disabled={ocupado || !ativos} onClick={() => void executar(actions.simularMedidores)}><RefreshCw className="h-4 w-4" /> Atualizar leituras</Button>
    </div>
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {dados.map((l) => <article key={l.id_local} className="min-w-0 rounded-lg border bg-card p-5 shadow-soft">
        <div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">{l.nome}</h2><p className="mt-1 text-xs text-muted-foreground">{l.medidor ? `EW-${String(l.medidor.id_medidor).padStart(3, "0")} · ${l.medidor.origem}` : "Sem medidor"}</p></div><Zap className="h-5 w-5 shrink-0 text-primary" /></div>
        <div className="my-5 border-y bg-muted/50 px-4 py-5"><p className="mb-2 text-xs text-muted-foreground">CONSUMO DO MÊS · {mes.split("-").reverse().join("/")}</p><p className="break-words font-display text-3xl font-bold tabular-nums">{fmtKwh(l.kwh)}</p><p className="mt-2 text-sm text-muted-foreground">≈ {fmtReais(l.kwh * TARIFA)} · tarifa de exemplo</p></div>
        {l.limite !== null ? <div className="mb-5 space-y-2"><div className="flex flex-wrap justify-between gap-1 text-xs"><span>Meta: {fmtKwh(l.limite)}</span><span className={l.pct > 100 ? "text-destructive" : "text-muted-foreground"}>{Math.round(l.pct)}%</span></div><Progress value={Math.min(l.pct, 100)} /><p className={`text-sm ${l.pct > 100 ? "text-destructive" : "text-muted-foreground"}`}>{l.pct > 100 ? `Meta excedida em ${fmtKwh(l.kwh - l.limite)}` : `Restam ${fmtKwh(Math.max(0, l.limite - l.kwh))}`}</p></div> : <p className="mb-5 text-sm text-muted-foreground">Sem meta mensal definida</p>}
        {l.medidor ? <><div className="flex items-center justify-between gap-3 border-t pt-4"><span className="flex items-center gap-2 text-sm">{l.medidor.ativo ? <Play className="h-4 w-4 text-success" /> : <Pause className="h-4 w-4 text-muted-foreground" />}{l.medidor.ativo ? "Simulação ativa" : "Pausado"}</span><Switch aria-label={`Simular medidor de ${l.nome}`} checked={l.medidor.ativo} disabled={ocupado || l.medidor.origem !== "Simulado"} onCheckedChange={(ativo) => { const m = l.medidor; if (m) void executar(() => actions.ativarMedidor(m.id_medidor, ativo)); }} /></div><p className="mt-3 text-xs text-muted-foreground">Última leitura: {l.ultima ? fmtData(l.ultima) : "nenhuma"}</p></> : <Button variant="outline" className="w-full" disabled={ocupado} onClick={() => void executar(() => actions.addMedidor(l.id_local, l.nome))}><Plus className="h-4 w-4" /> Adicionar medidor simulado</Button>}
      </article>)}
    </div>
  </AppShell>;
}