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
  document.getElementById('authRoleInput').classList.toggle('hidden', mode === 'login');

  document.getElementById('authModalTitle').textContent = mode === 'login' ? 'Вход в BookTok' : 'Регистрация по почте';
  document.getElementById('authSubmitBtn').textContent = mode === 'login' ? 'Войти' : 'Создать аккаунт';
}

function logoutUser() {
  appData.currentUser = null;
  localStorage.removeItem('booktok_user');
  updateProfileUI();
  renderFeed();
  renderShorts();
  if (appData.activeChat) selectChat(appData.activeChat);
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

document.addEventListener('DOMContentLoaded', () => {
  loadAllData();

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('globalSearchInput').addEventListener('input', renderFeed);
  document.getElementById('closeBannerBtn').addEventListener('click', () => {
    document.getElementById('onboardingBanner').classList.add('hidden');
  });

  document.getElementById('genreSizeFilter').addEventListener('change', loadMessages);

  document.querySelectorAll('.chat-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.chat-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      appData.activeTab = tab.dataset.tab;
      renderChatList();
    });
  });

  // Форма Входа / Регистрации
  document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      mode: authMode,
      login: document.getElementById('authLoginInput').value,
      username: document.getElementById('authUsernameInput').value,
      email: document.getElementById('authEmailInput').value,
      role: document.getElementById('authRoleInput').value,
      password: document.getElementById('authPasswordInput').value
    };

    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.reason);
      return;
    }

    appData.currentUser = data.user;
    localStorage.setItem('booktok_user', JSON.stringify(data.user));
    closeAuthModal();
    e.target.reset();
    await loadAllData();
    if (appData.activeChat) selectChat(appData.activeChat);
  });

  // Отправка поста в ленту
  document.getElementById('newPostForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_name: user.name,
        user_role: user.isAdmin ? 'Администратор' : (user.isAuthor ? 'Автор' : 'Читатель'),
        book_id: document.getElementById('postBookSelect').value,
        content: document.getElementById('postContent').value
      })
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.reason);
      return;
    }

    document.getElementById('postContent').value = '';
    await loadAllData();
  });

  // Отправка сообщения в мессенджер
  document.getElementById('sendMessageForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text || !appData.activeChat) return;

    const user = getCurrentUser();
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_type: appData.activeChat.type,
        chat_id: appData.activeChat.id,
        sender: user.name,
        is_author: user.isAuthor,
        text
      })
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.reason);
      return;
    }

    input.value = '';
    await loadMessages();
  });

  // Публикация новой книги / видео-шортса
  document.getElementById('newBookForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const formData = new FormData();
    formData.append('title', document.getElementById('bookTitle').value);
    formData.append('author', user.name);
    formData.append('genre', document.getElementById('bookGenre').value);
    formData.append('chars_count', document.getElementById('bookChars').value);
    formData.append('color', document.getElementById('bookColor').value);
    formData.append('description', document.getElementById('bookDesc').value);
    formData.append('teaser', document.getElementById('bookTeaser').value);

    const videoInput = document.getElementById('bookVideo');
    if (videoInput.files.length > 0) {
      formData.append('video', videoInput.files[0]);
    }

    const res = await fetch('/api/books', {
      method: 'POST',
      body: formData
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.reason);
      return;
    }

    e.target.reset();
    await loadAllData();
    switchView('shorts');
  });
    // Смена пароля в настройках
  document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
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
    if (!res.ok) {
      alert(data.reason);
      return;
    }

    alert('✅ Пароль успешно изменён!');
    e.target.reset();
  });
document.getElementById('updateProfileForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!requireAuth()) return;

  const user = getCurrentUser();
  const formData = new FormData();
  formData.append('old_username', user.name);
  formData.append('new_username', document.getElementById('newUsernameInput').value);

  const avatarInput = document.getElementById('newAvatarInput');
  if (avatarInput.files.length > 0) {
    formData.append('avatar', avatarInput.files);
  }

  const res = await fetch('/api/update_profile', { method: 'POST', body: formData });
  const data = await res.json();
  if (!res.ok) {
    alert(data.reason);
    return;
  }

  appData.currentUser = data.user;
  localStorage.setItem('booktok_user', JSON.stringify(data.user));
  e.target.reset();
  await loadAllData();
  alert('✅ Профиль и аватарка обновлены!');
});

});
// === УПРАВЛЕНИЕ ПРАВОЙ ПАНЕЛЬЮ ПО КЛИКУ НА ЗНАЧОК ===
document.addEventListener('DOMContentLoaded', () => {
    const rightPanel = document.querySelector('.right-panel');
    if (!rightPanel) return;

    const cards = rightPanel.querySelectorAll('.card');

    cards.forEach((card, index) => {
        card.addEventListener('click', (e) => {
            // Если кликнули по конкретной ссылке/клубу внутри открытого списка — не закрываем панель
            if (e.target.closest('.trending-list') && rightPanel.classList.contains('is-open')) {
                return;
            }

            const isSameTab = rightPanel.classList.contains('is-open') && card.classList.contains('active-tab');

            // Сбрасываем активную вкладку у всех карточек
            cards.forEach(c => c.classList.remove('active-tab'));

            if (isSameTab) {
                // Повторный клик по той же кнопке закрывает панель
                rightPanel.classList.remove('is-open');
            } else {
                // Открываем панель и показываем выбранную группу
                rightPanel.classList.add('is-open');
                card.classList.add('active-tab');
            }
        });
    });

    // Закрываем панель при клике в любое пустое место вне её
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.right-panel')) {
            rightPanel.classList.remove('is-open');
            cards.forEach(c => c.classList.remove('active-tab'));
        }
    });
});
