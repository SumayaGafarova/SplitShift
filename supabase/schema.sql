-- SplitShift Supabase PostgreSQL Schema & Security Policies
-- Bu faylı Supabase -> SQL Editor bölməsində işə salın.

create extension if not exists "pgcrypto";

-- 1. Şirkətlər (Tam təcrid olunmuş tenantlar)
create table if not exists public.companies (
  id text primary key,
  name text not null,
  sector text not null,
  subtitle text not null,
  default_user_id text,
  slots jsonb not null default '[]'::jsonb,
  departments jsonb not null default '["Hamısı"]'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Əməkdaşlar
create table if not exists public.employees (
  id text primary key,
  company_id text not null references public.companies(id) on delete cascade,
  name text not null,
  profession text not null,
  dept text not null,
  section text,
  is_supervisor boolean not null default false,
  target_hours integer not null default 40,
  avail jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_employees_company on public.employees(company_id);
create index if not exists idx_employees_company_prof on public.employees(company_id, profession);

-- 3. Növbələr
create table if not exists public.shifts (
  id text primary key,
  company_id text not null references public.companies(id) on delete cascade,
  emp_id text not null references public.employees(id) on delete cascade,
  day integer not null check (day >= 0 and day <= 6),
  slot integer not null check (slot >= 0 and slot <= 3),
  created_at timestamptz not null default now()
);

create index if not exists idx_shifts_company on public.shifts(company_id);
create index if not exists idx_shifts_emp on public.shifts(emp_id);

-- 4. Növbə Dəyişimi Sorğuları
create table if not exists public.swap_requests (
  id text primary key,
  company_id text not null references public.companies(id) on delete cascade,
  shift_id text not null references public.shifts(id) on delete cascade,
  from_emp_id text not null references public.employees(id) on delete cascade,
  to_emp_id text references public.employees(id) on delete set null,
  trade_shift_id text references public.shifts(id) on delete set null,
  note text default '',
  type text not null check (type in ('drop', 'trade')),
  status text not null check (status in ('Open', 'Pending', 'Approved', 'Declined', 'Cancelled')),
  created_label text default 'İndi',
  created_at timestamptz not null default now()
);

create index if not exists idx_requests_company on public.swap_requests(company_id);

-- 5. Bildirişlər
create table if not exists public.notifications (
  id text primary key,
  company_id text not null references public.companies(id) on delete cascade,
  to_emp_id text not null,
  title text not null,
  text text not null,
  time_label text default 'İndi',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_company_to on public.notifications(company_id, to_emp_id);

-- 6. Məlumat Bütövlüyü Triggeri:
-- Eyni şirkət və eyni peşə məcburiyyəti (Xadimə sürücünü əvəz edə bilməz!)
create or replace function public.enforce_same_profession_and_company()
returns trigger
language plpgsql
as $$
declare
  from_prof text;
  from_comp text;
  to_prof text;
  to_comp text;
begin
  select profession, company_id into from_prof, from_comp
  from public.employees where id = new.from_emp_id;

  if from_comp is distinct from new.company_id then
    raise exception 'Cross-company request rejected';
  end if;

  if new.to_emp_id is not null then
    select profession, company_id into to_prof, to_comp
    from public.employees where id = new.to_emp_id;

    if to_comp is distinct from new.company_id then
      raise exception 'Cross-company swap rejected';
    end if;

    if from_prof = 'Təyin edilməyib' or to_prof is distinct from from_prof then
      raise exception 'Peşə uyğunsuzluğu: "%" peşəsi "%" peşəsini əvəz edə bilməz', to_prof, from_prof;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_swap_rules on public.swap_requests;
create trigger trg_enforce_swap_rules
before insert or update on public.swap_requests
for each row execute function public.enforce_same_profession_and_company();

-- 7. Row Level Security (RLS)
-- Render backend SERVICE_ROLE_KEY ilə şirkət təcridini (company_id) yoxlayır;
-- İctimai ANON açarı ilə birbaşa cədvəllərə icazəsiz giriş bağlanır.
alter table public.companies enable row level security;
alter table public.employees enable row level security;
alter table public.shifts enable row level security;
alter table public.swap_requests enable row level security;
alter table public.notifications enable row level security;

-- Anon açarından birbaşa yazı/oxuma qadağandır (bütün əməliyyatlar Render API vasitəsilə gedir)
drop policy if exists "deny_anon_companies" on public.companies;
create policy "deny_anon_companies" on public.companies for all using (false);

drop policy if exists "deny_anon_employees" on public.employees;
create policy "deny_anon_employees" on public.employees for all using (false);

drop policy if exists "deny_anon_shifts" on public.shifts;
create policy "deny_anon_shifts" on public.shifts for all using (false);

drop policy if exists "deny_anon_requests" on public.swap_requests;
create policy "deny_anon_requests" on public.swap_requests for all using (false);

drop policy if exists "deny_anon_notifications" on public.notifications;
create policy "deny_anon_notifications" on public.notifications for all using (false);
