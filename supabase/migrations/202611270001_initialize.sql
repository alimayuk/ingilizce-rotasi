begin;
create table public.catalog_items (
  id text primary key,
  kind text not null check (kind in ('word', 'verb', 'grammar', 'tenses', 'sentence', 'conversation')),
  position integer not null check (position > 0),
  body jsonb not null check (jsonb_typeof(body) = 'object'),
  unique (kind, position)
);
alter table public.catalog_items enable row level security;
revoke all on public.catalog_items from anon, authenticated;
grant select on public.catalog_items to authenticated;
create policy catalog_read on public.catalog_items for select to authenticated using (true);

-- Immutable client events allow two devices to merge without overwriting one another's work.
create table public.study_events (
  sequence bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  received_at timestamptz not null default now(),
  unique (user_id, event_id)
);
create index study_events_account_cursor on public.study_events (user_id, sequence);
alter table public.study_events enable row level security;
revoke all on public.study_events from anon, authenticated;
grant select on public.study_events to authenticated;
create policy study_events_own on public.study_events for select to authenticated using ((select auth.uid()) = user_id);

create function public.sync_study_events(expected_account uuid, after_sequence bigint default 0, outgoing jsonb default '[]')
returns table (sequence bigint, payload jsonb)
language plpgsql
security definer
set search_path = ''
as $$
declare
  account uuid := auth.uid();
begin
  if account is null or account is distinct from expected_account then raise insufficient_privilege; end if;
  if jsonb_typeof(outgoing) <> 'array' or jsonb_array_length(outgoing) > 30 or pg_column_size(outgoing) > 2000000 then
    raise data_exception using message = 'Invalid upload batch';
  end if;

  -- Use the same transaction lock for reads and writes so a cursor cannot skip a later commit.
  perform pg_advisory_xact_lock(hashtextextended(account::text, 0));
  insert into public.study_events (user_id, event_id, payload)
  select account, (item->>'id')::uuid, item
  from jsonb_array_elements(outgoing) as item
  where item->>'type' in ('session', 'answer', 'favorite', 'settings', 'time', 'reset')
    and jsonb_typeof(item->'at') = 'number'
  on conflict (user_id, event_id) do nothing;
  if exists (select 1 from jsonb_array_elements(outgoing) as item
      where not exists (select 1 from public.study_events e where e.user_id = account and e.event_id = (item->>'id')::uuid)) then
    raise data_exception using message = 'Invalid study event';
  end if;
  return query select e.sequence, e.payload from public.study_events e
    where e.user_id = account and e.sequence > greatest(after_sequence, 0)
    order by e.sequence limit 100;
end;
$$;
revoke all on function public.sync_study_events(uuid, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.sync_study_events(uuid, bigint, jsonb) to authenticated;
commit;
