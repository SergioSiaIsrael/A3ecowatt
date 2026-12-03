import type { DB } from "./store";

const arredondar = (n: number) => Math.round(n * 1000000) / 1000000;
export function diaBrasil(data: Date) {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(data);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}
export const mesAtual = () => diaBrasil(new Date()).slice(0, 7);
export function limitesMes(mes: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new Error("Mês inválido");
  const inicio = new Date(`${mes}-01T00:00:00-03:00`);
  const ano = Number(mes.slice(0, 4));
  const numero = Number(mes.slice(5));
  const dias = new Date(Date.UTC(ano, numero, 0)).getUTCDate();
  return { inicio: inicio.getTime(), fim: inicio.getTime() + dias * 86400000, dias };
}

export function registrosConsumo(db: DB) {
  const comMedidor = new Set(db.medidores.map((m) => m.id_local));
  const medidores = new Map(db.medidores.map((m) => [m.id_medidor, m]));
  const automaticos = db.leituras.flatMap((r) => {
    const m = medidores.get(r.id_medidor);
    return m ? [{ chave: `m-${r.id_leitura}`, id_local: m.id_local, nome: m.nome, origem: r.origem, consumo_kwh: r.consumo_kwh, data_hora: r.data_hora }] : [];
  });
  const manuais = db.medicoes.flatMap((r) => {
    const e = db.equipamentos.find((eq) => eq.id_equipamento === r.id_equipamento);
    return e && !comMedidor.has(e.id_local) ? [{ chave: `e-${r.id_medicao}`, id_local: e.id_local, nome: e.nome, origem: "Manual", consumo_kwh: r.consumo_kwh, data_hora: r.data_hora }] : [];
  });
  return [...automaticos, ...manuais];
}

export function consumoMensal(db: DB, mes: string, agora = new Date()) {
  const { inicio, fim } = limitesMes(mes);
  const registros = registrosConsumo(db).filter((r) => {
    const t = new Date(r.data_hora).getTime();
    return t >= inicio && t < fim && t <= agora.getTime();
  });
  return db.locais.map((l) => {
    const medidor = db.medidores.find((m) => m.id_local === l.id_local);
    const kwh = arredondar(registros.filter((r) => r.id_local === l.id_local).reduce((s, r) => s + r.consumo_kwh, 0));
    const metas = db.metas.filter((m) => m.id_local === l.id_local && m.periodo === "Mensal");
    const limite = metas.length ? Math.min(...metas.map((m) => m.consumo_maximo)) : null;
    const ultima = medidor ? db.leituras.filter((r) => r.id_medidor === medidor.id_medidor).sort((a, b) => b.data_hora.localeCompare(a.data_hora))[0]?.data_hora : undefined;
    return { ...l, medidor, kwh, limite, pct: limite && limite > 0 ? kwh / limite * 100 : 0, ultima };
  }).sort((a, b) => b.kwh - a.kwh);
}

export function serieMensal(db: DB, mes: string, idLocal?: number, agora = new Date()) {
  const { inicio, fim, dias } = limitesMes(mes);
  const mapa = new Map<string, number>();
  for (const r of registrosConsumo(db)) {
    const data = new Date(r.data_hora);
    if (data.getTime() < inicio || data.getTime() >= fim || data > agora || (idLocal !== undefined && r.id_local !== idLocal)) continue;
    const chave = diaBrasil(data);
    mapa.set(chave, (mapa.get(chave) ?? 0) + r.consumo_kwh);
  }
  return Array.from({ length: dias }, (_, i) => {
    const dia = String(i + 1).padStart(2, "0");
    return { dia, kwh: arredondar(mapa.get(`${mes}-${dia}`) ?? 0) };
  });
}

export function projecaoMensal(kwh: number, mes: string, agora = new Date()) {
  const { inicio, fim, dias } = limitesMes(mes);
  if (agora.getTime() >= fim) return kwh;
  if (agora.getTime() < inicio) return 0;
  const decorridos = Math.max(1, (agora.getTime() - inicio) / 86400000);
  return kwh / decorridos * dias;
}