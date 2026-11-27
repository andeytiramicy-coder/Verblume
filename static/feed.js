const UI_ICONS = {
  heart: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(244,63,94,0.22)" stroke="#fb7185" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>`,
  comment: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`,
  book: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(245,158,11,0.2)" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`,
  bookmark: `<svg width="18" height="18" viewBox="0 0 24 24" fill="rgba(251,191,36,0.15)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`,
  bookmarkCheck: `<svg width="18" height="18" viewBox="0 0 24 24" fill="rgba(16,185,129,0.25)" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path><polyline points="9 10 11 12 15 8"></polyline></svg>`,
  trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="rgba(239,68,68,0.18)" stroke="#f87171" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`,
  volume: `<svg width="13" height="13" viewBox="0 0 24 24" fill="rgba(167,139,250,0.2)" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`,
  ban: `<svg width="14" height="14" viewBox="0 0 24 24" fill="rgba(239,68,68,0.18)" stroke="#f87171" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>`,
  user: `<svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
  pen: `<svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(249,115,22,0.2)" stroke="#fb923c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path></svg>`,
  video: `<svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(167,139,250,0.2)" stroke="#a78bfa" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>`,
  search: `<svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(16,185,129,0.2)" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
  palette: `<svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(244,114,182,0.2)" stroke="#f472b6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"></circle><circle cx="17.5" cy="10.5" r=".5"></circle><circle cx="8.5" cy="7.5" r=".5"></circle><circle cx="6.5" cy="12.5" r=".5"></circle><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"></path></svg>`,
  checkFile: `<svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(52,211,153,0.2)" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M9 15l2 2 4-4"></path></svg>`,
  guild: `<svg width="14" height="14" viewBox="0 0 24 24" fill="rgba(250,204,21,0.22)" stroke="#facc15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
  smilePlus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`
};

function formatStatusBadge(rawStatus) {
  const cleanLabel = rawStatus.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
  let icon = UI_ICONS.user;
  if (cleanLabel.includes('Автор')) icon = UI_ICONS.pen;
  else if (cleanLabel.includes('блогер')) icon = UI_ICONS.video;
  else if (cleanLabel.includes('Критик')) icon = UI_ICONS.search;
  else if (cleanLabel.includes('Иллюстратор')) icon = UI_ICONS.palette;
  else if (cleanLabel.includes('Бета')) icon = UI_ICONS.checkFile;

  return `<span class="status-mini-badge" style="display:inline-flex; align-items:center; gap:5px;">${icon}<span>${cleanLabel}</span></span>`;
}

let activeFeedFilter = 'all';

function setFeedFilter(filterName) {
  activeFeedFilter = filterName;
  document.querySelectorAll('.feed-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.feedFilter === filterName);
  });
  renderFeed();
}

function expandPostCreator() {
  if (!requireAuth()) return;
  const form = document.getElementById('newPostForm');
  if (!form) return;
  form.classList.remove('is-collapsed');
  document.getElementById('postContent')?.focus();
}

function collapsePostCreator() {
  document.getElementById('newPostForm')?.classList.add('is-collapsed');
}

let selectedHomeGenre = 'all';

function selectHomeGenre(genreName) {
  selectedHomeGenre = genreName;
  renderHomeShowcase();
}

