-- Reembolsa — schema inicial (Neon: Postgres + Neon Auth + Data API)
-- Entidades: profiles, clients, trips, expenses, receipts, report_deliveries.
-- Todas as tabelas de propriedade de usuário têm RLS habilitada e políticas
-- que isolam os dados por usuário autenticado. Ver db/README-SCHEMA.md.
--
-- auth.user_id() (fornecido pela Data API da Neon) retorna o claim "sub" do
-- JWT, que é texto — por isso toda comparação com uma coluna uuid usa
-- auth.user_id() = coluna::text. neon_auth."user" é gerenciada pelo Neon
-- Auth: pode ser referenciada e lida, mas não recebe trigger nem alter.

-- =========================================================================
-- Acesso do Data API ao schema public
-- =========================================================================
grant usage on schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- =========================================================================
-- profiles
-- =========================================================================
create table public.profiles (
  id uuid primary key references neon_auth."user" (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.profiles to authenticated;

alter table public.profiles enable row level security;

create policy "Usuários criam o próprio perfil"
  on public.profiles for insert
  to authenticated
  with check (auth.user_id() = id::text);

create policy "Usuários veem o próprio perfil"
  on public.profiles for select
  to authenticated
  using (auth.user_id() = id::text);

create policy "Usuários atualizam o próprio perfil"
  on public.profiles for update
  to authenticated
  using (auth.user_id() = id::text)
  with check (auth.user_id() = id::text);

-- Não há trigger em neon_auth."user" (o Neon Auth não permite). O frontend
-- insere a linha de profiles logo após o cadastro bem-sucedido (ver
-- app/src/auth/useAuth.ts).

-- =========================================================================
-- clients
-- =========================================================================
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_user_id_idx on public.clients (user_id);

grant select, insert, update, delete on public.clients to authenticated;

alter table public.clients enable row level security;

create policy "Usuários gerenciam os próprios clientes"
  on public.clients for all
  to authenticated
  using (auth.user_id() = user_id::text)
  with check (auth.user_id() = user_id::text);

-- =========================================================================
-- trips
-- =========================================================================
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete restrict,
  purpose text not null,
  city text not null,
  state text not null,
  start_date date not null,
  end_date date,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index trips_user_id_idx on public.trips (user_id);
create index trips_client_id_idx on public.trips (client_id);

grant select, insert, update, delete on public.trips to authenticated;

alter table public.trips enable row level security;

create policy "Usuários gerenciam as próprias viagens"
  on public.trips for all
  to authenticated
  using (auth.user_id() = user_id::text)
  with check (auth.user_id() = user_id::text);

-- =========================================================================
-- expenses
-- =========================================================================
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  establishment text not null,
  expense_date date not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null default 'BRL',
  description text,
  category text not null check (
    category in (
      'alimentacao',
      'hospedagem',
      'combustivel',
      'pedagios',
      'estacionamento',
      'transporte',
      'outros'
    )
  ),
  notes text,
  confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expenses_trip_id_idx on public.expenses (trip_id);

grant select, insert, update, delete on public.expenses to authenticated;

alter table public.expenses enable row level security;

create policy "Usuários gerenciam despesas das próprias viagens"
  on public.expenses for all
  to authenticated
  using (
    exists (
      select 1 from public.trips
      where trips.id = expenses.trip_id
        and auth.user_id() = trips.user_id::text
    )
  )
  with check (
    exists (
      select 1 from public.trips
      where trips.id = expenses.trip_id
        and auth.user_id() = trips.user_id::text
    )
  );

-- =========================================================================
-- receipts
-- =========================================================================
create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses (id) on delete cascade,
  storage_path text not null,
  uploaded_at timestamptz not null default now(),
  expires_at timestamptz not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index receipts_expense_id_idx on public.receipts (expense_id);
create index receipts_expires_at_idx on public.receipts (expires_at);

grant select, insert, update, delete on public.receipts to authenticated;

alter table public.receipts enable row level security;

create policy "Usuários gerenciam comprovantes das próprias despesas"
  on public.receipts for all
  to authenticated
  using (
    exists (
      select 1 from public.expenses
      join public.trips on trips.id = expenses.trip_id
      where expenses.id = receipts.expense_id
        and auth.user_id() = trips.user_id::text
    )
  )
  with check (
    exists (
      select 1 from public.expenses
      join public.trips on trips.id = expenses.trip_id
      where expenses.id = receipts.expense_id
        and auth.user_id() = trips.user_id::text
    )
  );

-- =========================================================================
-- report_deliveries
-- =========================================================================
create table public.report_deliveries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  generated_at timestamptz not null default now(),
  sent_at timestamptz,
  status text not null default 'pending' check (
    status in ('pending', 'sent', 'failed')
  ),
  error_message text,
  created_at timestamptz not null default now()
);

create index report_deliveries_trip_id_idx on public.report_deliveries (trip_id);

grant select, insert, update, delete on public.report_deliveries to authenticated;

alter table public.report_deliveries enable row level security;

create policy "Usuários veem o histórico de envio das próprias viagens"
  on public.report_deliveries for all
  to authenticated
  using (
    exists (
      select 1 from public.trips
      where trips.id = report_deliveries.trip_id
        and auth.user_id() = trips.user_id::text
    )
  )
  with check (
    exists (
      select 1 from public.trips
      where trips.id = report_deliveries.trip_id
        and auth.user_id() = trips.user_id::text
    )
  );
