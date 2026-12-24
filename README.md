# Reembolsa — Kit inicial do projeto

Este pacote reúne os documentos de partida para iniciar o desenvolvimento do Reembolsa em um computador com VS Code e Codex (ou outra ferramenta de programação).

**Importante:** este pacote é uma especificação e um roteiro de implementação. Ele não contém um aplicativo já construído, nem credenciais ou serviços configurados.

## Como começar

1. Extraia o ZIP em uma pasta do computador.
2. Abra essa pasta no VS Code.
3. Leia `docs/01-VISAO-E-ESCOPO.md` e `docs/02-ARQUITETURA.md`.
4. Abra o Codex na pasta do projeto.
5. Cole o conteúdo de `docs/04-INSTRUCOES-PARA-Claude.md` como instrução inicial.
6. Peça para executar somente a Fase 1. Não avance para banco de dados ou funcionalidades antes de validar a base.

## Status

- Fase 1 concluída: base React + Vite + TypeScript, Tailwind CSS, estrutura
  inicial de PWA e tela inicial demonstrativa em `app/`.
- Fase 2 concluída: schema SQL com RLS em `supabase/migrations/`, e
  autenticação (cadastro/login/logout) por e-mail/senha via Supabase no
  frontend.
- Fase 3 concluída: cadastro, edição e consulta de clientes (`app/src/features/clients/`).
- Fase 4 concluída: cadastro, abertura e encerramento de viagens
  (`app/src/features/trips/`).
- Fase 5 concluída: despesas manuais, categorias, totais e painel da viagem
  (`app/src/features/expenses/`, `TripDetail`).
- Fase 6 concluída: upload e consulta de comprovantes (fotos/imagens) com
  regra de retenção automática, via um backend em Cloudflare Workers + R2
  (`worker/`) e integração no frontend (`app/src/features/receipts/`).
- Fase 7 concluída: interfaces e adaptadores agnósticos de OCR/IA
  (`worker/src/extraction/`), com um adaptador de teste (mock, sem custo e
  sem fornecedor real contratado) e o endpoint
  `POST /receipts/:id/extract`; no frontend, o botão "Sugerir dados" exibe a
  sugestão para conferência e permite usá-la para pré-preencher a edição da
  despesa. Ainda sem projeto Supabase real conectado e sem provedor real de
  OCR/IA contratado — ver `app/README.md` e `worker/README.md` para
  configurar e executar localmente.
- Fase 8 concluída: geração do relatório (PDF) da viagem com pdf-lib, envio
  por e-mail ao cliente via um adaptador agnóstico (`worker/src/report/`,
  mesmo padrão interface + mock do OCR/IA) e histórico de envios
  (`report_deliveries`); no frontend, o `ReportPanel` no painel da viagem
  permite baixar o PDF, enviar por e-mail e ver o histórico. Ainda sem
  projeto Supabase real conectado e sem provedor real de e-mail contratado
  — ver `app/README.md` e `worker/README.md`.
- Fase 9 concluída: testes automatizados persistidos (vitest, 33 testes no
  total entre `app/` e `worker/`), revisão e correção de segurança (mensagens
  de erro não vazam mais detalhes internos; IDs de rota agora são
  codificados antes de entrar em filtros do Supabase; um defeito de tipagem
  no adaptador mock de e-mail foi corrigido), de privacidade (RLS conferida
  em todas as tabelas; nenhum log registra tokens/credenciais/comprovantes)
  e de acessibilidade (labels, `aria-expanded`, `role="alert"`, remoção de
  texto obsoleto de fases anteriores) — ver `app/README.md` e
  `worker/README.md` para o detalhamento e o que ficou fora do escopo
  (auditoria profissional, Termos de Uso/Política de Privacidade).
- **Fase 10 concluída** ("Piloto controlado e publicação autorizada"):
  runbook de deploy e checklist do piloto (`docs/07-RUNBOOK-DEPLOY.md`),
  minutas de Termos de Uso e Política de Privacidade publicadas como páginas
  estáticas no app (`app/public/legal/`, fonte em `docs/08-TERMOS-DE-USO.md`
  e `docs/09-POLITICA-DE-PRIVACIDADE.md`) e um checkbox de consentimento
  obrigatório no cadastro. Banco/autenticação migrados de Supabase para Neon
  (ver `docs/06-DECISOES-E-PENDENCIAS.md`): o projeto Neon real ("Reembolsa",
  branch `production`) está provisionado e em uso. **Worker e app publicados
  em produção no Cloudflare** (`reembolsa-worker` e `reembolsa-app`, via
  `wrangler deploy`), validados de ponta a ponta contra a infraestrutura
  real.
- **Fase 11 concluída** (Chave de IA por usuário — "bring your own key"):
  cada usuário cadastra sua própria chave de um provedor de IA (Anthropic,
  OpenAI, OpenRouter ou Google Gemini) na nova aba "Configurações"
  (`app/src/features/settings/`). A chave é criptografada em repouso
  (AES-GCM via Web Crypto, segredo só no backend) na nova tabela
  `ai_credentials` (`db/migrations/20261223100000_ai_credentials.sql`, com
  RLS). O endpoint `POST /receipts/:id/extract` passou a decifrar a chave do
  usuário e chamar o provedor de IA escolhido diretamente (análise
  multimodal da imagem do comprovante em uma única chamada, sem OCR
  separado); sem chave cadastrada, continua caindo no adaptador mock
  (preenchimento manual). Validado de ponta a ponta contra o banco e contra
  a API real da Anthropic. O campo de modelo tem um botão "Ver modelos
  disponíveis" que consulta a lista de modelos direto no provedor escolhido
  (usando a chave que acabou de ser digitada, ainda sem precisar salvar) e
  mostra um seletor — na OpenRouter, só modelos com suporte a imagem, com os
  gratuitos destacados — em vez de exigir que o usuário digite um ID de
  modelo de memória. Na OpenRouter, roteadores que sorteiam entre vários
  modelos/fornecedores a cada chamada (ex.: "Free Models Router") ficam de
  fora da lista: eles davam erros intermitentes e imprevisíveis (429/503,
  trocando de fornecedor a cada tentativa), então só modelos concretos de um
  único fornecedor aparecem como opção.
