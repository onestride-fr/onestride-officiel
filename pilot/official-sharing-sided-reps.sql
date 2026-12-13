create or replace function onestride_sharing_private.valid_plan(payload jsonb) returns boolean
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
     coalesce(row_item->>'reps','') !~ '^([0-9]{1,2}([–-][0-9]{1,2})?( par côté)?)?$' or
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

