import { diasPeriodo, type DB } from "./store";
import { consumoMensal, diaBrasil, mesAtual, registrosConsumo } from "./energy";

const chave = (d: Date) => diaBrasil(d);

export function consumoPorDia(db: DB, n: number, id_equipamento?: number) {
  const out: { dia: string; kwh: number }[] = [];
  const map = new Map<string, number>();
  const registros = id_equipamento ? db.medicoes.filter((m) => m.id_equipamento === id_equipamento) : registrosConsumo(db);
  for (const m of registros) {
    if (new Date(m.data_hora).getTime() > Date.now()) continue;
    const k = chave(new Date(m.data_hora)); map.set(k, (map.get(k) ?? 0) + m.consumo_kwh);
  }
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = chave(d); out.push({ dia: `${k.slice(8)}/${k.slice(5, 7)}`, kwh: Math.round((map.get(k) ?? 0) * 100) / 100 });
  }
  return out;
}

const desde = (dias: number) => Date.now() - dias * 86400000;

export function consumoPorEquipamento(db: DB, dias: number) {
  return db.equipamentos.map((e) => ({
    ...e,
    local: db.locais.find((l) => l.id_local === e.id_local)?.nome ?? "-",
    kwh: Math.round(db.medicoes.filter((m) => m.id_equipamento === e.id_equipamento && new Date(m.data_hora).getTime() > desde(dias))
      .reduce((a, m) => a + m.consumo_kwh, 0) * 100) / 100,
  })).sort((a, b) => b.kwh - a.kwh);
}

export function consumoPorLocal(db: DB, dias: number) {
  const registros = registrosConsumo(db).filter((r) => new Date(r.data_hora).getTime() > desde(dias) && new Date(r.data_hora).getTime() <= Date.now());
  return db.locais.map((l) => ({
    ...l,
    kwh: Math.round(registros.filter((r) => r.id_local === l.id_local).reduce((a, e) => a + e.consumo_kwh, 0) * 100) / 100,
  })).sort((a, b) => b.kwh - a.kwh);
}

export function progressoMetas(db: DB) {
  return db.metas.map((m) => {
    const locais = m.periodo === "Mensal" ? consumoMensal(db, mesAtual()) : consumoPorLocal(db, diasPeriodo[m.periodo] ?? 30);
    const usado = locais.find((l) => l.id_local === m.id_local)?.kwh ?? 0;
    return { ...m, local: db.locais.find((l) => l.id_local === m.id_local)?.nome ?? "-", usado, pct: m.consumo_maximo > 0 ? (usado / m.consumo_maximo) * 100 : 0 };
  });
}
