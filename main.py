import os
import ssl
import uuid
import time
import json
import urllib.request
import urllib.error
from datetime import datetime
from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename
from database import get_db, init_db

app = Flask(__name__)
UPLOAD_FOLDER = os.path.join('static', 'videos')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
AVATAR_FOLDER = os.path.join('static', 'avatars')
os.makedirs(AVATAR_FOLDER, exist_ok=True)
init_db()


@app.route('/api/update_profile', methods=['POST'])
def api_update_profile():
        old_username = request.form.get('old_username', '').strip()
        new_username = request.form.get('new_username', '').strip()

        conn = get_db()
        user = conn.execute('SELECT * FROM users WHERE username = ?', (old_username,)).fetchone()
        if not user:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Пользователь не найден'}), 404

        final_name = new_username if new_username else old_username
        if final_name != old_username:
            exists = conn.execute('SELECT id FROM users WHERE username = ?', (final_name,)).fetchone()
            if exists:
                conn.close()
                return jsonify({'status': 'error', 'reason': 'Этот никнейм уже занят'}), 400

        avatar_filename = user['avatar_file']
        if 'avatar' in request.files:
            file = request.files['avatar']
            if file and file.filename:
                safe_name = f"{int(datetime.now().timestamp())}_{secure_filename(file.filename)}"
                file.save(os.path.join(AVATAR_FOLDER, safe_name))
                avatar_filename = safe_name

        # Обновляем ник и аватарку в таблице пользователей и во всех постах/книгах/чатах
        conn.execute('UPDATE users SET username = ?, avatar_file = ? WHERE id = ?',
                     (final_name, avatar_filename, user['id']))
        if final_name != old_username:
            conn.execute('UPDATE posts SET user_name = ? WHERE user_name = ?', (final_name, old_username))
            conn.execute('UPDATE books SET author = ? WHERE author = ?', (final_name, old_username))
            conn.execute('UPDATE messages SET sender = ? WHERE sender = ?', (final_name, old_username))

        conn.commit()
        updated = conn.execute('SELECT * FROM users WHERE id = ?', (user['id'],)).fetchone()
        res_user = {
            'username': updated['username'],
            'email': updated['email'],
            'role': updated['role'],
            'warnings': updated['warnings'],
            'avatar_file': updated['avatar_file']
        }
        conn.close()
        return jsonify({'status': 'ok', 'user': res_user})


def add_notification(conn, recipient, actor, text, link_type='', link_id=''):
    if not recipient or not actor or recipient == actor:
        return
    now = datetime.now().strftime('%d.%m %H:%M')
    conn.execute(
        'INSERT INTO notifications (recipient_name, actor_name, text, link_type, link_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)',
        (recipient, actor, text, link_type, str(link_id), now)
    )


@app.route('/api/send_verify_code', methods=['POST'])
def api_send_verify_code():
    import random
    import smtplib
    from email.message import EmailMessage

    data = request.json or {}
    email = data.get('email', '').strip().lower()
    if not email or '@' not in email or '.' not in email:
        return jsonify({'status': 'error', 'reason': 'Введите корректный Email'}), 400

    conn = get_db()
    exists = conn.execute('SELECT id FROM users WHERE LOWER(email) = ?', (email,)).fetchone()
    if exists:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Эта почта уже зарегистрирована'}), 400

    code = f"{random.randint(100000, 999999)}"
    conn.execute(
        'INSERT OR REPLACE INTO email_codes (email, code, expires_at) VALUES (?, ?, ?)',
        (email, code, time.time() + 600)
    )
    conn.commit()
    conn.close()

    smtp_user = os.environ.get('SMTP_EMAIL', '').strip()
    smtp_pass = os.environ.get('SMTP_PASSWORD', '').strip()

    if not smtp_user or not smtp_pass:
        return jsonify({
            'status': 'ok',
            'demo_mode': True,
            'message': f'Почтовый ящик сервера ещё не настроен. Тестовый код: {code}'
        })

    smtp_host = 'smtp.yandex.ru'
    if '@gmail.' in smtp_user:
        smtp_host = '://gmail.com'
    elif '@mail.' in smtp_user or '@bk.' in smtp_user or '@inbox.' in smtp_user or '@list.' in smtp_user:
        smtp_host = 'smtp.mail.ru'

    try:
        msg = EmailMessage()
        msg['Subject'] = f'Код подтверждения Verblume: {code}'
        msg['From'] = smtp_user
        msg['To'] = email
        msg.set_content(f'Ваш код для регистрации в Verblume: {code}\nКод действителен 10 минут.')

        with smtplib.SMTP_SSL(smtp_host, 465, timeout=15) as server:
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)

        return jsonify({'status': 'ok', 'message': 'Код отправлен на почту! Проверьте «Входящие» или «Спам».'})
    except Exception as e:
        return jsonify({'status': 'error', 'reason': f'Ошибка отправки письма: {str(e)}'}), 500


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/auth', methods=['POST'])
def api_auth():
    data = request.json
    mode = data.get('mode')
    login_input = data.get('login', '').strip()
    username = data.get('username', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '').strip()
    role = data.get('role', 'reader')

    conn = get_db()

    if mode == 'register':
        if not username or not email or not password or '@' not in email:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Введите корректный Email, никнейм и пароль'}), 400
        exists = conn.execute('SELECT id FROM users WHERE username = ? OR email = ?', (username, email)).fetchone()
        if exists:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Этот Email или никнейм уже зарегистрированы'}), 400

        verify_code = data.get('code', '').strip()
        code_row = conn.execute('SELECT * FROM email_codes WHERE email = ?', (email,)).fetchone()
        if not code_row or code_row['code'] != verify_code or time.time() > code_row['expires_at']:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Неверный или просроченный код подтверждения с почты'}), 400

        conn.execute('DELETE FROM email_codes WHERE email = ?', (email,))
        conn.execute('INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
                     (username, email, password, role))
        conn.commit()
        user = conn.execute('SELECT * FROM users WHERE email = ?', (email,)).fetchone()
    else:
        user = conn.execute('SELECT * FROM users WHERE email = ? OR username = ?',
                            (login_input.lower(), login_input)).fetchone()
        if not user or user['password'] != password:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Неверный Email/логин или пароль'}), 401

    if user['is_banned'] == 1:
        reason = user['ban_reason'] or 'Нарушение правил площадки'
        conn.close()
        return jsonify({'status': 'error', 'reason': f'🚫 Ваш аккаунт забанен! Причина: {reason}'}), 403

    res_user = {
        'username': user['username'],
        'email': user['email'],
        'role': user['role'],
        'warnings': user['warnings'],
        'avatar_file': user['avatar_file'],
        'statuses': user['statuses'] if 'statuses' in user.keys() else '👤 Читатель',
        'bio': user['bio'] if 'bio' in user.keys() else ''
    }

    conn.close()
    return jsonify({'status': 'ok', 'user': res_user})
@app.route('/api/change_password', methods=['POST'])
def api_change_password():
    data = request.json
    username = data.get('username')
    old_password = data.get('old_password', '').strip()
    new_password = data.get('new_password', '').strip()

    if not new_password or len(new_password) < 4:
        return jsonify({'status': 'error', 'reason': 'Новый пароль должен быть не короче 4 символов'}), 400

    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
    if not user or user['password'] != old_password:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Старый пароль указан неверно'}), 401

    conn.execute('UPDATE users SET password = ? WHERE username = ?', (new_password, username))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})

