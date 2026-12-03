import { describe, expect, it } from "vitest";
import type { DB } from "@/lib/store";
import { consumoMensal, diaBrasil, limitesMes, registrosConsumo, serieMensal } from "@/lib/energy";

const data = "2026-11-01T03:00:00Z";
function exemplo(): DB {
  return {
    locais: [1, 2].map((id_local) => ({ id_local, nome: `Cômodo ${id_local}`, descricao: null, data_cadastro: data })),
    moradores: [], equipamentos: [{ id_equipamento: 1, nome: "Aparelho", tipo: "Teste", potencia: 100, id_local: 1, data_cadastro: data }],
    medicoes: [{ id_medicao: 1, id_equipamento: 1, consumo_kwh: 20, data_hora: "2026-11-10T12:00:00Z" }],
    alertas: [], metas: [{ id_meta: 1, id_local: 1, id_funcionario: null, consumo_maximo: 80, periodo: "Mensal", data_cadastro: data }],
    medidores: [1, 2].map((id) => ({ id_medidor: id, id_local: id, nome: "Medidor", origem: "Simulado", potencia_simulada_w: 180, ativo: false, ultima_simulacao: data, data_cadastro: data })),
    leituras: [{ id_leitura: 1, id_medidor: 1, consumo_kwh: 90, data_hora: "2026-11-10T12:00:00Z", origem: "Simulado" }, { id_leitura: 2, id_medidor: 2, consumo_kwh: 30, data_hora: "2026-11-11T12:00:00Z", origem: "Simulado" }],
    sessao: null, carregado: true, erro: null,
  };
}
const agora = new Date("2026-11-27T12:00:00Z");
describe("Consumo de medidores por cômodo", () => {
  it("mede por cômodo sem somar novamente o consumo de aparelhos", () => {
    const linhas = registrosConsumo(exemplo());
    expect(linhas.reduce((s, r) => s + r.consumo_kwh, 0)).toBe(120);
    expect(consumoMensal(exemplo(), "2026-11", agora).find((r) => r.id_local === 1)?.kwh).toBe(90);
  });
  it("considera o mês de calendário em vez dos últimos 30 dias", () => {
    const db = exemplo();
    db.leituras.push({ id_leitura: 3, id_medidor: 1, consumo_kwh: 200, data_hora: "2026-11-01T02:59:59Z", origem: "Simulado" });
    db.leituras.push({ id_leitura: 4, id_medidor: 1, consumo_kwh: 100, data_hora: "2025-11-10T12:00:00Z", origem: "Simulado" });
    expect(consumoMensal(db, "2026-11", agora).find((r) => r.id_local === 1)?.kwh).toBe(90);
    expect(diaBrasil(new Date("2026-11-01T02:59:59Z"))).toBe("2026-10-31");
    expect(limitesMes("2026-11").dias).toBe(30);
  });
  it("filtra a série mensal pelo cômodo selecionado", () => {
    const serie = serieMensal(exemplo(), "2026-11", 2, agora);
    expect(serie.reduce((s, r) => s + r.kwh, 0)).toBe(30);
    expect(serie.find((r) => r.dia === "10")?.kwh).toBe(0);
    expect(serie.find((r) => r.dia === "11")?.kwh).toBe(30);
  });
  it("sinaliza o consumo que excede a meta mensal do cômodo", () => {
    const cozinha = consumoMensal(exemplo(), "2026-11", agora).find((r) => r.id_local === 1);
    expect(cozinha?.limite).toBe(80);
    expect(cozinha?.pct).toBe(112.5);
  });
});