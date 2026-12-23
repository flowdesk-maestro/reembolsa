# Reembolsa — runbook da Fase 10 (piloto controlado e publicação autorizada)

Este runbook existe porque esta ferramenta (Claude) **não cria contas em
serviços externos nem publica/faz deploy sem autorização expressa**
(`docs/04-INSTRUCOES-PARA-Claude.md`, regra 9). Toda a criação de contas e
toda ação de "publicar de verdade" abaixo deve ser feita por quem é
responsável pelo produto. Depois de cada etapa, Claude pode ajudar a
configurar, testar e, quando autorizado explicitamente a cada vez, executar o
comando de deploy em si.

## Visão geral da ordem

1. Projeto Neon real e schema aplicado — **já feito** (ver nota abaixo).
2. Criar a conta Cloudflare e o bucket R2.
3. Configurar os segredos do Worker e publicar o Worker.
4. Publicar o frontend (Cloudflare Pages ou equivalente).
5. Decidir sobre OCR/IA/e-mail reais (ou manter mock no piloto).
6. Checklist do piloto controlado.
7. Plano de rollback.

---

## 1. Neon

> **Atualização (2026-12-21):** o projeto real já existe — "Reembolsa"
> (`billowing-sun-29350410`), branch `production` (`br-small-hill-b6jp7fc2`),
> org "Sistema Flow Desk". Postgres, Neon Auth e a Data API já estão
> provisionados (`neon.ts`), e o schema (`db/migrations/`) já foi aplicado
> contra o banco real via `npm run db:migrate`. Os passos abaixo documentam
> como isso foi feito e o que fazer se for preciso repetir (ex.: um novo
> ambiente/branch).

1. Projeto Neon criado via `npx neon@latest init --org-id <org> --project-id
   <project> --branch production --services postgres,auth,data-api` (ou pelo
   painel em console.neon.tech, criando um branch e habilitando Auth + Data
   API nele).
2. Guardar com cuidado, fora do repositório (`neon init`/`neon deploy` já
   escrevem isto em `.env.local`, gitignored):
   - `NEON_DATA_API_URL` → vira `VITE_NEON_DATA_API_URL` (frontend) e
     `NEON_DATA_API_URL` (Worker). Não é segredo (a segurança real vem do
     RLS), mas precisa estar correto.
   - `NEON_AUTH_BASE_URL` / `NEON_AUTH_JWKS_URL` → vira `VITE_NEON_AUTH_URL`
     (frontend) e `NEON_AUTH_BASE_URL`/`NEON_AUTH_JWKS_URL` (Worker, usados
     para validar o JWT localmente via JWKS).
   - `DATABASE_URL` → connection string com a role `neondb_owner`, que
     **ignora RLS**. Nunca vai ao frontend; só ao Worker, como `wrangler
     secret`, e só é usada pela varredura de retenção (via
     `@neondatabase/serverless`, já que o Worker não abre conexão TCP).
3. Aplicar as migrations de `db/migrations/` ao projeto:
   `node --env-file=.env.local db/migrate.mjs` (ou
   `npm run db:migrate` a partir da raiz) — já aplicado no branch
   `production` real.
4. Neon Auth já aceita cadastro por e-mail/senha por padrão (Managed Better
   Auth). Não há um painel de "Redirect URL" como no Supabase: a Neon Auth é
   chamada diretamente pelo frontend via `VITE_NEON_AUTH_URL`, então não há
   URL de callback a cadastrar ao mudar o domínio do frontend.
5. **Para controlar quem entra no piloto:** a forma mais simples, sem
   escrever código novo, é não divulgar o link de cadastro publicamente. A
   Neon Auth (Managed Better Auth) não tem, até esta fase, um painel de
   convite manual de usuário equivalente ao do Supabase — se for necessário
   bloquear o autocadastro público, isso exigiria código adicional (fora do
   escopo desta fase).