- **OCR real (Google Cloud Vision) implementado, desativado em produção
  por falta de faturamento no projeto Google Cloud**: diferente da chave de
  IA (por usuário), o OCR é uma única chave de app configurada pelo Admin
  (`OCR_API_KEY`/`OCR_PROVIDER` em `worker/wrangler.jsonc`), já que nem todo
  modelo de IA interpreta imagens diretamente. O texto lido pelo OCR é
  enviado à IA como contexto adicional
  (`worker/src/extraction/shared.ts`'s `buildExtractionPrompt`), junto com a
  imagem, para melhorar a precisão. Projeto `Reembolsa` criado no Google
  Cloud, Cloud Vision API ativada, chave restrita a essa API e salva como
  secret do Worker — mas a API respondeu 403 PERMISSION_DENIED em teste real
  porque o projeto não tem conta de faturamento vinculada (exigida mesmo
  dentro da cota gratuita). `OCR_PROVIDER` foi revertido para vazio (mock)
  para não quebrar a extração de todos os usuários (sem OCR, o serviço
  cancelava a chamada à IA antes mesmo de tentar). Falta vincular/criar a
  conta de faturamento (ação financeira, só o responsável pelo produto pode
  fazer) e depois mudar `OCR_PROVIDER` de volta para `"google-vision"` e
  redeployar.
- **Envio de e-mail real (Resend) ativado em produção**: implementado o
  adaptador `ResendEmailProvider` (`worker/src/report/resendEmailProvider.ts`,
  mesmo padrão interface + mock de OCR/IA), usando a API HTTP da Resend
  (`POST /emails`, anexo em base64). Domínio `mail.sbpj.site` (domínio já
  existente do escritório na Hostinger, sem uso em outro projeto) verificado
  na Resend com os registros de DNS (DKIM, SPF, DMARC) adicionados na zona do
  domínio; chave de API com escopo só de envio salva como secret do Worker
  (`EMAIL_API_KEY`). `EMAIL_PROVIDER=resend` e `EMAIL_FROM` configurados em
  `worker/wrangler.jsonc`. Validado de ponta a ponta em produção (conta
  descartável, viagem, despesa, envio do relatório — e-mail confirmado como
  "delivered" no painel da Resend), e os dados de teste já foram removidos do
  banco. Diferente do OCR, aqui a falha de envio nunca bloqueia outra
  funcionalidade: o adaptador mock sempre lança erro, e o endpoint já tratava
  isso registrando o envio como "failed" (nunca declarando sucesso sem
  enviar).
- **Domínio amigável para o app (`reembolsa.sbpj.site`)**: o domínio
  `sbpj.site` (já usado para o e-mail via `mail.sbpj.site`) foi adicionado
  como zona própria na Cloudflare (plano gratuito), com os registros de DNS
  já existentes recriados lá (DKIM/SPF/DMARC do Resend inclusive), e os
  nameservers trocados na Hostinger para os da Cloudflare — o domínio
  `sbpj.site` passou a ser gerenciado pela Cloudflare (Hostinger continua
  sendo a registradora). Um Workers Custom Domain conecta
  `reembolsa.sbpj.site` ao Worker `reembolsa-app`; `ALLOWED_ORIGIN` no
  `worker/wrangler.jsonc` foi atualizado para esse domínio (CORS) e
  `https://reembolsa.sbpj.site` foi adicionado como origem confiável na Neon
  Auth. Só o app recebeu o domínio amigável — a API do Worker
  (`reembolsa-worker`) continua em `reembolsa-worker.reembolsa-app.workers.dev`,
  já que só o app a acessa diretamente. Validado de ponta a ponta em
  produção (cadastro, login e carregamento de dados no novo domínio, com
  conta descartável já removida do banco).

## Documentos

- `docs/01-VISAO-E-ESCOPO.md` — produto, público e MVP.
- `docs/02-ARQUITETURA.md` — arquitetura e tecnologias escolhidas.
- `docs/03-REGRAS-DE-NEGOCIO.md` — regras funcionais já definidas.
- `docs/04-INSTRUCOES-PARA-Claude.md` — instruções para a IA de programação.
- `docs/05-PLANO-DE-IMPLEMENTACAO.md` — fases, entregáveis e critérios de aceite.
- `docs/06-DECISOES-E-PENDENCIAS.md` — decisões tomadas e pontos a decidir depois.
- `docs/07-RUNBOOK-DEPLOY.md` — passo a passo de publicação (Fase 10) e checklist do piloto.
- `docs/08-TERMOS-DE-USO.md` / `docs/09-POLITICA-DE-PRIVACIDADE.md` — minutas legais (Fase 10), pendentes de revisão jurídica.
- `db/README-SCHEMA.md` — orientação para modelagem inicial do banco (Neon).
- `.env.example` — nomes de variáveis esperadas, sem valores secretos.

## Regra de trabalho

Desenvolver em etapas pequenas, executando testes a cada etapa. O fluxo de
commit/push/deploy ao final de cada mudança está descrito em `CLAUDE.md`.