@app.route('/api/init', methods=['GET'])
def api_init():
    conn = get_db()
    books = [dict(row) for row in conn.execute('''
        SELECT books.id, books.title, books.author, books.coauthor, books.genre, books.color,
               books.video_file, books.cover_file, books.series_id, books.series_name,
               books.series_num, books.description, books.teaser,
               COALESCE((SELECT SUM(chars_count) FROM chapters WHERE chapters.book_id = books.id), 0) AS chars_count,
               (SELECT COUNT(*) FROM user_likes WHERE item_type = 'book' AND item_id = books.id) AS likes,
               (SELECT COUNT(*) FROM chapters WHERE chapters.book_id = books.id) AS chapters_count,
               (SELECT MAX(id) FROM chapters WHERE chapters.book_id = books.id) AS last_chapter_id
        FROM books
        ORDER BY books.id DESC
    ''').fetchall()]
    channels = [dict(row) for row in conn.execute('SELECT * FROM channels ORDER BY id ASC').fetchall()]
    genres = [dict(row) for row in conn.execute('SELECT * FROM genres ORDER BY id ASC').fetchall()]
    bans = [dict(row) for row in conn.execute('SELECT * FROM bans').fetchall()]
    groups = [dict(row) for row in conn.execute('SELECT * FROM groups ORDER BY id DESC').fetchall()]
    group_members = [dict(row) for row in conn.execute('SELECT * FROM group_members').fetchall()]
    subscriptions = [dict(row) for row in conn.execute('SELECT * FROM subscriptions').fetchall()]
    series_list = [dict(row) for row in conn.execute('SELECT * FROM series ORDER BY id DESC').fetchall()]
    user_likes = [dict(row) for row in conn.execute('SELECT user_name, item_type, item_id FROM user_likes').fetchall()]
    users = [dict(row) for row in conn.execute(
        'SELECT id, username, email, role, warnings, is_banned, ban_reason, avatar_file, statuses, bio FROM users'
    ).fetchall()]
    posts = [dict(row) for row in conn.execute('''
        SELECT posts.id, posts.user_name, posts.user_role, posts.book_id, posts.group_id,
               posts.content, posts.created_at,
               (SELECT COUNT(*) FROM user_likes WHERE item_type = 'post' AND item_id = posts.id) AS likes,
               (SELECT COUNT(*) FROM post_comments WHERE post_id = posts.id) AS comments_count,
               books.title AS book_title, books.color AS book_color, groups.name AS group_name
        FROM posts
        LEFT JOIN books ON posts.book_id = books.id
        LEFT JOIN groups ON posts.group_id = groups.id
        ORDER BY posts.id DESC
    ''').fetchall()]
    conn.close()
    return jsonify({
        'books': books, 'channels': channels, 'genres': genres,
        'posts': posts, 'bans': bans, 'groups': groups,
        'group_members': group_members, 'subscriptions': subscriptions,
        'series': series_list, 'user_likes': user_likes, 'users': users
    })
@app.route('/api/books', methods=['POST'])
def api_add_book():
    title = request.form.get('title')
    author = request.form.get('author')
    genre = request.form.get('genre')
    chars = int(request.form.get('chars_count', 0))
    color = request.form.get('color', '#2563eb')
    cover_file = request.form.get('cover_file', '').strip()
    coauthor = request.form.get('coauthor', '').strip()
    series_id = int(request.form.get('series_id') or 0)
    series_name = request.form.get('series_name', '').strip()
    series_num = int(request.form.get('series_num') or 1)
    description = request.form.get('description')
    teaser = request.form.get('teaser')

    if 'cover' in request.files:
        c_file = request.files['cover']
        if c_file and c_file.filename:
            covers_dir = os.path.join('static', 'covers')
            os.makedirs(covers_dir, exist_ok=True)
            safe_c = f"{int(datetime.now().timestamp())}_{secure_filename(c_file.filename)}"
            c_file.save(os.path.join(covers_dir, safe_c))
            cover_file = safe_c

    video_filename = ''
    if 'video' in request.files:
        file = request.files['video']
        if file and file.filename:
            safe_name = f"{int(datetime.now().timestamp())}_{secure_filename(file.filename)}"
            file.save(os.path.join(UPLOAD_FOLDER, safe_name))
            video_filename = safe_name

    conn = get_db()
    cur = conn.cursor()
    if series_id > 0:
        s_row = cur.execute('SELECT title FROM series WHERE id = ?', (series_id,)).fetchone()
        if s_row:
            series_name = s_row['title']

    cur.execute('''
        INSERT INTO books (title, author, coauthor, genre, chars_count, color, video_file, cover_file, series_id, series_name, series_num, description, teaser, likes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    ''', (title, author, coauthor, genre, chars, color, video_filename, cover_file, series_id, series_name, series_num, description, teaser))
    book_id = cur.lastrowid

    if coauthor and coauthor != author:
        add_notification(conn, coauthor, author, f'{author} указал(а) вас соавтором книги «{title}»', 'book', book_id)

    cur.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, 1)', (book_id, '📢 Анонсы автора'))
    cur.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, 0)', (book_id, '💬 Общий чат'))
    chat_id = cur.lastrowid

    now = datetime.now().strftime('%H:%M')
    cur.execute('''
        INSERT INTO messages (chat_type, chat_id, sender, is_author, text, time)
        VALUES ('channel', ?, ?, 1, ?, ?)
    ''', (str(chat_id), author, f"Добро пожаловать в клуб книги «{title}»!", now))

    for g_name in [g.strip() for g in genre.split(',') if g.strip()]:
        genre_row = cur.execute('SELECT id FROM genres WHERE name = ?', (g_name,)).fetchone()
        if genre_row:
            cur.execute('''
                INSERT INTO messages (chat_type, chat_id, sender, is_author, attached_book_id, text, time)
                VALUES ('genre', ?, 'Система BookTok', 1, ?, ?, ?)
            ''', (str(genre_row['id']), book_id, f"Новая книга в гильдии ({chars:,} зн.)!".replace(',', ' '), now))

    import re
    chapter_title = request.form.get('chapter_title', 'Глава 1').strip() or 'Глава 1'
    chapter_html = request.form.get('chapter_html', '').strip()
    real_ch_chars = len(re.sub(r'<[^>]+>', '', chapter_html).strip()) if chapter_html else 0
    if real_ch_chars > 0:
        now_full = datetime.now().strftime('%d.%m.%Y %H:%M')
        cur.execute('''
            INSERT INTO chapters (book_id, chapter_num, title, content_html, chars_count, created_at)
            VALUES (?, 1, ?, ?, ?, ?)
        ''', (book_id, chapter_title, chapter_html, real_ch_chars, now_full))
        cur.execute('UPDATE books SET chars_count = ? WHERE id = ?', (real_ch_chars, book_id))

    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/channels', methods=['POST'])
def api_create_channel():
    data = request.json
    conn = get_db()
    conn.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, ?)',
                 (data['book_id'], data['name'], int(data.get('is_locked', 0))))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/channels/<int:channel_id>/toggle_lock', methods=['POST'])
def api_toggle_lock(channel_id):
    conn = get_db()
    conn.execute('UPDATE channels SET is_locked = 1 - is_locked WHERE id = ?', (channel_id,))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/ban', methods=['POST'])
