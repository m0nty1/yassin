-- Numbers: where visitors are (country, city), what they hold (phone, tablet, computer) and where they came from.
-- One "arrive" row per visit carries city, device and source. The country is written by the database itself from the
-- request (the network tells it), so the page cannot set it. No address is kept.
alter table public.site_events add column if not exists country text;
alter table public.site_events add column if not exists city text;
alter table public.site_events add column if not exists device text;
alter table public.site_events add column if not exists src text;
alter table public.site_events drop constraint if exists site_events_place_check;
alter table public.site_events add constraint site_events_place_check check (
  (city is null or char_length(city) between 1 and 60) and
  (device is null or device in ('phone', 'tablet', 'computer')) and
  (src is null or src ~ '^[a-z0-9._-]{1,40}$'));
grant insert (city, device, src) on public.site_events to anon, authenticated;

create or replace function public.site_events_country() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare c text;
begin
  begin
    c := upper(nullif(current_setting('request.headers', true), '')::json ->> 'cf-ipcountry');
  exception when others then c := null;
  end;
  new.country := case when c ~ '^[A-Z]{2}$' and c not in ('XX', 'T1') then c end;
  return new;
end $$;
drop trigger if exists site_events_country on public.site_events;
create trigger site_events_country before insert on public.site_events for each row execute function public.site_events_country();

create or replace function public.stats_body() returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare r jsonb; t0 timestamptz;
begin
  t0 := (date_trunc('day', now() at time zone 'Africa/Cairo')) at time zone 'Africa/Cairo';
  with e as (
    select name, page, lang, detail, visit, at, country, city, device, src, ((at at time zone 'Africa/Cairo')::date) d
    from site_events where at >= t0 - interval '29 days'
  ), rng as (
    select * from (values ('today', t0), ('d7', t0 - interval '6 days'), ('d30', t0 - interval '29 days')) v(k, since)
  ), a as (select * from e where name = 'arrive')
  select jsonb_build_object(
    'now', now(),
    'ranges', (select jsonb_object_agg(k, jsonb_build_object(
        'views', (select count(*) from e where name = 'page_view' and at >= since),
        'visits', (select count(distinct visit) from e where visit is not null and at >= since),
        'events', (select coalesce(jsonb_object_agg(name, c), '{}'::jsonb) from (select name, count(*) c from e where at >= since group by name) x),
        'countries', (select coalesce(jsonb_agg(jsonb_build_object('k', country, 'n', c) order by c desc, country), '[]'::jsonb) from (select country, count(*) c from a where country is not null and at >= since group by country order by c desc limit 40) x),
        'cities', (select coalesce(jsonb_agg(jsonb_build_object('k', city, 'c', country, 'n', c) order by c desc, city), '[]'::jsonb) from (select city, country, count(*) c from a where city is not null and at >= since group by city, country order by c desc limit 40) x),
        'sources', (select coalesce(jsonb_agg(jsonb_build_object('k', src, 'n', c) order by c desc, src), '[]'::jsonb) from (select src, count(*) c from a where src is not null and at >= since group by src order by c desc limit 20) x),
        'devices', (select coalesce(jsonb_agg(jsonb_build_object('k', device, 'n', c) order by c desc, device), '[]'::jsonb) from (select device, count(*) c from a where device is not null and at >= since group by device) x),
        'hours', (select coalesce(jsonb_agg(c order by h), '[]'::jsonb) from (select h, (select count(*) from e where name = 'page_view' and at >= since and extract(hour from at at time zone 'Africa/Cairo') = h) c from generate_series(0, 23) h) x)
      )) from rng),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('d', g::date, 'views', (select count(*) from e where d = g::date and name = 'page_view'), 'visits', (select count(distinct visit) from e where d = g::date and visit is not null)) order by g), '[]'::jsonb)
             from generate_series((t0 at time zone 'Africa/Cairo')::date - 29, (t0 at time zone 'Africa/Cairo')::date, interval '1 day') g),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('page', page, 'views', c) order by c desc), '[]'::jsonb) from (select page, count(*) c from e where name = 'page_view' group by page) x),
    'langs', (select coalesce(jsonb_object_agg(lang, c), '{}'::jsonb) from (select lang, count(*) c from e where name = 'page_view' group by lang) x),
    'details', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'detail', detail, 'n', c) order by c desc), '[]'::jsonb) from (select name, detail, count(*) c from e where detail is not null and name not in ('page_view', 'arrive') group by name, detail order by c desc limit 80) x),
    'since_start', jsonb_build_object(
        'game_scores', (select count(*) from game_scores),
        'game_players', (select count(distinct lower(name)) from game_scores),
        'game_first', (select min(created_at) from game_scores),
        'museum_visitors', (select count(*) from museum_visitors),
        'museum_first', (select min(created_at) from museum_visitors),
        'test_until', '2026-12-11T00:00:00Z')
  ) into r;
  return r;
end $$;
