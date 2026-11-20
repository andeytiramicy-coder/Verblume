function renderFeed() {
  const query = document.getElementById('globalSearchInput').value.toLowerCase();
  const list = document.getElementById('feedList');
  list.innerHTML = '';
  const user = getCurrentUser();

  const filtered = appData.posts.filter(p =>
    p.content.toLowerCase().includes(query) ||
    p.user_name.toLowerCase().includes(query) ||
    (p.book_title && p.book_title.toLowerCase().includes(query))
  );
  filtered.forEach(post => {
    const authorProfile = (appData.users || []).find(u => u.username === post.user_name);
    const statusesRaw = authorProfile?.statuses || post.user_role || '👤 Читатель';
    const statusBadges = statusesRaw.split(',').map(s => `<span class="status-mini-badge">${s.trim()}</span>`).join('');
    const bioText = authorProfile?.bio ? `<div style="margin-top:6px; color:var(--text-muted);">${authorProfile.bio}</div>` : '';

    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `
      <div class="post-header">
        <div class="user-hover-wrap">
          <strong>${post.user_name}</strong>
          ${statusBadges}
          <div class="user-hover-tooltip">
            <div style="font-size:11px; color:var(--text-dim); margin-bottom:4px;">Статус аккаунта:</div>
            <div style="display:flex; flex-wrap:wrap; gap:4px;">${statusBadges}</div>
            ${bioText}
          </div>
        </div>
        <div>
          <span class="muted-text">${post.created_at}</span>
          ${user.isAdmin ? `<button class="btn danger" style="margin-left:8px" onclick="adminDeleteItem('post', ${post.id})">🗑️ Удалить</button>` : ''}
        </div>
      </div>
      <p>${post.content}</p>
      ${post.book_title ? `
        <div class="attached-book-pill" style="background: ${post.book_color}33; border: 1px solid ${post.book_color}"
             onclick="openBookChat(${post.book_id})">
          📖 ${post.book_title} — Перейти в клуб книги →
        </div>
      ` : ''}
      <div class="post-actions">
        <button class="btn secondary" onclick="likeItem('post', ${post.id})">❤️ ${post.likes}</button>
        ${post.book_id ? `<button class="btn secondary" onclick="openBookChat(${post.book_id})">💬 Обсудить</button>` : ''}
      </div>
    `;
    list.appendChild(el);
  });

}

function renderPostBookSelect() {
  const sel = document.getElementById('postBookSelect');
  sel.innerHTML = '<option value="">Без привязки к книге</option>';
  appData.books.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = `📖 ${b.title}`;
    sel.appendChild(opt);
  });
}

function renderShorts() {
  const list = document.getElementById('shortsList');
  list.innerHTML = '';
  const user = getCurrentUser();

  appData.books.forEach(book => {
    const isSaved = appData.savedBookIds.includes(book.id);
    const el = document.createElement('div');
    el.className = 'tiktok-slide';
    el.style.background = `linear-gradient(160deg, ${book.color} 0%, #0f172a 75%)`;

    el.innerHTML = `
      ${book.video_file ? `
        <video class="tiktok-bg-video" src="/static/videos/${book.video_file}" autoplay loop muted playsinline onclick="this.muted = !this.muted"></video>
      ` : ''}
      <div class="tiktok-content">
        <div class="tiktok-top-tags">
          <span class="role-tag">${book.genre}</span>
          <span class="role-tag">📚 ${book.chars_count.toLocaleString('ru-RU')} зн.</span>
          ${book.video_file ? '<span class="role-tag">🔊 Клик по видео = звук</span>' : ''}
        </div>

        <div class="tiktok-story">
          <div class="teaser-big-quote">${book.teaser}</div>
          <p class="tiktok-desc">${book.description}</p>
        </div>

        <div class="tiktok-bottom-info">
          <h3>${book.title}</h3>
          <div class="muted-text">Автор: <strong>${book.author}</strong></div>
        </div>
      </div>

      <div class="tiktok-side-actions">
        <button class="tiktok-action-btn" onclick="likeItem('book', ${book.id})">
          <span class="action-circle">❤️</span>
          <span>${book.likes}</span>
        </button>

        <button class="tiktok-action-btn" onclick="openBookChat(${book.id})">
          <span class="action-circle">💬</span>
          <span>Чат</span>
        </button>

        <button class="tiktok-action-btn" onclick="toggleSaveBook(${book.id})">
          <span class="action-circle">${isSaved ? '✅' : '🔖'}</span>
          <span>${isSaved ? 'В полке' : 'Полка'}</span>
        </button>

        ${user.isAdmin ? `
          <button class="tiktok-action-btn" onclick="adminDeleteItem('book', ${book.id})">
            <span class="action-circle" style="border-color:#ef4444">🗑️</span>
            <span style="color:#f87171">Удалить</span>
          </button>
        ` : ''}
      </div>
    `;
    list.appendChild(el);
  });
}

