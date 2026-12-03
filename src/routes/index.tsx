import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Leaf, BellRing, LineChart } from "lucide-react";
import { actions, hydrateStore, useDB } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { Logo } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/")({
  head: pageHead("Entrar", "Acesse o EcoWatt e acompanhe o consumo de energia da sua casa."),
  component: Login,
});

function Login() {
  const db = useDB();
  const navigate = useNavigate();
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [f, setF] = useState({ nome: "", email: "", senha: "" });
  const [carregando, setCarregando] = useState(false);
  useEffect(() => { hydrateStore(); }, []);
  useEffect(() => { if (db.sessao != null) navigate({ to: "/painel" }); }, [db.sessao, navigate]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    try {
      if (modo === "cadastrar") {
        if (!f.nome || !f.email || f.senha.length < 6) { toast.error("Preencha nome, e-mail e senha (mín. 6 caracteres)."); return; }
        const r = await actions.cadastrar(f.nome, f.email, f.senha);
        if (r.erro) { toast.error(r.erro); return; }
        if (!r.logado) { toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre."); setModo("entrar"); }
        return;
      }
      const err = await actions.login(f.email, f.senha);
      if (err) toast.error(err);
    } finally { setCarregando(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-hero p-12 text-primary-foreground lg:flex">
        <Logo />
        <div>
          <h1 className="text-5xl font-bold leading-tight">Sua casa gastando<br />só o que precisa.</h1>
          <p className="mt-4 max-w-md opacity-80">Acompanhe o consumo de cada cômodo e aparelho, defina metas e receba alertas quando algo sair do normal.</p>
          <ul className="mt-10 space-y-3 text-sm">
            <li className="flex items-center gap-3"><LineChart className="h-5 w-5 text-accent" /> Gráficos de consumo diário</li>
            <li className="flex items-center gap-3"><BellRing className="h-5 w-5 text-accent" /> Alertas automáticos de excesso</li>
            <li className="flex items-center gap-3"><Leaf className="h-5 w-5 text-accent" /> Metas de economia por cômodo</li>
          </ul>
        </div>
        <p className="text-xs opacity-60">Projeto A3 · Banco de Dados</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={enviar} className="w-full max-w-sm space-y-5">
          <Logo className="lg:hidden" />
          <div>
            <h2 className="text-2xl font-bold">{modo === "entrar" ? "Bem-vindo de volta" : "Criar conta de morador"}</h2>
            <p className="text-sm text-muted-foreground">{modo === "entrar" ? "Entre para ver o consumo da sua casa." : "Qualquer morador pode se cadastrar."}</p>
          </div>
          {modo === "cadastrar" && (
            <div className="space-y-2"><Label>Nome</Label><Input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          )}
          <div className="space-y-2"><Label>E-mail</Label><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div className="space-y-2"><Label>Senha</Label><Input type="password" value={f.senha} onChange={(e) => setF({ ...f, senha: e.target.value })} /></div>
          <Button type="submit" className="w-full" size="lg" disabled={carregando}>{modo === "entrar" ? "Entrar" : "Cadastrar e entrar"}</Button>
          <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground"
            onClick={() => { setModo(modo === "entrar" ? "cadastrar" : "entrar"); setF({ nome: "", email: "", senha: "" }); }}>
            {modo === "entrar" ? "Não tem conta? Cadastre-se" : "Já tenho conta"}
          </button>
        </form>
      </div>
    </div>
  );
}
