-- SaaS multi-tenant schema for Sorteos
-- Apply in Supabase SQL Editor (project uxtnwlolwbcrvybzysrd)

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  logo_url text,
  banner_url text,
  primary_color text not null default '#0ea5e9',
  secondary_color text not null default '#0369a1',
  background_image text,
  city text,
  country text default 'MX',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint organizations_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create index if not exists organizations_created_by_idx on public.organizations (created_by);

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'moderator')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index if not exists organization_members_user_id_idx
  on public.organization_members (user_id);

create index if not exists organization_members_org_id_idx
  on public.organization_members (organization_id);

-- ---------------------------------------------------------------------------
-- Invites
-- ---------------------------------------------------------------------------
create table if not exists public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'moderator')),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists organization_invites_email_idx
  on public.organization_invites (lower(email));

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  banner_url text,
  start_date timestamptz,
  end_date timestamptz,
  city text,
  organizer_name text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, slug),
  constraint events_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create index if not exists events_organization_id_idx on public.events (organization_id);
create index if not exists events_active_idx on public.events (active) where active = true;

-- ---------------------------------------------------------------------------
-- Participants (scoped to event)
-- ---------------------------------------------------------------------------
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  username text not null,
  team text not null check (team in ('blue', 'yellow', 'red')),
  status text not null default 'active'
    check (status in ('active', 'winner', 'discarded', 'pending')),
  registration_token text,
  username_key text,
  device_fingerprint text,
  ip_address text,
  created_at timestamptz not null default now()
);

create unique index if not exists participants_event_registration_token_uidx
  on public.participants (event_id, registration_token)
  where registration_token is not null;

create unique index if not exists participants_event_username_key_uidx
  on public.participants (event_id, username_key)
  where username_key is not null;

create index if not exists participants_event_id_idx on public.participants (event_id);
create index if not exists participants_event_status_idx on public.participants (event_id, status);
create index if not exists participants_created_at_idx on public.participants (created_at);

-- ---------------------------------------------------------------------------
-- Banned users (per event)
-- ---------------------------------------------------------------------------
create table if not exists public.banned_users (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  username text not null,
  ip_address text,
  registration_token text,
  expires_at timestamptz not null,
  banned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists banned_users_event_id_idx on public.banned_users (event_id);

-- ---------------------------------------------------------------------------
-- Prizes
-- ---------------------------------------------------------------------------
create table if not exists public.prizes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  image_url text,
  quantity integer not null default 1 check (quantity >= 0),
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists prizes_event_id_idx on public.prizes (event_id);

-- ---------------------------------------------------------------------------
-- Drawings
-- ---------------------------------------------------------------------------
create table if not exists public.drawings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  prize_id uuid references public.prizes (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'spinning', 'completed')),
  config jsonb not null default '{"penaltyMonths":2,"penaltyPercent":70}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists drawings_event_id_idx on public.drawings (event_id);

create table if not exists public.drawing_winners (
  id uuid primary key default gen_random_uuid(),
  drawing_id uuid not null references public.drawings (id) on delete cascade,
  participant_id uuid references public.participants (id) on delete set null,
  username text not null,
  won_at timestamptz not null default now()
);

create index if not exists drawing_winners_drawing_id_idx on public.drawing_winners (drawing_id);