function renderBookCardHTML(b, extraBadge = '') {
  const mainGenre = (b.genre || '').split(',')[0].trim();
  return `
    <div class="home-book-card" onclick="openBookPage(${b.id})">
      <div class="home-book-cover" style="background: linear-gradient(155deg, ${b.color || '#e67700'} 0%, #0f172a 92%);">
        ${b.cover_file ? `<img src="/static/covers/${b.cover_file}" alt="${b.title}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;">` : ''}
        ${!b.cover_file && b.video_file ? `<video src="/static/videos/${b.video_file}" muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.55;z-index:0;"></video>` : ''}
        <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
          <span style="font-size:10px; background:rgba(0,0,0,0.55); padding:2px 6px; border-radius:6px; max-width:95px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            ${mainGenre}
          </span>
          ${extraBadge ? `<span style="font-size:10px; background:var(--accent); color:#fff; padding:2px 6px; border-radius:6px; font-weight:600;">${extraBadge}</span>` : ''}
        </div>
        <div>
          <div style="font-size:13px; font-weight:700; line-height:1.2; margin-bottom:3px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">
            ${b.title}
          </div>
          <div style="font-size:10.5px; opacity:0.85;">${(b.chars_count || 0).toLocaleString('ru-RU')} зн.</div>
        </div>
      </div>
      <div class="home-book-meta">
        <div class="home-book-title">${b.title}</div>
        <div class="muted-text" style="font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${b.coauthor ? `${b.author}, ${b.coauthor}` : b.author}</div>
        <div style="display:flex; align-items:center; gap:8px; margin-top:4px; font-size:11px; color:var(--text-muted);">
          <span style="display:inline-flex; align-items:center; gap:3px;">${UI_ICONS.heart} ${b.likes || 0}</span>
          <span>• ${b.chapters_count || 1} гл.</span>
        </div>
      </div>
    </div>
  `;
}

function renderShelfSection(title, subtitle, booksList, isGrid = false, badgeFn = null) {
  if (!booksList.length) return '';
  return `
    <div class="home-shelf-block">
      <div class="home-shelf-head">
        <div>
          <h3>${title}</h3>
          ${subtitle ? `<span class="muted-text" style="font-size:12px;">${subtitle}</span>` : ''}
        </div>
        <span class="muted-text" style="font-size:12px;">${booksList.length} кн.</span>
      </div>
      <div class="home-shelf-row${isGrid ? ' is-grid' : ''}">
        ${booksList.map((b, idx) => renderBookCardHTML(b, badgeFn ? badgeFn(b, idx) : '')).join('')}
      </div>
    </div>
  `;
}

function renderHomeShowcase() {
  const pillsBox = document.getElementById('homeGenrePills');
  const sectionsBox = document.getElementById('homeBookSections');
  if (!pillsBox || !sectionsBox) return;

  const allBooks = appData.books || [];
  const query = (document.getElementById('globalSearchInput')?.value || '').trim().toLowerCase();

  const genreSet = new Set((appData.genres || []).map(g => g.name));
  allBooks.forEach(b => (b.genre || '').split(',').map(s => s.trim()).filter(Boolean).forEach(g => genreSet.add(g)));
  const genres = ['all', ...Array.from(genreSet)];

  pillsBox.innerHTML = genres.map(g => `
    <button type="button" class="home-genre-pill ${selectedHomeGenre === g ? 'active' : ''}" onclick="selectHomeGenre('${g}')">
      ${g === 'all' ? 'Все жанры' : g}
    </button>
  `).join('');

  if (query) {
    // 1. Массовый поиск авторов (по базе пользователей + по авторам книг)
    const authorNames = new Set();
    (appData.users || []).forEach(u => {
      if (u.username.toLowerCase().includes(query) || (u.bio && u.bio.toLowerCase().includes(query))) {
        authorNames.add(u.username);
      }
    });
    allBooks.forEach(b => {
      if (b.author.toLowerCase().includes(query)) authorNames.add(b.author);
    });

    const foundAuthors = Array.from(authorNames);
    const authorsHtml = foundAuthors.length ? `
      <div class="card" style="margin-bottom: 16px;">
        <h4 style="margin-bottom: 10px;">✍️ Найденные авторы и профили (${foundAuthors.length})</h4>
        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${foundAuthors.map(name => {
            const booksCnt = allBooks.filter(b => b.author === name).length;
            return `
              <div class="trending-item" style="display:inline-flex; align-items:center; gap:8px; border:1px solid var(--border-color);" onclick="openAuthorSite('${name}')">
                <strong>${name}</strong>
                <span class="muted-text" style="font-size:11.5px;">${booksCnt ? `• ${booksCnt} кн.` : '• Профиль'}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    // 2. Массовый поиск книг и циклов
    const searched = allBooks.filter(b =>
      b.title.toLowerCase().includes(query) ||
      b.author.toLowerCase().includes(query) ||
      b.genre.toLowerCase().includes(query) ||
      (b.series_name && b.series_name.toLowerCase().includes(query)) ||
      (b.description && b.description.toLowerCase().includes(query))
    );

    const booksHtml = searched.length
      ? renderShelfSection(`Найденные книги и циклы (${searched.length})`, '', searched, true, b => b.series_name ? `Цикл №${b.series_num || 1}` : '')
      : '';

    sectionsBox.innerHTML = (authorsHtml || booksHtml)
      ? (authorsHtml + booksHtml)
      : `<div class="card" style="margin-bottom:16px;"><p class="muted-text" style="margin:0;">По запросу «${query}» авторов и книг не найдено.</p></div>`;
    return;
  }

  if (selectedHomeGenre !== 'all') {
    const byGenre = allBooks.filter(b => (b.genre || '').toLowerCase().includes(selectedHomeGenre.toLowerCase()));
    sectionsBox.innerHTML = byGenre.length
      ? renderShelfSection(`Жанр: ${selectedHomeGenre}`, 'Все произведения выбранной категории', byGenre, true)
      : `<div class="card" style="margin-bottom:16px;"><p class="muted-text" style="margin:0;">В жанре «${selectedHomeGenre}» пока нет книг.</p></div>`;
    return;
  }

  const topBooks = [...allBooks].sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, 10);
  const newBooks = [...allBooks].sort((a, b) => b.id - a.id).slice(0, 10);
  const updatedBooks = [...allBooks].sort((a, b) => (b.last_chapter_id || b.id) - (a.last_chapter_id || a.id)).slice(0, 10);
  const bigBooks = [...allBooks].sort((a, b) => (b.chars_count || 0) - (a.chars_count || 0)).slice(0, 10);

  sectionsBox.innerHTML =
    renderShelfSection('Топ книг', 'Самые популярные среди читателей', topBooks, false, (b, i) => `#${i + 1}`) +
    renderShelfSection('Новинки', 'Свежие истории на платформе', newBooks, false, () => 'NEW') +
    renderShelfSection('Недавно обновлённые', 'Книги со свежими главами', updatedBooks, false) +
    renderShelfSection('Крупные романы', 'Для долгого погружения', bigBooks, false);
}
function isPostLikedByMe(postId) {
  const me = getCurrentUser().name;
  return (appData.user_likes || []).some(l => l.user_name === me && l.item_type === 'post' && Number(l.item_id) === Number(postId));
}

function isBookLikedByMe(bookId) {
  const me = getCurrentUser().name;
  return (appData.user_likes || []).some(l => l.user_name === me && l.item_type === 'book' && Number(l.item_id) === Number(bookId));
}


function renderFeed() {
  renderHomeShowcase();

  const query = document.getElementById('globalSearchInput').value.toLowerCase();
  const list = document.getElementById('feedList');
  list.innerHTML = '';
  const user = getCurrentUser();

  const filtered = appData.posts.filter(p => {
    const matchesSearch =
      p.content.toLowerCase().includes(query) ||
      p.user_name.toLowerCase().includes(query) ||
      (p.book_title && p.book_title.toLowerCase().includes(query));

    if (!matchesSearch) return false;
    if (activeFeedFilter === 'books') return Boolean(p.book_id);
    if (activeFeedFilter === 'groups') return Boolean(p.group_id);
    return true;
  });

  if (!filtered.length) {
    list.innerHTML = '<div class="card"><p class="muted-text" style="margin:0;">В этой вкладке пока нет записей.</p></div>';
    return;
  }

  filtered.forEach(post => {
    const authorProfile = (appData.users || []).find(u => u.username === post.user_name);
    const statusesRaw = authorProfile?.statuses || post.user_role || 'Читатель';
    const statusBadges = statusesRaw.split(',').map(s => formatStatusBadge(s.trim())).join('');
    const bioText = authorProfile?.bio ? `<div style="margin-top:6px; color:var(--text-muted);">${authorProfile.bio}</div>` : '';

    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `
      <div class="post-header">
        <div class="user-hover-wrap">
          <strong style="cursor: pointer; text-decoration: underline dotted;" onclick="openAuthorSite('${post.user_name}')">${post.user_name}</strong>
          ${statusBadges}
          <div class="user-hover-tooltip">
            <div style="font-size:11px; color:var(--text-dim); margin-bottom:4px;">Статус аккаунта:</div>
            <div style="display:flex; flex-wrap:wrap; gap:4px;">${statusBadges}</div>
            ${bioText}
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="muted-text">${post.created_at}</span>
          ${user.isAdmin ? `<button class="btn danger" style="display:inline-flex; align-items:center; gap:4px;" onclick="adminDeleteItem('post', ${post.id})">${UI_ICONS.trash}<span>Удалить</span></button>` : ''}
        </div>
      </div>
      ${post.group_name ? `
        <div style="margin-bottom: 6px;">
          <span class="role-tag" style="cursor: pointer;" onclick="openCommunityPage('group', ${post.group_id})">👥 ${post.group_name}</span>
        </div>
      ` : ''}
      <p>${post.content}</p>
      ${post.book_title ? `
        <div class="attached-book-pill" style="background: ${post.book_color}33; border: 1px solid ${post.book_color}"
             onclick="openBookPage(${post.book_id})">
          ${UI_ICONS.book}
          <span>${post.book_title} — Страница книги →</span>
        </div>
      ` : ''}
      <div class="post-actions">
        <button class="btn ${isPostLikedByMe(post.id) ? 'primary' : 'secondary'}" style="display:inline-flex; align-items:center; gap:6px;" onclick="likeItem('post', ${post.id})">
          ${UI_ICONS.heart}
          <span>${post.likes || 0}</span>
        </button>
        <button class="btn secondary" style="display:inline-flex; align-items:center; gap:6px;" onclick="togglePostComments(${post.id})">
          ${UI_ICONS.comment}
          <span>${post.comments_count || 0}</span>
        </button>
        ${post.book_id ? `
          <button class="btn secondary" style="display:inline-flex; align-items:center; gap:6px;" onclick="openBookChat(${post.book_id})">
            <span>В клуб книги</span>
          </button>
        ` : ''}
      </div>
      <div id="commentsBox-${post.id}" class="hidden" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-color);">
        <div id="commentsList-${post.id}" class="stack-form" style="gap: 8px; margin-bottom: 10px;"></div>
        <div style="display: flex; gap: 8px;">
          <input type="text" id="commentInput-${post.id}" placeholder="Написать комментарий...">
          <button type="button" class="btn primary" onclick="submitPostComment(${post.id})">Отправить</button>
        </div>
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
    opt.textContent = b.title;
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
          ${book.genre.split(',').map(g => g.trim()).filter(Boolean).map(g => `
            <span class="role-tag" style="cursor: pointer; text-decoration: underline dotted;" title="Перейти на страницу жанра и подписаться" onclick="openCommunityPage('genre', '${g}')">${g}</span>
          `).join('')}
          <span class="role-tag" style="display:inline-flex; align-items:center; gap:5px;">${UI_ICONS.book}<span>${book.chars_count.toLocaleString('ru-RU')} зн.</span></span>
          ${book.video_file ? `<span class="role-tag" style="display:inline-flex; align-items:center; gap:5px;">${UI_ICONS.volume}<span>Клик по видео = звук</span></span>` : ''}
        </div>

        <div class="tiktok-story">
          <div class="teaser-big-quote">${book.teaser}</div>
          <p class="tiktok-desc">${book.description}</p>
        </div>

         <div class="tiktok-bottom-info">
          <h3>${book.title}</h3>
          <div class="muted-text" style="margin-bottom: 10px;">Автор: <strong style="cursor: pointer; text-decoration: underline;" onclick="openAuthorSite('${book.author}')">${book.author}</strong></div>
          <button type="button" class="btn primary" style="display: inline-flex; align-items: center; gap: 6px;" onclick="openBookPage(${book.id})">
            ${UI_ICONS.book} <span>Открыть книгу</span>
          </button>
        </div>

      </div>

      <div class="tiktok-side-actions">
        <button class="tiktok-action-btn" onclick="likeItem('book', ${book.id})">
          <span class="action-circle">${UI_ICONS.heart}</span>
          <span>${book.likes}</span>
        </button>

        <button class="tiktok-action-btn" onclick="openBookChat(${book.id})">
          <span class="action-circle">${UI_ICONS.comment}</span>
          <span>Чат</span>
        </button>

        <button class="tiktok-action-btn" onclick="toggleSaveBook(${book.id})">
          <span class="action-circle">${isSaved ? UI_ICONS.bookmarkCheck : UI_ICONS.bookmark}</span>
          <span>${isSaved ? 'В полке' : 'Полка'}</span>
        </button>

        ${user.isAdmin ? `
          <button class="tiktok-action-btn" onclick="adminDeleteItem('book', ${book.id})">
            <span class="action-circle" style="border-color:#ef4444; color:#ef4444;">${UI_ICONS.trash}</span>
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
  if (!list) return;
  list.innerHTML = '';
  const saved = appData.books.filter(b => appData.savedBookIds.includes(b.id));
  if (!saved.length) {
    list.innerHTML = '<p class="muted-text" style="margin-top:10px">Пока пусто. Сохраняйте книги из раздела «Шортсы»!</p>';
    return;
  }
  saved.forEach(b => {
    const div = document.createElement('div');
    div.className = 'trending-item';
    div.style.cssText = 'margin-top:8px; display:flex; align-items:center; gap:8px;';
    div.innerHTML = `${UI_ICONS.book}<span>${b.title} — ${b.author} (Читать →)</span>`;
    div.onclick = () => openBookReader(b.id);
    list.appendChild(div);
  });
}

function renderRightWidgets() {
  const groupsBox = document.getElementById('trendingGroups');
  if (groupsBox) {
    groupsBox.innerHTML = '';
    const groups = appData.groups || [];
    if (groups.length === 0) {
      groupsBox.innerHTML = '<span class="muted-text" style="font-size: 12px;">Пока нет групп. Создайте первую!</span>';
    } else {
      groups.forEach(g => {
        const count = (appData.group_members || []).filter(m => m.group_id === g.id).length;
        const div = document.createElement('div');
        div.className = 'trending-item';
        div.innerHTML = `<strong>${g.name}</strong><span class="muted-text">${count} уч.</span>`;
        div.onclick = () => openCommunityPage('group', g.id);
        groupsBox.appendChild(div);
      });
    }
  }

  const clubs = document.getElementById('trendingClubs');

  if (clubs) {
    clubs.innerHTML = '';
    appData.books.forEach(b => {
      const div = document.createElement('div');
      div.className = 'trending-item';
      div.innerHTML = `<div style="display:flex; align-items:center; gap:6px;">${UI_ICONS.book}<strong>${b.title}</strong></div><span class="muted-text">${b.genre}</span>`;
      div.onclick = () => openBookChat(b.id);
      clubs.appendChild(div);
    });
  }

  const genresBox = document.getElementById('trendingGenres');
  if (genresBox) {
    genresBox.innerHTML = '';
    const myGuildNames = getUserGuilds();

    if (myGuildNames.length === 0) {
      genresBox.innerHTML = '<span class="muted-text" style="font-size: 12px;">Список пуст. Нажмите «+ Добавить жанр», чтобы выбрать сообщества.</span>';
    } else {
      myGuildNames.forEach(gName => {
        const div = document.createElement('div');
        div.className = 'trending-item';
        div.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px;';
        div.innerHTML = `
          <span style="display:flex; align-items:center; gap:8px; min-width:0;"><span style="flex-shrink:0;">${UI_ICONS.guild}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${gName}</span></span>
          <button type="button" class="close-banner" style="font-size:12px;" title="Выйти из сообщества" onclick="event.stopPropagation(); toggleUserGuild('${gName}')">✕</button>
        `;
        div.onclick = () => openCommunityPage('genre', gName);
        genresBox.appendChild(div);
      });
    }
  }
}

function getAllSiteGenres() {
  const studioGenres = typeof GENRE_TREE !== 'undefined' ? Object.keys(GENRE_TREE) : [];
  const dbGenres = (appData.genres || []).map(g => g.name);
  const combined = Array.from(new Set([...studioGenres, ...dbGenres]));

  return combined.map(name => {
    const dbObj = (appData.genres || []).find(g => g.name.toLowerCase() === name.toLowerCase());
    const subsCount = typeof GENRE_TREE !== 'undefined' && GENRE_TREE[name] ? GENRE_TREE[name].length : 0;
    return {
      id: dbObj ? String(dbObj.id) : name,
      name,
      description: dbObj?.description || (subsCount ? `Сообщество жанра • ${subsCount} направлений` : 'Жанровое сообщество читателей и авторов')
    };
  });
}

function getUserGuilds() {
  const accKey = appData.currentUser?.username || 'guest';
  return JSON.parse(localStorage.getItem(`verblume_guilds_${accKey}`) || '[]');
}

function toggleUserGuild(genreName) {
  const accKey = appData.currentUser?.username || 'guest';
  let list = getUserGuilds();
  list = list.includes(genreName) ? list.filter(x => x !== genreName) : [...list, genreName];
  localStorage.setItem(`verblume_guilds_${accKey}`, JSON.stringify(list));

  renderRightWidgets();
  renderAddGuildList();
  if (typeof renderChatList === 'function') renderChatList();
  if (currentCommunity?.type === 'genre') renderCommunityPage();
}

function openAddGuildModal() {
  document.getElementById('addGuildModal')?.classList.remove('hidden');
  renderAddGuildList();
}

function closeAddGuildModal() {
  document.getElementById('addGuildModal')?.classList.add('hidden');
}

function renderAddGuildList() {
  const box = document.getElementById('allGuildsCatalogList');
  if (!box) return;

  const query = (document.getElementById('guildSearchInput')?.value || '').trim().toLowerCase();
  const added = getUserGuilds();
  const allGenres = getAllSiteGenres().filter(g => !query || g.name.toLowerCase().includes(query));

  if (allGenres.length === 0) {
    box.innerHTML = '<div class="muted-text" style="padding: 10px;">Жанры не найдены.</div>';
    return;
  }

  box.innerHTML = allGenres.map(g => {
    const isAdded = added.includes(g.name);
    return `
      <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; gap:10px; cursor:default;">
        <div style="min-width:0; cursor:pointer;" onclick="closeAddGuildModal(); openCommunityPage('genre', '${g.name}');">
          <strong style="display:block; font-size:13.5px;">${g.name}</strong>
          <span class="muted-text" style="font-size:11.5px; display:block;">${g.description}</span>
        </div>
        <button type="button" class="btn ${isAdded ? 'secondary' : 'primary'}" style="padding: 5px 12px; font-size: 12px; white-space: nowrap;" onclick="toggleUserGuild('${g.name}')">
          ${isAdded ? '✓ В списке' : '+ Добавить'}
        </button>
      </div>
    `;
  }).join('');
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
           <button class="btn ${u.is_banned ? 'secondary' : 'danger'}" style="display:inline-flex; align-items:center; gap:5px;" onclick="adminGlobalBan('${u.username}')">
        ${u.is_banned ? 'Разбанить' : `${UI_ICONS.ban}<span>Бан на сайте</span>`}
      </button>
    `;
    box.appendChild(row);
  });
}

// === МИНИ-САЙТ / СТЕНА АВТОРА ===
let currentAuthorSiteName = null;
let previousViewBeforeAuthor = 'feed';

function openAuthorSite(authorName, skipHistory = false) {
  if (!authorName) return;
  const activeView = document.querySelector('.view.active');
  if (activeView && activeView.id !== 'view-author') {
    previousViewBeforeAuthor = activeView.id.replace('view-', '');
  }
  currentAuthorSiteName = authorName;
  switchView('author', skipHistory);
  renderAuthorSite(authorName);
}

function goBackFromAuthorSite() {
  switchView(previousViewBeforeAuthor || 'feed');
}

async function toggleAuthorSubscribe(authorName) {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  await fetch('/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscriber: user.name, author: authorName })
  });
  await loadAllData();
  renderAuthorSite(authorName);
}

function renderAuthorSite(authorName) {
  const user = getCurrentUser();
  const profile = (appData.users || []).find(u => u.username === authorName);
  const authorBooks = appData.books.filter(b => b.author === authorName || b.coauthor === authorName);

  const authorPosts = appData.posts.filter(p => p.user_name === authorName);

  const subsList = (appData.subscriptions || []).filter(s => s.author_name === authorName);
  const followingList = (appData.subscriptions || []).filter(s => s.subscriber_name === authorName);

  const avatarEl = document.getElementById('authorSiteAvatar');
  avatarEl.innerHTML = profile?.avatar_file
    ? `<img src="/static/avatars/${profile.avatar_file}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`
    : authorName.charAt(0).toUpperCase();

  document.getElementById('authorSiteName').textContent = authorName;

  const statusesRaw = profile?.statuses || (authorBooks.length ? '✍️ Автор' : '👤 Читатель');
  document.getElementById('authorSiteBadges').innerHTML =
    statusesRaw.split(',').map(s => formatStatusBadge(s.trim())).join('') +
    `<span class="role-tag" style="margin-left:4px;">Подписчиков: <strong>${subsList.length}</strong> • Подписок: <strong>${followingList.length}</strong></span>`;
  document.getElementById('authorSiteBio').textContent = profile?.bio || 'Автор делится своими книгами, заметками и новостями на стене.';

  const actionsEl = document.getElementById('authorSiteActions');
  if (user.name === authorName) {
    actionsEl.innerHTML = `<button type="button" class="btn primary" onclick="switchView('more'); switchStudioSection('blog');">✍️ Управлять блогом</button>`;
  } else {
    const isSub = subsList.some(s => s.subscriber_name === user.name);
    actionsEl.innerHTML = `
      <button type="button" class="btn ${isSub ? 'secondary' : 'primary'}" onclick="toggleAuthorSubscribe('${authorName}')">${isSub ? '✓ Вы подписаны' : '+ Подписаться'}</button>
      <button type="button" class="btn secondary" onclick="switchView('messenger'); selectChat({ type: 'dm', id: '${authorName}', title: '${authorName}', subtitle: 'Личные сообщения' });">✉️ Написать</button>
    `;
  }

  const booksCard = document.getElementById('authorSiteBooksCard');
  const booksList = document.getElementById('authorSiteBooks');
  if (authorBooks.length === 0) {
    booksCard.classList.add('hidden');
  } else {
    booksCard.classList.remove('hidden');
    booksList.innerHTML = authorBooks.map(b => `
      <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; gap:8px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:8px; cursor:pointer;" onclick="openBookReader(${b.id})">
          ${UI_ICONS.book}
          <div><strong>${b.title}</strong><div class="muted-text" style="font-size:12px;">${b.genre} • ${b.chars_count.toLocaleString('ru-RU')} зн.</div></div>
        </div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn primary" style="padding:4px 10px; font-size:12px;" onclick="openBookReader(${b.id})">Читать</button>
          <button type="button" class="btn secondary" style="padding:4px 10px; font-size:12px;" onclick="openBookChat(${b.id})">В клуб</button>
        </div>
      </div>
    `).join('');
  }

  const wallEl = document.getElementById('authorSiteWall');
  if (authorPosts.length === 0) {
    wallEl.innerHTML = `<div class="card"><p class="muted-text">На стене пока нет записей.</p></div>`;
    return;
  }

  wallEl.innerHTML = authorPosts.map(post => `
    <div class="card">
      <div class="post-header"><strong>${post.user_name}</strong><span class="muted-text">${post.created_at}</span></div>
      <p style="white-space: pre-line;">${post.content}</p>
      ${post.book_title ? `<div class="attached-book-pill" style="background: ${post.book_color}33; border: 1px solid ${post.book_color}" onclick="openBookChat(${post.book_id})">${UI_ICONS.book}<span>${post.book_title} — Перейти в клуб книги →</span></div>` : ''}
      <div class="post-actions">
        <button class="btn secondary" style="display:inline-flex; align-items:center; gap:6px;" onclick="likeItem('post', ${post.id}).then(() => renderAuthorSite('${authorName}'))">${UI_ICONS.heart}<span>${post.likes}</span></button>
        <button class="btn secondary" style="display:inline-flex; align-items:center; gap:6px;" onclick="togglePostComments(${post.id})">${UI_ICONS.comment}<span>Комментарии</span></button>
      </div>
      <div id="commentsBox-${post.id}" class="hidden" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-color);">
        <div id="commentsList-${post.id}" class="stack-form" style="gap: 8px; margin-bottom: 10px;"></div>
        <div style="display: flex; gap: 8px;">
          <input type="text" id="commentInput-${post.id}" placeholder="Написать комментарий на стене...">
          <button type="button" class="btn primary" onclick="submitPostComment(${post.id})">Отправить</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function togglePostComments(postId) {
  const box = document.getElementById(`commentsBox-${postId}`);
  if (!box) return;
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) await loadPostComments(postId);
}

const COMMENT_EMOJIS = ['❤️', '🔥', '😂', '😱', '👏', '📚', '🤯', '💔'];

function spawnFlyingEmoji(emoji, event = null) {
  const el = document.createElement('div');
  el.className = 'flying-emoji';
  el.textContent = emoji;

  const x = event?.clientX || (window.innerWidth / 2);
  const y = event?.clientY || (window.innerHeight - 100);
  el.style.left = `${x - 14}px`;
  el.style.top = `${y - 14}px`;
  el.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 60)}px`);
  el.style.setProperty('--drift-x2', `${Math.round((Math.random() - 0.5) * 110)}px`);

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

function renderCommentReactionsHTML(commentType, commentId, reactions = []) {
  const me = getCurrentUser().name;
  const pillsHtml = (reactions || []).map(r => {
    const isMine = (r.users || []).includes(me);
    return `
      <button type="button" class="reaction-pill ${isMine ? 'active' : ''}"
              title="${(r.users || []).join(', ')}"
              onclick="toggleCommentReaction('${commentType}', ${commentId}, '${r.emoji}', event)">
        <span>${r.emoji}</span>
        <span>${r.count}</span>
      </button>
    `;
  }).join('');

  return `
    <div id="reactWrap-${commentType}-${commentId}">
      <div class="reaction-pills-row">
        ${pillsHtml}
        <button type="button" class="reaction-add-btn" onclick="toggleReactionPicker('${commentType}', ${commentId})">+ 😊 Смайлик</button>
      </div>
      <div id="reactPicker-${commentType}-${commentId}" class="reaction-quick-bar hidden">
        ${COMMENT_EMOJIS.map(em => `
          <button type="button" class="reaction-emoji-choice" onclick="toggleCommentReaction('${commentType}', ${commentId}, '${em}', event)">${em}</button>
        `).join('')}
      </div>
    </div>
  `;
}

function toggleReactionPicker(commentType, commentId) {
  document.getElementById(`reactPicker-${commentType}-${commentId}`)?.classList.toggle('hidden');
}

async function toggleCommentReaction(commentType, commentId, emoji, event) {
  spawnFlyingEmoji(emoji, event);
  if (!requireAuth()) return;

  const user = getCurrentUser();
  const res = await fetch(`/api/comments/${commentType}/${commentId}/react`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_name: user.name, emoji })
  });

  if (res.ok) {
    const data = await res.json();
    const wrap = document.getElementById(`reactWrap-${commentType}-${commentId}`);
    if (wrap) {
      const wasOpen = !document.getElementById(`reactPicker-${commentType}-${commentId}`)?.classList.contains('hidden');
      wrap.outerHTML = renderCommentReactionsHTML(commentType, commentId, data.reactions || []);
      if (wasOpen) {
        document.getElementById(`reactPicker-${commentType}-${commentId}`)?.classList.remove('hidden');
      }
    }
  }
}

async function loadPostComments(postId) {
  const listEl = document.getElementById(`commentsList-${postId}`);
  if (!listEl) return;
  const res = await fetch(`/api/posts/${postId}/comments`);
  const data = await res.json();
  listEl.innerHTML = (!data.comments || data.comments.length === 0)
    ? `<div class="muted-text" style="font-size: 12px;">Комментариев пока нет. Будьте первым!</div>`
    : data.comments.map(c => `
        <div style="background: var(--bg-hover); padding: 8px 12px; border-radius: 10px; font-size: 13px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
            <strong>${c.user_name}</strong>
            <span class="muted-text" style="font-size:11px;">${c.created_at}</span>
          </div>
          <div>${c.text}</div>
          ${renderCommentReactionsHTML('post', c.id, c.reactions || [])}
        </div>
      `).join('');
}

async function submitPostComment(postId) {
  if (!requireAuth()) return;
  const input = document.getElementById(`commentInput-${postId}`);
  const text = input.value.trim();
  if (!text) return;
  const user = getCurrentUser();
  const res = await fetch(`/api/posts/${postId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_name: user.name, text })
  });
  if (res.ok) {
    input.value = '';
    await loadAllData();
    const box = document.getElementById(`commentsBox-${postId}`);
    if (box) {
      box.classList.remove('hidden');
      await loadPostComments(postId);
    }
  }
}

// === СООБЩЕСТВА ПОЛЬЗОВАТЕЛЕЙ И СТРАНИЦЫ ЖАНРОВ ===
let currentCommunity = null; // { type: 'group' | 'genre', id: number | string }

function openCreateGroupModal() {
  if (!requireAuth()) return;
  document.getElementById('createGroupModal')?.classList.remove('hidden');
}

function closeCreateGroupModal() {
  document.getElementById('createGroupModal')?.classList.add('hidden');
}

function openCommunityPage(type, idOrName, skipHistory = false) {
  currentCommunity = { type, id: idOrName };
  switchView('community', skipHistory);
  renderCommunityPage();
}

async function toggleCommunitySubscribe() {
  if (!requireAuth() || !currentCommunity) return;
  const user = getCurrentUser();

  if (currentCommunity.type === 'group') {
    await fetch(`/api/groups/${currentCommunity.id}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_name: user.name })
    });
    await loadAllData();
    renderCommunityPage();
  } else {
    toggleUserGuild(String(currentCommunity.id));
  }
}

