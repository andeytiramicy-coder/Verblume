# Verblume — мультимедийная контент-платформа (PWA)

Полноценное веб-приложение с поддержкой офлайн-режима (PWA) для публикации и чтения книг, просмотра книжных шортсов, прямых эфиров, общения в мессенджере и работы с ИИ-ассистентом.

**Демо на Amvera:** https://verblume-andeytiramicy.msk1.amvera.tech/

## Ключевые инженерные решения
* **Backend на Python (Flask + SQLite):** модульная структура API, параметризованные SQL-запросы, автоматические миграции схемы БД при запуске.
* **Интеграция GigaChat REST API:** OAuth-авторизация с кэшированием токена, контекстная память по главам книги, генерация иллюстраций и обложек.
* **Парсер электронных книг:** разбор форматов `.fb2`, `.fb2.zip`, `.docx` и `.txt` на стандартных библиотеках Python (`zipfile`, `xml.etree.ElementTree`) с автоматической разбивкой на главы.
* **PWA и офлайн-режим:** кэширование статики через Service Worker (`sw.js`) и очередь отложенной синхронизации сообщений (`localStorage` + `online/offline` events).
* **Frontend (Vanilla JS):** собственная SPA-навигация на `History API`, модульная архитектура, адаптив под смартфоны и генератор цветовых тем с расчётом контрастности по стандарту WCAG.

## Стек технологий
* **Backend:** Python 3, Flask, SQLite
* **Frontend:** HTML5, CSS3, Vanilla JavaScript, Service Worker (PWA)
* **Интеграции и деплой:** GigaChat API, GitHub, Amvera (CI/CD автодеплой)

## 📂 Архитектура проекта

```text
сайт/
├── static/
│   ├── avatars/
│   ├── videos/
│   ├── app.js
│   ├── auth.js
│   ├── bloom.js
│   ├── feed.js
│   ├── icon.png
│   ├── live.js
│   ├── manifest.json
│   ├── messenger.js
│   ├── state.js
│   ├── studio_editor.js
│   ├── studio_manage.js
│   ├── style.css
│   ├── sw.js
│   ├── theme.js
│   └── voice_ai.js
├── templates/
│   └── index.html
├── ДЛЯ_ПРОВЕРКИ/
│   ├── 0_СВЕЖИЕ_ПРАВКИ.txt
│   ├── database.py.txt
│   ├── main.py.txt
│   ├── static_app.js.txt
│   ├── static_auth.js.txt
│   ├── static_bloom.js.txt
│   ├── static_feed.js.txt
│   ├── static_live.js.txt
│   ├── static_manifest.json.txt
│   ├── static_messenger.js.txt
│   ├── static_state.js.txt
│   ├── static_studio_editor.js.txt
│   ├── static_studio_manage.js.txt
│   ├── static_style.css.txt
│   ├── static_sw.js.txt
│   ├── static_theme.js.txt
│   └── templates_index.html.txt
├── amvera.yml
├── database.py
├── export.py
├── kwork_cover.html
├── main.py
├── README.md
├── requirements.txt
├── Verblume_Presentation.pptx
└── ВСЁ_В_ОДНОМ.txt
```
