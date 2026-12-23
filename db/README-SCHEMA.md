# Banco de dados

A modelagem foi implementada na Fase 2 (Supabase) e migrada para Neon na
Fase 10, em `migrations/20261221120000_init_schema.sql`. Aplicada contra o
projeto Neon real "Reembolsa" (branch `production`) — ver
`../docs/07-RUNBOOK-DEPLOY.md`.

Entidades implementadas:
- `profiles`: dados básicos do profissional associados ao usuário
  autenticado (`neon_auth."user"`). Como o Neon Auth não permite trigger em
  suas tabelas, a linha de `profiles` é inserida pelo próprio frontend logo
  após o cadastro (ver `../app/src/auth/useAuth.ts`), não por um trigger de
  banco.
- `clients`: clientes cadastrados pelo profissional.
- `trips`: viagens associadas ao profissional e a um cliente.
- `expenses`: despesas associadas a uma viagem.
- `receipts`: metadados dos arquivos de comprovantes, incluindo `uploaded_at`, `expires_at` e status de exclusão.
- `report_deliveries`: histórico de geração/envio de relatórios.

Requisitos:
- Chaves estrangeiras e índices adequados.
- `user_id` em entidades pertencentes ao usuário.
- Row Level Security (RLS) habilitada e políticas testadas.
- Nunca confiar apenas em filtros do frontend para isolamento de dados.
- Valores monetários armazenados em tipo decimal apropriado ou inteiro em centavos, com estratégia consistente.
- Datas e horários com tratamento explícito de fuso.
- Não armazenar chaves secretas no banco em campos acessíveis ao frontend.

Todos os requisitos acima foram aplicados na migration: `trips`, `expenses`,
`receipts` e `report_deliveries` isolam o acesso por usuário via `EXISTS`
encadeado até `trips.user_id`; valores monetários usam `numeric(12,2)`;
`receipts.expires_at` é preenchido pela aplicação (30 dias do upload, regra
de produto) e não há segredos armazenados em colunas do banco.

## Particularidades da Neon em relação ao Supabase

- `auth.uid()` (Supabase) virou `auth.user_id()` (Neon Data API) — função
  fornecida pela própria Data API, não pelo Postgres puro. Retorna o claim
  `sub` do JWT, que é **texto**; as colunas `user_id`/`id` continuam `uuid`
  (o id do `neon_auth."user"` também é uuid), por isso toda comparação usa
  `auth.user_id() = coluna::text`.
- A Data API da Neon não faz GRANTs automáticos como o Supabase fazia; a
  migration inclui `GRANT ... TO authenticated` explícito em cada tabela,
  além de `ALTER DEFAULT PRIVILEGES` para tabelas futuras.
- Não é possível criar função/trigger em `neon_auth.*` (schema gerenciado
  pelo Neon Auth) — por isso não há mais um trigger `on_auth_user_created`;
  o cadastro de perfil agora é feito pelo próprio frontend.
