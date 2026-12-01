-- AUF MEDIA, часть 15: вторая картинка при наведении (image_hover) в публичной афише.
-- Несколько рубрик у события хранятся в data.rubric через запятую: 'look,laugh'.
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
    'image_hover', coalesce(data ->> 'image_hover', ''),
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

-- Афиша 2–6 декабря: вторые картинки и рубрики.
update public.events e set data = e.data || v.patch
from (values
  ('aufnyc-2612-night2k17', '{"rubric":"dance"}'),
  ('aufnyc-2612-wonderville', '{"rubric":"dance,listen"}'),
  ('aufnyc-2612-lynch-jazz', '{"rubric":"listen"}'),
  ('aufnyc-2612-vintage-subway', '{"rubric":"look"}'),
  ('aufnyc-2612-female-trouble', '{"rubric":"look,laugh"}'),
  ('aufnyc-2612-art-bath', '{"rubric":"look,listen"}'),
  ('aufnyc-2612-50-shades', '{"rubric":"learn"}'),
  ('aufnyc-2612-rave-flyers', '{"rubric":"look,learn"}'),
  ('aufnyc-2612-heart-of-a-dog', '{"rubric":"laugh,look"}'),
  ('aufnyc-2612-bushwick-market', '{"rubric":"look"}')
) as v(id, patch)
where e.id = v.id;
update public.events set data = data || jsonb_build_object('image_hover', '/assets/afisha/' || id || '-2.jpg')
where id like 'aufnyc-2612-%';