function renderCommunityPage() {
  if (!currentCommunity) return;
  const user = getCurrentUser();
  const avatarEl = document.getElementById('communityAvatar');
  const titleEl = document.getElementById('communityTitle');
  const badgeEl = document.getElementById('communityTypeBadge');
  const descEl = document.getElementById('communityDesc');
  const statsEl = document.getElementById('communityStats');
  const actionsEl = document.getElementById('communityActions');
  const postForm = document.getElementById('communityPostForm');
  const booksSection = document.getElementById('communityBooksSection');
  const booksList = document.getElementById('communityBooksList');
  const wallEl = document.getElementById('communityWall');

  if (currentCommunity.type === 'group') {
    const group = (appData.groups || []).find(g => g.id === Number(currentCommunity.id));
    if (!group) return;

    const members = (appData.group_members || []).filter(m => m.group_id === group.id);
    const isMember = members.some(m => m.user_name === user.name);

    avatarEl.textContent = group.name.charAt(0).toUpperCase();
    avatarEl.style.background = group.color || 'var(--accent)';
    titleEl.textContent = group.name;
    badgeEl.textContent = 'Сообщество';
    descEl.textContent = group.description || 'Открытое книжное сообщество читателей и авторов.';
    statsEl.textContent = `Участников: ${members.length} • Создатель: ${group.creator}`;

    actionsEl.innerHTML = `
      <button type="button" class="btn ${isMember ? 'secondary' : 'primary'}" onclick="toggleCommunitySubscribe()">
        ${isMember ? '✓ Вы подписаны' : '+ Подписаться'}
      </button>
    `;

    postForm.classList.toggle('hidden', !isMember);
    booksSection.classList.add('hidden');

    const groupPosts = appData.posts.filter(p => Number(p.group_id) === group.id);
    wallEl.innerHTML = groupPosts.length === 0
      ? `<div class="card"><p class="muted-text">На стене сообщества пока нет записей. Будьте первым!</p></div>`
      : groupPosts.map(post => `
          <div class="card">
            <div class="post-header">
              <strong style="cursor:pointer;" onclick="openAuthorSite('${post.user_name}')">${post.user_name}</strong>
              <span class="muted-text">${post.created_at}</span>
            </div>
            <p style="white-space: pre-line;">${post.content}</p>
            <div class="post-actions">
              <button class="btn secondary" style="display:inline-flex; align-items:center; gap:6px;" onclick="likeItem('post', ${post.id}).then(renderCommunityPage)">
                ${UI_ICONS.heart}<span>${post.likes}</span>
              </button>
            </div>
          </div>
        `).join('');
  } else {
    // Страница жанрового сообщества
    const genreName = String(currentCommunity.id);
    const genreObj = getAllSiteGenres().find(g => g.name.toLowerCase() === genreName.toLowerCase());
    const isSub = getUserGuilds().includes(genreName);

    const genreBooks = appData.books.filter(b => b.genre.toLowerCase().includes(genreName.toLowerCase()));
    const genreBookIds = new Set(genreBooks.map(b => b.id));
    const genrePosts = appData.posts.filter(p => (p.book_id && genreBookIds.has(Number(p.book_id))) || p.content.toLowerCase().includes(genreName.toLowerCase()));

    avatarEl.textContent = genreName.charAt(0).toUpperCase();
    avatarEl.style.background = 'var(--accent)';
    titleEl.textContent = genreName;
    badgeEl.textContent = 'Жанровое сообщество';
    descEl.textContent = genreObj?.description || `Подборка книг, обсуждений и отзывов в жанре «${genreName}».`;
    statsEl.textContent = `Книг в жанре: ${genreBooks.length}`;

    const chatId = genreObj ? genreObj.id : genreName;
    actionsEl.innerHTML = `
      <button type="button" class="btn ${isSub ? 'secondary' : 'primary'}" onclick="toggleCommunitySubscribe()">
        ${isSub ? '✓ Вы в сообществе' : '+ Вступить в сообщество'}
      </button>
      <button type="button" class="btn secondary" onclick="switchView('messenger'); selectChat({ type: 'genre', id: '${chatId}', title: 'Сообщество: ${genreName}', subtitle: 'Чат любителей жанра', avatarLetter: '${genreName.charAt(0).toUpperCase()}', avatarColor: '#2f6f4e' });">
        Чат сообщества
      </button>
    `;

    postForm.classList.add('hidden');

    if (genreBooks.length > 0) {
      booksSection.classList.remove('hidden');
      booksList.innerHTML = genreBooks.map(b => `
        <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; margin-top:8px;" onclick="openBookChat(${b.id})">
          <div style="display:flex; align-items:center; gap:8px;">
            ${UI_ICONS.book}
            <div><strong>${b.title}</strong><div class="muted-text" style="font-size:12px;">Автор: ${b.author} • ${b.chars_count.toLocaleString('ru-RU')} зн.</div></div>
          </div>
          <span class="muted-text">Открыть клуб →</span>
        </div>
      `).join('');
    } else {
      booksSection.classList.add('hidden');
    }

    wallEl.innerHTML = genrePosts.length === 0
      ? `<div class="card"><p class="muted-text">Постов по этому жанру пока нет.</p></div>`
      : genrePosts.map(post => `
          <div class="card">
            <div class="post-header">
              <strong style="cursor:pointer;" onclick="openAuthorSite('${post.user_name}')">${post.user_name}</strong>
              <span class="muted-text">${post.created_at}</span>
            </div>
            <p style="white-space: pre-line;">${post.content}</p>
            <div class="post-actions">
              <button class="btn secondary" style="display:inline-flex; align-items:center; gap:6px;" onclick="likeItem('post', ${post.id}).then(renderCommunityPage)">
                ${UI_ICONS.heart}<span>${post.likes}</span>
              </button>
            </div>
          </div>
        `).join('');
  }
}

