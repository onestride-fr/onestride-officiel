begin;
create schema onestride_sharing_private;
revoke all on schema onestride_sharing_private from public, anon, authenticated;
grant usage on schema onestride_sharing_private to authenticated;

create function onestride_sharing_private.clean(t text) returns text
language sql immutable set search_path = '' as $$
 select btrim(regexp_replace(normalize(t,NFKC),'[[:space:]]+',' ','g'))
$$;
create function onestride_sharing_private.key(t text) returns text
language sql immutable set search_path = '' as $$
 select regexp_replace(lower(normalize(onestride_sharing_private.clean(t),NFD)),U&'[\0300-\036f]','','g')
$$;
create function onestride_sharing_private.valid(t text) returns boolean
language sql immutable set search_path = '' as $$
 select coalesce(char_length(t) between 2 and 40 and t ~ '[[:alnum:]]' and t !~ '[[:cntrl:]@<>]' and t !~ 'https?://',false)
$$;

create table onestride_sharing_private.handles (
 owner uuid primary key references auth.users(id) on delete cascade,
 directory_id uuid not null unique default gen_random_uuid(),
 handle text not null check (onestride_sharing_private.valid(handle)),
 sort_key text generated always as (onestride_sharing_private.key(handle)) stored unique
);
create index handles_prefix on onestride_sharing_private.handles(sort_key text_pattern_ops);
create table onestride_sharing_private.requests (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references auth.users(id) on delete cascade,
 recipient uuid not null references auth.users(id) on delete cascade,
 source_key uuid not null,
 plan jsonb not null,
 state text not null default 'pending' check(state in ('pending','accepted','refused','removed')),
 created_at timestamptz not null default now(),
 check (sender<>recipient),
 unique(sender,recipient,source_key)
);
create index requests_recipient_time on onestride_sharing_private.requests(recipient,created_at desc);
create index requests_sender_time on onestride_sharing_private.requests(sender,created_at desc);
create table onestride_sharing_private.search_meter (
 owner uuid not null references auth.users(id) on delete cascade,
 bucket timestamptz not null,
 used integer not null check(used>0),
 primary key(owner,bucket)
);
alter table onestride_sharing_private.handles enable row level security;
alter table onestride_sharing_private.requests enable row level security;
alter table onestride_sharing_private.search_meter enable row level security;
revoke all on all tables in schema onestride_sharing_private from public,anon,authenticated;

create function onestride_sharing_private.actor() returns uuid language plpgsql stable security invoker set search_path = '' as $$
declare u uuid := auth.uid();
begin
 if u is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
   raise exception 'Sign in required' using errcode='42501';
 end if;
 return u;
end $$;

-- Existing profiles keep their original names; only valid, unambiguous ones are reserved.
-- No emails, health data or attributes from auth metadata are copied.
with source as (
 select profile_id, onestride_sharing_private.clean(snapshot->>'name') as name, updated_at
 from public.stride_official_profile_backups
), chosen as (
 select distinct on (onestride_sharing_private.key(name)) profile_id,name
 from source where onestride_sharing_private.valid(name)
 order by onestride_sharing_private.key(name),updated_at,profile_id
)
insert into onestride_sharing_private.handles(owner,handle)
select profile_id,name from chosen join auth.users u on u.id=profile_id
on conflict do nothing;

create function onestride_sharing_private.reserve(t text) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid:=onestride_sharing_private.actor(); v text:=onestride_sharing_private.clean(t);
begin
 if not onestride_sharing_private.valid(v) then raise exception 'Invalid handle' using errcode='22023';end if;
 insert into onestride_sharing_private.handles(owner,handle) values(u,v)
 on conflict(owner) do update set handle=excluded.handle;
 return v;
end $$;