> **Atualização (2026-12-21):** deploy real concluído. Worker em
> `https://reembolsa-worker.reembolsa-app.workers.dev`, frontend em
> `https://reembolsa-app.reembolsa-app.workers.dev` (conta Cloudflare
> `sistemaflowdesk@gmail.com`). Notas importantes do que realmente aconteceu,
> além do que este runbook já previa:
> - **R2 exige um método de pagamento cadastrado na conta** antes de poder
>   ser habilitado, mesmo dentro do limite gratuito (Billing → Payment Info
>   no painel, antes de "Enable R2").
> - **`wrangler pages deploy` migrou automaticamente** o projeto para o
>   modelo novo "Workers com assets" (sucessor do Pages clássico), sem
>   perguntar — isso criou `app/wrangler.jsonc`, adicionou `wrangler` como
>   devDependency em `app/package.json` e trocou o script `preview` de
>   `vite preview` para `wrangler dev`. A URL final ficou
>   `https://<project>.<project>.workers.dev`, não `<project>.pages.dev`.
> - **A Neon Auth bloqueia por CORS qualquer origem que não esteja na sua
>   lista de "trusted origins"** (`allow_localhost` cobre o desenvolvimento
>   local, mas produção precisa ser adicionada explicitamente):
>   ```powershell
>   npx neon@latest neon-auth domain add https://<url-do-frontend> --project-id <projeto> --branch-id <branch>
>   ```
>   Sem isso, cadastro/login falham silenciosamente em produção com erro de
>   CORS no console do navegador.

## 2. Cloudflare — conta e R2

1. Criar conta em cloudflare.com (plano gratuito cobre Workers/R2/Pages no
   volume de um piloto pequeno; confirmar limites atuais no painel antes de
   prosseguir).
2. Criar o bucket R2 com o nome usado em
   `worker/wrangler.jsonc` → `r2_buckets[0].bucket_name` (hoje
   `reembolsa-receipts`), ou atualizar esse nome no arquivo para o bucket que
   for criado.
3. Autenticar a CLI localmente: `npx wrangler login` (abre o navegador; usa a
   própria conta Cloudflare de quem está publicando — Claude não participa
   deste login).
4. Note: o Worker acessa o R2 pelo **binding** `RECEIPTS_BUCKET` já declarado
   em `wrangler.jsonc` — não são necessárias chaves de acesso S3-compatíveis
   (`R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY`) para o funcionamento normal do
   app.

## 3. Segredos e publicação do Worker

Com `wrangler` autenticado (etapa 2.3), de dentro de `worker/`:

```powershell
npx wrangler secret put DATABASE_URL
npx wrangler secret put INTERNAL_CLEANUP_SECRET
```

(Cole o valor quando solicitado; o terminal não ecoa segredos aqui.)

Em `worker/wrangler.jsonc`, ajustar as `vars` não secretas para os valores de
produção antes de publicar:
- `ALLOWED_ORIGIN` → a URL definitiva do frontend publicado (etapa 4). Deixar
  `http://localhost:5173` publicaria um backend que só aceita requisições do
  seu próprio computador.
- `NEON_DATA_API_URL` / `NEON_AUTH_BASE_URL` / `NEON_AUTH_JWKS_URL` → os
  valores do projeto real (etapa 1.2). Não são segredos (a segurança real vem
  do RLS e da verificação do JWT via JWKS), mas precisam estar corretos.
- `OCR_PROVIDER` / `AI_PROVIDER` / `EMAIL_PROVIDER` → deixar vazios para
  continuar usando os adaptadores mock no piloto (ver seção 5), ou preencher
  com o nome de um adaptador real **já implementado e autorizado**.

Publicar:

```powershell
npx wrangler deploy
```

Isso é uma ação real de deploy. Peça para eu rodar `npx wrangler deploy` a
cada vez que você autorizar explicitamente, ou rode você mesmo.

Depois de publicar, anotar a URL pública do Worker (ex.:
`https://reembolsa-worker.<subdomínio>.workers.dev`) — ela vira
`VITE_WORKER_URL` no frontend (etapa 4).

