import os
from datetime import datetime
from flask import Flask, render_template, request, jsonify
from werkzeug.utils import secure_filename
from database import get_db, init_db

app = Flask(__name__)
UPLOAD_FOLDER = os.path.join('static', 'videos')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
AVATAR_FOLDER = os.path.join('static', 'avatars')
os.makedirs(AVATAR_FOLDER, exist_ok=True)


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

    res_user = {'username': user['username'],
                'email': user['email'],
                'role': user['role'],
                'warnings': user['warnings'],
                'avatar_file': user['avatar_file']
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
    books = [dict(row) for row in conn.execute('SELECT * FROM books ORDER BY id DESC').fetchall()]
    channels = [dict(row) for row in conn.execute('SELECT * FROM channels ORDER BY id ASC').fetchall()]
    genres = [dict(row) for row in conn.execute('SELECT * FROM genres ORDER BY id ASC').fetchall()]
    bans = [dict(row) for row in conn.execute('SELECT * FROM bans').fetchall()]
    posts = [dict(row) for row in conn.execute('''
        SELECT posts.*, books.title AS book_title, books.color AS book_color
        FROM posts LEFT JOIN books ON posts.book_id = books.id
        ORDER BY posts.id DESC
    ''').fetchall()]
    conn.close()
    return jsonify({'books': books, 'channels': channels, 'genres': genres, 'posts': posts, 'bans': bans})


@app.route('/api/books', methods=['POST'])
def api_add_book():
    title = request.form.get('title')
    author = request.form.get('author')
    genre = request.form.get('genre')
    chars = int(request.form.get('chars_count', 50000))
    color = request.form.get('color', '#2563eb')
    description = request.form.get('description')
    teaser = request.form.get('teaser')

    video_filename = ''
    if 'video' in request.files:
        file = request.files['video']
        if file and file.filename:
            safe_name = f"{int(datetime.now().timestamp())}_{secure_filename(file.filename)}"
            file.save(os.path.join(UPLOAD_FOLDER, safe_name))
            video_filename = safe_name

    conn = get_db()
    cur = conn.cursor()
    cur.execute('''
        INSERT INTO books (title, author, genre, chars_count, color, video_file, description, teaser, likes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
    ''', (title, author, genre, chars, color, video_filename, description, teaser))
    book_id = cur.lastrowid

    cur.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, 1)', (book_id, '📢 Анонсы автора'))
    cur.execute('INSERT INTO channels (book_id, name, is_locked) VALUES (?, ?, 0)', (book_id, '💬 Общий чат'))
    chat_id = cur.lastrowid

    now = datetime.now().strftime('%H:%M')
    cur.execute('''
        INSERT INTO messages (chat_type, chat_id, sender, is_author, text, time)
        VALUES ('channel', ?, ?, 1, ?, ?)
    ''', (str(chat_id), author, f"Добро пожаловать в клуб книги «{title}»!", now))

    genre_row = cur.execute('SELECT id FROM genres WHERE name = ?', (genre,)).fetchone()
    if genre_row:
        cur.execute('''
            INSERT INTO messages (chat_type, chat_id, sender, is_author, attached_book_id, text, time)
            VALUES ('genre', ?, 'Система BookTok', 1, ?, ?, ?)
        ''', (str(genre_row['id']), book_id, f"Новая книга в гильдии ({chars:,} зн.)!".replace(',', ' '), now))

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
        INSERT INTO posts (user_name, user_role, book_id, content, likes, created_at)
        VALUES (?, ?, ?, ?, 0, ?)
    ''', (data['user_name'], data['user_role'], data.get('book_id') or None, data['content'], now))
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


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)