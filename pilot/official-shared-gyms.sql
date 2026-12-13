begin;
create schema onestride_gym_private;
revoke all on schema onestride_gym_private from public, anon, authenticated;
grant usage on schema onestride_gym_private to authenticated;

create table public.stride_v1_gyms (
  name text primary key check (char_length(name) between 5 and 100),
  display_name text not null,
  normalized_name text not null unique,
  archived boolean not null default false
);
create table public.stride_v1_equipment (
  gym text not null references public.stride_v1_gyms(name),
  exercise text not null check (char_length(exercise) between 1 and 120),
  status text not null check (status in ('present','absent')),
  primary key (gym,exercise)
);
create table onestride_gym_private.gym_creations (
  creator uuid not null,
  gym text primary key references public.stride_v1_gyms(name) on delete cascade,
  created_at timestamptz not null default now()
);
create index gym_creations_by_account on onestride_gym_private.gym_creations(creator, created_at);
alter table public.stride_v1_gyms enable row level security;
alter table public.stride_v1_equipment enable row level security;
alter table onestride_gym_private.gym_creations enable row level security;
revoke all on public.stride_v1_gyms, public.stride_v1_equipment, onestride_gym_private.gym_creations from public, anon, authenticated;
grant select(name,display_name,archived) on public.stride_v1_gyms to anon, authenticated;
grant select on public.stride_v1_equipment to anon, authenticated;
grant select,insert,update,delete on public.stride_v1_gyms,public.stride_v1_equipment to service_role;
create policy onestride_gym_read on public.stride_v1_gyms for select to anon,authenticated using (true);
create policy onestride_equipment_read on public.stride_v1_equipment for select to anon,authenticated
  using(exists(select 1 from public.stride_v1_gyms g where g.name=gym and not g.archived));

create function onestride_gym_private.add_gym(gym_label text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  title text;
  identity text;
  p text;
  existing_name text;
  existing_archived boolean;
  inserted_name text;
begin
  if actor is null or (select auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise exception 'Sign in required' using errcode='42501';
  end if;
  if gym_label is null or char_length(gym_label)>100 or gym_label ~ '[[:cntrl:]]' then
    raise exception 'Invalid gym name' using errcode='22023';
  end if;
  title := btrim(regexp_replace(normalize(gym_label, NFKC), '[[:space:]]+', ' ', 'g'));
  if char_length(title)>100 or array_length(string_to_array(title, ' — '),1) not in (2,3) then
    raise exception 'Invalid gym name' using errcode='22023';
  end if;
  foreach p in array string_to_array(title, ' — ') loop
    if char_length(p) not between 2 and 60 or p !~ '[[:alpha:]]'
      or p !~ '^[[:alnum:] &''’().+–-]+$' then
      raise exception 'Invalid gym name' using errcode='22023';
    end if;
  end loop;
  if regexp_replace(lower(normalize(split_part(title, ' — ',1), NFD)), '[^a-z0-9]', '', 'g') in ('maison','domicile','test') then
    raise exception 'Invalid gym name' using errcode='22023';
  end if;
  identity := regexp_replace(lower(normalize(title, NFD)), '[^a-z0-9]', '', 'g');
  if char_length(identity)<4 then
    raise exception 'Invalid gym name' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('onestride-gym:'||actor::text,0));
  select g.name,g.archived into existing_name,existing_archived
    from public.stride_v1_gyms g where g.normalized_name=identity;
  if not found then
    if (select count(*) from onestride_gym_private.gym_creations c
      where c.creator=actor and c.created_at>now()-interval '24 hours')>=5 then
      raise exception 'Gym limit reached' using errcode='P0001';
    end if;
    insert into public.stride_v1_gyms as g (name,display_name,normalized_name)
      values(title,title,identity) on conflict (normalized_name) do nothing returning g.name into inserted_name;
    if inserted_name is not null then
      insert into onestride_gym_private.gym_creations(creator,gym) values(actor,inserted_name);
      return inserted_name;
    end if;
    select g.name,g.archived into existing_name,existing_archived
      from public.stride_v1_gyms g where g.normalized_name=identity;
  end if;
  if existing_name is null or existing_archived then
    raise exception 'Gym unavailable' using errcode='22023';
  end if;
  return existing_name;
end;
$$;
revoke all on function onestride_gym_private.add_gym(text) from public, anon, authenticated;
grant execute on function onestride_gym_private.add_gym(text) to authenticated;
create function public.stride_official_add_gym(gym_label text) returns text
language sql security invoker set search_path = ''
as $$ select onestride_gym_private.add_gym(gym_label) $$;
revoke all on function public.stride_official_add_gym(text) from public, anon, authenticated;
grant execute on function public.stride_official_add_gym(text) to authenticated;

insert into public.stride_v1_gyms(name,display_name,normalized_name)
values('ON AIR — Pessac','ON AIR — Pessac','onairpessac');
insert into public.stride_v1_equipment(gym,exercise,status)
select 'ON AIR — Pessac',x,'present' from unnest(array[
'abduct','bike','cardio','curl','ham','hip','kick','lat','leg','pal','pec','press','row','seatedcalf','shoulder','tri'
]) as e(x);
commit;
