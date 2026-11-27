let authMode = 'login';

function openAuthModal() {
  document.getElementById('authModal').classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
}

function switchAuthMode(mode) {
  authMode = mode;
  document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
  document.getElementById('tabRegister').classList.toggle('active', mode === 'register');

  document.getElementById('authLoginInput').classList.toggle('hidden', mode === 'register');
  document.getElementById('authUsernameInput').classList.toggle('hidden', mode === 'login');
  document.getElementById('authEmailInput').classList.toggle('hidden', mode === 'login');
  document.getElementById('authVerifyRow')?.classList.toggle('hidden', mode === 'login');
  document.getElementById('authRoleInput').classList.toggle('hidden', mode === 'login');

  document.getElementById('authModalTitle').textContent = mode === 'login' ? 'Вход в Verblume' : 'Регистрация по почте';
  document.getElementById('authSubmitBtn').textContent = mode === 'login' ? 'Войти' : 'Создать аккаунт';
}

async function requestEmailVerifyCode() {
  const email = document.getElementById('authEmailInput')?.value.trim();
  const btn = document.getElementById('sendCodeBtn');
  if (!email || !email.includes('@')) {
    alert('Сначала введите корректный Email!');
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Отправка...';
  try {
    const res = await fetch('/api/send_verify_code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) alert(data.reason || 'Ошибка отправки кода');
    else alert(data.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Получить код';
  }
}

async function checkUserNotifications() {
  if (!appData.currentUser) return [];
  try {
    const res = await fetch(`/api/notifications?user=${encodeURIComponent(appData.currentUser.username)}`);
    const data = await res.json();
    const badge = document.getElementById('notifUnreadBadge');
    if (badge) {
      badge.textContent = data.unread || 0;
      badge.classList.toggle('hidden', !data.unread);
    }
    return data.notifications || [];
  } catch {
    return [];
  }
}

async function markLibraryNotifsRead() {
  if (!appData.currentUser) return;
  await fetch('/api/notifications/read', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user: appData.currentUser.username })
  });
  document.getElementById('notifUnreadBadge')?.classList.add('hidden');
}

function openNotificationsModal() {
  if (!requireAuth()) return;
  switchView('library');
  switchLibraryTab('notifs');
}

setInterval(() => {
  if (appData.currentUser) checkUserNotifications();
}, 15000);

function logoutUser() {
  appData.currentUser = null;
  appData.activeChat = null;
  localStorage.removeItem('booktok_user');
  updateProfileUI();
  switchView('feed');
  renderFeed();
  renderShorts();
}

async function adminGlobalBan(username) {
  await fetch('/api/admin/global_ban', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, reason: 'Нарушение правил площадки' })
  });
  await loadAllData();
}

async function adminDeleteItem(type, id) {
  await fetch(`/api/admin/delete/${type}/${id}`, { method: 'POST' });
  await loadAllData();
  if (appData.activeChat) await loadMessages();
}

async function saveAccountStatuses() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const checked = Array.from(document.querySelectorAll('#statusSelectorGrid input[type="checkbox"]:checked'))
    .map(cb => cb.value);

  const statusesStr = checked.length > 0 ? checked.join(', ') : '👤 Читатель';
  const bioStr = document.getElementById('accountBioInput')?.value.trim() || '';

  const res = await fetch('/api/update_statuses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.name, statuses: statusesStr, bio: bioStr })
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.reason || 'Ошибка сохранения');
    return;
  }

  appData.currentUser = data.user;
  localStorage.setItem('booktok_user', JSON.stringify(data.user));
  await loadAllData();
  alert('✅ Статусы аккаунта и описание сохранены!');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('authForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      mode: authMode,
      login: document.getElementById('authLoginInput').value,
      username: document.getElementById('authUsernameInput').value,
      email: document.getElementById('authEmailInput').value,
      code: document.getElementById('authCodeInput')?.value || '',
      role: document.getElementById('authRoleInput').value,
      password: document.getElementById('authPasswordInput').value
    };

    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) { alert(data.reason); return; }

    appData.currentUser = data.user;
    localStorage.setItem('booktok_user', JSON.stringify(data.user));
    closeAuthModal();
    e.target.reset();
    await loadAllData();
    if (appData.activeChat) selectChat(appData.activeChat);
  });

  document.getElementById('changePasswordForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const res = await fetch('/api/change_password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: user.name,
        old_password: document.getElementById('oldPassInput').value,
        new_password: document.getElementById('newPassInput').value
      })
    });

    const data = await res.json();
    if (!res.ok) { alert(data.reason); return; }

    alert('✅ Пароль успешно изменён!');
    e.target.reset();
  });

  document.getElementById('changeEmailForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const newEmail = document.getElementById('newEmailInput').value.trim();

    const res = await fetch('/api/change_email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user.name, new_email: newEmail })
    });

    const data = await res.json();
    if (!res.ok) { alert(data.reason || 'Не удалось изменить почту'); return; }

    appData.currentUser = data.user;
    localStorage.setItem('booktok_user', JSON.stringify(data.user));
    updateProfileUI();
    e.target.reset();
    alert('✅ Почта успешно обновлена!');
  });

  document.getElementById('updateProfileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const formData = new FormData();
    formData.append('old_username', user.name);
    formData.append('new_username', document.getElementById('newUsernameInput').value);

    const avatarInput = document.getElementById('newAvatarInput');
    if (avatarInput.files.length > 0) {
      formData.append('avatar', avatarInput.files[0]);
    }

    const res = await fetch('/api/update_profile', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) { alert(data.reason); return; }

    appData.currentUser = data.user;
    localStorage.setItem('booktok_user', JSON.stringify(data.user));
    e.target.reset();
    await loadAllData();
    alert('✅ Профиль и аватарка обновлены!');
  });
});

// === РЕГИСТРАЦИЯ PWA (ОФЛАЙН-РЕЖИМ) И СИНХРОНИЗАЦИЯ ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(() => console.log('✅ Verblume PWA готов к работе без интернета'))
      .catch((err) => console.error('Ошибка регистрации SW:', err));
  });
}

window.addEventListener('offline', () => {
  showNetworkBanner('📡 Нет подключения к сети. Вы в офлайн-режиме (доступны кэш и черновики).', '#b45309');
});

window.addEventListener('online', async () => {
  showNetworkBanner('🌐 Соединение восстановлено! Синхронизируем данные...', '#15803d');
  await syncOfflineOutbox();
  await loadAllData();
  if (appData.activeChat) await loadMessages();
});

function showNetworkBanner(text, bgColor) {
  let banner = document.getElementById('networkStatusToast');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'networkStatusToast';
    banner.style.cssText = 'position:fixed;bottom:16px;right:16px;padding:10px 16px;border-radius:10px;color:#fff;font-size:13px;font-weight:600;z-index:9999;box-shadow:0 8px 20px rgba(0,0,0,0.4);transition:0.3s;';
    document.body.appendChild(banner);
  }
  banner.style.background = bgColor;
  banner.textContent = text;
  banner.style.display = 'block';
  setTimeout(() => { banner.style.display = 'none'; }, 4500);
}

async function syncOfflineOutbox() {
  const queue = JSON.parse(localStorage.getItem('verblume_offline_outbox') || '[]');
  if (queue.length === 0) return;

  const remaining = [];
  for (const msg of queue) {
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msg)
      });
      if (!res.ok) remaining.push(msg);
    } catch {
      remaining.push(msg);
    }
  }
  localStorage.setItem('verblume_offline_outbox', JSON.stringify(remaining));
}