function toggleSaveBook(bookId) {
  if (appData.savedBookIds.includes(bookId)) {
    appData.savedBookIds = appData.savedBookIds.filter(id => id !== bookId);
  } else {
    appData.savedBookIds.push(bookId);
  }
  localStorage.setItem('booktok_saved', JSON.stringify(appData.savedBookIds));
  renderShorts();
  renderSavedBooks();
}

function renderSavedBooks() {
  const list = document.getElementById('savedBooksList');
  list.innerHTML = '';
  const saved = appData.books.filter(b => appData.savedBookIds.includes(b.id));
  if (!saved.length) {
    list.innerHTML = '<p class="muted-text" style="margin-top:10px">Пока пусто. Сохраняйте книги из раздела «Шортсы»!</p>';
    return;
  }
  saved.forEach(b => {
    const div = document.createElement('div');
    div.className = 'trending-item';
    div.style.marginTop = '8px';
    div.textContent = `📖 ${b.title} — ${b.author}`;
    div.onclick = () => openBookChat(b.id);
    list.appendChild(div);
  });
}

function renderRightWidgets() {
  const clubs = document.getElementById('trendingClubs');
  clubs.innerHTML = '';
  appData.books.forEach(b => {
    const div = document.createElement('div');
    div.className = 'trending-item';
    div.innerHTML = `<strong>📖 ${b.title}</strong><br><span class="muted-text">${b.genre}</span>`;
    div.onclick = () => openBookChat(b.id);
    clubs.appendChild(div);
  });

  const genresBox = document.getElementById('trendingGenres');
  genresBox.innerHTML = '';
  appData.genres.forEach(g => {
    const div = document.createElement('div');
    div.className = 'trending-item';
    div.textContent = `${g.icon} ${g.name}`;
    div.onclick = () => {
      switchView('messenger');
      selectChat({ type: 'genre', id: String(g.id), title: `${g.icon} Гильдия: ${g.name}`, subtitle: g.description });
    };
    genresBox.appendChild(div);
  });
}

function renderAdminPanel() {
  const box = document.getElementById('adminUsersList');
  if (!box) return;
  box.innerHTML = '';

  appData.users.forEach(u => {
    if (u.role === 'admin') return;
    const row = document.createElement('div');
    row.className = 'admin-user-row';
    row.innerHTML = `
      <div>
        <strong>${u.username}</strong> (${u.email || 'без почты'}) • Роль: ${u.role}<br>
        <span class="muted-text">Предупреждения: ${u.warnings}/3 ${u.is_banned ? `• <span style="color:#f87171">В БАНЕ (${u.ban_reason})</span>` : ''}</span>
      </div>
      <button class="btn ${u.is_banned ? 'secondary' : 'danger'}" onclick="adminGlobalBan('${u.username}')">
        ${u.is_banned ? 'Разбанить' : '🔨 Бан на сайте'}
      </button>
    `;
    box.appendChild(row);
  });
}
