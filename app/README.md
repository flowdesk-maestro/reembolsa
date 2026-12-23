# Reembolsa — app (Fase 8)

Frontend do Reembolsa: React + Vite + TypeScript, Tailwind CSS, estrutura de
PWA, autenticação por e-mail/senha via Neon Auth, cadastro/edição/consulta de
clientes, cadastro/abertura/encerramento de viagens, despesas manuais com
categorias, totais e painel da viagem, upload de comprovantes (fotos/imagens)
para cada despesa, uma sugestão de extração OCR/IA por comprovante ("Sugerir
dados"), e agora a geração do relatório (PDF) da viagem, o envio por e-mail
ao cliente e o histórico desses envios — tudo via o backend em `../worker/`.

## Pré-requisitos

- Node.js 20 ou superior (testado com Node 24).
- npm 10 ou superior (testado com npm 11).
- Um projeto Neon (gratuito), com Postgres, Neon Auth e a Data API
  habilitados — criação é uma ação externa e fica a cargo de quem mantém o
  produto; esta ferramenta não cria contas em serviços de terceiros.

## Configurando a Neon

1. Crie um projeto em [neon.tech](https://neon.tech) (ou use um já
   existente) e habilite **Auth** e **Data API** no branch que for usar (via
   `neon.ts`/`neon deploy` na raiz do repositório, ou pelo painel).
2. Aplique o schema contra o banco real: a partir da raiz do repositório,
   `node --env-file=.env.local db/migrate.mjs` (ou `npm run db:migrate`),
   que roda em ordem os arquivos de `db/migrations/` (cria as tabelas
   `profiles`, `clients`, `trips`, `expenses`, `receipts`,
   `report_deliveries`, todas com Row Level Security habilitada, mais os
   `GRANT`s exigidos pela Data API — ver `db/README-SCHEMA.md`).
3. `neon init`/`neon deploy` já escrevem as credenciais em `.env.local` na
   raiz do repositório. Copie `.env.example` para `.env.local` nesta pasta
   (`app/`) e preencha com os valores de `VITE_NEON_AUTH_URL`/
   `VITE_NEON_DATA_API_URL` lidos de lá:

   ```bash
   cp .env.example .env.local
   ```

   ```
   VITE_NEON_AUTH_URL=https://xxxxxxxx.neonauth.c-2.us-east-2.aws.neon.build/dbname/auth
   VITE_NEON_DATA_API_URL=https://xxxxxxxx.apirest.c-2.us-east-2.aws.neon.build/dbname/rest/v1
   ```

   `.env.local` nunca é commitado (já está no `.gitignore`).

Sem essas variáveis definidas, o app exibe uma tela avisando que a
configuração está ausente, em vez de quebrar.

## Configurando o upload de comprovantes

O upload de comprovantes depende do Worker em `../worker/` (R2 + Cloudflare
Workers). Com o Worker rodando localmente (`npm run dev` em `worker/`, padrão
`http://localhost:8787`), defina em `.env.local`:

```
VITE_WORKER_URL=http://localhost:8787
```

Sem essa variável definida, o botão "Anexar comprovante" exibe uma mensagem
de erro explicando que o upload não está configurado, em vez de falhar
silenciosamente. A mesma variável é usada pelo botão "Sugerir dados"
(extração OCR/IA) e pelo painel de relatório ("Baixar PDF"/"Enviar por
e-mail" — ver `../worker/README.md`).

## Como executar localmente

```bash
npm install
npm run dev
```

Acesse o endereço exibido no terminal (por padrão `http://localhost:5173`).

## Scripts disponíveis

- `npm run dev` — inicia o servidor de desenvolvimento.
- `npm run build` — gera o build de produção em `dist/` (executa `tsc -b` e
  depois `vite build`).
- `npm run preview` — serve localmente o build de produção gerado.
- `npm run lint` — executa o linter (`oxlint`).
- `npm test` — roda os testes automatizados (`vitest`, ver "Testes
  automatizados" abaixo).

## Estrutura

- `src/lib/neonClient.ts` — cliente Neon (Auth + Data API) e checagem de
  configuração.
- `src/auth/` — contexto e hook de autenticação (`AuthProvider`, `useAuth`).
- `src/components/AuthForm.tsx` — formulário único de login/cadastro; o
  cadastro exige aceitar os Termos de Uso e a Política de Privacidade
  (`public/legal/termos.html` e `public/legal/privacidade.html`, minutas —
  ver `../docs/08-TERMOS-DE-USO.md` e `../docs/09-POLITICA-DE-PRIVACIDADE.md`).
- `src/components/ConfigMissing.tsx` — aviso quando as variáveis de ambiente
  não estão definidas.
- `src/components/Home.tsx` — tela autenticada, com navegação entre as abas
  Viagens e Clientes.
- `src/features/clients/` — tipos, chamadas à Neon (`clientsApi.ts`) e
  componentes (`ClientsPage`, `ClientForm`, `ClientList`) do cadastro de
  clientes.
- `src/features/trips/` — tipos, chamadas à Neon (`tripsApi.ts`) e
  componentes (`TripsPage`, `TripForm`, `TripList`, `CloseTripForm`,
  `TripDetail`) do cadastro, abertura, encerramento e painel da viagem.
- `src/features/expenses/` — tipos, chamadas à Neon (`expensesApi.ts`),
  cálculo de totais (`totals.ts`), checagem de possível duplicidade
  (`duplicates.ts`) e componentes (`ExpenseForm`, `ExpenseList`,
  `ExpenseSummary`) das despesas manuais.
- `src/features/receipts/` — tipos, chamadas ao Worker e à Neon
  (`receiptsApi.ts`) e componente (`ReceiptManager`, embutido em cada item de
  `ExpenseList`) de anexar/listar comprovantes de uma despesa e pedir uma
  sugestão de extração OCR/IA por comprovante.
- `src/features/reports/` — tipos, chamadas ao Worker e à Neon
  (`reportsApi.ts`) e componente (`ReportPanel`, embutido no painel da
  viagem) de baixar o PDF, enviá-lo por e-mail ao cliente e ver o histórico
  de envios.
- `public/manifest.webmanifest`, `public/sw.js`, `public/icons/` — base PWA
  (ver limitações abaixo).

## Como funciona o painel da viagem

Na aba Viagens, o botão **Abrir despesas** de cada viagem leva ao painel:
total geral e por categoria, lista de despesas e formulário de nova despesa.
Viagens encerradas não permitem novas despesas (é preciso reabrir a viagem na
lista). Ao salvar uma despesa com a mesma data e valor de outra já existente
na viagem, o formulário avisa sobre a possível duplicidade mas não bloqueia o
registro — um segundo clique confirma o salvamento.

## Como funciona a sugestão de extração OCR/IA

Em cada comprovante já anexado a uma despesa, o botão **Sugerir dados**
chama o Worker, que lê o arquivo do R2 e executa a extração (OCR + IA). O
resultado (estabelecimento, data, valor, categoria sugerida, confiança e
avisos) é exibido para conferência — nada é salvo automaticamente. Se o
usuário clicar em **Usar esta sugestão para editar a despesa**, o formulário
de edição abre pré-preenchido com os campos reconhecidos (os campos não
reconhecidos mantêm o valor atual da despesa); o usuário ainda revisa,
corrige e confirma antes de salvar, como qualquer edição manual.

## Como funciona o relatório (PDF, e-mail e histórico)

No painel da viagem, logo abaixo dos totais, o **ReportPanel** mostra dois
botões e o histórico de envios. **Baixar PDF** pede ao Worker o relatório
(identificação do profissional e do cliente, período da viagem, tabela de
despesas e totais) e baixa o arquivo no navegador. **Enviar por e-mail** pede
ao Worker para gerar o mesmo PDF e enviá-lo ao e-mail do cliente cadastrado
na viagem, registrando o resultado (enviado ou falhou, com o motivo) no
histórico, que é lido diretamente da Neon (`report_deliveries`).

## Limitações conhecidas desta fase

- Nenhum provedor real de OCR/IA foi contratado nesta fase — apenas um
  adaptador de teste (mock) que não chama serviço externo algum e sempre
  devolve uma sugestão vazia com um aviso explicando isso. Ver
  `../worker/README.md` para a arquitetura agnóstica de fornecedor e como
  conectar um provedor real futuramente.
- Nenhum provedor real de e-mail foi contratado nesta fase — apenas um
  adaptador de teste (mock) que nunca envia de verdade: toda tentativa de
  envio é registrada no histórico como "Falhou", com a mensagem explicando a
  ausência de um provedor real. Ver `../worker/README.md` para a arquitetura
  agnóstica de fornecedor e como conectar um provedor real futuramente.
- Despesas, viagens e clientes não podem ser excluídos nesta fase (apenas
  cadastrados e editados, e viagens também encerradas/reabertas), conforme o
  escopo definido em `docs/03-REGRAS-DE-NEGOCIO.md`. Comprovantes também não
  podem ser excluídos manualmente pelo usuário — apenas a varredura de
  retenção do Worker os remove, ao vencer o prazo.
- Moeda fixa em BRL, conforme regra de negócio.
- Cadastro por e-mail/senha; confirmação de e-mail depende da configuração
  padrão da Neon Auth (Managed Better Auth), que pode exigir clicar no link
  enviado antes do primeiro login.
- Service worker não garante funcionamento offline.
- Ícones e manifesto são placeholders de demonstração.
- Autenticação, clientes, viagens, despesas e os componentes de comprovantes,
  sugestão OCR/IA e relatório foram desenvolvidos e testados (lint, build e
  revisão visual, incluindo os caminhos de erro, o aviso de duplicidade e o
  layout do `ReportPanel`) na Fase 9 sem um projeto real conectado (então
  ainda Supabase), pois a criação de contas em serviços externos não é feita
  por esta ferramenta. **Atualização (Fase 10):** após a migração para Neon,
  um projeto real ("Reembolsa", branch `production`) foi conectado e todo o
  fluxo foi validado manualmente de ponta a ponta contra ele — cadastro,
  login, clientes, viagens, despesas e geração de PDF do relatório.

## Testes automatizados (Fase 9)

```powershell
npm test   # roda src/**/*.test.ts com vitest
```

- `src/features/expenses/duplicates.test.ts` — detecção de possível
  duplicidade (mesma data e valor), ignorando a própria despesa ao editar.
- `src/features/expenses/totals.test.ts` — soma por categoria e total geral,
  ordem das categorias, formatação em BRL.

8 testes, todos passando. Na Fase 9, a lógica que depende do backend
(chamadas REST, autenticação) era verificada apenas por revisão visual dos
estados de carregamento/erro, por não haver projeto real conectado; na Fase
10, após a migração para Neon, esses fluxos foram validados manualmente
contra o projeto real (ver nota acima).

## Segurança, privacidade e acessibilidade (Fase 9)

- **Acessibilidade:** todos os formulários já usavam `<label htmlFor>`
  associado a cada campo, `role="alert"` nas mensagens de erro e seções
  identificadas por `aria-labelledby`/`aria-label`. Nesta fase foram
  adicionados `aria-expanded` no botão que mostra/oculta os comprovantes de
  uma despesa (`ExpenseList`) e `role="alert"` no aviso de possível
  duplicidade (`ExpenseForm`), e removido um texto esquecido de fases
  anteriores em `Home.tsx` ("Demonstração — Fase 4" e um aviso de
  funcionalidades "ainda não implementadas" que já existiam desde a Fase 6).
  `index.html` já declarava `lang="pt-BR"`; não há imagens sem texto
  alternativo (não há `<img>` no app) nem indicadores que dependam só de
  cor (os badges de status sempre têm texto, ex. "Aberta"/"Encerrada").
- **Privacidade:** nenhuma chamada deste app registra o token de acesso, a
  senha ou dados do usuário no console; o Worker (ver `../worker/README.md`)
  passou por revisão equivalente, incluindo correção de mensagens de erro
  que vazavam detalhes internos.
- `npm audit` sem vulnerabilidades conhecidas nas dependências.
- **Fora do escopo desta fase:** auditoria de segurança profissional,
  revisão de contraste de cores por uma ferramenta dedicada (WCAG), testes
  com leitor de tela real, e os Termos de Uso/Política de Privacidade
  (pendentes conforme `../docs/06-DECISOES-E-PENDENCIAS.md`).

## Piloto controlado (Fase 10)

- Foram publicadas minutas de Termos de Uso e Política de Privacidade como
  páginas estáticas em `public/legal/termos.html` e
  `public/legal/privacidade.html` (texto-fonte em
  `../docs/08-TERMOS-DE-USO.md` e `../docs/09-POLITICA-DE-PRIVACIDADE.md`).
  São minutas, não documentos jurídicos definitivos — ainda carecem de
  revisão por um advogado e de dados de contato definitivos antes de
  qualquer disponibilização além do piloto fechado.
- O cadastro (`AuthForm`) agora exige marcar "Li e concordo com os Termos de
  Uso e a Política de Privacidade" antes de criar a conta; o login não exige
  essa confirmação novamente.
- O passo a passo de publicação real (Neon, Cloudflare Workers/R2/Pages) e o
  checklist do piloto estão em `../docs/07-RUNBOOK-DEPLOY.md`. O projeto
  Neon real já foi criado e configurado (ver `../README.md`); a conta
  Cloudflare e o deploy em si ainda não foram feitos por esta ferramenta,
  conforme a regra 9 de `../docs/04-INSTRUCOES-PARA-Claude.md`.