def api_ban_user():
    data = request.json
    conn = get_db()
    exists = conn.execute('SELECT id FROM bans WHERE book_id = ? AND user_name = ?',
                          (data['book_id'], data['user_name'])).fetchone()
    if exists:
        conn.execute('DELETE FROM bans WHERE id = ?', (exists['id'],))
    else:
        conn.execute('INSERT INTO bans (book_id, user_name) VALUES (?, ?)',
                     (data['book_id'], data['user_name']))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/posts', methods=['POST'])
def api_add_post():
    data = request.json
    now = datetime.now().strftime('Сегодня, %H:%M')
    conn = get_db()
    conn.execute('''
        INSERT INTO posts (user_name, user_role, book_id, group_id, content, likes, created_at)
        VALUES (?, ?, ?, ?, ?, 0, ?)
    ''', (data['user_name'], data['user_role'], data.get('book_id') or None, data.get('group_id') or None, data['content'], now))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/groups', methods=['POST'])
def api_create_group():
    data = request.json or {}
    name = data.get('name', '').strip()
    description = data.get('description', '').strip()
    creator = data.get('creator', '').strip()
    color = data.get('color', '#d97706').strip()
    if not name or not creator:
        return jsonify({'status': 'error', 'reason': 'Укажите название сообщества'}), 400

    now = datetime.now().strftime('%d.%m.%Y')
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        'INSERT INTO groups (name, description, creator, color, created_at) VALUES (?, ?, ?, ?, ?)',
        (name, description, creator, color, now)
    )
    group_id = cur.lastrowid
    cur.execute('INSERT INTO group_members (group_id, user_name) VALUES (?, ?)', (group_id, creator))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok', 'group_id': group_id})


@app.route('/api/groups/<int:group_id>/subscribe', methods=['POST'])
def api_toggle_group_sub(group_id):
    data = request.json or {}
    user_name = data.get('user_name', '').strip()
    if not user_name:
        return jsonify({'status': 'error', 'reason': 'Требуется вход'}), 401

    conn = get_db()
    existing = conn.execute(
        'SELECT id FROM group_members WHERE group_id = ? AND user_name = ?', (group_id, user_name)
    ).fetchone()
    if existing:
        conn.execute('DELETE FROM group_members WHERE id = ?', (existing['id'],))
    else:
        conn.execute('INSERT INTO group_members (group_id, user_name) VALUES (?, ?)', (group_id, user_name))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})

@app.route('/api/posts/<int:post_id>', methods=['PUT', 'DELETE'])
def api_manage_post(post_id):
    conn = get_db()
    if request.method == 'DELETE':
        conn.execute('DELETE FROM posts WHERE id = ?', (post_id,))
        conn.execute('DELETE FROM post_comments WHERE post_id = ?', (post_id,))
        conn.commit()
        conn.close()
        return jsonify({'status': 'ok'})

    data = request.json or {}
    content = data.get('content', '').strip()
    if not content:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Текст не может быть пустым'}), 400
    conn.execute('UPDATE posts SET content = ? WHERE id = ?', (content, post_id))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


def get_reactions_for_comments(conn, comment_type, comment_ids):
    if not comment_ids:
        return {}
    placeholders = ','.join('?' for _ in comment_ids)
    rows = conn.execute(
        f'SELECT comment_id, user_name, emoji FROM comment_reactions WHERE comment_type = ? AND comment_id IN ({placeholders})',
        [comment_type, *comment_ids]
    ).fetchall()

    grouped = {cid: {} for cid in comment_ids}
    for r in rows:
        cid = r['comment_id']
        em = r['emoji']
        if em not in grouped[cid]:
            grouped[cid][em] = {'emoji': em, 'count': 0, 'users': []}
        grouped[cid][em]['count'] += 1
        grouped[cid][em]['users'].append(r['user_name'])

    return {cid: list(em_map.values()) for cid, em_map in grouped.items()}


@app.route('/api/posts/<int:post_id>/comments', methods=['GET', 'POST'])
def api_post_comments(post_id):
    conn = get_db()
    if request.method == 'GET':
        rows = [dict(r) for r in conn.execute(
            'SELECT * FROM post_comments WHERE post_id = ? ORDER BY id ASC', (post_id,)
        ).fetchall()]
        react_map = get_reactions_for_comments(conn, 'post', [r['id'] for r in rows])
        for r in rows:
            r['reactions'] = react_map.get(r['id'], [])
        conn.close()
        return jsonify({'comments': rows})

    data = request.json or {}
    user_name = data.get('user_name', 'Читатель').strip()
    text = data.get('text', '').strip()
    if not text:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Пустой комментарий'}), 400

    now = datetime.now().strftime('Сегодня, %H:%M')
    conn.execute(
        'INSERT INTO post_comments (post_id, user_name, text, created_at) VALUES (?, ?, ?, ?)',
        (post_id, user_name, text, now)
    )
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/comments/<comment_type>/<int:comment_id>/react', methods=['POST'])
def api_react_comment(comment_type, comment_id):
    data = request.json or {}
    user_name = data.get('user_name', '').strip()
    emoji = data.get('emoji', '').strip()
    if not user_name or not emoji or comment_type not in ('book', 'post'):
        return jsonify({'status': 'error'}), 400

    conn = get_db()
    existing = conn.execute(
        'SELECT id FROM comment_reactions WHERE comment_type = ? AND comment_id = ? AND user_name = ? AND emoji = ?',
        (comment_type, comment_id, user_name, emoji)
    ).fetchone()

    if existing:
        conn.execute('DELETE FROM comment_reactions WHERE id = ?', (existing['id'],))
    else:
        conn.execute(
            'INSERT INTO comment_reactions (comment_type, comment_id, user_name, emoji) VALUES (?, ?, ?, ?)',
            (comment_type, comment_id, user_name, emoji)
        )
    conn.commit()
    react_map = get_reactions_for_comments(conn, comment_type, [comment_id])
    conn.close()
    return jsonify({'status': 'ok', 'reactions': react_map.get(comment_id, [])})


@app.route('/api/books/<int:book_id>/comments', methods=['GET', 'POST'])
def api_book_comments(book_id):
    conn = get_db()
    if request.method == 'GET':
        rows = [dict(r) for r in conn.execute(
            'SELECT * FROM book_comments WHERE book_id = ? ORDER BY id DESC', (book_id,)
        ).fetchall()]
        react_map = get_reactions_for_comments(conn, 'book', [r['id'] for r in rows])
        for r in rows:
            r['reactions'] = react_map.get(r['id'], [])
        conn.close()
        return jsonify({'comments': rows})

    data = request.json or {}
    user_name = data.get('user_name', '').strip()
    text = data.get('text', '').strip()
    if not user_name or not text:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Введите текст комментария'}), 400

    now = datetime.now().strftime('%d.%m.%Y %H:%M')
    conn.execute(
        'INSERT INTO book_comments (book_id, user_name, text, created_at) VALUES (?, ?, ?, ?)',
        (book_id, user_name, text, now)
    )
    book = conn.execute('SELECT title, author FROM books WHERE id = ?', (book_id,)).fetchone()
    if book:
        add_notification(conn, book['author'], user_name, f'{user_name} оставил(а) отзыв к книге «{book["title"]}»', 'book', book_id)

    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/messages/<chat_type>/<chat_id>', methods=['GET'])
