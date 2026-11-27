let appData = {
  books: [],
  channels: [],
  genres: [],
  posts: [],
  bans: [],
  users: [],
  subscriptions: [],
  currentUser: JSON.parse(localStorage.getItem('booktok_user') || 'null'),
  savedBookIds: JSON.parse(localStorage.getItem('booktok_saved') || '[]'),
  activeTab: 'all',
  activeChat: null
};

function canAccessStudio() {
  if (!appData.currentUser) return false;
  const statuses = appData.currentUser.statuses || '';
  const allowedTags = ['Автор', 'Книжный блогер', 'Критик', 'Иллюстратор', 'Бета-ридер'];
  return allowedTags.some(tag => statuses.includes(tag));
}

function getCurrentUser() {
  if (!appData.currentUser) {
    return { name: 'Гость', role: 'guest', isAuthor: 0, isAdmin: 0 };
  }
  return {
    name: appData.currentUser.username,
    role: appData.currentUser.role,
    isAuthor: canAccessStudio() ? 1 : 0,
    isAdmin: appData.currentUser.role === 'admin' ? 1 : 0
  };
}

function requireAuth() {
  if (!appData.currentUser) {
    openAuthModal();
    return false;
  }
  return true;
}

function toggleNavView(viewName, isVisible) {
  document.querySelectorAll(`.nav-item[data-view="${viewName}"]`).forEach(btn => {
    btn.classList.toggle('hidden', !isVisible);
    btn.style.setProperty('display', isVisible ? 'flex' : 'none', 'important');
  });
}