create function onestride_sharing_private.search(t text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid:=onestride_sharing_private.actor(); k text:=onestride_sharing_private.key(t); used_now integer;
begin
 if coalesce(char_length(k),0) not between 2 and 40 then return '[]'::jsonb;end if;
 if not exists(select 1 from onestride_sharing_private.handles h where h.owner=u) then raise exception 'Handle required' using errcode='42501';end if;
 delete from onestride_sharing_private.search_meter m where m.owner=u and m.bucket<now()-interval '10 minutes';
 insert into onestride_sharing_private.search_meter as m(owner,bucket,used) values(u,date_trunc('minute',now()),1)
 on conflict(owner,bucket) do update set used=m.used+1 returning used into used_now;
 if used_now>45 then raise exception 'Search limit' using errcode='P0001';end if;
 return coalesce((select jsonb_agg(to_jsonb(s)) from (
   select h.directory_id as id,h.handle
   from onestride_sharing_private.handles h
   where h.owner<>u and h.sort_key like replace(replace(replace(k,'\','\\'),'%','\%'),'_','\_')||'%' escape '\'
   order by (h.sort_key=k) desc,h.sort_key limit 12
 ) s),'[]'::jsonb);
end $$;

create function onestride_sharing_private.valid_plan(payload jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare row_item jsonb; names text[]:='{}'; k text; sum_minutes numeric:=0;
begin
 if payload is null or octet_length(payload::text)>10000 or jsonb_typeof(payload) is distinct from 'object' then return false;end if;
 if payload - array['focus','minutes','steps']::text[] <> '{}'::jsonb or
    coalesce(payload->>'focus','') !~ '^(balanced|legs|glutes|upper|chest|back|arms|shoulders|core|endurance|mobility)$' or
    coalesce(payload->>'minutes','') !~ '^[0-9]{1,3}$' or
    jsonb_typeof(payload->'steps') is distinct from 'array' then return false;end if;
 if (payload->>'minutes')::int not between 1 and 120 or jsonb_array_length(payload->'steps') not between 1 and 24 then return false;end if;
 for row_item in select value from jsonb_array_elements(payload->'steps') loop
  if jsonb_typeof(row_item) is distinct from 'object' or
     row_item - array['k','sets','reps','rest','minutes','holdSeconds']::text[] <> '{}'::jsonb then return false;end if;
  k:=coalesce(row_item->>'k','');
  if k !~ '^[A-Za-z0-9_-]{1,80}$' or k like 'strideVid%' or k=any(names) or
     coalesce(row_item->>'sets','') !~ '^[1-4]$' or
     coalesce(row_item->>'reps','') !~ '^([0-9]{1,2}([–-][0-9]{1,2})?)?$' or
     coalesce(row_item->>'rest','') !~ '^[0-9]{1,3}$' or
     coalesce(row_item->>'minutes','') !~ '^[0-9]{1,3}(\.[0-9]{1,3})?$' or
     coalesce(row_item->>'holdSeconds','0') !~ '^[0-9]{1,3}$' then return false;end if;
  if (row_item->>'rest')::int>300 or (row_item->>'minutes')::numeric not between 0.1 and 85 or
     coalesce((row_item->>'holdSeconds')::int,0)>300 then return false;end if;
  names:=array_append(names,k);
  sum_minutes:=sum_minutes+(row_item->>'minutes')::numeric;
 end loop;
 return sum_minutes<=120 and abs(sum_minutes-(payload->>'minutes')::numeric)<=1;
end $$;

create function onestride_sharing_private.send(target uuid, source uuid, payload jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid:=onestride_sharing_private.actor(); other uuid; rid uuid;
begin
 if not exists(select 1 from onestride_sharing_private.handles h where h.owner=u) then raise exception 'Handle required' using errcode='42501';end if;
 select owner into other from onestride_sharing_private.handles where directory_id=target;
 if other is null or other=u or source is null or not onestride_sharing_private.valid_plan(payload) then
  raise exception 'Invalid share' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('onestride-share:'||u::text,0));
 select id into rid from onestride_sharing_private.requests where sender=u and recipient=other and source_key=source;
 if rid is not null then return rid;end if;
 if (select count(*) from onestride_sharing_private.requests where sender=u and created_at>now()-interval '24 hours')>=12 then
  raise exception 'Invitation limit' using errcode='P0001';
 end if;
 insert into onestride_sharing_private.requests(sender,recipient,source_key,plan) values(u,other,source,payload) returning id into rid;
 return rid;
end $$;

create function onestride_sharing_private.inbox() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid:=onestride_sharing_private.actor();
begin
 return coalesce((select jsonb_agg(to_jsonb(s)) from (
  select r.id,r.plan,r.state,r.created_at,h.handle as sender
  from onestride_sharing_private.requests r join onestride_sharing_private.handles h on h.owner=r.sender
  where r.recipient=u and r.state<>'removed'
  order by (r.state='pending') desc,r.created_at desc limit 200
 ) s),'[]'::jsonb);
end $$;

create function onestride_sharing_private.answer(invite uuid, decision text) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid:=onestride_sharing_private.actor(); result text;
begin
 if decision not in ('accepted','refused','removed') then raise exception 'Invalid decision' using errcode='22023';end if;
 update onestride_sharing_private.requests set state=decision
 where id=invite and recipient=u and (
   (state='pending' and decision in ('accepted','refused')) or
   (state='refused' and decision in ('accepted','removed')) or
   (state=decision)
 ) returning state into result;
 if result is null then raise exception 'Invitation unavailable' using errcode='42501';end if;
 return result;
end $$;

revoke all on all functions in schema onestride_sharing_private from public, anon, authenticated;
grant execute on function onestride_sharing_private.reserve(text),onestride_sharing_private.search(text),onestride_sharing_private.send(uuid,uuid,jsonb),onestride_sharing_private.inbox(),onestride_sharing_private.answer(uuid,text) to authenticated;

create function public.onestride_identifiant(t text) returns text language sql security invoker set search_path = ''
as $$select onestride_sharing_private.reserve(t)$$;
create function public.onestride_find_identifiants(t text) returns jsonb language sql security invoker set search_path = ''
as $$select onestride_sharing_private.search(t)$$;
create function public.onestride_invite_workout(target uuid,source uuid,payload jsonb) returns uuid language sql security invoker set search_path = ''
as $$select onestride_sharing_private.send(target,source,payload)$$;
create function public.onestride_workout_inbox() returns jsonb language sql security invoker set search_path = ''
as $$select onestride_sharing_private.inbox()$$;
create function public.onestride_answer_workout(invite uuid,decision text) returns text language sql security invoker set search_path = ''
as $$select onestride_sharing_private.answer(invite,decision)$$;
revoke all on function public.onestride_identifiant(text), public.onestride_find_identifiants(text),public.onestride_invite_workout(uuid,uuid,jsonb),public.onestride_workout_inbox(),public.onestride_answer_workout(uuid,text) from public,anon,authenticated;
grant execute on function public.onestride_identifiant(text),public.onestride_find_identifiants(text),public.onestride_invite_workout(uuid,uuid,jsonb),public.onestride_workout_inbox(),public.onestride_answer_workout(uuid,text) to authenticated;
commit;
