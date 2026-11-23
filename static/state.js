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
  toggleNavView('more', isLogged && canAccessStudio());

  const notifBtn = document.getElementById('notifNavBtn');
  if (notifBtn) {
    notifBtn.classList.toggle('hidden', !isLogged);
    notifBtn.style.setProperty('display', isLogged ? 'flex' : 'none', 'important');
  }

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

function switchView(viewName) {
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
}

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
