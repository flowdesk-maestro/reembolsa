# Reembolsa — decisões tomadas e pendências

## Decisões já tomadas

- Nome de trabalho: Reembolsa.
- Aplicação gratuita inicialmente; não implementar monetização no MVP.
- Produto será uma PWA mobile-first, não dois aplicativos nativos separados.
- Stack inicial: React + Vite + TypeScript, Tailwind, Cloudflare Pages/Workers/R2 e Supabase.
- **Atualização (2026-12-21, Fase 10):** banco/autenticação trocados de
  Supabase para **Neon** (PostgreSQL + Neon Auth + Data API), decisão do
  usuário. Projeto real já provisionado (branch "production") e schema
  aplicado; ver `docs/02-ARQUITETURA.md` e `docs/07-RUNBOOK-DEPLOY.md`.
- OCR e IA serão camadas agnósticas, substituíveis por adaptadores.
- OpenRouter pode ser avaliado como um adaptador/provedor inicial de IA, mas não será dependência central.
- O OCR será usado para reconhecer texto em comprovantes; a IA poderá interpretar e classificar os dados.
- O usuário deve revisar os dados extraídos antes de confirmar uma despesa.
- Arquivos originais dos comprovantes serão excluídos automaticamente após 30 dias contados do envio individual de cada arquivo.
- O histórico estruturado das despesas não será automaticamente apagado junto com a imagem.
- Termos de Uso e Política de Privacidade serão preparados posteriormente, antes da disponibilização pública.
- Desenvolvimento incremental, com teste e aprovação ao fim de cada fase.
- **Painel admin (2026-12-21, Fase 10):** tela interna ao próprio app
  (não um console externo), com três capacidades: listar usuários e seus
  dados (somente leitura), métricas/contadores agregados, e
  gerenciar (editar/excluir) dados de qualquer usuário. Controle de acesso
  por um único e-mail fixo (`ADMIN_EMAIL` no Worker, verificado no backend
  contra o e-mail do JWT autenticado — nunca por uma coluna `is_admin`).
  O e-mail escolhido como admin foi `sistemaflowdesk@gmail.com`. O acesso
  real é sempre decidido no Worker; a aba só aparece no frontend quando
  `VITE_ADMIN_EMAIL` bate com o e-mail da sessão, mas isso é só exibição —
  não é controle de segurança. Ver `worker/src/admin.ts`,
  `worker/src/adminHandlers.ts` e `app/src/features/admin/`.

## Pendências para decidir no momento adequado

- Nome comercial definitivo e disponibilidade de domínio.
- Identidade visual.
- Campos finais do cadastro do profissional.
- Campos finais de viagem e despesa.
- Modelo e fornecedor de OCR após teste com comprovantes brasileiros reais.
- Modelo/provedor de IA após teste de qualidade, custo e privacidade.
- Política detalhada para logs, backups, arquivos temporários e fornecedores externos.
- Conteúdo jurídico de Termos de Uso e Política de Privacidade.
- Limites de tamanho e formatos de imagem.
- Estratégia de backup dos dados estruturados.
- Testes de carga e limites para o piloto.

## Não presumir

- Não presumir que serviços gratuitos permanecerão gratuitos.
- Não presumir que modelos gratuitos terão disponibilidade ou limite suficiente.
- Não presumir que a extração automática será sempre correta.
- Não presumir que apagar o arquivo no armazenamento principal apaga cópias em logs, backups ou fornecedores.
