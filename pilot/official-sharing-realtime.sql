begin;
create policy onestride_private_invitation_broadcast
on realtime.messages for select to authenticated
using (
 extension = 'broadcast'
 and (select auth.uid()) is not null
 and (select auth.jwt()->>'is_anonymous') = 'false'
 and (select realtime.topic()) = 'onestride:invites:' || (select auth.uid())::text
 and topic = (select realtime.topic())
);
-- No invitation payload is sent over Realtime. Clients fetch the authorized inbox separately.
create function onestride_sharing_private.signal_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 perform realtime.send('{}'::jsonb,'inbox_changed','onestride:invites:' || new.recipient::text,true);
 return new;
exception when others then
 -- A temporary Realtime issue must never prevent an invitation from being saved.
 return new;
end;
$$;
revoke all on function onestride_sharing_private.signal_invitation() from public, anon, authenticated;
create trigger onestride_signal_new_invitation
after insert on onestride_sharing_private.requests for each row
when (new.state = 'pending') execute function onestride_sharing_private.signal_invitation();
commit;