def api_get_messages(chat_type, chat_id):
    conn = get_db()
    msgs = [dict(row) for row in conn.execute('''
        SELECT messages.*, books.title AS book_title, books.author AS book_author,
               books.chars_count AS book_chars, books.color AS book_color, books.teaser AS book_teaser
        FROM messages
        LEFT JOIN books ON messages.attached_book_id = books.id
        WHERE chat_type = ? AND chat_id = ?
        ORDER BY messages.id ASC
    ''', (chat_type, chat_id)).fetchall()]
    conn.close()
    return jsonify({'messages': msgs})


@app.route('/api/messages', methods=['POST'])
def api_send_message():
    data = request.json
    conn = get_db()

    if data['chat_type'] == 'channel':
        ch = conn.execute('SELECT * FROM channels WHERE id = ?', (data['chat_id'],)).fetchone()
        book = conn.execute('SELECT * FROM books WHERE id = ?', (ch['book_id'],)).fetchone()
        is_book_author = (data['sender'] == book['author'])

        banned = conn.execute('SELECT id FROM bans WHERE book_id = ? AND user_name = ?',
                              (book['id'], data['sender'])).fetchone()
        if banned and not is_book_author:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Вы забанены автором в этой книге'}), 403

        if ch['is_locked'] == 1 and not is_book_author:
            conn.close()
            return jsonify({'status': 'error', 'reason': 'Ветка закрыта: писать может только автор'}), 403

    now = datetime.now().strftime('%H:%M')
    conn.execute('''
        INSERT INTO messages (chat_type, chat_id, sender, is_author, attached_book_id, text, time)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (data['chat_type'], str(data['chat_id']), data['sender'],
          data.get('is_author', 0), data.get('attached_book_id'), data['text'], now))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/like/<item_type>/<int:item_id>', methods=['POST'])
def api_like(item_type, item_id):
    data = request.json or {}
    user_name = data.get('user_name', 'Гость')
    table = 'posts' if item_type == 'post' else 'books'

    conn = get_db()
    existing = conn.execute(
        'SELECT id FROM user_likes WHERE user_name = ? AND item_type = ? AND item_id = ?',
        (user_name, item_type, item_id)
    ).fetchone()

    if existing:
        # Если лайк уже стоял — снимаем его
        conn.execute('DELETE FROM user_likes WHERE id = ?', (existing['id'],))
        conn.execute(f'UPDATE {table} SET likes = MAX(0, likes - 1) WHERE id = ?', (item_id,))
    else:
        # Если лайка не было — ставим
        conn.execute(
            'INSERT INTO user_likes (user_name, item_type, item_id) VALUES (?, ?, ?)',
            (user_name, item_type, item_id)
        )
        conn.execute(f'UPDATE {table} SET likes = likes + 1 WHERE id = ?', (item_id,))

    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/unread_info', methods=['GET'])
def api_unread_info():
    user = request.args.get('user', '').strip()
    last_id = int(request.args.get('last_id', 0))
    conn = get_db()

    # Находим максимальный ID сообщения в базе
    max_row = conn.execute('SELECT MAX(id) as max_id FROM messages').fetchone()
    max_id = max_row['max_id'] or 0

    # Если пользователь зашел впервые (last_id == 0), считаем текущие сообщения уже просмотренными
    if last_id == 0:
        conn.close()
        return jsonify({'unread': 0, 'max_id': max_id})

    # Считаем новые сообщения (id > last_id), которые написал НЕ текущий пользователь
    unread_row = conn.execute(
        'SELECT COUNT(*) as cnt FROM messages WHERE id > ? AND sender != ?',
        (last_id, user)
    ).fetchone()
    conn.close()

    return jsonify({'unread': unread_row['cnt'], 'max_id': max_id})
@app.route('/api/books/<int:book_id>/chapters', methods=['GET', 'POST'])
def api_book_chapters(book_id):
    conn = get_db()
    if request.method == 'GET':
        chapters = [dict(row) for row in conn.execute(
            'SELECT * FROM chapters WHERE book_id = ? ORDER BY chapter_num ASC, id ASC', (book_id,)
        ).fetchall()]
        conn.close()
        return jsonify({'chapters': chapters})

    data = request.json
    title = data.get('title', '').strip() or 'Новая глава'
    content_html = data.get('content_html', '').strip()
    chars_count = int(data.get('chars_count', 0))

    last = conn.execute('SELECT MAX(chapter_num) as max_num FROM chapters WHERE book_id = ?', (book_id,)).fetchone()
    next_num = (last['max_num'] or 0) + 1
    now_full = datetime.now().strftime('%d.%m.%Y %H:%M')

    conn.execute('''
        INSERT INTO chapters (book_id, chapter_num, title, content_html, chars_count, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (book_id, next_num, title, content_html, chars_count, now_full))

    # Увеличиваем общий объём знаков у книги
    conn.execute('UPDATE books SET chars_count = chars_count + ? WHERE id = ?', (chars_count, book_id))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok', 'chapter_num': next_num})

@app.route('/sw.js')
def service_worker():
    return app.send_static_file('sw.js')

@app.route('/manifest.json')
def manifest_file():
    return app.send_static_file('manifest.json')
@app.route('/api/update_statuses', methods=['POST'])
def api_update_statuses():
    data = request.json or {}
    username = data.get('username', '').strip()
    statuses = data.get('statuses', '👤 Читатель').strip()
    bio = data.get('bio', '').strip()

    conn = get_db()
    user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
    if not user:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Пользователь не найден'}), 404

    conn.execute('UPDATE users SET statuses = ?, bio = ? WHERE id = ?', (statuses, bio, user['id']))
    conn.commit()

    updated = conn.execute('SELECT * FROM users WHERE id = ?', (user['id'],)).fetchone()
    res_user = {
        'username': updated['username'],
        'email': updated['email'],
        'role': updated['role'],
        'warnings': updated['warnings'],
        'avatar_file': updated['avatar_file'],
        'statuses': updated['statuses'],
        'bio': updated['bio']
    }
    conn.close()
    return jsonify({'status': 'ok', 'user': res_user})

_gigachat_cache = {'token': '', 'expires_at': 0}


def get_gigachat_token(auth_key):
    now = time.time()
    if _gigachat_cache['token'] and now < _gigachat_cache['expires_at'] - 60:
        return _gigachat_cache['token']

    ctx = ssl._create_unverified_context()
    oauth_url = 'https://' + 'ngw.devices.sberbank.ru:9443' + '/api/v2/oauth'
    req = urllib.request.Request(
        oauth_url,
        data=b'scope=GIGACHAT_API_PERS',
        headers={
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json',
            'RqUID': str(uuid.uuid4()),
            'Authorization': f'Basic {auth_key}'
        }
    )
    with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
        data = json.loads(resp.read().decode('utf-8'))
        _gigachat_cache['token'] = data['access_token']
        _gigachat_cache['expires_at'] = data.get('expires_at', (now + 1700) * 1000) / 1000.0
        return _gigachat_cache['token']


@app.route('/api/ai_helper', methods=['POST'])
def api_ai_helper():
    data = request.json or {}
    action = data.get('action', 'continue')
    text = data.get('text', '').strip()
    custom_prompt = data.get('custom_prompt', '').strip()

    prompts_map = {
        'continue': 'Ты литературный соавтор. Продолжи сцену на 1–2 абзаца, сохраняя стиль, атмосферу и персонажей автора. Верни только текст продолжения без лишних вступлений.',
        'improve': 'Ты литературный редактор. Улучши стилистику, ритм и образность этого фрагмента, убрав повторы, но сохранив авторский голос. Верни только отредактированный текст.',
        'ideas': 'Ты сценарист. Предложи 3 ярких сюжетных поворота или детали для развития этой сцены списком.',
        'names': 'Придумай 5 атмосферных имён персонажей и 3 названия локаций, подходящих под стиль и жанр этого текста.',
        'custom': f'Выполни задачу автора: {custom_prompt}'
    }

    system_prompt = prompts_map.get(action, prompts_map['continue'])
    context_text = text[-3500:] if text else 'Текст пока пуст.'

    auth_key = os.environ.get('GIGACHAT_AUTH_KEY', '').strip()
    model = os.environ.get('GIGACHAT_MODEL', 'GigaChat').strip()

    if not auth_key:
        return jsonify({
            'status': 'error',
            'reason': 'Не задан ключ GIGACHAT_AUTH_KEY в переменных окружения Amvera.'
        }), 400

    try:
        access_token = get_gigachat_token(auth_key)
        ctx = ssl._create_unverified_context()

        payload = json.dumps({
            'model': model,
            'messages': [
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': f'Текст главы:\n{context_text}'}
            ],
            'temperature': 0.8
        }).encode('utf-8')

        chat_url = 'https://' + 'gigachat.devices.sberbank.ru' + '/api/v1/chat/completions'
        req = urllib.request.Request(
            chat_url,
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': f'Bearer {access_token}'
            }
        )

        with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
            result = json.loads(resp.read().decode('utf-8'))
            reply = result['choices'].pop(0)['message']['content'].strip()
            return jsonify({'status': 'ok', 'result': reply})

    except urllib.error.HTTPError as e:
        err_body = e.read().decode('utf-8', errors='ignore')
        return jsonify({'status': 'error', 'reason': f'Ошибка GigaChat ({e.code}): {err_body[:150]}'}), 502
    except Exception as e:
        return jsonify({'status': 'error', 'reason': f'Ошибка соединения с GigaChat: {str(e)}'}), 502



