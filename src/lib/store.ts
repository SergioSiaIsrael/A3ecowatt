import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

// Os dados vêm do banco (Lovable Cloud) — as 6 tabelas do DER.
export type Local = { id_local: number; nome: string; descricao: string | null; data_cadastro: string };
export type Morador = { id_funcionario: number; user_id: string | null; nome: string; email: string; cargo: string; data_cadastro: string };
export type Equipamento = { id_equipamento: number; nome: string; tipo: string; potencia: number; id_local: number; data_cadastro: string };
export type Medicao = { id_medicao: number; id_equipamento: number; consumo_kwh: number; data_hora: string };
export type Alerta = {
  id_alerta: number; id_equipamento: number; id_funcionario: number | null; id_medicao: number | null;
  tipo_alerta: string; mensagem: string; data_hora: string; status: string;
  resolucao: string | null; data_hora_resolucao: string | null;
};
export type Meta = { id_meta: number; id_local: number; id_funcionario: number | null; consumo_maximo: number; periodo: string; data_cadastro: string };
export type Medidor = { id_medidor: number; id_local: number; nome: string; origem: string; potencia_simulada_w: number; ativo: boolean; ultima_simulacao: string; data_cadastro: string };
export type LeituraMedidor = { id_leitura: number; id_medidor: number; consumo_kwh: number; data_hora: string; origem: string };

export type DB = {
  locais: Local[]; moradores: Morador[]; equipamentos: Equipamento[];
  medicoes: Medicao[]; alertas: Alerta[]; metas: Meta[];
  medidores: Medidor[]; leituras: LeituraMedidor[];
  sessao: number | null; carregado: boolean; erro: string | null;
};

const vazio: DB = { locais: [], moradores: [], equipamentos: [], medicoes: [], alertas: [], metas: [], medidores: [], leituras: [], sessao: null, carregado: false, erro: null };
let state: DB = vazio;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let started = false;
let versao = 0;

async function carregarLeituras() {
  const linhas: LeituraMedidor[] = [];
  const inicio = new Date(); inicio.setMonth(inicio.getMonth() - 3); inicio.setDate(1); inicio.setHours(0, 0, 0, 0);
  for (let pagina = 0; ; pagina++) {
    const { data, error } = await supabase.from("leituras_medidores").select("*").gte("data_hora", inicio.toISOString()).order("data_hora", { ascending: false }).order("id_leitura", { ascending: false }).range(pagina * 1000, pagina * 1000 + 999);
    if (error) throw error;
    linhas.push(...(data ?? []).map((r) => ({ ...r, consumo_kwh: Number(r.consumo_kwh) })));
    if (!data || data.length < 1000) return linhas;
  }
}

export async function recarregar() {
  const atual = ++versao;
  try {
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user) { state = { ...vazio, carregado: true }; emit(); return; }
  const [l, f, e, m, a, mt, md, leituras] = await Promise.all([
    supabase.from("locais").select("*").order("id_local"),
    supabase.from("funcionario").select("*").order("id_funcionario"),
    supabase.from("equipamento").select("*").order("id_equipamento"),
    supabase.from("medicao").select("*").order("data_hora", { ascending: false }).limit(1000),
    supabase.from("alerta").select("*").order("data_hora"),
    supabase.from("meta_consumo").select("*").order("id_meta"),
    supabase.from("medidores").select("*").order("id_medidor"),
    carregarLeituras(),
  ]);
  const falha = [l, f, e, m, a, mt, md].find((r) => r.error)?.error;
  if (falha) throw falha;
  if (atual !== versao) return;
  const moradores = (f.data ?? []) as Morador[];
  const num = <T extends object>(rows: T[] | null, keys: (keyof T)[]) =>
    (rows ?? []).map((r) => { const c = { ...r }; for (const k of keys) (c as Record<string, unknown>)[k as string] = Number(r[k]); return c; });
  state = {
    locais: (l.data ?? []) as Local[],
    moradores,
    equipamentos: num((e.data ?? []) as Equipamento[], ["potencia"]),
    medicoes: num((m.data ?? []) as Medicao[], ["consumo_kwh"]),
    alertas: (a.data ?? []) as Alerta[],
    metas: num((mt.data ?? []) as Meta[], ["consumo_maximo"]),
    medidores: num((md.data ?? []) as Medidor[], ["potencia_simulada_w"]),
    leituras,
    sessao: moradores.find((x) => x.user_id === user.id)?.id_funcionario ?? -1,
    carregado: true, erro: null,
  };
  emit();
  } catch {
    if (atual !== versao) return;
    state = { ...state, carregado: true, erro: "Não foi possível carregar os dados. Tente novamente." }; emit();
  }
}

