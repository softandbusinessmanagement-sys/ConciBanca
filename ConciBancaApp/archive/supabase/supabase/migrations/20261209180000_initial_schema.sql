create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null unique,
  account text not null,
  bank text not null,
  currency text not null
);

create table if not exists public.reconciliations (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  company text not null references public.companies (short_name),
  period_start date not null,
  period_end date not null,
  bank_balance numeric(14, 2) not null,
  statement_balance numeric(14, 2) not null,
  status text not null
);

create table if not exists public.dashboard_metrics (
  id smallint primary key check (id = 1),
  bank_movements integer not null,
  accounting_movements integer not null,
  matched integer not null,
  difference numeric(14, 2) not null,
  percentage integer not null
);

alter table public.companies enable row level security;
alter table public.reconciliations enable row level security;
alter table public.dashboard_metrics enable row level security;

revoke all on public.companies, public.reconciliations, public.dashboard_metrics
  from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.companies, public.reconciliations, public.dashboard_metrics to authenticated;

drop policy if exists "Public read companies" on public.companies;
drop policy if exists "Public read reconciliations" on public.reconciliations;
drop policy if exists "Public read dashboard metrics" on public.dashboard_metrics;

drop policy if exists "Authenticated read companies" on public.companies;
create policy "Authenticated read companies"
  on public.companies for select to authenticated using (auth.uid() is not null);

drop policy if exists "Authenticated read reconciliations" on public.reconciliations;
create policy "Authenticated read reconciliations"
  on public.reconciliations for select to authenticated using (auth.uid() is not null);

drop policy if exists "Authenticated read dashboard metrics" on public.dashboard_metrics;
create policy "Authenticated read dashboard metrics"
  on public.dashboard_metrics for select to authenticated using (auth.uid() is not null);

insert into public.companies (name, short_name, account, bank, currency)
values (
  'Universidad Nacional Autonoma de Chupaca',
  'UNACHU',
  '00383-005248',
  'Banco de la Nacion',
  'PEN'
)
on conflict (short_name) do nothing;

insert into public.reconciliations (
  name,
  company,
  period_start,
  period_end,
  bank_balance,
  statement_balance,
  status
)
values (
  'Conciliacion Enero 2026',
  'UNACHU',
  '2026-01-01',
  '2026-01-31',
  -5926.33,
  0.00,
  'CUADRADA'
)
on conflict (name) do nothing;

insert into public.dashboard_metrics (
  id,
  bank_movements,
  accounting_movements,
  matched,
  difference,
  percentage
)
values (1, 47, 39, 31, 5926.33, 82)
on conflict (id) do nothing;