@app.route('/api/books/<int:book_id>/chapters', methods=['GET'])
def api_get_book_chapters(book_id):
    conn = get_db()
    book = conn.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    if not book:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Книга не найдена'}), 404

    chapters = [dict(r) for r in conn.execute(
        'SELECT * FROM chapters WHERE book_id = ? ORDER BY chapter_num ASC, id ASC', (book_id,)
    ).fetchall()]
    conn.close()

    # Если у демо-книги ещё не загружены отдельные главы, показываем ознакомительный фрагмент
    if not chapters:
        chapters = [{
            'id': 0,
            'chapter_num': 1,
            'title': 'Ознакомительный фрагмент',
            'content_html': f"<p><strong>Аннотация:</strong> {book['description']}</p><hr style='margin:16px 0;border:none;border-top:1px solid var(--border-color);'><p>{book['teaser']}</p>",
            'chars_count': book['chars_count']
        }]

    return jsonify({'status': 'ok', 'book': dict(book), 'chapters': chapters})


@app.route('/api/book_page/<int:book_id>', methods=['GET'])
def api_get_book_page(book_id):
    conn = get_db()
    book = conn.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    if not book:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Книга не найдена'}), 404

    chapters = [dict(r) for r in conn.execute(
        'SELECT * FROM chapters WHERE book_id = ? ORDER BY chapter_num ASC, id ASC', (book_id,)
    ).fetchall()]
    real_chars = sum(c['chars_count'] or 0 for c in chapters)
    conn.close()

    book_dict = dict(book)
    book_dict['chars_count'] = real_chars

    if not chapters:
        chapters = [{
            'id': 0,
            'chapter_num': 1,
            'title': 'Глава 1 (Ознакомительный фрагмент)',
            'content_html': f"<p>{book['teaser']}</p>",
            'chars_count': 0
        }]

    return jsonify({'status': 'ok', 'book': book_dict, 'chapters': chapters})


@app.route('/api/change_email', methods=['POST'])
def api_change_email():
    data = request.json or {}
    username = data.get('username', '').strip()
    new_email = data.get('new_email', '').strip().lower()

    if not username or not new_email or '@' not in new_email:
        return jsonify({'status': 'error', 'reason': 'Введите корректный адрес почты'}), 400

    conn = get_db()
    exists = conn.execute(
        'SELECT id FROM users WHERE LOWER(email) = ? AND username != ?',
        (new_email, username)
    ).fetchone()
    if exists:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Эта почта уже привязана к другому аккаунту'}), 400

    conn.execute('UPDATE users SET email = ? WHERE username = ?', (new_email, username))
    conn.commit()
    updated_user = dict(conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone())
    conn.close()
    return jsonify({'status': 'ok', 'user': updated_user})


@app.route('/api/mascot_chat', methods=['POST'])
def api_mascot_chat():
    data = request.json or {}
    question = data.get('question', '').strip()
    mode = data.get('mode', 'general')
    editor_text = data.get('editor_text', '').strip()

    if not question:
        return jsonify({'status': 'error', 'reason': 'Пустой вопрос'}), 400

    raw_key = os.environ.get('GIGACHAT_AUTH_KEY', '').strip()
    auth_key = raw_key[6:].strip() if raw_key.lower().startswith('basic ') else raw_key
    if not auth_key:
        return jsonify({
            'status': 'ok',
            'reply': 'Мяу! Ключ GIGACHAT_AUTH_KEY не задан в переменных Amvera. Добавь его и нажми «Перезапустить».'
        })

    if mode == 'studio':
        system_prompt = (
            'Ты — котик Блум, умный литературный ИИ-соавтор на платформе Verblume. '
            'Помогай автору писать и редактировать книгу: продолжай сцены, улучшай стиль, придумывай повороты сюжета и имена. '
            'Если просят написать или отредактировать фрагмент текста — выдавай сразу готовый художественный текст без лишних вступлений.'
        )
        user_payload = f"Запрос автора: {question}\n\nТекущий текст главы:\n{editor_text[-3500:] if editor_text else 'Глава пока пустая.'}"
    else:
        conn = get_db()
        books = conn.execute('SELECT title, author, genre, description FROM books ORDER BY id DESC LIMIT 20').fetchall()
        conn.close()
        catalog = '\n'.join([f"- «{b['title']}» ({b['author']}, {b['genre']}) — {b['description']}" for b in books]) or 'Каталог пока пуст.'

        system_prompt = (
            'Ты — дружелюбный 2.5D-котик Блум, гид по книжной соцсети Verblume. '
            'Отвечай тепло, кратко (2–4 предложения) с лёгкими кошачьими интонациями («мяу», «мур-р»). '
            'Если пользователь спрашивает, что ты умеешь или как пользоваться сайтом, упомяни, что можешь провести визуальный гид с подсветкой кнопок текущего раздела (кнопка «Гид» в твоём окне или «?» над головой). '
            'Разделы сайта: «Главная лента» (полки книг с реальным подсчётом знаков, отзывы и летающие смайлики-реакции в комментах), «Книжные шортсы» (внутри есть вкладка «LIVE эфиры» с живым чатом и реакциями), «Мессенджер» (клубы книг и чаты), «Студия» (открывается в Настройках при выборе статуса Автор/Блогер), «Настройки» (6 тем и конструктор своей палитры с авто-контрастом).\n'
            f'Книги на сайте:\n{catalog}'
        )
        user_payload = question

    try:
        access_token = get_gigachat_token(auth_key)
        ctx = ssl._create_unverified_context()
        payload = json.dumps({
            'model': os.environ.get('GIGACHAT_MODEL', 'GigaChat').strip(),
            'messages': [
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_payload}
            ],
            'temperature': 0.75
        }).encode('utf-8')

        chat_url = 'https://' + 'gigachat.devices.sberbank.ru' + '/api/v1/chat/completions'
        req = urllib.request.Request(
            chat_url,
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': f'Bearer {access_token}'
            }
        )
        with urllib.request.urlopen(req, context=ctx, timeout=30) as resp:
            result = json.loads(resp.read().decode('utf-8'))
            reply = result['choices'].pop(0)['message']['content'].strip()
            return jsonify({'status': 'ok', 'reply': reply, 'is_studio': mode == 'studio'})
    except Exception as e:
        return jsonify({
            'status': 'ok',
            'reply': f'Мяу, ошибка GigaChat: {str(e)}'
        })
