-- Reembolsa — chave de IA por usuário (BYOK: bring your own key).
--
-- Cada usuário cadastra sua própria chave de um provedor de IA (Anthropic,
-- OpenAI, OpenRouter ou Gemini) no painel de Configurações do app. A chave
-- nunca é gravada em texto puro: o Worker a criptografa (AES-GCM, segredo
-- SETTINGS_ENCRYPTION_KEY, nunca exposto ao frontend) antes de inserir a
-- linha, e só o Worker consegue decifrá-la para chamar o provedor na hora de
-- ler um comprovante. `key_preview` guarda só os 4 últimos caracteres (não
-- sensível) para exibição no app, sem precisar decifrar nada para listar.
--
-- Uma linha por usuário (chave primária = user_id), assim como `profiles`.
create table public.ai_credentials (
  user_id uuid primary key references neon_auth."user" (id) on delete cascade,
  provider text not null check (provider in ('anthropic', 'openai', 'openrouter', 'gemini')),
  model text,
  encrypted_key text not null,
  key_preview text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.ai_credentials to authenticated;

alter table public.ai_credentials enable row level security;

create policy "Usuários gerenciam a própria chave de IA"
  on public.ai_credentials for all
  to authenticated
  using (auth.user_id() = user_id::text)
  with check (auth.user_id() = user_id::text);
