let appData = {
  books: [],
  channels: [],
  genres: [],
  posts: [],
  bans: [],
  users: [],
  currentUser: JSON.parse(localStorage.getItem('booktok_user') || 'null'),
  savedBookIds: JSON.parse(localStorage.getItem('booktok_saved') || '[]'),
  activeTab: 'all',
  activeChat: null
};

function getCurrentUser() {
  if (!appData.currentUser) {
    return { name: 'Гость', role: 'guest', isAuthor: 0, isAdmin: 0 };
  }
  return {
    name: appData.currentUser.username,
    role: appData.currentUser.role,
    isAuthor: appData.currentUser.role === 'author' || appData.currentUser.role === 'admin' ? 1 : 0,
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

function updateProfileUI() {
  const avatarBox = document.getElementById('userAvatar');
if (appData.currentUser.avatar_file) {
  avatarBox.innerHTML = `<img src="/static/avatars/${appData.currentUser.avatar_file}" style="width:100%; height:100%; object-fit:cover; border-radius:50%;">`;
} else {
  avatarBox.textContent = appData.currentUser.username.toUpperCase();
}
  const guestBox = document.getElementById('guestBox');
  const loggedBox = document.getElementById('loggedUserBox');
  const adminBtn = document.getElementById('adminNavBtn');

  if (appData.currentUser) {
    guestBox.classList.add('hidden');
    loggedBox.classList.remove('hidden');
    document.getElementById('loggedUserName').textContent = appData.currentUser.username;
    document.getElementById('userAvatar').textContent = appData.currentUser.username[0].toUpperCase();

    const roleNames = { admin: '🛡️ Создатель (Админ)', author: '👑 Автор', reader: '👤 Читатель' };
    document.getElementById('loggedUserRole').textContent = roleNames[appData.currentUser.role] || 'Читатель';

    adminBtn.classList.toggle('hidden', appData.currentUser.role !== 'admin');
  } else {
    guestBox.classList.remove('hidden');
    loggedBox.classList.add('hidden');
    adminBtn.classList.add('hidden');
  }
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

  updateProfileUI();
  renderFeed();
  renderShorts();
  renderPostBookSelect();
  renderChatList();
  renderRightWidgets();
  renderSavedBooks();
  renderAdminPanel();
}

function switchView(viewName) {
  document.body.dataset.view = viewName;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach(sec => {
    sec.classList.toggle('active', sec.id === `view-${viewName}`);
  });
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