@app.route('/api/ai_assemble_scene', methods=['POST'])
def api_ai_assemble_scene():
    import re
    data = request.json or {}
    raw_notes = data.get('notes', '').strip()
    book_id = int(data.get('book_id') or 0)
    book_title = data.get('book_title', '').strip()
    book_desc = data.get('book_desc', '').strip()
    writing_style = data.get('style', '').strip()

    if not raw_notes:
        return jsonify({'status': 'error', 'reason': 'Сначала надиктуйте или напишите черновые заметки сцены'}), 400

    raw_key = os.environ.get('GIGACHAT_AUTH_KEY', '').strip()
    auth_key = raw_key[6:].strip() if raw_key.lower().startswith('basic ') else raw_key
    if not auth_key:
        return jsonify({'status': 'error', 'reason': 'Не задан ключ GIGACHAT_AUTH_KEY на сервере'}), 400

    # Подтягиваем память о книге из базы (описание + последние главы с именами героев и лором)
    memory_blocks = []
    if book_id > 0:
        conn = get_db()
        b_row = conn.execute('SELECT title, genre, description FROM books WHERE id = ?', (book_id,)).fetchone()
        if b_row:
            memory_blocks.append(f"Название книги: «{b_row['title']}» ({b_row['genre']}). Аннотация: {b_row['description']}")
        prev_chapters = conn.execute(
            'SELECT chapter_num, title, content_html FROM chapters WHERE book_id = ? ORDER BY chapter_num DESC LIMIT 2',
            (book_id,)
        ).fetchall()
        conn.close()

        for ch in reversed(prev_chapters):
            clean_ch = re.sub(r'<[^>]+>', ' ', ch['content_html'] or '')
            clean_ch = re.sub(r'\s+', ' ', clean_ch).strip()
            if clean_ch:
                memory_blocks.append(f"Предыдущий текст ({ch['title']}): ...{clean_ch[-2200:]}")
    else:
        if book_title:
            memory_blocks.append(f"Название новой книги: «{book_title}»")
        if book_desc:
            memory_blocks.append(f"Задумка/аннотация: {book_desc}")

    if writing_style:
        memory_blocks.append(f"Стиль автора: {writing_style}")

    book_memory_text = '\n'.join(memory_blocks) if memory_blocks else 'Контекст книги пока не заполнен.'

    system_prompt = (
        'Ты — личный литературный ИИ-помощник писателя на платформе Verblume (не соавтор, а аккуратный редактор-ассистент). '
        'Автор надиктовал в офлайне сбивчивые идеи, диалоги или план сцены. '
        'Твоя задача: опираясь на ПАМЯТЬ О КНИГЕ (имена персонажей, локации, прошлые события и стиль), '
        'убрать слова-паразиты, выстроить логику событий и превратить эти заметки в связный, красивый художественный текст главы. '
        'Не придумывай противоречий с прошлыми главами. Верни только готовый художественный текст, разбитый на абзацы, без своих комментариев.'
    )

    user_prompt = f"=== ПАМЯТЬ О КНИГЕ ===\n{book_memory_text}\n\n=== НАДИКТОВАННЫЕ ЗАМЕТКИ АВТОРА ===\n{raw_notes[-4000:]}"

    try:
        access_token = get_gigachat_token(auth_key)
        ctx = ssl._create_unverified_context()
        payload = json.dumps({
            'model': os.environ.get('GIGACHAT_MODEL', 'GigaChat').strip(),
            'messages': [
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': user_prompt}
            ],
            'temperature': 0.72
        }).encode('utf-8')

        chat_url = 'https://' + 'gigachat.devices.sberbank.ru' + '/api/v1/chat/completions'
        req = urllib.request.Request(
            chat_url,
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': f'Bearer {access_token}'
            }
        )
        with urllib.request.urlopen(req, context=ctx, timeout=45) as resp:
            result = json.loads(resp.read().decode('utf-8'))
            assembled = result['choices'].pop(0)['message']['content'].strip()
            return jsonify({'status': 'ok', 'text': assembled})
    except Exception as e:
        return jsonify({'status': 'error', 'reason': f'Ошибка ИИ-сборки: {str(e)}'}), 502

@app.route('/api/generate_cover', methods=['POST'])
def api_generate_cover():
    import re
    import uuid
    import urllib.request
    import urllib.parse

    data = request.json or {}
    title = data.get('title', '').strip()
    genre = data.get('genre', '').strip()
    custom_prompt = data.get('prompt', '').strip()

    raw_key = os.environ.get('GIGACHAT_AUTH_KEY', '').strip()
    auth_key = raw_key[6:].strip() if raw_key.lower().startswith('basic ') else raw_key
    if not auth_key:
        return jsonify({'status': 'error', 'reason': 'Не задан ключ GIGACHAT_AUTH_KEY на сервере'}), 400

    prompt_text = custom_prompt or f"Книжная обложка для книги «{title or 'Без названия'}» в жанре {genre or 'фэнтези'}, атмосферная иллюстрация, высокая детализация, без текста и букв"
    full_prompt = f"Нарисуй вертикальную иллюстрацию для обложки книги (строго без надписей, букв и текста): {prompt_text}"

    try:
        ctx = ssl._create_unverified_context()
        scope = os.environ.get('GIGACHAT_SCOPE', 'GIGACHAT_API_PERS').strip()

        oauth_req = urllib.request.Request(
            'https://' + 'ngw.devices.sberbank.ru:9443' + '/api/v2/oauth',
            data=urllib.parse.urlencode({'scope': scope}).encode('utf-8'),
            headers={
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json',
                'RqUID': str(uuid.uuid4()),
                'Authorization': f'Basic {auth_key}'
            }
        )
        with urllib.request.urlopen(oauth_req, context=ctx, timeout=15) as r:
            access_token = json.loads(r.read().decode('utf-8'))['access_token']

        payload = json.dumps({
            'model': os.environ.get('GIGACHAT_MODEL', 'GigaChat').strip(),
            'messages': [{'role': 'user', 'content': full_prompt}],
            'function_call': 'auto'
        }).encode('utf-8')

        chat_req = urllib.request.Request(
            'https://' + 'gigachat.devices.sberbank.ru' + '/api/v1/chat/completions',
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Authorization': f'Bearer {access_token}'
            }
        )
        with urllib.request.urlopen(chat_req, context=ctx, timeout=45) as resp:
            res_json = json.loads(resp.read().decode('utf-8'))
            content = res_json['choices'].pop(0)['message']['content']

        match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', content)
        if not match:
            return jsonify({'status': 'error', 'reason': 'Нейросеть не вернула картинку. Попробуйте уточнить описание.'}), 400

        file_id = match.group(1)
        img_req = urllib.request.Request(
            f"https://sberbank.ru{file_id}/content",
            headers={'Accept': 'image/jpg', 'Authorization': f'Bearer {access_token}'}
        )

        covers_dir = os.path.join('static', 'covers')
        os.makedirs(covers_dir, exist_ok=True)
        filename = f"cover_{uuid.uuid4().hex[:10]}.jpg"
        filepath = os.path.join(covers_dir, filename)

        with urllib.request.urlopen(img_req, context=ctx, timeout=30) as img_resp:
            with open(filepath, 'wb') as f:
                f.write(img_resp.read())

        return jsonify({'status': 'ok', 'cover_file': filename, 'cover_url': f'/static/covers/{filename}'})
    except Exception as e:
        return jsonify({'status': 'error', 'reason': f'Ошибка генерации обложки: {str(e)}'}), 500


