# Instruções do projeto Reembolsa

## Regra de fluxo de trabalho (permanente)

Ao terminar qualquer alteração no projeto — implementação, melhoria, correção
ou exclusão — sem esperar por uma nova aprovação explícita para cada etapa:

1. Atualizar o `README.md` (seção "Status") para refletir o que mudou.
2. Rodar os testes/typecheck relevantes (`worker`: `npx tsc -b` e
   `npx vitest run`; `app`: `npx tsc -b` e `npm run build`).
3. Commitar as mudanças (ver convenção de autoria abaixo).
4. Fazer push para `origin`.
5. Fazer deploy (`npm run deploy` em `worker/` e em `app/`, ambos via
   `wrangler`).

Isso substitui a regra anterior de "esperar aprovação explícita antes de
publicar" para o dia a dia. Seguem valendo, sem automatizar:

- Nunca criar contas ou recursos externos pagos sem autorização explícita.
- Nunca commitar segredos (chaves, tokens, senhas) — sempre via
  `wrangler secret put`, nunca em `wrangler.jsonc` ou `.dev.vars` versionado.
- Nunca digitar, armazenar ou ecoar uma senha real do usuário.
- Pausar e perguntar antes de decisões genuinamente estruturais/estratégicas
  (mudança de arquitetura, de provedor, de modelo de dados que afete usuários
  existentes) — não apenas rotina de código.
- Uma migração de banco contra produção continua exigindo atenção: aplicar,
  depois verificar o resultado antes do deploy que depende dela.

## Autoria dos commits

Commits usam a identidade do usuário, aplicada inline (nunca persistida no
git config global):

```
git -c user.name="Eder Conti" -c user.email="santosecontiadv@gmail.com" commit -m "..."
```

## Deploy

- `worker/`: Cloudflare Worker `reembolsa-worker` (`wrangler deploy`).
- `app/`: Cloudflare Worker de assets estáticos `reembolsa-app`
  (`npm run build && wrangler deploy`).
- Ambos já estão em produção e conectados ao Neon real (branch `production`).
