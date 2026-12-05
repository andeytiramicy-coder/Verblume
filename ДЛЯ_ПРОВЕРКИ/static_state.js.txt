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