def split_plain_text_to_chapters(text):
    import re
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    chapter_re = re.compile(r'^(глава|часть|пролог|эпилог|chapter|part)\b.*', re.IGNORECASE)

    chapters = []
    cur_title = 'Глава 1'
    cur_paras = []

    for line in lines:
        if len(line) < 80 and chapter_re.match(line):
            if cur_paras:
                html_body = ''.join(f'<p>{p}</p>' for p in cur_paras)
                chapters.append({
                    'title': cur_title,
                    'content_html': html_body,
                    'chars_count': sum(len(p) for p in cur_paras)
                })
                cur_paras = []
            cur_title = line
        else:
            cur_paras.append(line)

    if cur_paras:
        html_body = ''.join(f'<p>{p}</p>' for p in cur_paras)
        chapters.append({
            'title': cur_title,
            'content_html': html_body,
            'chars_count': sum(len(p) for p in cur_paras)
        })

    return chapters


@app.route('/api/import_book_file', methods=['POST'])
def api_import_book_file():
    import re
    import io
    import zipfile
    import xml.etree.ElementTree as ET

    if 'file' not in request.files:
        return jsonify({'status': 'error', 'reason': 'Файл не выбран'}), 400

    file = request.files['file']
    filename = (file.filename or '').lower()
    raw_bytes = file.read()

    if not raw_bytes:
        return jsonify({'status': 'error', 'reason': 'Файл пустой'}), 400

    chapters = []
    detected_title = os.path.splitext(file.filename or 'Без названия')[0]

    try:
        # 1. Формат FB2 или FB2.ZIP
        if filename.endswith('.fb2') or filename.endswith('.fb2.zip') or filename.endswith('.zip'):
            xml_bytes = raw_bytes
            if filename.endswith('.zip'):
                with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
                    fb2_names = [n for n in zf.namelist() if n.lower().endswith('.fb2')]
                    if not fb2_names:
                        return jsonify({'status': 'error', 'reason': 'Внутри ZIP-архива не найден файл .fb2'}), 400
                    xml_bytes = zf.read(fb2_names[0])

            root = ET.fromstring(xml_bytes)
            title_el = root.find('.//{*}book-title')
            if title_el is not None and title_el.text:
                detected_title = title_el.text.strip()

            body = root.find('.//{*}body')
            sections = body.findall('{*}section') if body is not None else []

            if sections:
                for idx, sec in enumerate(sections, 1):
                    sec_title_el = sec.find('{*}title')
                    ch_title = ''.join(sec_title_el.itertext()).strip() if sec_title_el is not None else f'Глава {idx}'
                    ch_title = re.sub(r'\s+', ' ', ch_title) or f'Глава {idx}'

                    paras = []
                    for p in sec.findall('.//{*}p'):
                        p_text = ''.join(p.itertext()).strip()
                        if p_text:
                            paras.append(f'<p>{p_text}</p>')
                    if paras:
                        html_body = ''.join(paras)
                        plain_len = len(re.sub(r'<[^>]+>', '', html_body))
                        chapters.append({'title': ch_title, 'content_html': html_body, 'chars_count': plain_len})

        # 2. Формат DOCX (Word)
        elif filename.endswith('.docx'):
            with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
                doc_xml = zf.read('word/document.xml')
            root = ET.fromstring(doc_xml)
            paragraphs = []
            for p in root.findall('.//{*}p'):
                texts = [t.text for t in p.findall('.//{*}t') if t.text]
                line = ''.join(texts).strip()
                if line:
                    paragraphs.append(line)
            full_text = '\n'.join(paragraphs)
            chapters = split_plain_text_to_chapters(full_text)

        # 3. Формат TXT
        elif filename.endswith('.txt'):
            try:
                full_text = raw_bytes.decode('utf-8')
            except UnicodeDecodeError:
                full_text = raw_bytes.decode('cp1251', errors='replace')
            chapters = split_plain_text_to_chapters(full_text)

        else:
            return jsonify({'status': 'error', 'reason': 'Поддерживаются форматы: .txt, .docx, .fb2, .fb2.zip'}), 400

    except Exception as e:
        return jsonify({'status': 'error', 'reason': f'Не удалось прочитать файл: {str(e)}'}), 400

    if not chapters:
        return jsonify({'status': 'error', 'reason': 'В файле не найдено текста'}), 400

    # Автоматическая проверка на дубликаты и запрещённые ссылки
    all_plain = ' '.join(re.sub(r'<[^>]+>', ' ', c['content_html']) for c in chapters)
    conn = get_db()
    existing_books = conn.execute('SELECT title, author FROM books').fetchall()
    conn.close()

    warnings = []
    for b in existing_books:
        if b['title'].strip().lower() == detected_title.strip().lower():
            warnings.append(f"Книга с названием «{b['title']}» уже есть на сайте (автор: {b['author']}).")

    if re.search(r'http[s]?://\S+\.(xyz|top|casino|bet)|казино\s+онлайн|ставки\s+на\s+спорт', all_plain, re.IGNORECASE):
        warnings.append('Обнаружены подозрительные рекламные ссылки или спам-фразы.')

    total_chars = sum(c['chars_count'] for c in chapters)
    return jsonify({
        'status': 'ok',
        'detected_title': detected_title,
        'chapters': chapters,
        'total_chars': total_chars,
        'check_passed': len(warnings) == 0,
        'warnings': warnings
    })


