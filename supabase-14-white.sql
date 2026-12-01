-- AUF MEDIA, часть 14: новый белый сайт AUF NYC.
-- Рубрики афиши, новости, публичная выдача событий, хранилище картинок.
-- Ничего не удаляет: старые таблицы и данные остаются как есть.
-- Доступ к лёгкой админке: роли editor, chief, owner (my_rank() >= 3).

-- ───────── Кто может править сайт ─────────
create or replace function public.can_site() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_rank() >= 3
$$;
grant execute on function public.can_site() to authenticated;

-- ───────── Рубрики афиши (фильтры на главной) ─────────
create table if not exists public.afisha_rubrics (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  label text not null check (length(btrim(label)) between 1 and 40),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.afisha_rubrics enable row level security;
drop policy if exists rubrics_read on public.afisha_rubrics;
create policy rubrics_read on public.afisha_rubrics for select to anon, authenticated using (true);
drop policy if exists rubrics_write on public.afisha_rubrics;
create policy rubrics_write on public.afisha_rubrics for all to authenticated using (public.can_site()) with check (public.can_site());
grant select on public.afisha_rubrics to anon, authenticated;
grant insert, update, delete on public.afisha_rubrics to authenticated;
drop trigger if exists touch on public.afisha_rubrics;
create trigger touch before update on public.afisha_rubrics for each row execute function public.touch();
insert into public.afisha_rubrics (id, label, sort) values
  ('dance', 'Потанцевать', 10), ('listen', 'Послушать', 20), ('laugh', 'Посмеяться', 30),
  ('look', 'Посмотреть', 40), ('eat', 'Поесть', 50), ('learn', 'Поумнеть', 60),
  ('move', 'Подвигаться', 70), ('kids', 'С детьми', 80), ('away', 'Уехать', 90)
on conflict (id) do nothing;

-- ───────── События: лёгкая админка тоже может их вести ─────────
drop policy if exists events_site on public.events;
create policy events_site on public.events for all to authenticated using (public.can_site()) with check (public.can_site());

-- Публичная афиша: только опубликованные и не прошедшие события, только безопасные поля
-- (контакты и организаторы наружу не уходят).
create or replace function public.afisha_events() returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', id,
    'title', data ->> 'title',
    'rubric', coalesce(data ->> 'rubric', ''),
    'date', coalesce(data ->> 'date', ''),
    'end_date', coalesce(data ->> 'end_date', ''),
    'time', coalesce(data ->> 'time', ''),
    'venue', coalesce(data ->> 'venue', ''),
    'area', coalesce(data ->> 'area', ''),
    'address', coalesce(data ->> 'address', ''),
    'price', coalesce(data ->> 'price', ''),
    'url', coalesce(data ->> 'url', ''),
    'action', coalesce(data ->> 'action', ''),
    'image', coalesce(data ->> 'image', ''),
    'lead', coalesce(data ->> 'lead', ''),
    'about', coalesce(data ->> 'about', '')
  )
  from public.events
  where data ->> 'published' = 'true'
    and coalesce(nullif(data ->> 'end_date', ''), nullif(data ->> 'date', ''), '9999-12-31')
        >= to_char(now() at time zone 'America/New_York', 'YYYY-MM-DD')
  order by nullif(data ->> 'date', '') nulls last, data ->> 'time'
  limit 300
$$;
revoke all on function public.afisha_events() from public;
grant execute on function public.afisha_events() to anon, authenticated;

-- ───────── Новости ─────────
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 200),
  lead text not null default '' check (length(lead) <= 400),
  body text not null default '' check (length(body) <= 20000),
  image text not null default '' check (image = '' or image ~ '^https://'),
  link text not null default '' check (link = '' or link ~ '^https?://'),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists news_pub on public.news (published, published_at desc);
alter table public.news enable row level security;
drop policy if exists news_public on public.news;
create policy news_public on public.news for select to anon, authenticated using (published);
drop policy if exists news_staff on public.news;
create policy news_staff on public.news for all to authenticated using (public.can_site()) with check (public.can_site());
grant select on public.news to anon, authenticated;
grant insert, update, delete on public.news to authenticated;
drop trigger if exists touch on public.news;
create trigger touch before update on public.news for each row execute function public.touch();

-- ───────── Картинки: публичная корзина site ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;
drop policy if exists site_upload on storage.objects;
create policy site_upload on storage.objects for insert to authenticated with check (bucket_id = 'site' and public.can_site());
drop policy if exists site_change on storage.objects;
create policy site_change on storage.objects for update to authenticated using (bucket_id = 'site' and public.can_site());
drop policy if exists site_remove on storage.objects;
create policy site_remove on storage.objects for delete to authenticated using (bucket_id = 'site' and public.can_site());