## 4. Publicação do frontend

Com `npx wrangler login` já autenticado (etapa 2.3), de dentro de `app/`:

```powershell
npm run build
npx wrangler pages deploy dist --project-name reembolsa-app
```

Na primeira publicação, configurar em **Cloudflare Pages → Settings →
Environment variables** (ou via `wrangler.toml` do Pages, se preferir
versionar) as variáveis que o build do Vite precisa:
- `VITE_NEON_AUTH_URL`
- `VITE_NEON_DATA_API_URL`
- `VITE_WORKER_URL` (a URL do Worker publicado na etapa 3)

Depois de publicar o frontend, se o domínio mudar, corrigir `ALLOWED_ORIGIN`
no Worker (etapa 3) e publicar o Worker de novo — a Neon Auth não exige
cadastro de Redirect URL (diferente do Supabase).

## 5. OCR, IA e e-mail reais — ou manter mock

Nenhum adaptador real de OCR, IA ou e-mail foi implementado até a Fase 9;
apenas os adaptadores mock (nunca chamam serviço externo, nunca têm custo).
Para o piloto, duas opções razoáveis:

- **Manter mock no piloto inicial.** Os usuários cadastram despesas
  manualmente (sem sugestão automática) e o envio de relatório por e-mail é
  registrado como `failed` com uma mensagem explicando a ausência de
  provedor — o usuário ainda baixa o PDF manualmente. Reduz risco e custo
  para validar o fluxo central (cadastro, despesas, comprovantes, relatório)
  antes de contratar serviços pagos.
- **Contratar um provedor real** (ex.: um serviço de OCR/IA e um serviço de
  e-mail como o já cogitado em `docs/06-DECISOES-E-PENDENCIAS.md`). Isso
  exige: você criar a conta e a chave de API (Claude não cria contas nem
  insere credenciais de pagamento), me passar a chave apenas via
  `.dev.vars`/segredo do Worker (nunca no código ou no chat), e eu então
  implemento o adaptador real seguindo o mesmo padrão `interface + factory`
  já usado — item que só deve avançar com sua autorização explícita, por ser
  um "recurso pago" e um "serviço externo" novo (regra 9).

## 6. Checklist do piloto controlado

- [ ] Grupo pequeno e definido de usuários-piloto (pessoas conhecidas, não
      divulgação pública).
- [ ] Cada usuário-piloto sabe que é uma versão piloto: dados reais, mas
      produto ainda em teste, sem Termos de Uso/Política de Privacidade
      finais revisados por um advogado (ver `docs/08-TERMOS-DE-USO.md` e
      `docs/09-POLITICA-DE-PRIVACIDADE.md`, que são minutas, não documentos
      jurídicos definitivos).
- [ ] Canal definido para reportar erros (ex.: WhatsApp/e-mail direto com
      você).
- [ ] Alguém acompanha, nos primeiros dias, os logs do Worker
      (`npx wrangler tail`, de dentro de `worker/`) e a tabela
      `report_deliveries` na Neon para notar falhas de envio.
- [ ] Limite de uso esperado está dentro do plano gratuito da Neon e da
      Cloudflare (conferir no painel de cada serviço antes do piloto; não
      presumir que o gratuito é suficiente — `docs/06-DECISOES-E-PENDENCIAS.md`).
- [ ] Não fazer promessas de capacidade/disponibilidade sem ter testado
      (restrição explícita desta fase).

## 7. Rollback

- **Frontend:** `npx wrangler pages deployment list --project-name
  reembolsa-app` e `npx wrangler pages deployment rollback` para voltar a uma
  publicação anterior, ou publicar de novo a partir de uma versão anterior do
  código.
- **Worker:** publicar de novo a versão anterior de `worker/src` com
  `npx wrangler deploy` (não há "rollback" automático de Workers; versionar o
  código normalmente é o que permite voltar atrás).
- **Dados:** nenhuma migration desta fase apaga dados; reverter código não
  reverte dados já gravados na Neon/R2.
