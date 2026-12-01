# AUF NYC — новый белый сайт auf.media

Статический сайт (GitHub Pages, репозиторий dimadart/auf-media, домен из CNAME).

- `/` — Афиша: события из базы (`afisha_events()`), фильтры — рубрики (`afisha_rubrics`).
- `/news/` — Новости (`news`, только `published`).
- `/podslushano/` — анонимные истории (как раньше: `whispers_*` и функция `whisper`).
- `/admin/` — лёгкая админка: Афиша, Рубрики, Новости, Подслушано. Вход для ролей editor, chief, owner.

Перед выкладкой один раз выполнить `~/Documents/AUF/auf-supabase-14-white.sql` в Supabase (SQL Editor). Миграция ничего не удаляет.

Старый журнал и большая админка — в git-истории (тег `archive-journal-2026-11-30`) и в `~/Documents/AUF/archive-2026-11-30/`.

Локально: `python3 -m http.server 8811` в этой папке → http://127.0.0.1:8811/