// === УПРАВЛЕНИЕ БЛОГОМ В СТУДИИ АВТОРА ===
function switchStudioSection(section) {
  const isBooks = section === 'books';
  document.getElementById('studioTabBooks')?.classList.toggle('active', isBooks);
  document.getElementById('studioTabBlog')?.classList.toggle('active', !isBooks);
  document.getElementById('studioBooksSection')?.classList.toggle('hidden', !isBooks);
  document.getElementById('studioBlogSection')?.classList.toggle('hidden', isBooks);

  if (!isBooks) {
    renderStudioBlog();
  }
}

function renderStudioBlog() {
  const user = getCurrentUser();
  if (!user) return;

  // Заполняем список книг для привязки
  const bookSel = document.getElementById('studioBlogBookSelect');
  if (bookSel) {
    bookSel.innerHTML = '<option value="">Без привязки к книге</option>' +
      appData.books.map(b => `<option value="${b.id}">${b.title}</option>`).join('');
  }

  // Фильтруем только записи текущего автора
  const myPosts = appData.posts.filter(p => p.user_name === user.name);
  const totalLikes = myPosts.reduce((sum, p) => sum + (p.likes || 0), 0);

  const statsEl = document.getElementById('studioBlogStats');
  if (statsEl) {
    statsEl.textContent = `Записей: ${myPosts.length} • Лайков: ${totalLikes}`;
  }

  const listEl = document.getElementById('studioMyPostsList');
  if (!listEl) return;

  if (myPosts.length === 0) {
    listEl.innerHTML = `<p class="muted-text">Вы ещё не опубликовали ни одной записи на своей стене.</p>`;
    return;
  }

  listEl.innerHTML = myPosts.map(post => `
    <div class="card" style="background: var(--bg-hover);">
      <div class="post-header">
        <span class="muted-text">${post.created_at}</span>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn secondary" style="padding: 4px 10px; font-size: 12px;" onclick="editBlogPost(${post.id})">✏️ Править</button>
          <button type="button" class="btn danger" style="padding: 4px 10px; font-size: 12px;" onclick="deleteBlogPost(${post.id})">🗑️ Удалить</button>
        </div>
      </div>
      <p style="white-space: pre-line; margin: 8px 0;">${post.content}</p>
      <div class="post-actions">
        <span class="muted-text" style="display:inline-flex; align-items:center; gap:5px;">
          ${UI_ICONS.heart} ${post.likes} лайков
        </span>
        <button type="button" class="btn secondary" style="padding: 4px 10px; font-size: 12px;" onclick="toggleStudioComments(${post.id})">
          💬 Отследить комментарии
        </button>
      </div>
      <div id="studioComments-${post.id}" class="hidden" style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border-color);"></div>
    </div>
  `).join('');
}

