import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/AppShell";
import { pageHead } from "@/lib/head";
import { actions, fmtData, useDB } from "@/lib/store";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/moradores")({
  head: pageHead("Moradores", "Pessoas da casa com acesso ao sistema."),
  component: Moradores,
});

function Moradores() {
  const db = useDB();
  return (
    <AppShell title="Moradores" subtitle="Novos moradores criam a própria conta na tela de entrada. As senhas ficam criptografadas.">
      <Panel>
        <Table>
          <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>E-mail</TableHead><TableHead>Papel</TableHead><TableHead>Cadastro</TableHead></TableRow></TableHeader>
          <TableBody>
            {db.moradores.map((m) => (
              <TableRow key={m.id_funcionario}>
                <TableCell className="font-medium">{m.nome}{m.id_funcionario === db.sessao && " (você)"}</TableCell>
                <TableCell>{m.email}</TableCell>
                <TableCell>
                  {m.id_funcionario === db.sessao ? (
                    <select className="h-8 rounded-md border bg-background px-2 text-sm" value={m.cargo}
                      onChange={async (e) => { const r = await actions.atualizarCargo(m.id_funcionario, e.target.value); if (r) toast.error(r); }}>
                      <option>Morador</option><option>Responsável</option>
                    </select>
                  ) : m.cargo}
                </TableCell>
                <TableCell>{fmtData(m.data_cadastro)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Panel>
    </AppShell>
  );
}
