# SplitShift — Полное руководство по установке, запуску и передаче компаниям

Эта инструкция пошагово объясняет, как запустить систему на связке **Supabase + Render + Vercel + GitHub Security Audit** и как передать её работникам каждой из 3 компаний (**Lerik Broyler MMC**, **43 Nar MMC**, **Kaspi Yildiz MMC**).

---

## 📁 Структура ваших страниц (что и кому отправлять)

1. **Ваш личный общий центр (видите ВСЕ 3 компании):**
   - `https://<ваш-проект>.vercel.app/index.html`
   - *Эту ссылку оставьте ТОЛЬКО себе.* Здесь вы можете переключаться между компаниями, тестировать их и копировать отдельные ссылки.
2. **Изолированные ссылки для компаний (каждая видит ТОЛЬКО себя):**
   - **Lerik Broyler MMC:** `https://<ваш-проект>.vercel.app/lerik-broyler.html`
   - **43 Nar MMC:** `https://<ваш-проект>.vercel.app/43-nar.html`
   - **Kaspi Yildiz MMC:** `https://<ваш-проект>.vercel.app/kaspi-yildiz.html`

---

## Шаг 1. Настройка базы данных в Supabase

1. Перейдите на [supabase.com](https://supabase.com) и создайте бесплатный проект (например, `splitshift-db`).
2. В левом меню выберите **SQL Editor** $\rightarrow$ **New query**.
3. Откройте файл [`supabase/schema.sql`](supabase/schema.sql), скопируйте весь текст, вставьте в SQL Editor и нажмите **Run**.
   - Это создаст таблицы (`companies`, `employees`, `shifts`, `swap_requests`, `notifications`), включит защиту **Row Level Security (RLS)** и поставит защиту на уровне базы данных: **работник одной профессии или другой компании физически не может подменить другого**.
4. Откройте ещё один **New query**, скопируйте всё из [`supabase/seed.sql`](supabase/seed.sql) и нажмите **Run**.
   - В базу загрузятся все 3 компании и все **118 сотрудников** (93 из Lerik Broyler, 4 из 43 Nar, 21 из Kaspi Yildiz).
5. Перейдите в **Project Settings $\rightarrow$ API** и сохраните:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`) — *никому не показывайте этот ключ и никогда не добавляйте его на GitHub!*

---

## Шаг 2. Запуск Backend API на Render

1. Сначала загрузите все файлы этого проекта на ваш GitHub (команды в конце инструкции).
2. Перейдите на [render.com](https://render.com) $\rightarrow$ **New +** $\rightarrow$ **Blueprint** (или **Web Service**), выберите ваш репозиторий `SplitShift`.
   - В проекте уже есть файл [`render.yaml`](render.yaml) — Render сам увидит папку `backend/` и команды запуска (`npm install` / `npm start`).
3. В разделе **Environment Variables** на Render добавьте 3 переменные:
   - `SUPABASE_URL` = ваш Project URL из Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = ваш `service_role` ключ из Supabase
   - `ALLOWED_ORIGINS` = адрес вашего сайта на Vercel (добавите после Шага 3, например `https://splitshift.vercel.app`)
4. После деплоя скопируйте адрес вашего Render-сервера, например:
   `https://splitshift-api.onrender.com`
5. Проверьте, что он работает: откройте `https://splitshift-api.onrender.com/health` — должно ответить `{"ok":true,...}`.

---

## Шаг 3. Первичный деплой Frontend на Vercel

1. Откройте файл [`config.js`](config.js) и вставьте ваш адрес Render:
   ```js
   window.SPLITSHIFT_API_URL = "https://splitshift-api.onrender.com";
   ```
   *(Пока не подключите Render, оставьте `""` — тогда всё будет работать локально в браузере в демо-режиме).*
2. Сделайте `git add . && git commit -m "Connect Render API" && git push origin main`.
3. Перейдите на [vercel.com](https://vercel.com) $\rightarrow$ **Add New Project** $\rightarrow$ выберите репозиторий `SplitShift` $\rightarrow$ нажмите **Deploy**.
   - В проекте уже есть [`vercel.json`](vercel.json) с заголовками безопасности.
4. Скопируйте полученный домен Vercel (например `https://splitshift-app.vercel.app`) и добавьте его в `ALLOWED_ORIGINS` на Render (в настройках Environment Variables).

---

## Шаг 4. Как передать и «установить» систему компаниям

Работникам на производстве, ферме или монтаже **не нужно скачивать приложение из App Store/Google Play** — они открывают сайт прямо в браузере телефона и за 5 секунд сохраняют ярлык на экран:

1. **Отправьте в рабочий чат компании ТОЛЬКО её персональную ссылку:**
   - Для **Lerik Broyler**: `https://<ваш-vercel>.vercel.app/lerik-broyler.html`
   - Для **43 Nar**: `https://<ваш-vercel>.vercel.app/43-nar.html`
   - Для **Kaspi Yildiz**: `https://<ваш-vercel>.vercel.app/kaspi-yildiz.html`
2. **Инструкция для работников (как поставить иконку на телефон как приложение):**
   - **Android (Chrome):** Открыть ссылку $\rightarrow$ нажать на три точки (`⋮`) $\rightarrow$ **«Добавить на главный экран»** (*Əsas ekrana əlavə et*).
   - **iPhone (Safari):** Открыть ссылку $\rightarrow$ нажать кнопку **«Поделиться»** (`↑`) $\rightarrow$ **«На экран Домой»** (*Əsas ekrana*).
3. **Как работнику пользоваться (за 10 секунд):**
   - Нажать на профиль сверху справа $\rightarrow$ найти своё имя через поиск $\rightarrow$ в таблице автоматически останутся только коллеги его профессии (`Qaynaqçı`, `Gözətçi`, `Çilingər`, `Fəhlə` и т.д.).
   - Нажать `Dəyiş / Ötür` на своей смене $\rightarrow$ свободный коллега той же профессии нажимает `Əvəz et` $\rightarrow$ контролёр/бригадир подтверждает во вкладке `Təsdiq Paneli`.

---

## Шаг 5. GitHub Security Audit (для этого и всех будущих проектов)

В проект добавлены:
1. **Автоматический аудит в GitHub Actions:** [`.github/workflows/security-audit.yml`](.github/workflows/security-audit.yml)
   - При каждом `git push` проверяет: уязвимости пакетов (`npm audit`), анализ кода **CodeQL**, отсутствие утечки `.env`/ключей и изоляцию страниц компаний.
   - Чтобы видеть отчёты: в репозитории на GitHub откройте вкладку **Actions** и **Security $\rightarrow$ Code scanning**.
   - Также включите в **Settings $\rightarrow$ Code security and analysis**: **Dependabot alerts** и **Secret scanning**.
2. **Постоянный skill для агента:** [`.agents/skills/github-security-audit/SKILL.md`](.agents/skills/github-security-audit/SKILL.md)
   - Чтобы этот skill работал **всегда во всех ваших будущих проектах** на вашем Mac, выполните один раз в терминале:
     ```bash
     mkdir -p ~/.gemini/config/skills/github-security-audit
     cp ".agents/skills/github-security-audit/SKILL.md" ~/.gemini/config/skills/github-security-audit/SKILL.md
     ```

---

## Команды для загрузки всего обновления на GitHub

```bash
git add .
git commit -m "Add Kaspi Yildiz, Supabase schema, Render backend, Vercel config, and GitHub security audit"
git push origin main
```