async function toggleStudioComments(postId) {
  const box = document.getElementById(`studioComments-${postId}`);
  if (!box) return;
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) {
    const res = await fetch(`/api/posts/${postId}/comments`);
    const data = await res.json();
    if (!data.comments || data.comments.length === 0) {
      box.innerHTML = `<span class="muted-text" style="font-size:12px;">Комментариев пока нет.</span>`;
    } else {
      box.innerHTML = data.comments.map(c => `
        <div style="font-size:12px; margin-bottom:6px;">
          <strong>${c.user_name}</strong> <span class="muted-text">(${c.created_at})</span>: ${c.text}
        </div>
      `).join('');
    }
  }
}

function editBlogPost(postId) {
  const post = appData.posts.find(p => p.id === postId);
  if (!post) return;
  document.getElementById('editingPostId').value = post.id;
  document.getElementById('studioBlogText').value = post.content;
  document.getElementById('studioBlogBookSelect').value = post.book_id || '';
  document.getElementById('blogEditorTitle').textContent = '✏️ Редактирование записи';
  document.getElementById('studioBlogSubmitBtn').textContent = '💾 Сохранить изменения';
  document.getElementById('studioBlogCancelEditBtn').classList.remove('hidden');
}

function cancelEditBlogPost() {
  document.getElementById('editingPostId').value = '';
  document.getElementById('studioBlogForm').reset();
  document.getElementById('blogEditorTitle').textContent = '📝 Новая запись в блог';
  document.getElementById('studioBlogSubmitBtn').textContent = '🚀 Опубликовать на стене';
  document.getElementById('studioBlogCancelEditBtn').classList.add('hidden');
}

