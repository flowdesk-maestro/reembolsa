# Worker — upload, retenção, extração OCR/IA e relatório de despesas

Backend em Cloudflare Workers responsável por receber, armazenar e expirar os
comprovantes de despesas (fotos/imagens), por coordenar a extração assistida
de dados (OCR/IA) de um comprovante já enviado, e por gerar e enviar o
relatório (PDF) de prestação de contas de uma viagem. Os metadados de cada
comprovante ficam na Neon (`public.receipts`, via Data API); os bytes do
arquivo ficam em um bucket R2. O Worker nunca lê nem grava o conteúdo do
comprovante em nenhum outro lugar além do R2, e a varredura de retenção
**remove o arquivo**, nunca o mantém após o vencimento — conforme
`docs/02-ARQUITETURA.md` §5.

## Por que um Worker, e não só a Neon

O armazenamento de arquivos da Neon (Object Storage) poderia hospedar os
arquivos, mas o projeto já previa R2 (ver `.env.example` da raiz). O Worker
expõe duas rotas HTTP simples e uma rotina agendada (cron); ele delega toda a
validação de posse (RLS) à própria Data API da Neon, repassando o JWT do
usuário autenticado — o Worker não precisa de nenhuma credencial própria
para os endpoints de upload/leitura (só valida o JWT localmente via JWKS
para os casos em que precisa do id/e-mail do usuário, ver `src/neonAuth.ts`).

## Arquitetura

- `POST /receipts` — recebe `multipart/form-data` (`expense_id`, `file`),
  valida tipo (JPEG/PNG/WebP), tamanho (≤10MB) e os *magic bytes* do arquivo.
  Insere a linha em `receipts` via Data API da Neon **usando o JWT do
  usuário** (o RLS confirma que o usuário é dono da despesa/viagem). Só então
  grava os bytes no R2. Se o upload ao R2 falhar, a linha inserida é
  removida (rollback).
- `GET /receipts/:id` — busca a linha em `receipts` via Data API da Neon
  **usando o JWT do usuário** (RLS garante que só o dono veja); se
  `deleted_at` estiver preenchido, retorna 410; caso contrário, baixa o
  objeto do R2 e devolve os bytes com o `Content-Type` original.
- `scheduled` (cron `0 3 * * *`) e `POST /internal/run-retention` (protegido
  por um segredo compartilhado, só para disparo manual em testes locais) —
  chamam a mesma rotina: busca via `DATABASE_URL` (role `neondb_owner`,
  **ignora RLS**, acessada por HTTP com `@neondatabase/serverless`, já que o
  Worker não abre conexão TCP — operação administrativa entre usuários, fora
  do alcance do RLS), todo `receipts` com `expires_at` vencido e
  `deleted_at` nulo; para cada um, apaga o objeto do R2 e marca
  `deleted_at = now()`.
- `POST /receipts/:id/extract` — confirma a posse do comprovante (mesma
  checagem via RLS do `GET /receipts/:id`), lê os bytes do R2 e executa a
  extração OCR/IA (ver seção abaixo). Nunca grava nem confirma uma despesa:
  devolve apenas uma sugestão para o frontend apresentar à revisão do
  usuário (`docs/03-REGRAS-DE-NEGOCIO.md`, seção "Extração OCR/IA").
- `GET /trips/:id/report` — monta os dados da viagem (profissional, cliente,
  despesas) via Data API da Neon **usando o JWT do usuário** (o id/e-mail do
  profissional vêm do próprio JWT, validado localmente via JWKS — ver
  `src/neonAuth.ts`) e devolve o PDF
  gerado na hora (`application/pdf`, para download direto no navegador).
  Nunca grava nada: é só uma leitura.