-- ---------------------------------------------------------------------------
-- Helper functions (RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.has_org_role(org_id uuid, allowed text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role = any (allowed)
  );
$$;

create or replace function public.org_id_from_event(eid uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.events where id = eid;
$$;

-- Auto-add owner membership on org create
create or replace function public.handle_organization_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is not null then
    insert into public.organization_members (organization_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict (organization_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_organization_created on public.organizations;
create trigger on_organization_created
  after insert on public.organizations
  for each row execute function public.handle_organization_created();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invites enable row level security;
alter table public.events enable row level security;
alter table public.participants enable row level security;
alter table public.banned_users enable row level security;
alter table public.prizes enable row level security;
alter table public.drawings enable row level security;
alter table public.drawing_winners enable row level security;

-- Organizations: public read, members manage
drop policy if exists "orgs_select_public" on public.organizations;
create policy "orgs_select_public" on public.organizations
  for select using (true);

drop policy if exists "orgs_insert_authenticated" on public.organizations;
create policy "orgs_insert_authenticated" on public.organizations
  for insert to authenticated
  with check (auth.uid() = created_by);

drop policy if exists "orgs_update_admins" on public.organizations;
create policy "orgs_update_admins" on public.organizations
  for update to authenticated
  using (public.has_org_role(id, array['owner', 'admin']));

drop policy if exists "orgs_delete_owner" on public.organizations;
create policy "orgs_delete_owner" on public.organizations
  for delete to authenticated
  using (public.has_org_role(id, array['owner']));

-- Members
drop policy if exists "members_select" on public.organization_members;
create policy "members_select" on public.organization_members
  for select to authenticated
  using (public.is_org_member(organization_id));

drop policy if exists "members_insert_owner" on public.organization_members;
create policy "members_insert_owner" on public.organization_members
  for insert to authenticated
  with check (
    public.has_org_role(organization_id, array['owner'])
    or (user_id = auth.uid() and role = 'owner')
    or (
      user_id = auth.uid()
      and exists (
        select 1 from public.organization_invites i
        where i.organization_id = organization_members.organization_id
          and i.accepted_at is null
          and i.role = organization_members.role
          and lower(i.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

drop policy if exists "members_update_owner" on public.organization_members;
create policy "members_update_owner" on public.organization_members
  for update to authenticated
  using (public.has_org_role(organization_id, array['owner']));

drop policy if exists "members_delete_owner" on public.organization_members;
create policy "members_delete_owner" on public.organization_members
  for delete to authenticated
  using (public.has_org_role(organization_id, array['owner']));

-- Invites
drop policy if exists "invites_select" on public.organization_invites;
create policy "invites_select" on public.organization_invites
  for select to authenticated
  using (
    public.has_org_role(organization_id, array['owner', 'admin'])
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "invites_insert" on public.organization_invites;
create policy "invites_insert" on public.organization_invites
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['owner', 'admin']));

drop policy if exists "invites_update" on public.organization_invites;
create policy "invites_update" on public.organization_invites
  for update to authenticated
  using (
    public.has_org_role(organization_id, array['owner', 'admin'])
    or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

drop policy if exists "invites_delete" on public.organization_invites;
create policy "invites_delete" on public.organization_invites
  for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']));

-- Events: public read, staff write
drop policy if exists "events_select_public" on public.events;
create policy "events_select_public" on public.events
  for select using (true);

drop policy if exists "events_insert_staff" on public.events;
create policy "events_insert_staff" on public.events
  for insert to authenticated
  with check (public.has_org_role(organization_id, array['owner', 'admin']));

drop policy if exists "events_update_staff" on public.events;
create policy "events_update_staff" on public.events
  for update to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']));

drop policy if exists "events_delete_staff" on public.events;
create policy "events_delete_staff" on public.events
  for delete to authenticated
  using (public.has_org_role(organization_id, array['owner', 'admin']));

-- Participants: public read + insert when event active; staff manage
drop policy if exists "participants_select_public" on public.participants;
create policy "participants_select_public" on public.participants
  for select using (true);

drop policy if exists "participants_insert_public" on public.participants;
create policy "participants_insert_public" on public.participants
  for insert
  with check (
    exists (
      select 1 from public.events e
      where e.id = event_id and e.active = true
    )
  );

drop policy if exists "participants_update_staff" on public.participants;
create policy "participants_update_staff" on public.participants
  for update to authenticated
  using (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin', 'moderator'])
  );

drop policy if exists "participants_delete_staff" on public.participants;
create policy "participants_delete_staff" on public.participants
  for delete to authenticated
  using (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  );

-- Banned
drop policy if exists "banned_select_public" on public.banned_users;
create policy "banned_select_public" on public.banned_users
  for select using (true);

drop policy if exists "banned_manage_staff" on public.banned_users;
create policy "banned_manage_staff" on public.banned_users
  for all to authenticated
  using (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  )
  with check (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  );

-- Prizes
drop policy if exists "prizes_select_public" on public.prizes;
create policy "prizes_select_public" on public.prizes
  for select using (true);

drop policy if exists "prizes_manage_staff" on public.prizes;
create policy "prizes_manage_staff" on public.prizes
  for all to authenticated
  using (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  )
  with check (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  );

-- Drawings
drop policy if exists "drawings_select_public" on public.drawings;
create policy "drawings_select_public" on public.drawings
  for select using (true);

drop policy if exists "drawings_manage_staff" on public.drawings;
create policy "drawings_manage_staff" on public.drawings
  for all to authenticated
  using (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  )
  with check (
    public.has_org_role(public.org_id_from_event(event_id), array['owner', 'admin'])
  );

drop policy if exists "drawing_winners_select_public" on public.drawing_winners;
create policy "drawing_winners_select_public" on public.drawing_winners
  for select using (true);

drop policy if exists "drawing_winners_manage_staff" on public.drawing_winners;
create policy "drawing_winners_manage_staff" on public.drawing_winners
  for all to authenticated
  using (
    exists (
      select 1 from public.drawings d
      where d.id = drawing_id
        and public.has_org_role(public.org_id_from_event(d.event_id), array['owner', 'admin'])
    )
  )
  with check (
    exists (
      select 1 from public.drawings d
      where d.id = drawing_id
        and public.has_org_role(public.org_id_from_event(d.event_id), array['owner', 'admin'])
    )
  );

-- ---------------------------------------------------------------------------
-- Storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('org-logos', 'org-logos', true),
  ('org-banners', 'org-banners', true),
  ('org-backgrounds', 'org-backgrounds', true),
  ('prize-images', 'prize-images', true)
on conflict (id) do nothing;

drop policy if exists "public_read_org_assets" on storage.objects;
create policy "public_read_org_assets" on storage.objects
  for select using (bucket_id in ('org-logos', 'org-banners', 'org-backgrounds', 'prize-images'));

drop policy if exists "auth_upload_org_assets" on storage.objects;
create policy "auth_upload_org_assets" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('org-logos', 'org-banners', 'org-backgrounds', 'prize-images'));

drop policy if exists "auth_update_org_assets" on storage.objects;
create policy "auth_update_org_assets" on storage.objects
  for update to authenticated
  using (bucket_id in ('org-logos', 'org-banners', 'org-backgrounds', 'prize-images'));

drop policy if exists "auth_delete_org_assets" on storage.objects;
create policy "auth_delete_org_assets" on storage.objects
  for delete to authenticated
  using (bucket_id in ('org-logos', 'org-banners', 'org-backgrounds', 'prize-images'));

-- ---------------------------------------------------------------------------
-- Seed demo organization (no owner until claimed)
-- ---------------------------------------------------------------------------
insert into public.organizations (id, slug, name, primary_color, secondary_color, city, country, logo_url)
values (
  '11111111-1111-1111-1111-111111111111',
  'demo-comunidad',
  'Demo Comunidad',
  '#0ea5e9',
  '#0369a1',
  'Guadalajara',
  'MX',
  null
)
on conflict (slug) do nothing;

insert into public.events (
  id, organization_id, slug, name, description, city, organizer_name, active,
  start_date, end_date
)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'community-day',
  'Community Day Demo',
  'Evento de demostración para probar registro y ruleta.',
  'Guadalajara',
  'Organizador Demo',
  true,
  now(),
  now() + interval '30 days'
)
on conflict (organization_id, slug) do nothing;

insert into public.prizes (event_id, name, quantity, order_index)
values (
  '22222222-2222-2222-2222-222222222222',
  'Premio Demo',
  1,
  0
)
on conflict do nothing;

-- Realtime (run in dashboard if needed):
-- alter publication supabase_realtime add table participants, drawings, drawing_winners, events;