export function hydrateStore() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.onAuthStateChange((ev) => {
    if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "USER_UPDATED") setTimeout(() => { void recarregar(); }, 0);
  });
  void recarregar();
  let sincronizando = false;
  setInterval(async () => {
    if (sincronizando || document.visibilityState !== "visible" || state.sessao == null || !state.medidores.some((m) => m.ativo && m.origem === "Simulado")) return;
    sincronizando = true;
    try {
      const { error } = await supabase.rpc("simular_medidores");
      if (error) { state = { ...state, erro: "A simulação não foi atualizada. Tente novamente." }; emit(); }
      else await recarregar();
    } finally { sincronizando = false; }
  }, 60000);
}

export function useDB() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => state);
}

const err = (e: { message: string } | null) => (e ? traduz(e.message) : null);
function traduz(m: string) {
  if (m.includes("foreign key")) return "Não é possível remover: existem registros ligados a este item.";
  if (m.includes("Invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("already registered")) return "E-mail já cadastrado.";
  if (m.includes("Email not confirmed")) return "Confirme seu e-mail antes de entrar (verifique sua caixa de entrada).";
  return m;
}
async function run(p: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await p; if (!error) await recarregar(); return err(error);
}

export const actions = {
  async simularMedidores() {
    return run(supabase.rpc("simular_medidores"));
  },
  async ativarMedidor(id: number, ativo: boolean) {
    return run(supabase.from("medidores").update({ ativo, ultima_simulacao: new Date().toISOString() }).eq("id_medidor", id).eq("origem", "Simulado"));
  },
  addMedidor: (id_local: number, nome: string) => run(supabase.from("medidores").insert({ id_local, nome: `Medidor · ${nome}`, origem: "Simulado" })),
  async login(email: string, senha: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    return err(error);
  },
  async cadastrar(nome: string, email: string, senha: string) {
    const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: window.location.origin } });
    if (error) return { erro: traduz(error.message), logado: false };
    return { erro: null, logado: !!data.session };
  },
  async logout() { await supabase.auth.signOut(); },
  atualizarCargo: (id: number, cargo: string) => run(supabase.from("funcionario").update({ cargo }).eq("id_funcionario", id)),
  addLocal: (d: { nome: string; descricao: string }) => run(supabase.from("locais").insert(d)),
  removerLocal: (id: number) => run(supabase.from("locais").delete().eq("id_local", id)),
  addEquipamento: (d: { nome: string; tipo: string; potencia: number; id_local: number }) => run(supabase.from("equipamento").insert(d)),
  removerEquipamento: (id: number) => run(supabase.from("equipamento").delete().eq("id_equipamento", id)),
  /** O banco gera os alertas automaticamente (trigger). Retorna quantos alertas novos surgiram. */
  async registrarMedicao(d: { id_equipamento: number; consumo_kwh: number; data_hora: string }) {
    const antes = state.alertas.length;
    const e = await run(supabase.from("medicao").insert(d));
    return { erro: e, alertas: state.alertas.length - antes };
  },
  resolverAlerta: (id: number, resolucao: string) => run(supabase.from("alerta").update({
    status: "Resolvido", resolucao, id_funcionario: state.sessao && state.sessao > 0 ? state.sessao : null, data_hora_resolucao: new Date().toISOString(),
  }).eq("id_alerta", id)),
  addMeta: (d: { id_local: number; consumo_maximo: number; periodo: string }) =>
    run(supabase.from("meta_consumo").insert({ ...d, id_funcionario: state.sessao && state.sessao > 0 ? state.sessao : null })),
  removerMeta: (id: number) => run(supabase.from("meta_consumo").delete().eq("id_meta", id)),
};

export const diasPeriodo: Record<string, number> = { Diário: 1, Semanal: 7, Mensal: 30 };
export const TARIFA = 0.85; // R$ por kWh (valor de exemplo)
export const fmtData = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const fmtKwh = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kWh`;
export const fmtReais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