- `POST /trips/:id/send-report` — gera o mesmo PDF, registra uma linha em
  `report_deliveries` (status inicial `pending`) e tenta enviá-lo por e-mail
  ao cliente (ver seção "PDF e e-mail" abaixo). Atualiza a linha para `sent`
  ou `failed` conforme o resultado e devolve essa linha — nunca declara um
  envio concluído se o provedor de e-mail falhar ou não estiver configurado
  (`docs/03-REGRAS-DE-NEGOCIO.md`, seção "Encerramento e relatório").

- `GET /admin/metrics`, `GET /admin/users`, `GET /admin/users/:id`,
  `DELETE /admin/users/:id`, `PATCH|DELETE /admin/clients|trips|expenses/:id`
  — painel admin (Fase 10): exigem um JWT válido cujo e-mail bata com
  `ADMIN_EMAIL` (comparado no backend, nunca confiando em nada vindo do
  frontend); outro e-mail recebe 403. Todas acessam o banco via
  `DATABASE_URL` (role `neondb_owner`, **ignora RLS** — mesma técnica já
  usada pela rotina de retenção), já que precisam enxergar/alterar dados de
  todos os usuários. `DELETE /admin/users/:id` apaga o usuário (Neon Auth) e
  deixa o `ON DELETE CASCADE` do schema remover clients/trips/expenses/
  receipts/report_deliveries; os objetos do R2 dos comprovantes são
  apagados explicitamente antes (o cascade só afeta linhas do Postgres).
  Ver `src/admin.ts`/`src/adminHandlers.ts` e a aba "Admin" do frontend
  (`app/src/features/admin/`).

Todas as rotas respondem com cabeçalhos CORS restritos a `ALLOWED_ORIGIN`
(padrão `http://localhost:5173`) e qualquer erro inesperado é capturado no
nível mais externo do `fetch`, sempre devolvendo uma resposta JSON com CORS —
nunca uma página de erro genérica do Cloudflare.

## OCR e IA agnósticos (Fase 7)

Conforme `docs/02-ARQUITETURA.md` §3, a lógica de negócio nunca chama um SDK
de fornecedor diretamente — apenas duas interfaces (`src/extraction/types.ts`):

- `OcrProvider.extractText(imagem)` → texto extraído.
- `AiProvider.extractExpenseData({ text })` → dados estruturados (ainda não
  validados).

O `ExpenseExtractionService` (`src/extraction/service.ts`) coordena os dois:
chama o OCR, depois a IA, e valida a resposta (`src/extraction/validation.ts`)
antes de devolvê-la — nunca confia cegamente no que a IA retorna (tipos,
datas, valores e categoria são todos conferidos). Se o OCR ou a IA falharem
(erro de rede, limite excedido etc.), o serviço nunca propaga a exceção: ele
devolve uma sugestão vazia com um aviso, permitindo que o cadastro continue
manualmente (`docs/02-ARQUITETURA.md` §6, `docs/03-REGRAS-DE-NEGOCIO.md`).

