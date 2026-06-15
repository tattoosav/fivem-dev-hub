-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'pending' check (status in ('pending','approved')),
  color text not null default '#6ea8fe',
  initials text not null default '?',
  created_at timestamptz not null default now()
);

-- ============ tasks ============
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'backlog'
    check (status in ('backlog','todo','in_progress','testing','done')),
  priority text not null default 'med' check (priority in ('high','med','low')),
  tag text,
  due_date date,
  assignee_id uuid references public.profiles(id) on delete set null,
  sort_order numeric not null default 1000,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ script_refs ============
create table public.script_refs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text,
  category text,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ script_ideas (wishlist) ============
create table public.script_ideas (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  kind text not null default 'idea' check (kind in ('idea','needed')),
  notes text,
  status text not null default 'open' check (status in ('open','promoted')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ signup trigger: auto-create a pending profile ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, status, role)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)),
          'pending', 'member');
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ helper: is the current user an approved member? ============
create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles
                where id = auth.uid() and status = 'approved');
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles
                where id = auth.uid() and role = 'admin' and status = 'approved');
$$;

-- ============ RLS ============
alter table public.profiles    enable row level security;
alter table public.tasks       enable row level security;
alter table public.script_refs enable row level security;
alter table public.script_ideas enable row level security;

-- profiles: you can always read your own row; approved users read all profiles
create policy profiles_read_self on public.profiles for select
  using (id = auth.uid() or public.is_approved());

-- profiles: you can update your OWN row but NOT your status/role
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid()
              and role = (select role from public.profiles where id = auth.uid())
              and status = (select status from public.profiles where id = auth.uid()));

-- profiles: admins can update anyone (incl. status/role)
create policy profiles_admin_update on public.profiles for update
  using (public.is_admin());

-- tasks: approved users read; insert as self; assignee or admin update; admin delete
create policy tasks_read on public.tasks for select using (public.is_approved());
create policy tasks_insert on public.tasks for insert
  with check (public.is_approved() and created_by = auth.uid());
create policy tasks_update on public.tasks for update
  using (public.is_approved() and (assignee_id = auth.uid() or created_by = auth.uid() or public.is_admin()))
  with check (public.is_approved());
create policy tasks_delete on public.tasks for delete
  using (created_by = auth.uid() or public.is_admin());

-- script_refs: approved read/insert; creator or admin update/delete
create policy refs_read on public.script_refs for select using (public.is_approved());
create policy refs_insert on public.script_refs for insert
  with check (public.is_approved() and created_by = auth.uid());
create policy refs_update on public.script_refs for update
  using (created_by = auth.uid() or public.is_admin());
create policy refs_delete on public.script_refs for delete
  using (created_by = auth.uid() or public.is_admin());

-- script_ideas: same pattern
create policy ideas_read on public.script_ideas for select using (public.is_approved());
create policy ideas_insert on public.script_ideas for insert
  with check (public.is_approved() and created_by = auth.uid());
create policy ideas_update on public.script_ideas for update
  using (created_by = auth.uid() or public.is_admin());
create policy ideas_delete on public.script_ideas for delete
  using (created_by = auth.uid() or public.is_admin());

-- ============ atomic promote: idea -> backlog task (idempotent) ============
create or replace function public.promote_idea(p_idea_id uuid, p_title text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_approved() then
    raise exception 'not authorized';
  end if;
  -- flip the idea first; if it is not still open, do nothing (idempotent / no duplicate task)
  update public.script_ideas set status = 'promoted'
    where id = p_idea_id and status = 'open';
  if not found then
    return;
  end if;
  insert into public.tasks (title, status, priority, created_by, sort_order)
  values (p_title, 'backlog', 'med', auth.uid(),
          coalesce((select max(sort_order) from public.tasks where status = 'backlog'), 0) + 1000);
end; $$;
