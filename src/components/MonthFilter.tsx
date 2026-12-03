import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mesAtual } from "@/lib/energy";

export function MonthFilter({ mes, onChange }: { mes: string; onChange: (mes: string) => void }) {
  const hoje = mesAtual();
  const minimo = new Date(`${hoje}-01T12:00:00-03:00`); minimo.setMonth(minimo.getMonth() - 3);
  return <div className="flex items-center gap-2"><Label htmlFor="mes-consumo">Mês</Label><Input id="mes-consumo" aria-label="Mês de consumo" type="month" value={mes} min={`${minimo.getFullYear()}-${String(minimo.getMonth() + 1).padStart(2, "0")}`} max={hoje} onChange={(e) => { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value)) onChange(e.target.value); }} className="w-44" /></div>;
}