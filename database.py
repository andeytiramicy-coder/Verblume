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
        CREATE TABLE IF NOT EXISTS book_comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL,
            user_name TEXT NOT NULL,
            text TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')

    cur.execute('''
        CREATE TABLE IF NOT EXISTS comment_reactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            comment_type TEXT NOT NULL,
            comment_id INTEGER NOT NULL,
            user_name TEXT NOT NULL,
            emoji TEXT NOT NULL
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
                '«Монитор мигнул зелёным, и кружка остывшего кофе плавно оторвалась от стола...»', 0
            ),
            (
                'Периметр 404', 'Максим Громов', 'Постапокалипсис', 265000, '#15803d', '',
                'Сталкер-одиночка выходит на сигнал маяка из центра закрытой аномальной зоны.',
                '«Счётчик Гейгера молчал, но стрелка компаса бешено вращалась по кругу...»', 0
            ),
            (
                'Пепел забытых башен', 'Елена Соколова', 'Фэнтези', 85000, '#9a3412', '',
                'Картограф находит живую карту континента, которого нет ни в одном королевском архиве.',
                '«Линии на пергаменте пульсировали тёплым золотом, словно чернила помнили руку мастера.»', 0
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
            ('Алексей Ветров', 'Автор', 1, 'Выложил спойлер к 15-й главе в ветку «Анонсы автора»! Залетайте обсудить 👇', 0, 'Сегодня, 10:15'),
            ('Кира_Читает', 'Книжный блогер', 2, 'Проглотила «Периметр 404» за одну ночь. Атмосфера Зоны до мурашек!', 0, 'Сегодня, 09:40')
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

    if cur.execute('SELECT COUNT(*) FROM chapters').fetchone()[0] == 0:
        import re
        now_str = '27.11.2026 12:30'

        # Добавляем недостающих тестовых авторов и читателей
        for u_row in [
            ('Елена Соколова', 'sokolova@mail.ru', '1234', 'author', '✍️ Автор', 'Пишу атмосферное фэнтези и истории о забытых мирах.'),
            ('Кира_Читает', 'kira@mail.ru', '1234', 'reader', '🎬 Книжный блогер, 🧐 Критик', 'Читаю новинки и делюсь честными отзывами.')
        ]:
            if not cur.execute('SELECT id FROM users WHERE username = ?', (u_row[0],)).fetchone():
                cur.execute(
                    'INSERT INTO users (username, email, password, role, statuses, bio) VALUES (?, ?, ?, ?, ?, ?)',
                    u_row
                )

        # Добавляем ещё 3 книги разных жанров, чтобы все полки на главной были заполнены
        extra_books = [
            (
                'Сигнал из пустоты', 'Алексей Ветров', 'Фантастика и ЛитРПГ', 0, '#0284c7', '',
                'Ночной дежурный узла связи перехватывает пакет данных, которого не существует в протоколах сети.',
                '«Сервер не выдал ошибку. Система сама скомпилировала входящий код и вывела: Добро пожаловать в контур.»', 0
            ),
            (
                'Последний рейс «Авроры»', 'Максим Громов', 'Триллер и Хоррор', 0, '#7c3aed', '',
                'Полярная станция перестаёт выходить на связь, а на записях камер остаётся лишь тишина.',
                '«Ледокол стоял вмерзшим в торосы, но в кают-компании до сих пор дымился свежезаваренный чай...»', 0
            ),
            (
                'Академия пепельных теней', 'Елена Соколова', 'Молодёжная проза (YA)', 0, '#be123c', '',
                'Закрытый колледж на северном побережье хранит архив запрещённых хроник и тайн основателей.',
                '«В полночь колокол на старой башне ударил тринадцать раз, и двери запретного крыла открылись сами.»', 0
            )
        ]

        for b in extra_books:
            if not cur.execute('SELECT id FROM books WHERE title = ?', (b[0],)).fetchone():
                cur.execute('''
                    INSERT INTO books (title, author, genre, chars_count, color, video_file, description, teaser, likes)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', b)
                new_bid = cur.lastrowid
                cur.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, 1)', (new_bid, '📢 Анонсы автора'))
                cur.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, 0)', (new_bid, '💬 Общий чат'))

        # Реальные главы с текстом для всех 6 книг
        demo_chapters_map = {
            'Код Архитектора': [
                ('Пролог. Сбой в матрице',
                 '<p>Ночной город за окном растворялся в густом тумане, а на трёх мониторах в комнате системного архитектора Артёма бежали бесконечные строки логов. Обычное ночное дежурство не предвещало ничего странного, пока ровно в 03:14 на резервном канале не вспыхнул неизвестный пакет данных.</p>'
                 '<p>Артём прищурился и открыл дамп памяти. Внутри не было привычного машинного кода — вместо нулей и единиц там пульсировала странная структура, напоминающая описание физических констант окружающего мира.</p>'
                 '<p>Он ради эксперимента изменил один параметр в локальной песочнице и нажал Enter. Монитор мигнул мягким янтарным светом, а кружка остывшего кофе на краю стола плавно оторвалась от поверхности на пару сантиметров.</p>'),
                ('Глава 1. Точка входа',
                 '<p>Утром мегаполис жил своей обычной жизнью, но Артём уже видел мир иначе. Поверх привычных улиц, рекламных вывесок и прохожих проступали тонкие полупрозрачные линии маршрутизации — словно весь город был собран на гигантском движке.</p>'
                 '<p>Телефон на столе завибрировал. На экране высветилось сообщение с неизвестного номера: «Ты открыл консоль администратора. У тебя есть двадцать четыре часа, прежде чем система начнёт откат».</p>')
            ],
            'Периметр 404': [
                ('Глава 1. Забытый сектор',
                 '<p>Счётчик Гейгера на поясе молчал, но магнитная стрелка старого компаса бешено вращалась по кругу, отказываясь указывать на север. Максим остановился у ржавого шлагбаума, за которым начиналась закрытая территория Периметра 404.</p>'
                 '<p>По официальным картам этого посёлка не существовало уже тридцать лет. Однако каждую ночь в 02:00 с местной радиовышки уходил короткий зашифрованный импульс, за которым охотились все группы сталкеров.</p>'),
                ('Глава 2. Тишина под землёй',
                 '<p>Спуск в технический коллектор занял почти час. Луч налобного фонаря выхватывал из темноты покрытые инеем бетонные стены и старые кабели связи, уходящие глубоко под фундамент заброшенного института.</p>'
                 '<p>Впереди послышался тихий металлический щелчок — гермодверь главного зала была приоткрыта, а изнутри тянуло сухим тёплым воздухом, будто генераторы здесь не выключались ни на день.</p>')
            ],
            'Пепел забытых башен': [
                ('Глава 1. Живой пергамент',
                 '<p>В королевском картографическом архиве пахло старой кожей, сургучом и пылью столетий. Елена развернула на дубовом столе тубус, найденный в тайнике северной башни, и затаила дыхание.</p>'
                 '<p>Тонкие золотые линии на пергаменте медленно перетекали из одного русла в другое, вырисовывая очертания архипелага, которого не было ни в одном морском атласе империи. Карта дышала и помнила руку своего создателя.</p>'),
                ('Глава 2. Дорога к маяку',
                 '<p>На рассвете дилижанс покинул столицу и двинулся по старому тракту к скалистому побережью. В дорожной сумке Елены лежала та самая карта, которая с каждой пройденной милей становилась всё теплее.</p>')
            ],
            'Сигнал из пустоты': [
                ('Глава 1. Нулевой пакет',
                 '<p>В серверной было прохладно и шумно от работы кулеров. Дежурный инженер просматривал графики нагрузки магистрального узла, когда на экране терминала появилось окно без заголовка.</p>'
                 '<p>Трассировка обрывалась на первом же узле: сигнал шёл не из внешней сети, а изнутри самого дата-центра, из стойки, которая была отключена от питания ещё полгода назад.</p>')
            ],
            'Последний рейс «Авроры»': [
                ('Глава 1. Ледяная ловушка',
                 '<p>Арктическая ночь накрыла ледокол плотным чёрным куполом. В рубке горел только тусклый зелёный свет приборов, а за толстым стеклом иллюминатора завывала снежная пурга.</p>'
                 '<p>Капитан спустился в кают-компанию и замер на пороге: помещение было пустым, но на столе стояли четыре кружки, от которых всё ещё поднимался лёгкий пар.</p>')
            ],
            'Академия пепельных теней': [
                ('Глава 1. Тринадцатый удар',
                 '<p>Старые корпуса академии стояли на самом краю утёса, где волны северного моря разбивались о чёрный базальт. Для первокурсников здесь действовало только одно строгое правило: не выходить из общежития после полуночи.</p>'
                 '<p>Но когда старый башенный колокол пробил тринадцать раз вместо двенадцати, тяжёлые дубовые двери закрытой библиотеки распахнулись сами собой.</p>')
            ]
        }

        for b_title, ch_list in demo_chapters_map.items():
            b_row = cur.execute('SELECT id FROM books WHERE title = ?', (b_title,)).fetchone()
            if not b_row:
                continue
            bid = b_row['id']
            for idx, (ch_title, ch_html) in enumerate(ch_list, 1):
                plain_len = len(re.sub(r'<[^>]+>', '', ch_html).strip())
                cur.execute('''
                    INSERT INTO chapters (book_id, chapter_num, title, content_html, chars_count, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                ''', (bid, idx, ch_title, ch_html, plain_len, now_str))

        # Добавляем реальные лайки и отзывы от тестовых пользователей
        all_b = cur.execute('SELECT id, title FROM books').fetchall()
        if all_b:
            b1_id = all_b[0]['id']
            cur.executemany(
                'INSERT INTO user_likes (user_name, item_type, item_id) VALUES (?, ?, ?)',
                [
                    ('Дмитрий_К', 'book', b1_id),
                    ('Кира_Читает', 'book', b1_id),
                    ('Алексей Ветров', 'post', 1)
                ]
            )
            cur.executemany(
                'INSERT INTO book_comments (book_id, user_name, text, created_at) VALUES (?, ?, ?, ?)',
                [
                    (b1_id, 'Кира_Читает', 'Очень цепляющее начало! Жду продолжения истории.', now_str),
                    (b1_id, 'Дмитрий_К', 'Атмосфера передана отлично, читается на одном дыхании.', now_str)
                ]
            )
    cur.execute('''
        UPDATE books
        SET likes = (SELECT COUNT(*) FROM user_likes WHERE item_type = 'book' AND item_id = books.id),
            chars_count = COALESCE((SELECT SUM(chars_count) FROM chapters WHERE chapters.book_id = books.id), 0)
    ''')

    conn.commit()
    conn.close()