function updateProfileUI() {
  const isLogged = Boolean(appData.currentUser);
  const isAdmin = isLogged && appData.currentUser.role === 'admin';
  const isMobile = window.innerWidth <= 768;

  toggleNavView('messenger', isLogged || isMobile);
  toggleNavView('library', isLogged);
  toggleNavView('more', isLogged && canAccessStudio());

  const accWrap = document.getElementById('settingsAccountWrapper');
  if (accWrap) accWrap.classList.toggle('hidden', !isLogged);

  const adminWrap = document.getElementById('settingsAdminWrapper');
  if (adminWrap) adminWrap.classList.toggle('hidden', !isAdmin);

  document.getElementById('stabBtn-profile')?.classList.toggle('hidden', !isLogged);
  document.getElementById('stabBtn-security')?.classList.toggle('hidden', !isLogged);
  document.getElementById('stabBtn-admin')?.classList.toggle('hidden', !isAdmin);

  if (!isLogged && typeof switchSettingsTab === 'function') {
    switchSettingsTab('theme');
  }

  const avatarBox = document.getElementById('userAvatar');
  const guestBox = document.getElementById('guestBox');
  const loggedBox = document.getElementById('loggedUserBox');

  if (appData.currentUser) {
    guestBox?.classList.add('hidden');
    loggedBox?.classList.remove('hidden');

    if (avatarBox) {
      if (appData.currentUser.avatar_file) {
        avatarBox.innerHTML = `<img src="/static/avatars/${appData.currentUser.avatar_file}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
      } else {
        avatarBox.textContent = appData.currentUser.username[0].toUpperCase();
      }
    }

    const nameEl = document.getElementById('loggedUserName');
    if (nameEl) nameEl.textContent = appData.currentUser.username;

    const userStatuses = appData.currentUser.statuses || '👤 Читатель';
    const roleEl = document.getElementById('loggedUserRole');
    if (roleEl) roleEl.textContent = userStatuses.split(',');

    // Заполняем страницу «Мой аккаунт»
    const accName = document.getElementById('accountDisplayName');
    if (accName) {
      accName.textContent = appData.currentUser.username;
      const emailEl = document.getElementById('accountDisplayEmail');
      if (emailEl) emailEl.textContent = appData.currentUser.email || '';

      const bioEl = document.getElementById('accountBioInput');
      if (bioEl) bioEl.value = appData.currentUser.bio || '';

      const bigAv = document.getElementById('accountBigAvatar');
      if (bigAv && avatarBox) bigAv.innerHTML = avatarBox.innerHTML;

      const badgesBox = document.getElementById('accountActiveBadges');
      const statusList = userStatuses.split(',').map(s => s.trim()).filter(Boolean);
      if (badgesBox) {
        badgesBox.innerHTML = statusList.map(st => `<span class="status-mini-badge">${st}</span>`).join('');
      }

      document.querySelectorAll('#statusSelectorGrid input[type="checkbox"]').forEach(cb => {
        cb.checked = statusList.includes(cb.value);
      });
    }
  } else {
      if (guestBox) {
      guestBox.classList.remove('hidden');
      guestBox.style.display = 'block';
    }
    if (loggedBox) {
      loggedBox.classList.add('hidden');
      loggedBox.style.display = 'none';
    }
    if (avatarBox) avatarBox.textContent = '?';
    const nameEl = document.getElementById('loggedUserName');
    if (nameEl) nameEl.textContent = '';
    const roleEl = document.getElementById('loggedUserRole');
    if (roleEl) roleEl.textContent = 'Гость';
  }
}

function switchView(viewName, skipHistory = false) {
  if (!viewName) return;
  const isLogged = Boolean(appData.currentUser);
  if (!isLogged && ['account', 'more', 'admin'].includes(viewName)) {
    openAuthModal();
    return;
  }
  if (viewName === 'more' && !canAccessStudio()) {
    viewName = 'feed';
  }
  if (viewName === 'admin' && appData.currentUser?.role !== 'admin') {
    viewName = 'feed';
  }

  document.body.dataset.view = viewName;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach(sec => {
    const isTarget = sec.id === `view-${viewName}`;
    sec.classList.toggle('active', isTarget);
    sec.style.display = isTarget ? 'block' : 'none';
  });

  if (viewName === 'library' && typeof renderLibraryView === 'function') {
    renderLibraryView();
    if (typeof markLibraryNotifsRead === 'function') markLibraryNotifsRead();
  }

  // Записываем переход в историю браузера, чтобы работала кнопка и свайп «Назад»
  if (!skipHistory && window.history && window.history.pushState) {
    const navState = {
      view: viewName,
      bookId: typeof readerState !== 'undefined' && readerState.book ? readerState.book.id : null,
      chapterIdx: typeof readerState !== 'undefined' ? readerState.currentIndex : 0,
      authorName: typeof currentAuthorSiteName !== 'undefined' ? currentAuthorSiteName : null,
      community: typeof currentCommunity !== 'undefined' ? currentCommunity : null
    };
    window.history.pushState(navState, '', `#${viewName}`);
  }
}

// Обработка нажатия стрелки «Назад» в браузере или свайпа на телефоне
window.addEventListener('popstate', (event) => {
  const st = event.state;
  if (!st || !st.view) {
    switchView('feed', true);
    return;
  }
  if (st.view === 'book-page' && st.bookId && typeof openBookPage === 'function') {
    openBookPage(st.bookId, true);
  } else if (st.view === 'reader' && st.bookId && typeof openBookReader === 'function') {
    openBookReader(st.bookId, st.chapterIdx || 0, true);
  } else if (st.view === 'author' && st.authorName && typeof openAuthorSite === 'function') {
    openAuthorSite(st.authorName, true);
  } else if (st.view === 'community' && st.community && typeof openCommunityPage === 'function') {
    openCommunityPage(st.community.type, st.community.id, true);
  } else {
    switchView(st.view, true);
  }
});

function openMyProfile() {
  if (!requireAuth()) return;
  switchView('settings');
  updateProfileUI();
}

async function loadAllData() {
  const res = await fetch('/api/init');
  const data = await res.json();
  appData.books = data.books;
  appData.channels = data.channels;
  appData.genres = data.genres;
  appData.posts = data.posts;
  appData.bans = data.bans;
  appData.users = data.users || [];
  appData.subscriptions = data.subscriptions || [];
  appData.series = data.series || [];
  appData.user_likes = data.user_likes || [];
  if (typeof refreshStudioSeriesSelectors === 'function') refreshStudioSeriesSelectors();

  updateProfileUI();
  if (typeof checkUserNotifications === 'function') checkUserNotifications();
  renderFeed();
  renderShorts();
  renderPostBookSelect();
  renderChatList();
  renderRightWidgets();
  renderSavedBooks();
  renderAdminPanel();
}

async function likeItem(type, id) {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  await fetch(`/api/like/${type}/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_name: user.name })
  });
  await loadAllData();
}
function switchSettingsTab(tabName) {
  const bar = document.getElementById('settingsTabsBar');
  if (!bar) return;

  bar.querySelectorAll('.feed-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stab === tabName);
  });
  document.querySelectorAll('.settings-tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `settingsPanel-${tabName}`);
  });
}

function switchLibraryTab(tabName) {
  const bar = document.getElementById('libraryTabsBar');
  if (!bar) return;

  bar.querySelectorAll('.feed-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.ltab === tabName);
  });
  document.querySelectorAll('.library-tab-panel').forEach(panel => {
    panel.classList.toggle('hidden', panel.id !== `libraryPanel-${tabName}`);
  });

  renderLibraryView();
  if (tabName === 'notifs' && typeof markLibraryNotifsRead === 'function') {
    markLibraryNotifsRead();
  }
}

async function renderLibraryView() {
  if (!appData.currentUser) return;
  const userName = appData.currentUser.username;

  // 1. Уведомления
  const notifBox = document.getElementById('libraryNotifList');
  if (notifBox && typeof checkUserNotifications === 'function') {
    const items = await checkUserNotifications();
    notifBox.innerHTML = !items.length
      ? '<span class="muted-text">У вас пока нет уведомлений.</span>'
      : items.map(n => `
          <div class="trending-item" style="border-left: 3px solid ${n.is_read ? 'transparent' : 'var(--accent)'}; cursor: default;">
            <div style="font-size: 13.5px;">${n.text}</div>
            <div class="muted-text" style="font-size: 11px; margin-top: 3px;">${n.created_at}</div>
          </div>
        `).join('');
  }

  // 2. Книги на полке
  const booksBox = document.getElementById('libraryBooksList');
  if (booksBox) {
    const saved = (appData.books || []).filter(b => (appData.savedBookIds || []).includes(b.id));
    booksBox.innerHTML = !saved.length
      ? '<span class="muted-text">На полке пока нет книг. Откройте любую книгу и нажмите «На полку».</span>'
      : saved.map(b => `
          <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; gap:8px;" onclick="openBookPage(${b.id})">
            <div>
              <strong>${b.title}</strong>
              <div class="muted-text" style="font-size:11.5px;">${b.author} • ${(b.genre || '').split(',')[0]}</div>
            </div>
            <span class="btn primary" style="padding: 4px 10px; font-size: 11.5px;">Читать →</span>
          </div>
        `).join('');
  }

  // 3. Подписки на авторов
  const authorsBox = document.getElementById('libraryAuthorsList');
  if (authorsBox) {
    const mySubs = (appData.subscriptions || []).filter(s => s.subscriber_name === userName);
    authorsBox.innerHTML = !mySubs.length
      ? '<span class="muted-text">Вы пока не подписаны ни на одного автора.</span>'
      : mySubs.map(s => `
          <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; gap:8px;" onclick="openAuthorSite('${s.author_name}')">
            <div>
              <strong>${s.author_name}</strong>
              <div class="muted-text" style="font-size:11.5px;">Подписка с ${s.created_at || 'недавнего времени'}</div>
            </div>
            <span class="btn secondary" style="padding: 4px 10px; font-size: 11.5px;">Стена автора →</span>
          </div>
        `).join('');
  }

  // 4. Сообщества и жанры
  const commBox = document.getElementById('libraryCommunitiesList');
  if (commBox) {
    const myGroupIds = (appData.group_members || []).filter(m => m.user_name === userName).map(m => Number(m.group_id));
    const myGroups = (appData.groups || []).filter(g => myGroupIds.includes(Number(g.id)));
    const myGenres = typeof getUserGuilds === 'function' ? getUserGuilds() : [];

    if (!myGroups.length && !myGenres.length) {
      commBox.innerHTML = '<span class="muted-text">Вы пока не состоите ни в одном сообществе или жанре.</span>';
    } else {
      commBox.innerHTML =
        myGroups.map(g => `
          <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center;" onclick="openCommunityPage('group', ${g.id})">
            <span>👥 <strong>${g.name}</strong></span>
            <span class="muted-text" style="font-size:11.5px;">Группа →</span>
          </div>
        `).join('') +
        myGenres.map(gName => `
          <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center;" onclick="openCommunityPage('genre', '${gName}')">
            <span>📚 <strong>${gName}</strong></span>
            <span class="muted-text" style="font-size:11.5px;">Жанровое сообщество →</span>
          </div>
        `).join('');
    }
  }
}
// === ДОРОГИЕ ЦВЕТНЫЕ ДВУХТОНОВЫЕ SVG-ИКОНКИ ===
const RICH_ICON_SVGS = {
  book: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(245,158,11,0.18)" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  pen: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(230,119,0,0.18)" stroke="#f97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/></svg>`,
  video: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(139,92,246,0.18)" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,
  live: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(239,68,68,0.22)" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="#ef4444"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49"/></svg>`,
  user: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  users: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  palette: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(236,72,153,0.18)" stroke="#f472b6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".8" fill="#f472b6"/><circle cx="17.5" cy="10.5" r=".8" fill="#38bdf8"/><circle cx="8.5" cy="7.5" r=".8" fill="#fbbf24"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
  note: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(16,185,129,0.18)" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  rocket: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(249,115,22,0.2)" stroke="#fb923c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>`,
  folder: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(239,68,68,0.18)" stroke="#f87171" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  chat: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(245,158,11,0.18)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  wand: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(168,85,247,0.22)" stroke="#c084fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 4-1 1"/><path d="m18 7-1 1"/><path d="m20 2-1 1"/><path d="M3 21 14 10"/><path d="m11 7 6 6"/></svg>`,
  bulb: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(250,204,21,0.22)" stroke="#facc15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`,
  image: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(52,211,153,0.18)" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="#34d399"/><polyline points="21 15 16 10 5 21"/></svg>`,
  bell: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  fish: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M2 9.5 6.5 12 2 14.5v-5Z"/></svg>`,
  flame: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(249,115,22,0.22)" stroke="#f97316" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  sparkles: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(250,204,21,0.22)" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>`,
  heart: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(244,63,94,0.22)" stroke="#fb7185" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
  moon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(129,140,248,0.22)" stroke="#818cf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
  camera: `<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  cat: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(230,119,0,0.22)" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/></svg>`
};

const EMOJI_TO_RICH_KEY = {
  '📚': 'book', '📖': 'book', '📜': 'book',
  '✍️': 'pen', '✏️': 'edit', '📝': 'note',
  '🎬': 'video', '📹': 'camera', '📷': 'camera',
  '🔴': 'live',
  '👤': 'user', '👥': 'users',
  '🧐': 'search', '🔍': 'search',
  '🎨': 'palette', '🖼️': 'image',
  '🚀': 'rocket', '📂': 'folder', '🗑️': 'trash',
  '💬': 'chat', '✉️': 'chat',
  '🪄': 'wand', '💡': 'bulb',
  '🔔': 'bell', '🐟': 'fish',
  '🔥': 'flame', '⚡': 'flame', '✨': 'sparkles', '🌌': 'sparkles',
  '🖤': 'heart', '🌸': 'heart', '❤️': 'heart',
  '💤': 'moon', '🐱': 'cat', '🐾': 'cat',
  '🧠': 'bulb', '😏': 'sparkles', '🗣️': 'chat', '▫️': 'note', '🌀': 'sparkles', '🧱': 'note', '📊': 'note', '🎙️': 'live', '✋': 'heart'
};

function getRichIcon(key) {
  const svg = RICH_ICON_SVGS[key] || RICH_ICON_SVGS.sparkles;
  return `<span class="rich-ico">${svg}</span>`;
}

function upgradeInterfaceIcons(root = document.body) {
  if (!root) return;
  const targets = root.querySelectorAll(
    '.card h2, .card h3, .card h4, .btn, .chat-tab, .feed-tab, .status-option-card strong, .status-mini-badge, .role-tag, .acc-sub-pill, .genre-chip, .mascot-quick-pills button, label.muted-text, #mascotTourTitle, #liveCatSpeechLine'
  );
  const emojiRegex = new RegExp(`(${Object.keys(EMOJI_TO_RICH_KEY).join('|')})`, 'g');

  targets.forEach((el) => {
    if (el.closest('.reaction-pills-row, .reaction-quick-bar, .live-emoji-dock, .flying-emoji, .live-fly-item')) return;
    el.childNodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE && emojiRegex.test(node.nodeValue)) {
        const span = document.createElement('span');
        span.innerHTML = node.nodeValue.replace(emojiRegex, (match) => getRichIcon(EMOJI_TO_RICH_KEY[match]));
        node.replaceWith(...span.childNodes);
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  upgradeInterfaceIcons();
  const obs = new MutationObserver(() => upgradeInterfaceIcons());
  obs.observe(document.body, { childList: true, subtree: true });
});
