create or replace function onestride_sharing_private.answer(invite uuid, decision text) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid:=onestride_sharing_private.actor(); result text;
begin
 if decision not in ('accepted','refused','removed') then raise exception 'Invalid decision' using errcode='22023';end if;
 update onestride_sharing_private.requests set state=decision
 where id=invite and recipient=u and (
   (state='pending' and decision in ('accepted','refused')) or
   (state='refused' and decision in ('accepted','removed')) or
   (state='accepted' and decision='refused') or
   (state=decision)
 ) returning state into result;
 if result is null then raise exception 'Invitation unavailable' using errcode='42501';end if;
 return result;
end $$;