@app.route('/api/books/<int:book_id>/bulk_chapters', methods=['POST'])
def api_bulk_add_chapters(book_id):
    data = request.json or {}
    chapters = data.get('chapters', [])
    if not chapters:
        return jsonify({'status': 'error', 'reason': 'Список глав пуст'}), 400

    conn = get_db()
    last = conn.execute('SELECT MAX(chapter_num) as max_num FROM chapters WHERE book_id = ?', (book_id,)).fetchone()
    next_num = (last['max_num'] or 0) + 1
    now_full = datetime.now().strftime('%d.%m.%Y %H:%M')

    added_chars = 0
    for ch in chapters:
        title = (ch.get('title') or f'Глава {next_num}').strip()
        html = (ch.get('content_html') or '').strip()
        chars = int(ch.get('chars_count') or 0)
        if not html:
            continue
        conn.execute('''
            INSERT INTO chapters (book_id, chapter_num, title, content_html, chars_count, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (book_id, next_num, title, html, chars, now_full))
        added_chars += chars
        next_num += 1

    conn.execute('UPDATE books SET chars_count = chars_count + ? WHERE id = ?', (added_chars, book_id))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok', 'added_count': len(chapters), 'added_chars': added_chars})

@app.route('/api/subscribe', methods=['POST'])
def api_subscribe():
    data = request.json or {}
    sub = data.get('subscriber', '').strip()
    author = data.get('author', '').strip()
    if not sub or not author or sub == author:
        return jsonify({'status': 'error'}), 400

    conn = get_db()
    existing = conn.execute(
        'SELECT id FROM subscriptions WHERE subscriber_name = ? AND author_name = ?', (sub, author)
    ).fetchone()
    if existing:
        conn.execute('DELETE FROM subscriptions WHERE id = ?', (existing['id'],))
        subscribed = False
    else:
        conn.execute(
            'INSERT INTO subscriptions (subscriber_name, author_name, created_at) VALUES (?, ?, ?)',
            (sub, author, datetime.now().strftime('%d.%m.%Y'))
        )
        add_notification(conn, author, sub, f'{sub} подписался(ась) на ваши обновления', 'author', author)
        subscribed = True

    conn.commit()
    conn.close()
    return jsonify({'status': 'ok', 'subscribed': subscribed})


@app.route('/api/notifications', methods=['GET'])
def api_get_notifications():
    user = request.args.get('user', '').strip()
    if not user:
        return jsonify({'notifications': [], 'unread': 0})
    conn = get_db()
    rows = [dict(r) for r in conn.execute(
        'SELECT * FROM notifications WHERE recipient_name = ? ORDER BY id DESC LIMIT 30', (user,)
    ).fetchall()]
    unread = sum(1 for r in rows if r['is_read'] == 0)
    conn.close()
    return jsonify({'notifications': rows, 'unread': unread})


@app.route('/api/notifications/read', methods=['POST'])
def api_read_notifications():
    user = (request.json or {}).get('user', '').strip()
    if user:
        conn = get_db()
        conn.execute('UPDATE notifications SET is_read = 1 WHERE recipient_name = ?', (user,))
        conn.commit()
        conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/books/<int:book_id>/manage', methods=['POST', 'DELETE'])
def api_manage_book(book_id):
    conn = get_db()
    if request.method == 'DELETE':
        conn.execute('DELETE FROM books WHERE id = ?', (book_id,))
        conn.execute('DELETE FROM chapters WHERE book_id = ?', (book_id,))
        conn.execute('DELETE FROM channels WHERE book_id = ?', (book_id,))
        conn.commit()
        conn.close()
        return jsonify({'status': 'ok'})

    book = conn.execute('SELECT * FROM books WHERE id = ?', (book_id,)).fetchone()
    if not book:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Книга не найдена'}), 404

    title = request.form.get('title', book['title']).strip()
    coauthor = request.form.get('coauthor', '').strip()
    genre = request.form.get('genre', book['genre']).strip()
    color = request.form.get('color', book['color']).strip()
    series_id = int(request.form.get('series_id') or 0)
    series_name = request.form.get('series_name', '').strip()
    series_num = int(request.form.get('series_num') or 1)
    description = request.form.get('description', book['description']).strip()
    teaser = request.form.get('teaser', book['teaser']).strip()
    cover_file = book['cover_file'] or ''

    if series_id > 0:
        s_row = conn.execute('SELECT title FROM series WHERE id = ?', (series_id,)).fetchone()
        if s_row:
            series_name = s_row['title']
    else:
        series_name = ''

    if 'cover' in request.files:
        c_file = request.files['cover']
        if c_file and c_file.filename:
            covers_dir = os.path.join('static', 'covers')
            os.makedirs(covers_dir, exist_ok=True)
            safe_c = f"{int(datetime.now().timestamp())}_{secure_filename(c_file.filename)}"
            c_file.save(os.path.join(covers_dir, safe_c))
            cover_file = safe_c

    conn.execute('''
        UPDATE books
        SET title = ?, coauthor = ?, genre = ?, color = ?, cover_file = ?, series_id = ?, series_name = ?, series_num = ?, description = ?, teaser = ?
        WHERE id = ?
    ''', (title, coauthor, genre, color, cover_file, series_id, series_name, series_num, description, teaser, book_id))
    if coauthor and coauthor != (book['coauthor'] or '') and coauthor != book['author']:
        add_notification(conn, coauthor, book['author'], f"{book['author']} добавил(а) вас соавтором книги «{title}»", 'book', book_id)
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/chapters/<int:chapter_id>', methods=['PUT', 'DELETE'])
def api_manage_chapter(chapter_id):
    conn = get_db()
    ch = conn.execute('SELECT * FROM chapters WHERE id = ?', (chapter_id,)).fetchone()
    if not ch:
        conn.close()
        return jsonify({'status': 'error', 'reason': 'Глава не найдена'}), 404

    if request.method == 'DELETE':
        conn.execute('DELETE FROM chapters WHERE id = ?', (chapter_id,))
        conn.execute('UPDATE books SET chars_count = MAX(0, chars_count - ?) WHERE id = ?', (ch['chars_count'], ch['book_id']))
        conn.commit()
        conn.close()
        return jsonify({'status': 'ok'})

    data = request.json or {}
    title = data.get('title', ch['title']).strip()
    content_html = data.get('content_html', ch['content_html']).strip()
    new_chars = int(data.get('chars_count', ch['chars_count']))
    diff = new_chars - (ch['chars_count'] or 0)

    conn.execute('UPDATE chapters SET title = ?, content_html = ?, chars_count = ? WHERE id = ?',
                 (title, content_html, new_chars, chapter_id))
    conn.execute('UPDATE books SET chars_count = MAX(0, chars_count + ?) WHERE id = ?', (diff, ch['book_id']))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


@app.route('/api/series', methods=['POST'])
def api_create_series():
    data = request.json or {}
    title = data.get('title', '').strip()
    author = data.get('author', '').strip()
    coauthor = data.get('coauthor', '').strip()
    description = data.get('description', '').strip()
    if not title or not author:
        return jsonify({'status': 'error', 'reason': 'Укажите название цикла'}), 400

    now = datetime.now().strftime('%d.%m.%Y')
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        'INSERT INTO series (title, author, coauthor, description, created_at) VALUES (?, ?, ?, ?, ?)',
        (title, author, coauthor, description, now)
    )
    sid = cur.lastrowid
    if coauthor and coauthor != author:
        add_notification(conn, coauthor, author, f'{author} пригласил(а) вас соавтором в цикл «{title}»')
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok', 'series_id': sid})


@app.route('/api/series/<int:series_id>', methods=['DELETE'])
def api_delete_series(series_id):
    conn = get_db()
    conn.execute('UPDATE books SET series_id = 0, series_name = "" WHERE series_id = ?', (series_id,))
    conn.execute('DELETE FROM series WHERE id = ?', (series_id,))
    conn.commit()
    conn.close()
    return jsonify({'status': 'ok'})


if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000)
