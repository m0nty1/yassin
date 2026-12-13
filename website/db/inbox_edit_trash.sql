-- Dashboard inbox: edit an order or message, move it to the Trash, bring it back, or delete it for good.
alter table public.inbox add column if not exists deleted_at timestamptz;
alter table public.inbox add column if not exists deleted_by text;

-- move to the Trash (p_on true) or bring back (p_on false)
create or replace function public.inbox_trash(p_id bigint, p_on boolean) returns boolean
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.can('orders') then return false; end if;
  update inbox set deleted_at = case when p_on then now() end,
                   deleted_by = case when p_on then (auth.jwt() ->> 'email') end
   where id = p_id;
  return found;
end $$;

-- delete for good: only something that is already in the Trash
create or replace function public.inbox_purge(p_id bigint) returns boolean
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.can('orders') then return false; end if;
  delete from inbox where id = p_id and deleted_at is not null;
  return found;
end $$;

-- edit the details. Same cleaning as submit_form; the order number and the page link stay as they came.
create or replace function public.inbox_edit(p_id bigint, p_data jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare k text; v jsonb; old jsonb; clean jsonb := '{}'::jsonb; n int := 0;
begin
  if not public.can('orders') or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 12000 then return null; end if;
  select data into old from inbox where id = p_id and deleted_at is null;
  if not found then return null; end if;
  for k, v in select * from jsonb_each(p_data) loop
    n := n + 1; exit when n > 30;
    if k ~ '^[a-z0-9_]{1,24}$' and k not like '\_%' and k not in ('order', 'link') and jsonb_typeof(v) = 'string' and btrim(v #>> '{}') <> '' then
      clean := clean || jsonb_build_object(k, left(btrim(v #>> '{}'), 1500));
    end if;
  end loop;
  if old ? 'order' then clean := clean || jsonb_build_object('order', old->'order'); end if;
  if old ? 'link' then clean := clean || jsonb_build_object('link', old->'link'); end if;
  update inbox set data = clean,
    name = left(clean->>'name', 120), phone = left(clean->>'phone', 40), email = left(clean->>'email', 160),
    item = left(coalesce(clean->>'item', clean->>'items'), 300),
    total = nullif(left(regexp_replace(coalesce(clean->>'total', ''), '[^0-9]', '', 'g'), 9), '')::int
   where id = p_id;
  return clean;
end $$;

revoke all on function public.inbox_trash(bigint, boolean), public.inbox_purge(bigint), public.inbox_edit(bigint, jsonb) from public, anon;
grant execute on function public.inbox_trash(bigint, boolean), public.inbox_purge(bigint), public.inbox_edit(bigint, jsonb) to authenticated;

-- the numbers leave out what is in the Trash
create or replace function public.admin_stats() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; t0 timestamptz;
begin
  if not public.can('numbers') then return null; end if;
  r := public.stats_body();
  if public.can('orders') then
    t0 := (date_trunc('day', now() at time zone 'Africa/Cairo')) at time zone 'Africa/Cairo';
    r := r || jsonb_build_object('inbox', (select jsonb_object_agg(k, v) from (
      select k, jsonb_build_object(
        'orders', (select count(*) from inbox where deleted_at is null and kind = 'order' and status <> 'cancelled' and at >= since),
        'value', (select coalesce(sum(total), 0) from inbox where deleted_at is null and kind = 'order' and status <> 'cancelled' and at >= since),
        'paintings', (select count(*) from inbox where deleted_at is null and kind = 'painting' and at >= since),
        'messages', (select count(*) from inbox where deleted_at is null and kind in ('contact', 'collab') and at >= since)) v
      from (values ('today', t0), ('d7', t0 - interval '6 days'), ('d30', t0 - interval '29 days')) x(k, since)) y));
  end if;
  return r;
end $$;
