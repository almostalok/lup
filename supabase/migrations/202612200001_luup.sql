-- Each account owns a single versioned planner. Compare revisions before replacing it.
begin;
create table public.luup_planners (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  planner jsonb not null check (planner @> '{"demo":false}'::jsonb and octet_length(planner::text) <= 4194304)
);
alter table public.luup_planners enable row level security;
revoke all on public.luup_planners from public, anon, authenticated;
grant select, insert (planner), update (planner, revision) on public.luup_planners to authenticated;
create policy luup_owner on public.luup_planners for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

create function public.read_luup(known_revision integer)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce((select jsonb_build_object(
    'revision', revision, 'planner', case when revision <> known_revision then planner end
  ) from public.luup_planners where owner = auth.uid()), '{"revision":0}'::jsonb)
$$;

create function public.write_luup(expected integer, snapshot jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare saved integer;
begin
  if expected = 0 then
    insert into public.luup_planners(planner) values (snapshot)
      on conflict do nothing returning revision into saved;
  else
    update public.luup_planners set planner = snapshot, revision = revision + 1
      where owner = auth.uid() and revision = expected returning revision into saved;
  end if;
  return coalesce(saved, 0);
end
$$;
revoke all on function public.read_luup(integer), public.write_luup(integer, jsonb) from public, anon;
grant execute on function public.read_luup(integer), public.write_luup(integer, jsonb) to authenticated;
commit;