async function deleteBlogPost(postId) {
  if (!confirm('Удалить эту запись со стены и из общей ленты?')) return;
  const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
  if (res.ok) {
    await loadAllData();
    renderStudioBlog();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('studioBlogForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const editingId = document.getElementById('editingPostId').value;
    const content = document.getElementById('studioBlogText').value.trim();
    const bookId = document.getElementById('studioBlogBookSelect').value;

    if (!content) return;

    if (editingId) {
      const res = await fetch(`/api/posts/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content })
      });
      if (res.ok) {
        cancelEditBlogPost();
        await loadAllData();
        renderStudioBlog();
      }
    } else {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_name: user.name,
          user_role: user.isAdmin ? 'Администратор' : (user.isAuthor ? 'Автор' : 'Читатель'),
          book_id: bookId,
          content
        })
      });
      if (res.ok) {
        cancelEditBlogPost();
        await loadAllData();
        renderStudioBlog();
      }
    }
  });
});

// === ЧИТАЛКА ГЛАВ КНИГ ===
let readerState = {
  book: null,
  chapters: [],
  currentIndex: 0,
  fontSize: Number(localStorage.getItem('verblume_reader_size') || 17),
  prevView: 'shorts'
};

function ensureReaderView() {
  if (document.getElementById('view-reader')) return;
  const main = document.querySelector('.main-area');
  if (!main) return;
  const sec = document.createElement('section');
  sec.id = 'view-reader';
  sec.className = 'view';
  sec.innerHTML = `
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <button type="button" class="btn secondary" onclick="closeBookReader()">← Назад</button>
        <div>
          <h3 id="readerBookTitle" style="margin:0;"></h3>
          <span id="readerBookAuthor" class="muted-text" style="font-size:12.5px;cursor:pointer;text-decoration:underline dotted;"></span>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <select id="readerChapterSelect" onchange="renderReaderChapter(Number(this.value))" style="width:auto;min-width:170px;"></select>
        <div style="display:inline-flex;align-items:center;gap:4px;background:var(--bg-hover);padding:3px 6px;border-radius:10px;border:1px solid var(--border-color);">
          <button type="button" class="tool-btn" onclick="changeReaderFontSize(-1)">A−</button>
          <span id="readerFontSizeLabel" style="font-size:12px;min-width:32px;text-align:center;">17px</span>
          <button type="button" class="tool-btn" onclick="changeReaderFontSize(1)">A+</button>
        </div>
        <button type="button" class="btn primary" id="readerDiscussBtn">Обсудить в клубе</button>
      </div>
    </div>
    <article class="card" style="max-width:780px;margin:0 auto 16px;padding:28px 32px;">
      <h2 id="readerChapterHeading" style="margin-bottom:18px;padding-bottom:12px;border-bottom:1px solid var(--border-color);"></h2>
      <div id="readerContent" style="font-size:17px;line-height:1.85;word-wrap:break-word;"></div>
    </article>
    <div style="max-width:780px;margin:0 auto;display:flex;justify-content:space-between;gap:10px;">
      <button type="button" class="btn secondary" id="readerPrevBtn" onclick="stepReaderChapter(-1)">← Предыдущая глава</button>
      <button type="button" class="btn primary" id="readerNextBtn" onclick="stepReaderChapter(1)">Следующая глава →</button>
    </div>
  `;
  main.appendChild(sec);
}

async function openBookReader(bookId, chapterIndex = 0) {
  ensureReaderView();

  const activeView = document.querySelector('.view.active');
  if (activeView && activeView.id !== 'view-reader') {
    readerState.prevView = activeView.id.replace('view-', '');
  }

  let book = (appData.books || []).find(b => Number(b.id) === Number(bookId));
  let chapters = [];

  try {
    const res = await fetch(`/api/books/${bookId}/chapters`);
    if (res.ok) {
      const data = await res.json();
      if (data.book) book = data.book;
      if (data.chapters) chapters = data.chapters;
    }
  } catch (e) {}

  if (!book) {
    alert('Книга не найдена');
    return;
  }

  if (!chapters.length) {
    chapters = [{
      id: 0,
      chapter_num: 1,
      title: 'Ознакомительный фрагмент',
      content_html: `<p><strong>Аннотация:</strong> ${book.description || ''}</p><hr style="margin:16px 0;border:none;border-top:1px solid var(--border-color);"><p>${book.teaser || ''}</p>`
    }];
  }

  readerState.book = book;
  readerState.chapters = chapters;
  readerState.currentIndex = Math.max(0, Math.min(chapterIndex, chapters.length - 1));

  document.getElementById('readerBookTitle').textContent = book.title;
  const authorEl = document.getElementById('readerBookAuthor');
  authorEl.textContent = `Автор: ${book.author}`;
  authorEl.onclick = () => openAuthorSite(book.author);

  document.getElementById('readerDiscussBtn').onclick = () => openBookChat(book.id);

  const select = document.getElementById('readerChapterSelect');
  select.innerHTML = chapters.map((ch, idx) =>
    `<option value="${idx}">${ch.title}</option>`
  ).join('');

  applyReaderFontSize();
  switchView('reader');
  renderReaderChapter(readerState.currentIndex);
}

function renderReaderChapter(index) {
  if (!readerState.chapters.length) return;
  readerState.currentIndex = index;

  const ch = readerState.chapters[index];
  document.getElementById('readerChapterSelect').value = String(index);
  document.getElementById('readerChapterHeading').textContent = ch.title;
  document.getElementById('readerContent').innerHTML = ch.content_html;

  document.getElementById('readerPrevBtn').disabled = index <= 0;
  document.getElementById('readerNextBtn').disabled = index >= readerState.chapters.length - 1;

  document.getElementById('mascotWidget')?.classList.add('is-peeking');
  if (typeof rewardBloomForReading === 'function') rewardBloomForReading();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function stepReaderChapter(delta) {
  const next = readerState.currentIndex + delta;
  if (next >= 0 && next < readerState.chapters.length) {
    renderReaderChapter(next);
  }
}

function changeReaderFontSize(delta) {
  readerState.fontSize = Math.max(14, Math.min(24, readerState.fontSize + delta));
  localStorage.setItem('verblume_reader_size', String(readerState.fontSize));
  applyReaderFontSize();
}

function applyReaderFontSize() {
  const content = document.getElementById('readerContent');
  const label = document.getElementById('readerFontSizeLabel');
  if (content) content.style.fontSize = `${readerState.fontSize}px`;
  if (label) label.textContent = `${readerState.fontSize}px`;
}

function closeBookReader() {
  document.getElementById('mascotWidget')?.classList.remove('is-peeking');
  if (readerState.book) {
    openBookPage(readerState.book.id);
  } else {
    switchView(readerState.prevView || 'feed');
  }
}

// === СТРАНИЦА КНИГИ (ОБЛОЖКА, ЖАНРЫ, МЕССЕНДЖЕР, ССЫЛКА И ГЛАВЫ) ===
let prevViewBeforeBookPage = 'feed';

function ensureBookPageView() {
  if (document.getElementById('view-book-page')) return;
  const main = document.querySelector('.main-area');
  if (!main) return;
  const sec = document.createElement('section');
  sec.id = 'view-book-page';
  sec.className = 'view';
  main.appendChild(sec);
}

async function openBookPage(bookId) {
  ensureBookPageView();

  const activeView = document.querySelector('.view.active');
  if (activeView && activeView.id !== 'view-book-page' && activeView.id !== 'view-reader') {
    prevViewBeforeBookPage = activeView.id.replace('view-', '');
  }

  let book = (appData.books || []).find(b => Number(b.id) === Number(bookId));
  let chapters = [];

  try {
    const res = await fetch(`/api/book_page/${bookId}`);
    if (res.ok) {
      const data = await res.json();
      if (data.book) book = data.book;
      if (data.chapters) chapters = data.chapters;
    }
  } catch (e) {}

  if (!book) {
    alert('Книга не найдена');
    return;
  }

  if (!chapters.length) {
    chapters = [{
      id: 0,
      chapter_num: 1,
      title: 'Глава 1 (Ознакомительный фрагмент)',
      content_html: `<p>${book.teaser || book.description || ''}</p>`,
      chars_count: book.chars_count || 0
    }];
  }

  // Сохраняем данные для читалки
  readerState.book = book;
  readerState.chapters = chapters;

  const bookUrl = `${window.location.origin}/?book=${book.id}`;
  const isSaved = (appData.savedBookIds || []).includes(book.id);

  const genresHtml = (book.genre || '').split(',').map(g => g.trim()).filter(Boolean).map(g =>
    `<span class="role-tag" style="cursor:pointer;" onclick="openCommunityPage('genre', '${g}')">${g}</span>`
  ).join('');

  const sec = document.getElementById('view-book-page');
  sec.innerHTML = `
    <div style="margin-bottom: 12px;">
      <button type="button" class="btn secondary" onclick="switchView('${prevViewBeforeBookPage}')">← Назад</button>
    </div>

    <!-- Шапка книги с обложкой -->
    <div class="card" style="display: flex; gap: 22px; flex-wrap: wrap; align-items: flex-start;">
      <!-- Обложка книги -->
      <div style="width: 170px; height: 240px; border-radius: 14px; background: linear-gradient(155deg, ${book.color || '#e67700'} 0%, #0f172a 90%); border: 1px solid var(--border-color); flex-shrink: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 16px; color: #fff; box-shadow: 0 10px 24px rgba(0,0,0,0.35); position: relative; overflow: hidden;">
        ${book.cover_file ? `<img src="/static/covers/${book.cover_file}" alt="${book.title}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;">` : ''}
        ${!book.cover_file && book.video_file ? `<video src="/static/videos/${book.video_file}" autoplay loop muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.55;"></video>` : ''}
        ${!book.cover_file ? `
          <div style="position:relative; z-index:1; font-size: 11px; opacity: 0.85; text-transform: uppercase; letter-spacing: 0.5px;">Verblume</div>
          <div style="position:relative; z-index:1;">
            <div style="font-weight: 700; font-size: 16px; line-height: 1.25; margin-bottom: 6px;">${book.title}</div>
            <div style="font-size: 12px; opacity: 0.9;">${book.author}</div>
          </div>
        ` : ''}
      </div>

      <!-- Информация о книге и кнопки -->
      <div style="flex: 1; min-width: 240px;">
        ${book.series_name ? `<div style="margin-bottom:6px;"><span class="status-mini-badge">📚 Цикл: ${book.series_name} • Книга №${book.series_num || 1}</span></div>` : ''}
        <h2 style="margin-bottom: 6px;">${book.title}</h2>
        <div style="margin-bottom: 10px; font-size: 14px;">
          ${book.coauthor ? 'Авторы' : 'Автор'}:
          <strong style="cursor: pointer; text-decoration: underline dotted;" onclick="openAuthorSite('${book.author}')">${book.author}</strong>
          ${book.coauthor ? ` и <strong style="cursor: pointer; text-decoration: underline dotted;" onclick="openAuthorSite('${book.coauthor}')">${book.coauthor}</strong>` : ''}
          <span class="muted-text" style="margin-left: 10px;">• ${(book.chars_count || 0).toLocaleString('ru-RU')} зн.</span>
        </div>

        <!-- Жанры -->
        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px;">
          ${genresHtml}
        </div>

        <!-- Аннотация -->
        <p style="margin-bottom: 14px; line-height: 1.6;">${book.description || ''}</p>

        <!-- Ссылка на книгу -->
        <div style="display: flex; align-items: center; gap: 8px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px; padding: 6px 10px; margin-bottom: 14px; max-width: 460px;">
          <input type="text" readonly value="${bookUrl}" style="border: none; background: transparent; padding: 0; font-size: 12px; color: var(--text-muted);">
          <button type="button" class="btn secondary" style="padding: 4px 10px; font-size: 12px; white-space: nowrap;" onclick="navigator.clipboard.writeText('${bookUrl}'); alert('Ссылка на книгу скопирована!');">
            Копировать ссылку
          </button>
        </div>

        <!-- Главные действия: Читать, Мессенджер, В полку -->
        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          <button type="button" class="btn primary" style="display: inline-flex; align-items: center; gap: 6px;" onclick="startReadingChapter(0)">
            ${UI_ICONS.book} <span>Читать с 1-й главы</span>
          </button>
          <button type="button" class="btn secondary" style="display: inline-flex; align-items: center; gap: 6px;" onclick="openBookChat(${book.id})">
            ${UI_ICONS.comment} <span>Обсудить в мессенджере</span>
          </button>
          <button type="button" class="btn secondary" style="display: inline-flex; align-items: center; gap: 6px;" onclick="toggleSaveBook(${book.id}); openBookPage(${book.id});">
            ${isSaved ? UI_ICONS.bookmarkCheck : UI_ICONS.bookmark} <span>${isSaved ? 'В книжной полке' : 'На полку'}</span>
          </button>
        </div>
      </div>
    </div>

    ${(() => {
      const hasSeries = Number(book.series_id) > 0 || Boolean(book.series_name);
      if (!hasSeries) return '';
      const seriesBooks = (appData.books || [])
        .filter(x => Number(book.series_id) > 0
          ? Number(x.series_id) === Number(book.series_id)
          : (x.series_name && x.series_name.toLowerCase() === book.series_name.toLowerCase()))
        .sort((a, b) => (a.series_num || 1) - (b.series_num || 1));
      if (seriesBooks.length <= 1) return '';
      return `
        <div class="card">
          <h3 style="margin-bottom: 10px;">📚 Все книги цикла «${book.series_name}» (${seriesBooks.length})</h3>
          <div class="trending-list" style="margin-top: 0;">
            ${seriesBooks.map(sb => `
              <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; ${sb.id === book.id ? 'border:1px solid var(--accent);' : ''}" onclick="openBookPage(${sb.id})">
                <span><strong>№${sb.series_num || 1}. ${sb.title}</strong> ${sb.id === book.id ? '<span class="muted-text">(вы здесь)</span>' : ''}</span>
                <span class="muted-text">${((sb.chars_count || 0) / 1000).toFixed(0)} тыс. зн. →</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    })()}

    <!-- Оглавление (список глав для чтения со счётчиком символов) -->
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        <h3 style="margin: 0;">Оглавление (${chapters.length})</h3>
        <span class="muted-text" style="font-size: 12.5px;">Всего выложено: <strong>${(book.chars_count || 0).toLocaleString('ru-RU')} зн.</strong></span>
      </div>
      <div class="trending-list" style="margin-top: 0;">
        ${chapters.map((ch, idx) => `
          <div class="trending-item" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; gap: 8px;" onclick="startReadingChapter(${idx})">
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <span class="role-tag">Глава ${ch.chapter_num || idx + 1}</span>
              <strong>${ch.title}</strong>
              <span class="muted-text" style="font-size: 12px;">• ${(ch.chars_count || 0).toLocaleString('ru-RU')} зн.</span>
            </div>
            <span class="btn primary" style="padding: 4px 12px; font-size: 12px; white-space: nowrap;">Читать →</span>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Комментарии и отзывы читателей к книге -->
    <div class="card">
      <h3 style="margin-bottom: 12px;">💬 Отзывы и комментарии (<span id="bookCommentsCount">0</span>)</h3>
      <form id="bookCommentForm" style="display: flex; gap: 8px; margin-bottom: 14px;" onsubmit="submitBookComment(event, ${book.id})">
        <input type="text" id="bookCommentInput" placeholder="Поделитесь впечатлением о книге..." required>
        <button type="submit" class="btn primary" style="white-space: nowrap;">Отправить</button>
      </form>
      <div id="bookCommentsList" class="stack-form" style="gap: 8px; margin-top: 0;"></div>
    </div>
  `;

  switchView('book-page');
  loadBookComments(book.id);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadBookComments(bookId) {
  const listEl = document.getElementById('bookCommentsList');
  const countEl = document.getElementById('bookCommentsCount');
  if (!listEl) return;

  try {
    const res = await fetch(`/api/books/${bookId}/comments`);
    const data = await res.json();
    const comments = data.comments || [];
    if (countEl) countEl.textContent = comments.length;

    if (!comments.length) {
      listEl.innerHTML = '<div class="muted-text" style="font-size: 13px;">Отзывов пока нет. Оставьте первый комментарий!</div>';
      return;
    }

    listEl.innerHTML = comments.map(c => `
      <div style="background: var(--bg-main); border: 1px solid var(--border-color); padding: 10px 14px; border-radius: 10px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
          <strong style="cursor: pointer; text-decoration: underline dotted;" onclick="openAuthorSite('${c.user_name}')">${c.user_name}</strong>
          <span class="muted-text" style="font-size: 11.5px;">${c.created_at}</span>
        </div>
        <div style="font-size: 13.5px; line-height: 1.5; white-space: pre-line;">${c.text}</div>
        ${renderCommentReactionsHTML('book', c.id, c.reactions || [])}
      </div>
    `).join('');
  } catch {
    listEl.innerHTML = '<div class="muted-text">Не удалось загрузить комментарии.</div>';
  }
}

async function submitBookComment(event, bookId) {
  event.preventDefault();
  if (!requireAuth()) return;

  const input = document.getElementById('bookCommentInput');
  const text = input?.value.trim();
  if (!text) return;

  const user = getCurrentUser();
  const res = await fetch(`/api/books/${bookId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_name: user.name, text })
  });

  if (res.ok) {
    input.value = '';
    await loadBookComments(bookId);
  }
}

function startReadingChapter(chapterIndex) {
  ensureReaderView();
  const book = readerState.book;
  const chapters = readerState.chapters;
  if (!book || !chapters.length) return;

  document.getElementById('readerBookTitle').textContent = book.title;
  const authorEl = document.getElementById('readerBookAuthor');
  authorEl.textContent = `Автор: ${book.author}`;
  authorEl.onclick = () => openAuthorSite(book.author);
  document.getElementById('readerDiscussBtn').onclick = () => openBookChat(book.id);

  const select = document.getElementById('readerChapterSelect');
  select.innerHTML = chapters.map((ch, idx) => `<option value="${idx}">${ch.title}</option>`).join('');

  applyReaderFontSize();
  switchView('reader');
  renderReaderChapter(chapterIndex);
}

// Открытие книги по прямой ссылке /?book=ID
window.addEventListener('load', () => {
  const bookIdParam = new URLSearchParams(window.location.search).get('book');
  if (bookIdParam) {
    setTimeout(() => openBookPage(Number(bookIdParam)), 500);
  }
});
