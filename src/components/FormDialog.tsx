import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type Field = { name: string; label: string; type?: "text" | "number" | "datetime-local" | "select" | "email" | "password"; options?: { value: string; label: string }[]; initial?: string };

export function FormDialog({ trigger, title, fields, onSubmit }: {
  trigger: ReactNode; title: string; fields: Field[]; onSubmit: (v: any) => any;
}) {
  const init = () => Object.fromEntries(fields.map((f) => [f.name, f.initial ?? (f.type === "select" ? f.options?.[0]?.value ?? "" : "")]));
  const [open, setOpen] = useState(false);
  const [v, setV] = useState<Record<string, string>>(init);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) { setV(init()); setErro(null); } }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          if (fields.some((f) => !String(v[f.name] ?? "").trim())) return setErro("Preencha todos os campos.");
          const r = await onSubmit(v); if (r) return setErro(String(r)); setOpen(false);
        }}>
          {fields.map((f) => (
            <div key={f.name} className="space-y-2">
              <Label>{f.label}</Label>
              {f.type === "select" ? (
                <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.value })}>
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : (
                <Input type={f.type ?? "text"} step="any" value={v[f.name]} onChange={(e) => setV({ ...v, [f.name]: e.target.value })} />
              )}
            </div>
          ))}
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <Button type="submit" className="w-full">Salvar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
