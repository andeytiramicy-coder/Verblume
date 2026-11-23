import os
import sqlite3

DB_NAME = '/data/booktok.db' if os.path.exists('/data') else 'booktok.db'



def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cur = conn.cursor()

    cur.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'reader',     -- 'admin', 'author', 'reader'
            warnings INTEGER DEFAULT 0,
            is_banned INTEGER DEFAULT 0,
            ban_reason TEXT DEFAULT '',
            avatar_file TEXT DEFAULT ''
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            genre TEXT NOT NULL,
            chars_count INTEGER DEFAULT 50000,
            color TEXT NOT NULL,
            video_file TEXT DEFAULT '',
            description TEXT NOT NULL,
            teaser TEXT NOT NULL,
            likes INTEGER DEFAULT 0
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            is_locked INTEGER DEFAULT 0
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS genres (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            icon TEXT NOT NULL,
            description TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_name TEXT NOT NULL,
            user_role TEXT NOT NULL,
            book_id INTEGER,
            content TEXT NOT NULL,
            likes INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            chat_type TEXT NOT NULL,
            chat_id TEXT NOT NULL,
            sender TEXT NOT NULL,
            is_author INTEGER DEFAULT 0,
            attached_book_id INTEGER,
            text TEXT NOT NULL,
            time TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS bans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL,
            user_name TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS user_likes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_name TEXT NOT NULL,
            item_type TEXT NOT NULL,
            item_id INTEGER NOT NULL
        )
    ''')
    cur.execute('''
        CREATE TABLE IF NOT EXISTS subscriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subscriber_name TEXT NOT NULL,
            author_name TEXT NOT NULL,
            created_at TEXT
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            recipient_name TEXT NOT NULL,
            actor_name TEXT NOT NULL,
            text TEXT NOT NULL,
            link_type TEXT DEFAULT '',
            link_id TEXT DEFAULT '',
            is_read INTEGER DEFAULT 0,
            created_at TEXT
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS email_codes (
            email TEXT PRIMARY KEY,
            code TEXT NOT NULL,
            expires_at REAL NOT NULL
        )
    ''')

    # === ВСТАВЛЯТЬ СЮДА (с отступом в 4 пробела) ===
    cur.execute('''
        CREATE TABLE IF NOT EXISTS series (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            coauthor TEXT DEFAULT '',
            description TEXT DEFAULT '',
            created_at TEXT
        )
    ''')

    for col_sql in [
        "ALTER TABLE users ADD COLUMN statuses TEXT DEFAULT '👤 Читатель'",
        "ALTER TABLE users ADD COLUMN bio TEXT DEFAULT ''",
        "ALTER TABLE posts ADD COLUMN group_id INTEGER",
        "ALTER TABLE books ADD COLUMN cover_file TEXT DEFAULT ''",
        "ALTER TABLE books ADD COLUMN series_name TEXT DEFAULT ''",
        "ALTER TABLE books ADD COLUMN series_num INTEGER DEFAULT 1",
        "ALTER TABLE books ADD COLUMN coauthor TEXT DEFAULT ''",
        "ALTER TABLE books ADD COLUMN series_id INTEGER DEFAULT 0"
    ]:
        try:
            cur.execute(col_sql)
        except sqlite3.OperationalError:
            pass

    cur.execute('''
        CREATE TABLE IF NOT EXISTS groups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT DEFAULT '',
            creator TEXT NOT NULL,
            color TEXT DEFAULT '#d97706',
            created_at TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS group_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            group_id INTEGER NOT NULL,
            user_name TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS chapters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL,
            chapter_num INTEGER DEFAULT 1,
            title TEXT NOT NULL,
            content_html TEXT NOT NULL,
            chars_count INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS post_comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            user_name TEXT NOT NULL,
            text TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS post_comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            user_name TEXT NOT NULL,
            text TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')

    if cur.execute('SELECT COUNT(*) FROM users').fetchone()[0] == 0:
        cur.executemany('''
            INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)
        ''', [
            ('Admin', 'admin@booktok.ru', 'admin2026', 'admin'),
            ('Алексей Ветров', 'vetrov@mail.ru', '1234', 'author'),
            ('Максим Громов', 'gromov@mail.ru', '1234', 'author'),
            ('Дмитрий_К', 'dima@mail.ru', '1234', 'reader')
        ])

    if cur.execute('SELECT COUNT(*) FROM books').fetchone()[0] == 0:
        cur.executemany('''
            INSERT INTO genres (name, icon, description) VALUES (?, ?, ?)
        ''', [
            ('ЛитРПГ и Фантастика', '🚀', 'Виртуальные миры, прокачка, киберпанк и космическая фантастика'),
            ('Постапокалипсис', '☢️', 'Зона отчуждения, выживание, аномалии и сталкерские байки'),
            ('Фэнтези', '🐉', 'Магия, древние империи и тёмное фэнтези')
        ])

        cur.executemany('''
            INSERT INTO books (title, author, genre, chars_count, color, video_file, description, teaser, likes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', [
            (
                'Код Архитектора', 'Алексей Ветров', 'ЛитРПГ и Фантастика', 340000, '#1d4ed8', '',
                'Программист находит баг в исходном коде реальности и получает доступ к консоли мира.',
                '«Монитор мигнул зелёным, и кружка остывшего кофе плавно оторвалась от стола...»', 148
            ),
            (
                'Периметр 404', 'Максим Громов', 'Постапокалипсис', 265000, '#15803d', '',
                'Сталкер-одиночка выходит на сигнал маяка из центра закрытой аномальной зоны.',
                '«Счётчик Гейгера молчал, но стрелка компаса бешено вращалась по кругу...»', 215
            ),
            (
                'Пепел забытых башен', 'Елена Соколова', 'Фэнтези', 85000, '#9a3412', '',
                'Картограф находит живую карту континента, которого нет ни в одном королевском архиве.',
                '«Линии на пергаменте пульсировали тёплым золотом, словно чернила помнили руку мастера.»', 92
            )
        ])

        cur.executemany('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, ?)', [
            (1, '📢 Анонсы автора', 1),
            (1, '💬 Общий чат читателей', 0),
            (2, '📢 Дневник Зоны', 1),
            (2, '💬 Костёр сталкеров', 0),
            (3, '📢 Новости книги', 1),
            (3, '💬 Обсуждение глав', 0)
        ])

        cur.executemany('''
            INSERT INTO posts (user_name, user_role, book_id, content, likes, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', [
            ('Алексей Ветров', 'Автор', 1, 'Выложил спойлер к 15-й главе в ветку «Анонсы автора»! Залетайте обсудить 👇', 64, 'Сегодня, 10:15'),
            ('Кира_Читает', 'Книжный блогер', 2, 'Проглотила «Периметр 404» за одну ночь. Атмосфера Зоны до мурашек!', 119, 'Сегодня, 09:40')
        ])

        cur.executemany('''
            INSERT INTO messages (chat_type, chat_id, sender, is_author, attached_book_id, text, time)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', [
            ('channel', '1', 'Алексей Ветров', 1, None, 'Новая глава выйдет завтра в 20:00. Готовьте теории!', '10:00'),
            ('channel', '2', 'Дмитрий_К', 0, None, 'Кто уже прошёл арку с подземным сервером? Как вам поворот?', '10:04'),
            ('channel', '2', 'Алексей Ветров', 1, None, 'Рад, что зашло! Дальше будет ещё жёстче 😉', '10:06'),
            ('channel', '4', 'Сталкер_77', 0, None, 'Народ, на какой странице впервые упоминается артефакт Компас?', '09:45'),
            ('genre', '1', 'Система BookTok', 1, 1, 'Новая крупная книга в гильдии (340 000 знаков)!', '09:00'),
            ('genre', '2', 'Система BookTok', 1, 2, 'Свежий релиз в жанре Постапокалипсис (265 000 знаков)!', '09:15'),
            ('genre', '3', 'Система BookTok', 1, 3, 'Новинка в жанре Фэнтези (85 000 знаков — в процессе).', '09:20'),
            ('dm', 'Алексей Ветров', 'Алексей Ветров', 1, None, 'Привет! Спасибо за подписку, пиши если будут идеи по сюжету!', '10:12')
        ])

    conn.commit()
    conn.close()
