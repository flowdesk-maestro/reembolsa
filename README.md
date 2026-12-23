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
- **Fase 10 em andamento** ("Piloto controlado e publicação autorizada"): foi
  preparado tudo que não depende de conta externa — runbook de deploy e
  checklist do piloto (`docs/07-RUNBOOK-DEPLOY.md`), minutas de Termos de Uso
  e Política de Privacidade publicadas como páginas estáticas no app
  (`app/public/legal/`, fonte em `docs/08-TERMOS-DE-USO.md` e
  `docs/09-POLITICA-DE-PRIVACIDADE.md`) e um checkbox de consentimento
  obrigatório no cadastro.
  **Atualização (2026-12-21): banco/autenticação migrados de Supabase para
  Neon**, por decisão do usuário (ver
  `docs/06-DECISOES-E-PENDENCIAS.md`). O projeto Neon real ("Reembolsa",
  branch `production`) já está provisionado, o schema (`db/migrations/`) já
  foi aplicado contra o banco real, e todo o código (frontend e Worker) foi
  reescrito e validado manualmente de ponta a ponta (cadastro, login,
  clientes, viagens, despesas, geração de PDF do relatório) contra esse
  banco real. **A conta Cloudflare e o deploy em si ainda não foram feitos**
  — a criação da conta Cloudflare e a publicação (`wrangler deploy` /
  `wrangler pages deploy`) exigem ação de quem é responsável pelo produto,
  seguindo o runbook; a fase só se encerra depois dessas etapas e da
  validação contra a infraestrutura real.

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

Desenvolver em etapas pequenas. Ao final de cada etapa, executar testes, explicar os arquivos criados e aguardar aprovação antes de avançar.
