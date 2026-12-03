# EcoWatt — código-fonte

Código do protótipo EcoWatt publicado em `projetoecowatt.lovable.app`.

## Tecnologias utilizadas

- **Frontend:** React 19, TypeScript, TanStack Start, TanStack Router, Tailwind CSS e Recharts.
- **Backend:** TypeScript no TanStack Start e integração com o Lovable Cloud para autenticação e acesso aos dados.
- **Banco de dados:** PostgreSQL no Lovable Cloud, com tabelas, chaves estrangeiras, regras de segurança (RLS), funções e triggers em SQL/PL/pgSQL.
- **Testes:** Vitest e Testing Library.

## Onde está cada parte

### Frontend

- `src/routes/`: páginas de login, painel, cômodos, equipamentos, medições, medidores, histórico, alertas, metas, moradores e relatórios.
- `src/components/`: layout, formulários, filtros e componentes visuais.
- `src/styles.css`: cores, tipografia e estilos globais.
- `src/lib/energy.ts` e `src/lib/calc.ts`: cálculos de consumo, metas, projeções e valores apresentados nas telas.
- `src/router.tsx` e `src/routeTree.gen.ts`: configuração da navegação.

### Backend e integração

- `src/lib/store.ts`: carregamento dos dados e ações de cadastro, edição, medições, metas, alertas e medidores.
- `src/start.ts`: configuração do servidor e da autenticação das chamadas.
- `src/server.ts`: entrada do servidor e tratamento de erros.
- `src/integrations/supabase/`: conexão gerada com o Lovable Cloud, sessão do usuário e tipos das tabelas. Apesar do nome técnico da pasta, esta é a integração interna do Lovable Cloud.

### Banco de dados

Os scripts estão em `drizzle/migrations/` e devem ser lidos/aplicados nesta ordem:

1. `0000_migration.sql`: tabelas principais do DER, relacionamentos, carga inicial, trigger de alertas e regras de acesso.
2. `0001_restrict_rls_to_registered_residents.sql`: restringe o acesso aos moradores cadastrados.
3. `0002_room_energy_meters.sql`: medidores por cômodo, leituras, carga de exemplo e função de simulação.

Outros arquivos do banco:

- `drizzle/schema.ts`: representação das tabelas para o Drizzle.
- `drizzle/migrations/meta/`: histórico gerado pelo Drizzle para controlar as migrações.
- `drizzle.config.ts`: configuração das migrações.

### Testes

- `src/test/energy.test.ts`: testes dos cálculos de consumo e períodos mensais.
- `src/test/app-routing.test.tsx`: testes das rotas e telas do aplicativo.

## Executar localmente

Requisitos: Bun e um projeto Lovable Cloud configurado.

```bash
bun install
cp .env.example .env
# Preencha o .env com os valores públicos do seu Lovable Cloud.
bun run dev
```

Testes:

```bash
bun test
```

O arquivo `.env` real não acompanha este pacote. Nenhuma senha, chave privada ou sessão de usuário foi incluída.

## Observações para apresentação

- As regras de geração de alertas ficam no banco, na função/gatilho `gerar_alertas`.
- As regras RLS controlam quem pode visualizar ou alterar cada registro.
- Os medidores identificados como `Simulado` representam uma simulação para o protótipo; não há conexão com medidores físicos reais.
- A tarifa usada nos cálculos está em `src/lib/store.ts`, na constante `TARIFA`.