O adaptador é escolhido por configuração (`src/extraction/factory.ts`), nunca
por um nome de fornecedor fixo no código: `OCR_PROVIDER`/`AI_PROVIDER` vazios
(ou `"mock"`) usam o **adaptador mock** (`src/extraction/mockProviders.ts`) —
não chama nenhum serviço externo, não envia a imagem a lugar nenhum e nunca
inventa dados; apenas devolve uma sugestão vazia com um aviso explicando que
nenhum provedor real está configurado. Qualquer outro valor de
`OCR_PROVIDER`/`AI_PROVIDER` resulta num erro 501 claro ("ainda não possui
adaptador implementado"), já que esta fase não contratou nenhum provedor
real — ver limitações abaixo.

## PDF e e-mail agnósticos (Fase 8)

O PDF é gerado programaticamente com a biblioteca **pdf-lib** (texto, linhas e
tabela desenhados diretamente, sem depender de um navegador headless, que não
existe no runtime dos Workers) em `src/report/pdf.ts`: identificação do
profissional (e-mail sempre; nome completo do `profiles.full_name` quando
preenchido — ver `docs/06-DECISOES-E-PENDENCIAS.md`, "Campos finais do
cadastro do profissional", ainda em aberto), do cliente, da viagem e da
tabela de despesas com totais por categoria e total geral. Quebra em várias
páginas automaticamente quando a lista de despesas não cabe em uma só.

O envio por e-mail segue o mesmo padrão agnóstico do OCR/IA:
`EmailProvider.send({ to, subject, text, attachment })`
(`src/report/types.ts`), escolhido por configuração
(`src/report/factory.ts`, variável `EMAIL_PROVIDER`). Hoje só existe o
**adaptador mock** (`src/report/mockEmailProvider.ts`) — diferente do mock de
OCR/IA, que devolve uma sugestão vazia, o mock de e-mail **sempre lança um
erro** em vez de fingir sucesso, porque um envio é binário (foi entregue ou
não): `docs/03-REGRAS-DE-NEGOCIO.md` exige "Não declarar envio concluído se o
serviço de e-mail retornar erro", e isso vale igualmente para a ausência de
um provedor real. O handler `send-report` captura esse erro e grava
`report_deliveries.status = 'failed'` com a mensagem, em vez de reportar
sucesso. Conectar um provedor real (ex.: Resend) exige uma conta e uma chave
de API — fora do escopo desta ferramenta até ser explicitamente autorizado;
quando isso acontecer, basta adicionar um novo adaptador em `src/report/` e
um `case` em `src/report/factory.ts`.

## Estrutura

```
worker/
├── src/
│   ├── index.ts         # roteamento (fetch) + handler do cron (scheduled)
│   ├── env.ts            # tipo do ambiente (bindings e variáveis)
│   ├── auth.ts            # leitura do Bearer token
│   ├── cors.ts            # cabeçalhos CORS e helpers de resposta
│   ├── validation.ts      # validação de tipo/tamanho/magic bytes do arquivo
│   ├── neon.ts            # chamadas REST (PostgREST-compatível) à Data API da Neon
│   ├── neonAuth.ts        # valida o JWT da Neon Auth localmente via JWKS
│   ├── retentionDb.ts     # acesso admin (DATABASE_URL, ignora RLS) via @neondatabase/serverless
│   ├── receipts.ts        # handlers de upload e leitura
│   ├── extract.ts         # handler de POST /receipts/:id/extract
│   ├── retention.ts       # rotina de varredura/expiração
│   ├── admin.ts           # consultas/gravações admin (DATABASE_URL, ignora RLS)
│   ├── adminHandlers.ts   # handlers de /admin/* + checagem de ADMIN_EMAIL
│   ├── errors.ts          # ProviderNotConfiguredError (compartilhado)
│   ├── extraction/
│   │   ├── types.ts       # OcrProvider, AiProvider, contrato de saída
│   │   ├── service.ts     # ExpenseExtractionService (coordena + nunca lança)
│   │   ├── validation.ts  # valida/sanitiza a saída da IA
│   │   ├── factory.ts     # escolhe o adaptador por configuração
│   │   └── mockProviders.ts # adaptador sem custo/sem chamada externa
│   └── report/
│       ├── types.ts            # ReportData, EmailProvider
│       ├── categoryLabels.ts    # rótulos em pt-BR das categorias
│       ├── pdf.ts               # geração do PDF com pdf-lib
│       ├── dataFetcher.ts        # monta ReportData via Data API da Neon
│       ├── mockEmailProvider.ts   # adaptador que nunca envia de verdade
│       ├── factory.ts            # escolhe o adaptador de e-mail
│       └── handlers.ts           # GET /trips/:id/report, POST .../send-report
├── test/                # testes automatizados (vitest, ver seção Fase 9)
├── wrangler.jsonc       # binding do R2, vars e cron trigger
├── .dev.vars.example    # modelo de segredos locais (copiar para .dev.vars)
└── tsconfig.json
```

## Configuração e execução local

```powershell
npm install
npx wrangler types   # gera worker-configuration.d.ts a partir do wrangler.jsonc
```

Copie `.dev.vars.example` para `.dev.vars` e preencha com os dados do
projeto Neon real (`.env.local` na raiz do repositório já tem os valores,
gerados por `neon init`/`neon deploy` — ver `docs/07-RUNBOOK-DEPLOY.md`).
Então:

```powershell
npm run dev       # roda o Worker localmente (wrangler dev), sem precisar de conta Cloudflare
npm run typecheck
```

`wrangler dev` roda inteiramente local: o R2 é emulado em disco pelo
Miniflare e nenhuma conta ou login na Cloudflare é necessário — diferente da
Neon, que exige um projeto real para os endpoints funcionarem de ponta a
ponta (projeto esse já criado desde a Fase 10 — ver limitações abaixo).

## Integração com o frontend

O app define `VITE_WORKER_URL` (ver `app/.env.example`) apontando para este
Worker (`http://localhost:8787` em desenvolvimento). O componente
`app/src/features/receipts/ReceiptManager.tsx`, embutido em cada despesa na
lista de despesas da viagem, permite anexar um comprovante (foto ou
arquivo), visualizar os já enviados (com a data de envio e a data prevista
de exclusão) e, para cada um, pedir uma sugestão de extração ("Sugerir
dados"). A sugestão (estabelecimento, data, valor, categoria, confiança e
avisos) é só exibida — o usuário decide se quer usá-la para abrir a despesa
já em edição, com os campos pré-preenchidos para revisão e correção antes de
salvar; nada é gravado automaticamente.

O componente `app/src/features/reports/ReportPanel.tsx`, exibido no painel da
viagem logo abaixo dos totais, tem dois botões ("Baixar PDF" e "Enviar por
e-mail") e a lista do histórico de envios (`report_deliveries`, lida
diretamente da Data API da Neon, sem passar pelo Worker — é apenas leitura,
sem segredos envolvidos). "Baixar PDF" baixa o arquivo gerado na hora; "Enviar
por e-mail" chama `POST /trips/:id/send-report` e adiciona o resultado
(`sent` ou `failed`, com a mensagem de erro quando houver) ao topo do
histórico imediatamente.

## Limitações conhecidas

> **Atualização (Fase 10):** os itens abaixo descrevem o estado das Fases
> 2–9, quando nenhum projeto real existia (nem Supabase, nem depois Neon).
> Desde a migração para Neon, um projeto real ("Reembolsa", branch
> `production`) foi conectado e os fluxos de ponta a ponta — upload (via
> app), extração, geração/envio de relatório e a varredura de retenção via
> `DATABASE_URL` — foram validados manualmente contra ele. As limitações de
> "não foi possível validar" abaixo, portanto, não se aplicam mais; ficam
> como registro histórico de quando foram escritas.

- **Testado apenas localmente, sem um projeto Supabase real conectado.** As
  rotas foram validadas com `curl` contra `wrangler dev` local: autenticação
  ausente (401), corpo inválido (400), tipo de arquivo não suportado (400),
  arquivo com conteúdo que não corresponde a uma imagem válida (400), e o
  caminho de erro de rede ao tentar falar com um Supabase inexistente (500,
  tratado com uma mensagem clara em vez de travar). O binding R2 local foi
  confirmado (sem erros de binding ausente). **Não foi possível validar o
  fluxo completo (inserir no Supabase → gravar no R2 → ler de volta) nem a
  rotina de retenção fim a fim**, pois isso exige um projeto Supabase real
  — ver `app/README.md` e a raiz deste repositório para o contexto dessa
  limitação, válida desde a Fase 2.
- O upload a partir do frontend também não foi exercitado de ponta a ponta
  pelo mesmo motivo (a chamada depende de uma sessão Supabase real para
  obter o `access_token`); o componente foi verificado visualmente
  (abrir/ocultar comprovantes, estado de carregamento, mensagem de erro
  tratada) no navegador.
- `INTERNAL_CLEANUP_SECRET` é apenas para disparo manual da varredura em
  testes locais; em produção a varredura roda só pelo cron trigger.
- **Nenhum provedor real de OCR/IA foi contratado ou configurado nesta
  fase** — apenas o adaptador mock, que não chama nenhum serviço externo e
  sempre devolve uma sugestão vazia com um aviso. Conectar um provedor real
  (ex.: OCR.space, Google Vision, OpenRouter) exige uma conta e uma chave de
  API, e por isso fica fora do escopo desta ferramenta até ser explicitamente
  autorizado; quando isso acontecer, basta adicionar um novo adaptador em
  `src/extraction/` e um `case` em `src/extraction/factory.ts` — nenhum outro
  código muda.
- A lógica de extração (`ExpenseExtractionService`, validação, adaptador
  mock, fábrica de adaptadores) foi testada com um script Node isolado
  (20 verificações cobrindo: sugestão mock de ponta a ponta; sanitização de
  uma saída de IA válida; rejeição de data/valor/categoria inválidos com um
  aviso por campo; entrada que não é um objeto; falha do OCR e falha da IA
  não quebram o fluxo; seleção do adaptador mock por configuração vazia ou
  explícita; recusa de um provedor desconhecido) — todas passaram. O endpoint
  `POST /receipts/:id/extract` foi validado com `curl` contra `wrangler dev`
  local (401 sem autenticação; 500 tratado ao tentar falar com um Supabase
  inexistente, no mesmo padrão dos outros endpoints). **Não foi possível
  validar o caminho de sucesso completo** (comprovante real no R2 → OCR →
  IA → sugestão exibida no navegador), pelo mesmo motivo estrutural: exige um
  projeto Supabase real conectado.
- **Nenhum provedor real de e-mail foi contratado ou configurado nesta
  fase** — apenas o adaptador mock, que nunca envia de verdade: qualquer
  tentativa de envio é registrada como `report_deliveries.status = 'failed'`
  com a mensagem explicando a ausência de um provedor real. Conectar um
  provedor real (ex.: Resend) exige uma conta e uma chave de API, fora do
  escopo desta ferramenta até ser explicitamente autorizado; quando isso
  acontecer, basta adicionar um novo adaptador em `src/report/` e um `case`
  em `src/report/factory.ts` — nenhum outro código muda.
- A geração do PDF (`generateReportPdf`) foi testada com um script Node
  isolado (8 verificações: PDF válido com despesas, PDF válido sem nenhuma
  despesa, quebra correta em múltiplas páginas quando há muitas despesas, o
  adaptador mock de e-mail sempre lança em vez de enviar, e a fábrica de
  e-mail escolhe o mock por padrão e recusa um provedor desconhecido) — todas
  passaram; o layout da tabela (colunas, quebra de texto longo,
  acentuação em português) foi conferido visualmente abrindo o PDF gerado.
  Os endpoints `GET /trips/:id/report` e `POST /trips/:id/send-report` foram
  validados com `curl` contra `wrangler dev` local (401 sem autenticação;
  500 tratado ao tentar falar com um Supabase inexistente, no mesmo padrão
  dos outros endpoints). **Não foi possível validar o caminho de sucesso
  completo** (viagem e despesas reais do Supabase → PDF → anexo no e-mail),
  pelo mesmo motivo estrutural: exige um projeto Supabase real conectado.
- Nenhum segredo foi commitado: `.dev.vars` está no `.gitignore` e nunca
  existiu fora de testes locais.

## Testes automatizados (Fase 9)

A partir desta fase, os testes de lógica pura passaram de scripts avulsos
(descartados após o uso, nas Fases 6–8) para uma suíte persistida com
**vitest** em `test/`:

```powershell
npm test   # roda test/*.test.ts (ambiente Node; tsc --noEmit também cobre test/)
```

- `test/validation.test.ts` — validação de upload (magic bytes de
  JPEG/PNG/WebP, tipo não suportado, conteúdo que não corresponde ao tipo
  declarado, arquivo vazio, arquivo acima do limite de 10 MB).
- `test/extraction.test.ts` — validação/sanitização da saída de IA,
  coordenação do `ExpenseExtractionService` (nunca lança quando OCR ou IA
  falham) e seleção de adaptador pela fábrica (mock por padrão, recusa de
  provedor desconhecido).
- `test/report.test.ts` — geração do PDF (cabeçalho válido, com/sem
  despesas, paginação com muitas despesas), o adaptador mock de e-mail
  (sempre lança) e a fábrica de e-mail.

25 testes, todos passando. Continuam fora do alcance de testes automatizados
o fluxo HTTP completo (`index.ts`) e qualquer caminho que dependa de um
projeto Supabase real — cobertos apenas por verificação manual com `curl`
contra `wrangler dev` local, como nas fases anteriores.

## Segurança e privacidade (Fase 9)

Revisão dirigida pelas regras de `docs/02-ARQUITETURA.md` §4 ("Segurança") e
§5 ("Retenção"), e por `docs/03-REGRAS-DE-NEGOCIO.md` ("Conta e
privacidade"). O que foi conferido e, quando necessário, corrigido:

- **RLS cobre todas as tabelas de dados do usuário** (`profiles`, `clients`,
  `trips`, `expenses`, `receipts`, `report_deliveries`), sempre isolando por
  `auth.uid()` na época (Supabase) — conferido então lendo
  `supabase/migrations/20261217120000_init_schema.sql`. Desde a migração
  para Neon (Fase 10), o isolamento equivalente é `auth.user_id() = ...::text`
  em `db/migrations/20261221120000_init_schema.sql`. A service role key (na
  época) / `DATABASE_URL` (hoje, na Neon) só é usada pela varredura de
  retenção (operação administrativa entre usuários), nunca em rotas
  acionadas pelo usuário.
- **Mensagens de erro não vazam mais detalhes internos ao cliente.**
  Antes desta fase, alguns caminhos devolviam a mensagem crua de um erro de
  rede ou o corpo bruto de uma resposta do backend diretamente ao usuário
  (`index.ts`, `receipts.ts`, `neon.ts`). Agora todo erro inesperado é
  registrado no log do Worker (`console.error`) e o cliente recebe uma
  mensagem genérica e segura, sem detalhes de implementação.
- **IDs vindos da URL agora são sempre codificados** (`encodeURIComponent`)
  antes de entrar em um filtro PostgREST (`...?id=eq.${id}`), fechando por
  precaução qualquer possibilidade de um valor malicioso introduzir
  parâmetros extras na query string — o RLS já impedia qualquer acesso fora
  dos próprios dados do usuário, mas o encoding é uma camada extra de defesa.
- **Nenhum log registra tokens, credenciais ou o conteúdo de um
  comprovante** — conferido revisando todo uso de `console.*` no projeto.
- `npm audit` sem vulnerabilidades conhecidas nas dependências.
- Corrigido um defeito de tipagem no adaptador mock de e-mail
  (`MockEmailProvider.send`, que não declarava o parâmetro de entrada,
  mascarado porque só era chamado através da interface `EmailProvider`) —
  encontrado ao escrever o teste automatizado que chama a classe
  diretamente.

**Fora do escopo desta fase, deliberadamente:** uma auditoria de segurança
profissional/penetration test, política jurídica de retenção em logs e
backups de terceiros, e os Termos de Uso/Política de Privacidade (todos
pendentes conforme `docs/06-DECISOES-E-PENDENCIAS.md`).
