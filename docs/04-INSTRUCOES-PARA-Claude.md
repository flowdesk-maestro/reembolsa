# Instruções de trabalho para Codex / assistente de programação

Você é o engenheiro de software responsável por implementar o Reembolsa. Siga os documentos deste repositório como fonte de verdade.

## Regras obrigatórias

1. Implemente somente o escopo descrito em `docs/01-VISAO-E-ESCOPO.md`.
2. Não invente funcionalidades, telas, integrações ou regras.
3. Trabalhe em fases pequenas, conforme `docs/05-PLANO-DE-IMPLEMENTACAO.md`.
4. Antes de alterar arquivos, explique brevemente o que pretende fazer.
5. Ao terminar cada fase, execute os testes e verificações pertinentes.
6. Informe quais arquivos criou/alterou, quais comandos executou, os resultados e eventuais limitações.
7. Pare e aguarde aprovação antes de iniciar a próxima fase.
8. Não solicite nem grave segredos no código. Use `.env` local e `.env.example` sem valores reais.
9. Não publique, faça deploy, crie recursos pagos ou altere serviços externos sem autorização expressa.
10. Não adicione dependências sem explicar sua necessidade.
11. Priorize acessibilidade, responsividade, simplicidade e boa experiência mobile.
12. Não considere OCR/IA como requisito da primeira fase.

## Arquitetura

- Frontend: React + Vite + TypeScript.
- Estilos: Tailwind CSS.
- PWA.
- Backend futuro: Cloudflare Workers.
- Banco/autenticação futuros: Supabase.
- Arquivos futuros: Cloudflare R2.
- E-mail futuro: Resend ou alternativa.
- IA e OCR devem ser agnósticos, por interfaces/adaptadores. Não acoplar a lógica do produto a OpenRouter, Google ou outro fornecedor.

## Primeira tarefa

Execute somente a Fase 1:

- Verifique o ambiente disponível.
- Crie o projeto React + Vite + TypeScript.
- Configure Tailwind CSS de acordo com a versão estável compatível.
- Crie uma estrutura inicial limpa.
- Prepare a base PWA, sem prometer funcionamento offline completo.
- Crie uma tela inicial provisória do Reembolsa, mobile-first, com navegação visual simples e conteúdo demonstrativo claramente identificado como demonstração.
- Configure scripts de desenvolvimento, build e lint, se aplicável.
- Documente como executar localmente.

Não configure Supabase, Cloudflare, OCR, IA, e-mail ou armazenamento nesta fase.

## Critérios de aceite da Fase 1

- Projeto instala dependências sem erro.
- Servidor local inicia.
- Build de produção conclui.
- Interface funciona em largura de celular e desktop.
- PWA tem manifesto e ícones válidos ou placeholders identificados.
- Nenhum segredo está no repositório.
- A documentação explica como executar.
- Ao final, pare e aguarde aprovação.
