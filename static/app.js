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
    if (!res.ok) {
      alert(data.reason || 'Ошибка отправки кода');
    } else {
      alert(data.message);
    }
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

document.addEventListener('DOMContentLoaded', () => {
  loadAllData();

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  const desktopSearch = document.getElementById('globalSearchInput');
  const mobileSearch = document.getElementById('mobileHeaderSearchInput');

  desktopSearch?.addEventListener('input', () => {
    if (mobileSearch) mobileSearch.value = desktopSearch.value;
    renderFeed();
  });

  mobileSearch?.addEventListener('input', () => {
    if (desktopSearch) desktopSearch.value = mobileSearch.value;
    if (document.body.dataset.view !== 'feed') {
      switchView('feed');
    }
    renderFeed();
  });
  document.getElementById('closeBannerBtn')?.addEventListener('click', () => {
    document.getElementById('onboardingBanner')?.classList.add('hidden');
  });

  document.getElementById('genreSizeFilter')?.addEventListener('change', loadMessages);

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
        const msgPayload = {
      chat_type: appData.activeChat.type,
      chat_id: appData.activeChat.id,
      sender: user.name,
      is_author: user.isAuthor,
      text
    };

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msgPayload)
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.reason);
        return;
      }
      input.value = '';
      await loadMessages();
    } catch (err) {
      // Если интернета или сервера нет — сохраняем сообщение в офлайн-очередь
      const outbox = JSON.parse(localStorage.getItem('verblume_offline_outbox') || '[]');
      outbox.push(msgPayload);
      localStorage.setItem('verblume_offline_outbox', JSON.stringify(outbox));

      const list = document.getElementById('messagesList');
      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble own';
      bubble.innerHTML = `<div class="msg-meta"><span><strong>${user.name}</strong></span><span>🕒 В очереди (офлайн)</span></div><div>${text}</div>`;
      list.appendChild(bubble);
      list.scrollTop = list.scrollHeight;
      input.value = '';
    }
  });

    // Публикация новой книги или новой главы из Студии
  document.getElementById('newBookForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const editor = document.getElementById('bookWordEditor');
    const chapterHtml = editor.innerHTML.trim();
    const charsCount = Number(document.getElementById('bookChars').value) || 0;
    const chapterTitle = document.getElementById('chapterTitleInput').value.trim() || 'Глава 1';

    if (studioMode === 'chapter') {
      const bookId = document.getElementById('studioExistingBookSelect').value;
      if (!bookId) {
        alert('У вас пока нет опубликованных книг для добавления главы.');
        return;
      }
      if (!chapterHtml || charsCount === 0) {
        alert('Напишите текст главы в редакторе справа!');
        return;
      }

      const res = await fetch(`/api/books/${bookId}/chapters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: chapterTitle,
          content_html: chapterHtml,
          chars_count: charsCount
        })
      });
      if (res.ok) {
        localStorage.removeItem('verblume_editor_draft');
        editor.innerHTML = '';
        updateEditorStats();
        await loadAllData();
        alert('✅ Новая глава успешно добавлена в книгу!');
      }
      return;
    }
    const finalGenres = document.getElementById('bookGenre').value.trim();
    if (!finalGenres) {
      alert('Выберите хотя бы один жанр или поджанр для книги!');
      return;
    }

    // Режим создания новой книги
    const formData = new FormData();
    formData.append('title', document.getElementById('bookTitle').value);
    formData.append('author', user.name);
    formData.append('genre', document.getElementById('bookGenre').value);
    formData.append('chars_count', charsCount);
    formData.append('color', document.getElementById('bookColor').value);
    formData.append('coauthor', document.getElementById('bookCoauthor')?.value.trim() || '');
    formData.append('series_id', document.getElementById('bookSeriesSelect')?.value || '0');
    formData.append('series_num', document.getElementById('bookSeriesNum')?.value || '1');
    formData.append('description', document.getElementById('bookDesc').value);
    formData.append('teaser', document.getElementById('bookTeaser').value);
    formData.append('chapter_title', chapterTitle);
    formData.append('chapter_html', chapterHtml);

    const coverInput = document.getElementById('bookCoverUpload');
    if (coverInput && coverInput.files.length > 0) {
      formData.append('cover', coverInput.files[0]);
    }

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
    localStorage.removeItem('verblume_editor_draft');
    editor.innerHTML = '';
    updateEditorStats();
    await loadAllData();
    switchView('shorts');
  });

    // Смена пароля в настройках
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
    if (!res.ok) {
      alert(data.reason);
      return;
    }

    alert('✅ Пароль успешно изменён!');
    e.target.reset();
  });

  // Смена почты в настройках
  document.getElementById('changeEmailForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;

    const user = getCurrentUser();
    const newEmail = document.getElementById('newEmailInput').value.trim();

    const res = await fetch('/api/change_email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: user.name,
        new_email: newEmail
      })
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.reason || 'Не удалось изменить почту');
      return;
    }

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
const SMART_VARS = [
  '--bg-main', '--bg-card', '--bg-hover', '--border-color',
  '--text-main', '--text-muted', '--accent', '--accent-hover',
  '--accent-soft', '--accent-text', '--on-accent', '--badge-bg'
];
let smartBaseMode = 'dark';

function hexToRgb(hex) {
  const num = parseInt(hex.replace('#', ''), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function mixHex(hex1, hex2, weight) {
  const c1 = hexToRgb(hex1), c2 = hexToRgb(hex2);
  const r = Math.round(c1.r * (1 - weight) + c2.r * weight);
  const g = Math.round(c1.g * (1 - weight) + c2.g * weight);
  const b = Math.round(c1.b * (1 - weight) + c2.b * weight);
  return `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}`;
}

function getColorLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

function setCustomBaseMode(base) {
  smartBaseMode = base;
  document.getElementById('customBaseDarkBtn')?.classList.toggle('active', base === 'dark');
  document.getElementById('customBaseLightBtn')?.classList.toggle('active', base === 'light');
  applySmartPalette();
}

function pickSmartAccent(hexColor) {
  const input = document.getElementById('smartAccentColor');
  if (input) input.value = hexColor;
  applySmartPalette();
}

function applySmartPalette(savedCfg = null) {
  const cfg = savedCfg || {
    base: smartBaseMode,
    accent: document.getElementById('smartAccentColor')?.value || '#e67700'
  };
  smartBaseMode = cfg.base;
  document.getElementById('customBaseDarkBtn')?.classList.toggle('active', cfg.base === 'dark');
  document.getElementById('customBaseLightBtn')?.classList.toggle('active', cfg.base === 'light');
  if (document.getElementById('smartAccentColor')) document.getElementById('smartAccentColor').value = cfg.accent;

  const isDark = cfg.base === 'dark';

  // Считаем относительную яркость и реальный контраст WCAG между кнопкой и карточкой
  const relLum = (hex) => {
    const { r, g, b } = hexToRgb(hex);
    const ch = [r, g, b].map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const contrastRatio = (c1, c2) => {
    const l1 = relLum(c1), l2 = relLum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  let safeAccent = cfg.accent;
  let bgCard = isDark ? mixHex('#161920', safeAccent, 0.09) : '#ffffff';

  // Если контраст кнопки к фону карточки слабый (< 3.2), плавно подтягиваем яркость:
  // на тёмной теме — делаем кнопку ярче, на светлой — глубже и темнее
  let guard = 0;
  while (contrastRatio(safeAccent, bgCard) < 3.2 && guard < 18) {
    safeAccent = isDark ? mixHex(safeAccent, '#ffffff', 0.12) : mixHex(safeAccent, '#0f172a', 0.12);
    bgCard = isDark ? mixHex('#161920', safeAccent, 0.09) : '#ffffff';
    guard++;
  }

  // Текст внутри самой кнопки тоже подбираем по максимальному контрасту
  const onAccent = contrastRatio(safeAccent, '#ffffff') >= contrastRatio(safeAccent, '#0f172a')
    ? '#ffffff'
    : '#0f172a';

  const bgMain = isDark ? mixHex('#0d0f12', safeAccent, 0.06) : mixHex('#f8fafc', safeAccent, 0.05);
  const bgHover = isDark ? mixHex('#1e222b', safeAccent, 0.13) : mixHex('#f1f5f9', safeAccent, 0.08);
  const border = isDark ? mixHex('#2a2f3a', safeAccent, 0.25) : mixHex('#cbd5e1', safeAccent, 0.28);

  const root = document.documentElement;
  root.setAttribute('data-theme', 'custom');
  root.style.setProperty('--bg-main', bgMain);
  root.style.setProperty('--bg-card', bgCard);
  root.style.setProperty('--bg-hover', bgHover);
  root.style.setProperty('--border-color', border);
  root.style.setProperty('--text-main', isDark ? '#f8fafc' : '#0f172a');
  root.style.setProperty('--text-muted', isDark ? '#94a3b8' : '#475569');
  root.style.setProperty('--accent', safeAccent);
  root.style.setProperty('--accent-hover', mixHex(safeAccent, onAccent, 0.15));
  root.style.setProperty('--accent-soft', `${safeAccent}24`);
  root.style.setProperty('--on-accent', onAccent);
  root.style.setProperty('--badge-bg', safeAccent);

  const sw = document.getElementById('customThemeSwatch');
  if (sw) sw.style.background = `linear-gradient(135deg, ${bgCard} 50%, ${safeAccent} 50%)`;

  localStorage.setItem('verblume_custom_theme', JSON.stringify(cfg));
  localStorage.setItem('verblume_theme', 'custom');
  document.querySelectorAll('.theme-preset-card').forEach(card => {
    card.classList.toggle('active', card.dataset.themeBtn === 'custom');
  });
}

function setAppTheme(themeName) {
  if (themeName === 'custom') {
    const savedCustom = JSON.parse(localStorage.getItem('verblume_custom_theme') || 'null');
    applySmartPalette(savedCustom);
    return;
  }
  SMART_VARS.forEach(v => document.documentElement.style.removeProperty(v));
  if (themeName === 'default') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', themeName);
  }
  localStorage.setItem('verblume_theme', themeName);
  document.querySelectorAll('.theme-preset-card').forEach(card => {
    card.classList.toggle('active', card.dataset.themeBtn === themeName);
  });
}

// Автоматически применяем сохранённую тему при запуске страницы
(function initSavedTheme() {
  const saved = localStorage.getItem('verblume_theme') || 'default';
  setAppTheme(saved);
})();
// === ЛОГИКА WORD-РЕДАКТОРА В СТУДИИ ===
let studioMode = 'new';

function switchStudioMode(mode) {
  studioMode = mode;
  document.getElementById('studioModeNewBtn').classList.toggle('active', mode === 'new');
  document.getElementById('studioModeChapterBtn').classList.toggle('active', mode === 'chapter');
  document.getElementById('newBookFields').classList.toggle('hidden', mode === 'chapter');
  document.getElementById('existingBookSelectWrap').classList.toggle('hidden', mode === 'new');

  // Убираем required со скрытых полей новой книги, чтобы форма отправлялась
  ['bookTitle', 'bookDesc', 'bookTeaser'].forEach(id => {
    document.getElementById(id).required = (mode === 'new');
  });

  document.getElementById('studioSubmitBtn').textContent =
    mode === 'new' ? '🚀 Опубликовать книгу' : '📄 Сохранить главу в книгу';

  if (mode === 'chapter') {
    const select = document.getElementById('studioExistingBookSelect');
    const user = getCurrentUser();
    const myBooks = appData.books.filter(b => b.author === user.name || b.coauthor === user.name || user.isAdmin);
    select.innerHTML = myBooks.map(b => `<option value="${b.id}">${b.title}</option>`).join('');
  }
}

function execEditorCmd(command, value = null) {
  const editor = document.getElementById('bookWordEditor');
  editor.focus();
  document.execCommand(command, false, value);
  updateEditorStats();
}

function insertSceneBreak() {
  execEditorCmd('insertHTML', '<p style="text-align: center; margin: 16px 0;">* * *</p><p><br></p>');
}

function toggleAiHelperBox() {
  document.getElementById('aiHelperPanel').classList.toggle('hidden');
}

function clearEditorDraft() {
  if (!confirm('Очистить весь текст в редакторе?')) return;
  document.getElementById('bookWordEditor').innerHTML = '';
  localStorage.removeItem('verblume_editor_draft');
  updateEditorStats();
}

function updateEditorStats() {
  const editor = document.getElementById('bookWordEditor');
  if (!editor) return;
  const plainText = editor.innerText.trim();
  const chars = plainText.length;
  const words = plainText ? plainText.split(/\s+/).length : 0;

  document.getElementById('editorCharCount').textContent = chars.toLocaleString('ru-RU');
  document.getElementById('editorWordCount').textContent = words.toLocaleString('ru-RU');
  document.getElementById('bookChars').value = chars;

  localStorage.setItem('verblume_editor_draft', editor.innerHTML);
  const status = document.getElementById('draftSaveStatus');
  if (status) status.textContent = 'Черновик сохранён ✓';
}

// === ИМПОРТ КНИГИ ИЗ ФАЙЛА И ПРОВЕРКА ===
let importedFileData = null;

async function handleBookFileImport(inputEl) {
  const file = inputEl.files?.[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('file', file);

  const panel = document.getElementById('importResultPanel');
  const heading = document.getElementById('importFileHeading');
  const statusBox = document.getElementById('importCheckStatus');
  panel?.classList.remove('hidden');
  if (heading) heading.textContent = `Обработка файла «${file.name}»...`;
  if (statusBox) statusBox.textContent = 'Разбираем главы и проверяем текст...';

  try {
    const res = await fetch('/api/import_book_file', { method: 'POST', body: formData });
    const data = await res.json();
    inputEl.value = '';

    if (!res.ok) {
      if (heading) heading.textContent = 'Ошибка импорта';
      if (statusBox) statusBox.innerHTML = `<span style="color:#f87171;">${data.reason || 'Не удалось прочитать файл'}</span>`;
      return;
    }

    importedFileData = data;
    if (heading) {
      heading.textContent = `«${data.detected_title}» • Найдено глав: ${data.chapters.length} (${data.total_chars.toLocaleString('ru-RU')} зн.)`;
    }

    // Если поле названия новой книги пустое — подставляем название из файла
    const titleInput = document.getElementById('bookTitle');
    if (titleInput && !titleInput.value.trim()) {
      titleInput.value = data.detected_title;
    }

    // Выводим результат проверки
    if (data.check_passed) {
      statusBox.innerHTML = `<span style="color:#10b981; font-weight:600;">✓ Проверка пройдена:</span> дубликатов и запрещённого контента не обнаружено.`;
    } else {
      statusBox.innerHTML = `<span style="color:#f59e0b; font-weight:600;">⚠️ Замечания проверки:</span> ${data.warnings.join(' ')}`;
    }

    const picker = document.getElementById('importChapterPicker');
    if (picker) {
      picker.innerHTML = data.chapters.map((ch, idx) =>
        `<option value="${idx}">${ch.title} (${ch.chars_count.toLocaleString('ru-RU')} зн.)</option>`
      ).join('');
    }

    // Если глава всего одна — сразу вставляем её в редактор
    if (data.chapters.length === 1) {
      loadSelectedImportedChapter();
    }
  } catch {
    if (statusBox) statusBox.textContent = 'Ошибка связи с сервером при загрузке файла.';
  }
}

function loadSelectedImportedChapter() {
  if (!importedFileData?.chapters?.length) return;
  const idx = Number(document.getElementById('importChapterPicker')?.value || 0);
  const ch = importedFileData.chapters[idx];
  if (!ch) return;

  const titleInput = document.getElementById('chapterTitleInput');
  const editor = document.getElementById('bookWordEditor');
  if (titleInput) titleInput.value = ch.title;
  if (editor) {
    editor.innerHTML = ch.content_html;
    updateEditorStats();
  }
}

async function bulkUploadImportedChapters() {
  if (!requireAuth() || !importedFileData?.chapters?.length) return;

  // Переключаем в режим «Добавить главу», чтобы выбрать целевую книгу, если ещё не выбрана
  if (studioMode !== 'chapter') {
    switchStudioMode('chapter');
  }

  const bookId = document.getElementById('studioExistingBookSelect')?.value;
  if (!bookId) {
    alert('Сначала создайте книгу (название, жанр и обложку) или выберите существующую в списке слева!');
    return;
  }

  const btn = document.getElementById('bulkImportAllBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Загружаем главы...'; }

  try {
    const res = await fetch(`/api/books/${bookId}/bulk_chapters`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapters: importedFileData.chapters })
    });
    const data = await res.json();
    if (res.ok) {
      await loadAllData();
      document.getElementById('importResultPanel')?.classList.add('hidden');
      alert(`✅ Успешно загружено глав: ${data.added_count}!`);
    } else {
      alert(data.reason || 'Ошибка массовой загрузки');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Загрузить все главы в книгу разом'; }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const editor = document.getElementById('bookWordEditor');
  if (editor) {
    const savedDraft = localStorage.getItem('verblume_editor_draft');
    if (savedDraft) {
      editor.innerHTML = savedDraft;
    }
    updateEditorStats();
    editor.addEventListener('input', updateEditorStats);
  }
});
// === ИЕРАРХИЯ ЖАНРОВ И БЫСТРЫЙ ПОИСК ===
const GENRE_TREE = {
  'Фэнтези': [
    'Эпическое фэнтези', 'Тёмное фэнтези', 'Городское фэнтези', 'Славянское фэнтези',
    'Скандинавское фэнтези', 'Восточное фэнтези', 'Кельтское фэнтези', 'Магическая академия',
    'Бояръ-аниме', 'Уся и Сянься (Культивация)', 'Бытовое фэнтези', 'Некромантия',
    'Драконы и всадники', 'Вампиры и оборотни', 'Ведьмы и ковены', 'Героическое фэнтези',
    'Юмористическое фэнтези', 'Сказочное фэнтези', 'Технофэнтези', 'Мифологическое фэнтези'
  ],
  'Фантастика и ЛитРПГ': [
    'ЛитРПГ', 'РеалРПГ', 'Киберпанк', 'Космическая фантастика', 'Космоопера',
    'Твёрдая научная фантастика', 'Хронофантастика', 'Попаданцы в магические миры',
    'Попаданцы во времени', 'Альтернативная история', 'Стимпанк', 'Дизельпанк',
    'Биопанк', 'Соларпанк', 'Меха и гигантские роботы', 'Виртуальная реальность',
    'Антиутопия', 'Утопия', 'ИИ и нейросети', 'Первый контакт'
  ],
  'Постапокалипсис и Выживание': [
    'Классический постапокалипсис', 'Зомби-апокалипсис', 'S.T.A.L.K.E.R. / Зона',
    'Ядерная зима', 'Экологическая катастрофа', 'Выживание в дикой природе',
    'Робинзонада', 'Королевская битва', 'Бункеры и убежища', 'Мир после пандемии'
  ],
  'Триллер и Хоррор': [
    'Психологический триллер', 'Хоррор / Ужасы', 'Мистика', 'Лавкрафтовский ужас',
    'Слэшер', 'Готика', 'Паранормальное', 'Медицинский триллер',
    'Технотриллер', 'Шпионский триллер', 'Оккультизм и секты'
  ],
  'Детектив и Криминал': [
    'Классический детектив', 'Нуар', 'Криминальный роман', 'Полицейский детектив',
    'Исторический детектив', 'Фэнтези-детектив', 'Уютный детектив',
    'Судебная драма', 'Ограбления и аферы', 'Мафия и синдикаты'
  ],
  'Романтика и Отношения': [
    'Современный любовный роман', 'Романтическое фэнтези (Ромфант)', 'От ненависти до любви',
    'Служебный роман', 'Дарк-романс', 'Исторический любовный роман',
    'Курортный роман', 'Второй шанс', 'Фейковые отношения', 'Спортивная романтика'
  ],
  'Молодёжная проза (YA)': [
    'Young Adult (YA)', 'Школьная / Студенческая драма', 'Дарк Академия',
    'Светлая Академия', 'Подростковый триллер', 'Первая любовь и взросление',
    'Неформалы и уличная культура'
  ],
  'Проза и Драма': [
    'Психологическая драма', 'Социальная драма', 'Семейная сага', 'Исторический роман',
    'Военная проза', 'Производственный роман', 'Магический реализм',
    'Философская проза', 'Сатира и чёрный юмор', 'Повседневность (Slice of Life)'
  ],
  'Приключения и Экшн': [
    'Приключения и экспедиции', 'Морские приключения и пираты', 'Вестерн',
    'Роуд-муви', 'Боевик и спецслужбы', 'Охота за сокровищами', 'Исторические приключения'
  ],
  'Комиксы и Манга': [
    'Комиксы и Графические романы', 'Манга (японский стиль)', 'Манхва (корейский стиль)',
    'Маньхуа (китайский стиль)', 'Вебтун (вертикальный формат)', 'Исекай-комикс'
  ],
  'Малая проза и Нон-фикшн': [
    'Сборник рассказов', 'Поэзия и стихи', 'Фанфикшн', 'Биографии и мемуары',
    'Психология и саморазвитие', 'Научпоп и история', 'Сценарии и пьесы'
  ]
};

let selectedMainGenres = new Set();
let selectedSubgenres = new Set();
let expandedMainGenres = new Set();

function openGenreDropdown() {
  const dropdown = document.getElementById('genreAccordionDropdown');
  const input = document.getElementById('inlineGenreSearch');
  if (!dropdown) return;
  dropdown.classList.remove('hidden');
  renderGenreAccordion(input ? input.value : '');
}

function toggleMainGenreExpand(mainGenre, event) {
  event.stopPropagation();
  if (expandedMainGenres.has(mainGenre)) {
    expandedMainGenres.delete(mainGenre);
  } else {
    expandedMainGenres.add(mainGenre);
  }
  const input = document.getElementById('inlineGenreSearch');
  renderGenreAccordion(input ? input.value : '');
}

function toggleMainGenreSelect(mainGenre, event) {
  event.stopPropagation();
  if (selectedMainGenres.has(mainGenre)) {
    selectedMainGenres.delete(mainGenre);
    (GENRE_TREE[mainGenre] || []).forEach(s => selectedSubgenres.delete(s));
  } else {
    selectedMainGenres.add(mainGenre);
    expandedMainGenres.add(mainGenre);
  }
  renderSelectedGenres();
  const input = document.getElementById('inlineGenreSearch');
  renderGenreAccordion(input ? input.value : '');
}

function toggleSubgenreSelect(mainGenre, subGenre, event) {
  event.stopPropagation();
  if (selectedSubgenres.has(subGenre)) {
    selectedSubgenres.delete(subGenre);
  } else {
    selectedSubgenres.add(subGenre);
    selectedMainGenres.add(mainGenre);
  }
  renderSelectedGenres();
  const input = document.getElementById('inlineGenreSearch');
  renderGenreAccordion(input ? input.value : '');
}

function filterGenreAccordion(query) {
  openGenreDropdown();
  renderGenreAccordion(query);
}

function renderGenreAccordion(filterQuery = '') {
  const dropdown = document.getElementById('genreAccordionDropdown');
  if (!dropdown) return;

  const q = filterQuery.trim().toLowerCase();
  let html = '';

  for (const [mainGenre, subList] of Object.entries(GENRE_TREE)) {
    const mainMatches = mainGenre.toLowerCase().includes(q);
    const matchingSubs = q ? subList.filter(s => s.toLowerCase().includes(q)) : subList;

    if (q && !mainMatches && matchingSubs.length === 0) continue;

    const isExpanded = q ? true : expandedMainGenres.has(mainGenre);
    const isMainSelected = selectedMainGenres.has(mainGenre);

    html += `
      <div class="acc-main-row" onclick="toggleMainGenreExpand('${mainGenre}', event)">
        <div class="acc-main-left">
          <input type="checkbox" ${isMainSelected ? 'checked' : ''} onclick="toggleMainGenreSelect('${mainGenre}', event)" style="width: auto; cursor: pointer;">
          <span>${mainGenre}</span>
        </div>
        <button type="button" class="acc-expand-btn">${isExpanded ? '▲ Свернуть' : `▼ Поджанры (${subList.length})`}</button>
      </div>
    `;

    if (isExpanded) {
      const subsToShow = mainMatches ? subList : matchingSubs;
      html += `
        <div class="acc-sub-list">
          ${subsToShow.map(sub => `
            <span class="acc-sub-pill ${selectedSubgenres.has(sub) ? 'selected' : ''}"
                  onclick="toggleSubgenreSelect('${mainGenre}', '${sub}', event)">
              ${sub}
            </span>
          `).join('')}
        </div>
      `;
    }
  }

  dropdown.innerHTML = html || `<div style="padding: 12px; color: var(--text-muted); font-size: 13px;">Ничего не найдено</div>`;
}

function renderSelectedGenres() {
  const inlineBox = document.getElementById('selectedGenresInline');
  const hiddenMain = document.getElementById('bookGenre');
  const hiddenSub = document.getElementById('bookSubgenre');
  const searchInput = document.getElementById('inlineGenreSearch');
  if (!inlineBox) return;

  const mains = Array.from(selectedMainGenres);
  const subs = Array.from(selectedSubgenres);

  hiddenMain.value = mains.join(', ');
  hiddenSub.value = subs.join(', ');

  searchInput.placeholder = (mains.length === 0 && subs.length === 0)
    ? 'Жанры и поджанры (нажмите для выбора)...'
    : 'Добавить ещё...';

  const mainChips = mains.map(m => `
    <span class="genre-chip">${m} <button type="button" onclick="toggleMainGenreSelect('${m}', event)">×</button></span>
  `).join('');

  const subChips = subs.map(s => `
    <span class="genre-chip sub">${s} <button type="button" onclick="removeSingleSubgenre('${s}', event)">×</button></span>
  `).join('');

  inlineBox.innerHTML = mainChips + subChips;
}

function removeSingleSubgenre(subGenre, event) {
  event.stopPropagation();
  selectedSubgenres.delete(subGenre);
  renderSelectedGenres();
  const input = document.getElementById('inlineGenreSearch');
  renderGenreAccordion(input ? input.value : '');
}

document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('genreMultiselectWrapper');
  const dropdown = document.getElementById('genreAccordionDropdown');
  if (wrapper && dropdown && !wrapper.contains(e.target)) {
    dropdown.classList.add('hidden');
  }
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
// === ЕДИНАЯ СТРОКА МУЛЬТИВЫБОРА СТИЛЯ НАПИСАНИЯ ===
const WRITING_STYLES_GROUPS = {
  'Подача и энергетика': [
    '📖 Традиционный',
    '🔥 Агрессивный / Жёсткий',
    '⚡ Динамичный / Экшн',
    '🗣️ Свободный / Разговорный',
    '▫️ Минимализм'
  ],
  'Атмосфера и настроение': [
    '🖤 Мрачный / Дарк',
    '🧠 Психологический / Напряжённый',
    '😏 Ироничный / Сарказм',
    '🌸 Лирический / Романтичный',
    '✨ Сказочный / Притчевый'
  ],
  'Форма и глубина': [
    '🎬 Кинематографичный',
    '🌌 Философский / Глубокий',
    '🌀 Поток сознания / Авангард',
    '📜 Документальный / Хроника'
  ]
};

let selectedWritingStyles = new Set();

function openStyleDropdown() {
  const dropdown = document.getElementById('styleAccordionDropdown');
  const input = document.getElementById('inlineStyleSearch');
  if (!dropdown) return;
  dropdown.classList.remove('hidden');
  renderStyleDropdown(input ? input.value : '');
}

function filterStyleDropdown(query) {
  openStyleDropdown();
  renderStyleDropdown(query);
}

function toggleWritingStyle(styleName, event) {
  event.stopPropagation();
  if (selectedWritingStyles.has(styleName)) {
    selectedWritingStyles.delete(styleName);
  } else {
    selectedWritingStyles.add(styleName);
  }
  renderSelectedStyles();
  const input = document.getElementById('inlineStyleSearch');
  renderStyleDropdown(input ? input.value : '');
}

function renderStyleDropdown(filterQuery = '') {
  const dropdown = document.getElementById('styleAccordionDropdown');
  if (!dropdown) return;

  const q = filterQuery.trim().toLowerCase();
  let html = '';

  for (const [groupName, stylesList] of Object.entries(WRITING_STYLES_GROUPS)) {
    const filtered = q ? stylesList.filter(s => s.toLowerCase().includes(q)) : stylesList;
    if (filtered.length === 0) continue;

    html += `
      <div class="acc-main-row" style="cursor: default; background: var(--bg-hover);">
        <span style="font-size: 11px; text-transform: uppercase; color: var(--text-muted);">${groupName}</span>
      </div>
      <div class="acc-sub-list" style="padding-left: 12px;">
        ${filtered.map(st => `
          <span class="acc-sub-pill ${selectedWritingStyles.has(st) ? 'selected' : ''}"
                onclick="toggleWritingStyle('${st}', event)">
            ${st}
          </span>
        `).join('')}
      </div>
    `;
  }

  dropdown.innerHTML = html || `<div style="padding: 12px; color: var(--text-muted); font-size: 13px;">Стиль не найден</div>`;
}

function renderSelectedStyles() {
  const inlineBox = document.getElementById('selectedStylesInline');
  const hiddenInput = document.getElementById('bookStyle');
  const searchInput = document.getElementById('inlineStyleSearch');
  if (!inlineBox) return;

  const arr = Array.from(selectedWritingStyles);
  hiddenInput.value = arr.length > 0 ? arr.join(', ') : '📖 Традиционный';

  searchInput.placeholder = arr.length === 0
    ? 'Стиль написания (нажмите, чтобы выбрать)...'
    : 'Добавить стиль...';

  inlineBox.innerHTML = arr.map(st => `
    <span class="genre-chip">${st} <button type="button" onclick="toggleWritingStyle('${st}', event)">×</button></span>
  `).join('');
}

document.addEventListener('click', (e) => {
  const wrapper = document.getElementById('styleMultiselectWrapper');
  const dropdown = document.getElementById('styleAccordionDropdown');
  if (wrapper && dropdown && !wrapper.contains(e.target)) {
    dropdown.classList.add('hidden');
  }
});
async function saveAccountStatuses() {
  if (!requireAuth()) return;
  const user = getCurrentUser();

  const checked = Array.from(document.querySelectorAll('#statusSelectorGrid input[type="checkbox"]:checked'))
    .map(cb => cb.value);

  const statusesStr = checked.length > 0 ? checked.join(', ') : '👤 Читатель';
  const bioStr = document.getElementById('accountBioInput').value.trim();

  const res = await fetch('/api/update_statuses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: user.name, statuses: statusesStr, bio: bioStr })
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.reason);
    return;
  }

  appData.currentUser = data.user;
  localStorage.setItem('booktok_user', JSON.stringify(data.user));
  await loadAllData();
  alert('✅ Статусы аккаунта и описание сохранены!');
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
  updateProfileUI();
  alert('✅ Статусы аккаунта и описание сохранены!');
}

// === УПРАВЛЕНИЕ БЛОГОМ В СТУДИИ АВТОРА ===
function refreshStudioSeriesSelectors() {
  const user = getCurrentUser();
  const dl = document.getElementById('allUsersDatalist');
  if (dl) {
    dl.innerHTML = (appData.users || [])
      .filter(u => u.username !== user.name)
      .map(u => `<option value="${u.username}">`)
      .join('');
  }

  const sel = document.getElementById('bookSeriesSelect');
  if (sel) {
    const mySeries = (appData.series || []).filter(s => s.author === user.name || s.coauthor === user.name || user.isAdmin);
    sel.innerHTML = '<option value="0">Без цикла (одиночная книга)</option>' +
      mySeries.map(s => `<option value="${s.id}">Цикл: ${s.title}</option>`).join('');
  }
}

function switchStudioSection(section) {
  ['books', 'series', 'manage', 'blog'].forEach(tab => {
    const cap = tab.charAt(0).toUpperCase() + tab.slice(1);
    document.getElementById(`studioTab${cap}`)?.classList.toggle('active', section === tab);
  });

  document.getElementById('studioBooksSection')?.classList.toggle('hidden', section !== 'books');
  document.getElementById('studioSeriesSection')?.classList.toggle('hidden', section !== 'series');
  document.getElementById('studioManageSection')?.classList.toggle('hidden', section !== 'manage');
  document.getElementById('studioBlogSection')?.classList.toggle('hidden', section !== 'blog');

  refreshStudioSeriesSelectors();
  if (section === 'series') renderStudioSeries();
  if (section === 'manage') renderStudioManageBooks();
  if (section === 'blog') renderStudioBlog();
}

function renderStudioSeries() {
  const box = document.getElementById('studioMySeriesList');
  if (!box) return;
  const user = getCurrentUser();
  const mySeries = (appData.series || []).filter(s => s.author === user.name || s.coauthor === user.name || user.isAdmin);

  if (!mySeries.length) {
    box.innerHTML = '<span class="muted-text">У вас пока нет циклов. Создайте первый цикл слева, чтобы подключать к нему книги!</span>';
    return;
  }

  box.innerHTML = mySeries.map(s => {
    const booksInSeries = (appData.books || [])
      .filter(b => Number(b.series_id) === Number(s.id))
      .sort((a, b) => (a.series_num || 1) - (b.series_num || 1));

    return `
      <div class="card" style="background: var(--bg-main); margin-bottom: 10px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div>
            <strong style="font-size:15px;">📚 ${s.title}</strong>
            <div class="muted-text" style="font-size:12px;">Авторы: ${s.author}${s.coauthor ? ` и ${s.coauthor}` : ''}</div>
            ${s.description ? `<p style="font-size:12.5px; margin:6px 0;">${s.description}</p>` : ''}
          </div>
          <button type="button" class="btn danger" onclick="deleteSeriesItem(${s.id})">Удалить</button>
        </div>
        <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-color); font-size:12.5px;">
          ${booksInSeries.length
            ? booksInSeries.map(b => `<div>• <strong>Том ${b.series_num || 1}:</strong> <span style="cursor:pointer; text-decoration:underline dotted;" onclick="openBookPage(${b.id})">${b.title}</span></div>`).join('')
            : '<span class="muted-text">Пока нет подключённых книг. Выберите этот цикл при создании или редактировании книги.</span>'}
        </div>
      </div>
    `;
  }).join('');
}

async function deleteSeriesItem(seriesId) {
  if (!confirm('Удалить цикл? Книги останутся на сайте, но станут одиночными.')) return;
  const res = await fetch(`/api/series/${seriesId}`, { method: 'DELETE' });
  if (res.ok) {
    await loadAllData();
    renderStudioSeries();
  }
}

function toggleQuickSeriesBox(prefix) {
  const box = document.getElementById(`quickSeriesBox-${prefix}`);
  if (!box) return;
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) {
    document.getElementById(`quickSeriesTitle-${prefix}`)?.focus();
  }
}

async function submitQuickSeries(prefix) {
  if (!requireAuth()) return;
  const input = document.getElementById(`quickSeriesTitle-${prefix}`);
  const title = input?.value.trim();
  if (!title) {
    alert('Введите название цикла!');
    return;
  }

  const user = getCurrentUser();
  const coauthor = prefix === 'new'
    ? (document.getElementById('bookCoauthor')?.value.trim() || '')
    : (document.getElementById('editBookCoauthor')?.value.trim() || '');

  const res = await fetch('/api/series', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, author: user.name, coauthor, description: '' })
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.reason || 'Ошибка создания цикла');
    return;
  }

  input.value = '';
  document.getElementById(`quickSeriesBox-${prefix}`)?.classList.add('hidden');
  await loadAllData();

  // Автоматически выбираем созданный цикл в нужном списке
  const targetSelect = document.getElementById(prefix === 'new' ? 'bookSeriesSelect' : 'editBookSeriesId');
  if (targetSelect && data.series_id) {
    if (prefix === 'edit') {
      const opt = document.createElement('option');
      opt.value = data.series_id;
      opt.textContent = title;
      targetSelect.appendChild(opt);
    }
    targetSelect.value = String(data.series_id);
  }
}

function toggleQuickSeriesBox(prefix) {
  const box = document.getElementById(`quickSeriesBox-${prefix}`);
  if (!box) return;
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) {
    document.getElementById(`quickSeriesTitle-${prefix}`)?.focus();
  }
}

async function submitQuickSeries(prefix) {
  if (!requireAuth()) return;
  const input = document.getElementById(`quickSeriesTitle-${prefix}`);
  const title = input?.value.trim();
  if (!title) {
    alert('Введите название цикла!');
    return;
  }

  const user = getCurrentUser();
  const coauthor = prefix === 'new'
    ? (document.getElementById('bookCoauthor')?.value.trim() || '')
    : (document.getElementById('editBookCoauthor')?.value.trim() || '');

  const res = await fetch('/api/series', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, author: user.name, coauthor, description: '' })
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data.reason || 'Ошибка создания цикла');
    return;
  }

  input.value = '';
  document.getElementById(`quickSeriesBox-${prefix}`)?.classList.add('hidden');
  await loadAllData();

  // Автоматически выбираем созданный цикл в нужном списке
  const targetSelect = document.getElementById(prefix === 'new' ? 'bookSeriesSelect' : 'editBookSeriesId');
  if (targetSelect && data.series_id) {
    if (prefix === 'edit') {
      const opt = document.createElement('option');
      opt.value = data.series_id;
      opt.textContent = title;
      targetSelect.appendChild(opt);
    }
    targetSelect.value = String(data.series_id);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('createSeriesForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const user = getCurrentUser();
    const res = await fetch('/api/series', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: document.getElementById('newSeriesTitle').value,
        author: user.name,
        coauthor: document.getElementById('newSeriesCoauthor').value,
        description: document.getElementById('newSeriesDesc').value
      })
    });
    if (res.ok) {
      e.target.reset();
      await loadAllData();
      renderStudioSeries();
      alert('✅ Цикл создан! Теперь к нему можно подключать книги.');
    }
  });
});

function renderStudioManageBooks() {
  const box = document.getElementById('studioMyBooksManageList');
  if (!box) return;
  const user = getCurrentUser();
  const myBooks = (appData.books || []).filter(b => b.author === user.name || b.coauthor === user.name || user.isAdmin);

  if (!myBooks.length) {
    box.innerHTML = '<p class="muted-text">У вас пока нет опубликованных книг. Создайте первую во вкладке «Публикация».</p>';
    return;
  }

  box.innerHTML = myBooks.map(b => `
    <div class="card" style="background: var(--bg-main); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
      <div style="display: flex; align-items: center; gap: 12px; min-width: 220px;">
        <div style="width: 48px; height: 68px; border-radius: 8px; background: ${b.color || '#e67700'}; overflow: hidden; flex-shrink: 0; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700;">
          ${b.cover_file ? `<img src="/static/covers/${b.cover_file}" style="width:100%;height:100%;object-fit:cover;">` : b.title.charAt(0)}
        </div>
        <div>
          <strong>${b.title}</strong>
          ${b.series_name ? `<div style="font-size:11.5px; color:var(--accent);">Цикл: ${b.series_name} (№${b.series_num || 1})</div>` : ''}
          <div class="muted-text" style="font-size:12px;">${b.genre} • ${b.chapters_count || 1} гл. • ${(b.chars_count || 0).toLocaleString('ru-RU')} зн.</div>
        </div>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="btn primary" style="padding: 6px 12px; font-size: 12px;" onclick="openEditBookModal(${b.id})">✏️ Редактировать книгу и главы</button>
        <button type="button" class="btn danger" style="padding: 6px 10px; font-size: 12px;" onclick="deleteAuthorBook(${b.id})">Удалить</button>
      </div>
    </div>
  `).join('');
}

async function openEditBookModal(bookId) {
  const modal = document.getElementById('editBookModal');
  const body = document.getElementById('editBookModalBody');
  const titleEl = document.getElementById('editBookModalTitle');
  if (!modal || !body) return;

  modal.classList.remove('hidden');
  body.innerHTML = '<div class="muted-text">Загрузка данных книги и глав...</div>';

  const res = await fetch(`/api/book_page/${bookId}`);
  const data = await res.json();
  const book = data.book;
  const chapters = (data.chapters || []).filter(c => c.id !== 0);

  if (titleEl) titleEl.textContent = `Редактирование: «${book.title}»`;

  body.innerHTML = `
    <form id="saveBookMetaForm" class="stack-form" style="margin-top:0;">
      <label class="muted-text">Название книги:
        <input type="text" id="editBookTitle" value="${book.title}" required>
      </label>
      <label class="muted-text">Соавтор (никнейм):
        <input type="text" id="editBookCoauthor" list="allUsersDatalist" value="${book.coauthor || ''}" placeholder="Никнейм соавтора">
      </label>
      <div style="display: grid; grid-template-columns: 1fr 42px 74px; gap: 6px; align-items: end;">
        <label class="muted-text">Подключить к циклу:
          <select id="editBookSeriesId">
            <option value="0">Без цикла</option>
            ${(appData.series || [])
              .filter(s => s.author === book.author || s.coauthor === book.author || s.author === getCurrentUser().name || getCurrentUser().isAdmin)
              .map(s => `<option value="${s.id}" ${Number(book.series_id) === Number(s.id) ? 'selected' : ''}>${s.title}</option>`)
              .join('')}
          </select>
        </label>
        <button type="button" class="btn secondary" style="height: 41px; padding: 0; font-size: 16px; font-weight: 700;" title="Создать новый цикл" onclick="toggleQuickSeriesBox('edit')">+</button>
        <label class="muted-text">Том №:
          <input type="number" id="editBookSeriesNum" min="1" value="${book.series_num || 1}">
        </label>
      </div>

      <div id="quickSeriesBox-edit" class="hidden" style="background: var(--bg-main); border: 1px solid var(--accent); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong style="font-size: 12.5px;">Новый цикл книг</strong>
          <button type="button" class="close-banner" style="font-size: 13px;" onclick="toggleQuickSeriesBox('edit')">✕</button>
        </div>
        <input type="text" id="quickSeriesTitle-edit" placeholder="Название нового цикла...">
        <button type="button" class="btn primary" style="padding: 7px 12px; font-size: 12px;" onclick="submitQuickSeries('edit')">Создать и выбрать</button>
      </div>
      <label class="muted-text">Жанры (через запятую):
        <input type="text" id="editBookGenre" value="${book.genre || ''}" required>
      </label>
      <label class="muted-text">Новая обложка (.jpg, .png):
        <input type="file" id="editBookCover" accept="image/*">
      </label>
      <label class="muted-text">Аннотация:
        <textarea id="editBookDesc" rows="3">${book.description || ''}</textarea>
      </label>
      <label class="muted-text">Отрывок-тизер для шортсов:
        <textarea id="editBookTeaser" rows="2">${book.teaser || ''}</textarea>
      </label>
      <button type="submit" class="btn primary">💾 Сохранить параметры книги</button>
    </form>

    <hr style="margin: 18px 0; border: none; border-top: 1px solid var(--border-color);">
    <h4 style="margin-bottom: 10px;">Оглавление и правка глав (${chapters.length})</h4>
    <div id="editBookChaptersList" class="trending-list" style="margin-top:0;">
      ${!chapters.length ? '<span class="muted-text">Отдельных глав пока нет.</span>' : chapters.map(ch => `
        <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; gap:8px; cursor:default;">
          <span><strong>Глава ${ch.chapter_num}:</strong> ${ch.title}</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn secondary" style="padding:4px 10px; font-size:11.5px;" onclick="openChapterInlineEditor(${ch.id}, ${bookId})">Править текст</button>
            <button type="button" class="btn danger" style="padding:4px 8px; font-size:11.5px;" onclick="deleteSingleChapter(${ch.id}, ${bookId})">✕</button>
          </div>
        </div>
      `).join('')}
    </div>
    <div id="inlineChapterEditorBox" class="hidden" style="margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border-color);"></div>
  `;

  window._editingChaptersCache = chapters;

  document.getElementById('saveBookMetaForm').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('title', document.getElementById('editBookTitle').value);
    fd.append('coauthor', document.getElementById('editBookCoauthor').value);
    fd.append('series_id', document.getElementById('editBookSeriesId').value);
    fd.append('series_num', document.getElementById('editBookSeriesNum').value);
    fd.append('genre', document.getElementById('editBookGenre').value);
    fd.append('description', document.getElementById('editBookDesc').value);
    fd.append('teaser', document.getElementById('editBookTeaser').value);
    const cov = document.getElementById('editBookCover');
    if (cov && cov.files.length > 0) fd.append('cover', cov.files[0]);

    const r = await fetch(`/api/books/${bookId}/manage`, { method: 'POST', body: fd });
    if (r.ok) {
      await loadAllData();
      renderStudioManageBooks();
      alert('✅ Изменения книги сохранены!');
    }
  };
}

function openChapterInlineEditor(chapterId, bookId) {
  const ch = (window._editingChaptersCache || []).find(c => c.id === chapterId);
  const box = document.getElementById('inlineChapterEditorBox');
  if (!ch || !box) return;

  box.classList.remove('hidden');
  box.innerHTML = `
    <h4 style="margin-bottom:8px;">Редактирование главы</h4>
    <input type="text" id="inlineEditChTitle" value="${ch.title}" style="margin-bottom:8px;">
    <div id="inlineEditChHtml" contenteditable="true" class="word-sheet" style="min-height:220px; max-height:320px; padding:14px; border:1px solid var(--border-color); border-radius:12px; margin-bottom:10px;">${ch.content_html}</div>
    <div style="display:flex; gap:8px;">
      <button type="button" class="btn primary" onclick="saveInlineChapterEdit(${chapterId}, ${bookId})">Сохранить главу</button>
      <button type="button" class="btn secondary" onclick="document.getElementById('inlineChapterEditorBox').classList.add('hidden')">Отмена</button>
    </div>
  `;
}

async function saveInlineChapterEdit(chapterId, bookId) {
  const title = document.getElementById('inlineEditChTitle')?.value.trim() || 'Глава';
  const htmlEl = document.getElementById('inlineEditChHtml');
  const content_html = htmlEl?.innerHTML || '';
  const chars_count = (htmlEl?.innerText || '').trim().length;

  const res = await fetch(`/api/chapters/${chapterId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content_html, chars_count })
  });
  if (res.ok) {
    await loadAllData();
    openEditBookModal(bookId);
    alert('✅ Текст главы обновлён!');
  }
}

async function deleteSingleChapter(chapterId, bookId) {
  if (!confirm('Удалить эту главу из книги?')) return;
  const res = await fetch(`/api/chapters/${chapterId}`, { method: 'DELETE' });
  if (res.ok) {
    await loadAllData();
    openEditBookModal(bookId);
  }
}

async function deleteAuthorBook(bookId) {
  if (!confirm('Точно удалить всю книгу вместе со всеми главами и чатом?')) return;
  const res = await fetch(`/api/books/${bookId}/manage`, { method: 'DELETE' });
  if (res.ok) {
    await loadAllData();
    renderStudioManageBooks();
  }
}

function renderStudioBlog() {
  const user = getCurrentUser();
  if (!user) return;

  const bookSel = document.getElementById('studioBlogBookSelect');
  if (bookSel) {
    bookSel.innerHTML = '<option value="">Без привязки к книге</option>' +
      appData.books.map(b => `<option value="${b.id}">${b.title}</option>`).join('');
  }

  const myPosts = appData.posts.filter(p => p.user_name === user.name);
  const totalLikes = myPosts.reduce((sum, p) => sum + (p.likes || 0), 0);

  const statsEl = document.getElementById('studioBlogStats');
  if (statsEl) statsEl.textContent = `Записей: ${myPosts.length} • Лайков: ${totalLikes}`;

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
    box.innerHTML = (!data.comments || data.comments.length === 0)
      ? `<span class="muted-text" style="font-size:12px;">Комментариев пока нет.</span>`
      : data.comments.map(c => `<div style="font-size:12px; margin-bottom:6px;"><strong>${c.user_name}</strong> <span class="muted-text">(${c.created_at})</span>: ${c.text}</div>`).join('');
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
      if (res.ok) { cancelEditBlogPost(); await loadAllData(); renderStudioBlog(); }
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
      if (res.ok) { cancelEditBlogPost(); await loadAllData(); renderStudioBlog(); }
    }
  });

  // Создание нового сообщества (группы)
  document.getElementById('createGroupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const user = getCurrentUser();
    const res = await fetch('/api/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('newGroupName').value,
        description: document.getElementById('newGroupDesc').value,
        color: document.getElementById('newGroupColor').value,
        creator: user.name
      })
    });
    const data = await res.json();
    if (!res.ok) { alert(data.reason || 'Ошибка создания группы'); return; }
    e.target.reset();
    closeCreateGroupModal();
    await loadAllData();
    openCommunityPage('group', data.group_id);
  });

  // Публикация поста на стене сообщества
  document.getElementById('communityPostForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth() || !currentCommunity || currentCommunity.type !== 'group') return;
    const user = getCurrentUser();
    const content = document.getElementById('communityPostContent').value.trim();
    if (!content) return;

    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_name: user.name,
        user_role: user.isAdmin ? 'Администратор' : (user.isAuthor ? 'Автор' : 'Читатель'),
        group_id: currentCommunity.id,
        content
      })
    });
    if (res.ok) {
      document.getElementById('communityPostContent').value = '';
      await loadAllData();
      renderCommunityPage();
    }
  });
});

// === ЧАСТЬ 1: 2.5D-КОТИК БЛУМ, ШАПОЧКИ И ОБЛАЧКО ===
let bloomState = JSON.parse(localStorage.getItem('verblume_bloom_state') || 'null') || {
  fish: 3, xp: 0, hunger: 80, mood: 85, hat: 'none', isSleeping: false
};

function saveBloomState() {
  localStorage.setItem('verblume_bloom_state', JSON.stringify(bloomState));
  if (typeof updateBloomCareUI === 'function') updateBloomCareUI();
}

function getBloomLevel() {
  return Math.floor((bloomState.xp || 0) / 30) + 1;
}

const BLOOM_HATS = [
  { id: 'none', name: 'Без шапочки', minLvl: 1 },
  { id: 'glasses', name: 'Очки читателя', minLvl: 1 },
  { id: 'scarf', name: 'Уютный шарфик', minLvl: 1 },
  { id: 'beret', name: 'Берет писателя', minLvl: 2 },
  { id: 'wizard', name: 'Шляпа мага', minLvl: 3 },
  { id: 'crown', name: 'Корона книголюба', minLvl: 4 }
];

let bloom3D = { isReadingBook: false, readingBookObj: null, isLaserActive: false };

function toggleCatMinimized(minimize) {
  localStorage.setItem('verblume_cat_minimized', minimize ? '1' : '0');
  if (minimize) {
    hideMascotBubble();
    document.getElementById('mascotChatBox')?.classList.add('hidden');
  }
  applyCatVisibilitySettings();
}

function initCat3DModel() {
  const stage = document.getElementById('cat3dBtn');
  if (!stage || stage.dataset.ready) return;
  stage.dataset.ready = '1';

  // Сбрасываем старые координаты перетаскивания, чтобы котик сидел ровно в углу
  localStorage.removeItem('verblume_cat_pos');
  const widget = document.getElementById('mascotWidget');
  if (widget) {
    widget.style.left = '';
    widget.style.top = '';
    widget.style.right = '';
    widget.style.bottom = '';
  }

  applyBloomHatMesh();


  window.addEventListener('mousemove', (e) => {
    if (bloom3D.isLaserActive) {
      const dot = document.getElementById('bloomLaserDot');
      if (dot) { dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`; }
    }
    if (bloomState.isSleeping || bloom3D.isReadingBook) return;

    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 280));
    const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 280));

    const shiftX = (dx * 2.8).toFixed(1);
    const shiftY = (dy * 2.2).toFixed(1);
    document.getElementById('bloomPupilL')?.setAttribute('transform', `translate(${shiftX}, ${shiftY})`);
    document.getElementById('bloomPupilR')?.setAttribute('transform', `translate(${shiftX}, ${shiftY})`);
  }, { passive: true });

  setInterval(() => {
    if (bloomState.isSleeping) return;
    setBloomEyesClosed(true);
    setTimeout(() => { if (!bloomState.isSleeping) setBloomEyesClosed(false); }, 160);
  }, 4200);
}

function setBloomEyesClosed(closed) {
  const norm = document.getElementById('bloomEyesNormal');
  const clos = document.getElementById('bloomEyesClosed');
  if (norm) norm.style.display = closed ? 'none' : 'inline';
  if (clos) clos.style.display = closed ? 'inline' : 'none';
}

function triggerBloomJump() {
  const stage = document.getElementById('cat3dBtn');
  if (!stage) return;
  stage.classList.remove('is-jumping');
  void stage.offsetWidth;
  stage.classList.add('is-jumping');
}

function applyBloomHatMesh() {
  const isStudio = document.body.dataset.view === 'more';
  const activeHat = bloom3D.isReadingBook ? 'glasses' : (isStudio && bloomState.hat === 'none' ? 'beret' : bloomState.hat);

  ['glasses', 'scarf', 'beret', 'wizard', 'crown'].forEach(key => {
    const el = document.getElementById(`hat-${key}`);
    if (el) el.style.display = (key === activeHat) ? 'inline' : 'none';
  });

  const bookEl = document.getElementById('bloomBookGroup');
  const coverEl = document.getElementById('bloomBookCover');
  if (bookEl) bookEl.setAttribute('class', bloom3D.isReadingBook ? 'bloom-book-reading' : 'bloom-book-rest');
  if (coverEl && bloom3D.readingBookObj?.color) {
    coverEl.setAttribute('fill', bloom3D.isReadingBook ? bloom3D.readingBookObj.color : '#1e293b');
  }

  const zzzEl = document.getElementById('bloomZzz');
  if (zzzEl) zzzEl.style.display = bloomState.isSleeping ? 'inline' : 'none';
  setBloomEyesClosed(Boolean(bloomState.isSleeping));
}

let bubbleAutoHideTimer = null;

function showMascotBubble(text, actions = [], autoHideMs = 10000) {
  if (localStorage.getItem('verblume_cat_silent') === '1' || localStorage.getItem('verblume_cat_hidden') === '1') {
    return;
  }
  const chatBox = document.getElementById('mascotChatBox');
  const tourCard = document.getElementById('mascotTourCard');
  if ((chatBox && !chatBox.classList.contains('hidden')) || (tourCard && !tourCard.classList.contains('hidden'))) return;

  const bubble = document.getElementById('mascotSpeechBubble');
  const textEl = document.getElementById('mascotBubbleText');
  const actionsEl = document.getElementById('mascotBubbleActions');
  if (!bubble || !textEl || !actionsEl) return;

  textEl.textContent = text;
  actionsEl.innerHTML = '';

  actions.forEach(act => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = act.secondary ? 'btn secondary' : 'btn primary';
    btn.style.cssText = 'padding: 4px 10px; font-size: 11.5px;';
    btn.textContent = act.label;
    btn.onclick = () => { hideMascotBubble(); act.onClick(); };
    actionsEl.appendChild(btn);
  });

  bubble.classList.remove('hidden');
  clearTimeout(bubbleAutoHideTimer);
  if (autoHideMs > 0) bubbleAutoHideTimer = setTimeout(hideMascotBubble, autoHideMs);
}

function hideMascotBubble() {
  document.getElementById('mascotSpeechBubble')?.classList.add('hidden');
}

// === ЧАСТЬ 2: РЕЖИМ СТУДИИ, ПАУЗА ЗА КНИГОЙ, ШОРТСЫ И ЭКСКУРСИЯ ===
function updateBloomQuickPills() {
  const pillsBox = document.querySelector('.mascot-quick-pills');
  const input = document.getElementById('mascotInput');
  if (!pillsBox) return;

  const isStudio = document.body.dataset.view === 'more';
  if (isStudio) {
    if (input) input.placeholder = 'Попроси Блума дописать сцену или поправить текст...';
    pillsBox.innerHTML = `
      <button type="button" onclick="askMascotQuick('Продолжи сцену на 1–2 абзаца в стиле моего текста')">✍️ Продолжить сцену</button>
      <button type="button" onclick="askMascotQuick('Улучши стиль и образность этого фрагмента')">🪄 Улучшить текст</button>
      <button type="button" onclick="askMascotQuick('Придумай 3 идеи поворота сюжета')">💡 Идеи сюжета</button>
    `;
  } else {
    if (input) input.placeholder = 'Спроси котика о сайте или книгах...';
    pillsBox.innerHTML = `
      <button type="button" onclick="askMascotQuick('Посоветуй интересную книгу с сайта')">Посоветуй книгу</button>
      <button type="button" onclick="askMascotQuick('Где выложить свою книгу?')">Как издать книгу?</button>
      <button type="button" onclick="askMascotQuick('Как сменить тему оформления?')">Темы</button>
    `;
  }
}

const _baseSwitchView = window.switchView;
window.switchView = function(viewName, ...args) {
  if (typeof _baseSwitchView === 'function') _baseSwitchView(viewName, ...args);
  applyBloomHatMesh();
  updateBloomQuickPills();

  if (viewName === 'more' && !localStorage.getItem('verblume_cat_studio_intro')) {
    localStorage.setItem('verblume_cat_studio_intro', '1');
    triggerBloomJump();
    setTimeout(() => {
      showMascotBubble(
        'Мяу! Я теперь твой ИИ-помощник по текстам! Могу продолжить сцену, улучшить стиль или придумать сюжет. Нажми на меня!',
        [{ label: 'Открыть ИИ-чат', onClick: () => toggleMascotChat() }],
        14000
      );
    }, 400);
  }
};

let idleSeconds = 0;
function resetUserIdleTimer() {
  idleSeconds = 0;
  if (bloom3D.isReadingBook) {
    bloom3D.isReadingBook = false;
    applyBloomHatMesh();
  }
}
['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'].forEach(evt => {
  window.addEventListener(evt, resetUserIdleTimer, { passive: true });
});

setInterval(() => {
  const widget = document.getElementById('mascotWidget');
  if (!widget || widget.classList.contains('is-touring') || widget.classList.contains('is-peeking')) return;
  if (bloomState.isSleeping || bloom3D.isReadingBook || document.body.dataset.view === 'more') return;

  idleSeconds++;
  if (idleSeconds >= 30 && appData.books && appData.books.length > 0) {
    const randomBook = appData.books[Math.floor(Math.random() * appData.books.length)];
    bloom3D.isReadingBook = true;
    bloom3D.readingBookObj = randomBook;
    applyBloomHatMesh();

    showMascotBubble(
      `Мур-р... Пока ты отдыхаешь, я открыл «${randomBook.title}» (${randomBook.author}). Почитаем вместе?`,
      [
        { label: 'Открыть книгу', onClick: () => openBookPage(randomBook.id) },
        { label: 'Обсудить с котом', secondary: true, onClick: () => { toggleMascotChat(); askMascotQuick(`Расскажи без спойлеров, о чём книга «${randomBook.title}»?`); } }
      ],
      14000
    );
  }
}, 1000);

let shortsSecondsSpent = 0, shortsWarningShown = false;
function initShortsAntiDoomscroll() {
  if (window._bloomShortsTimerStarted) return;
  window._bloomShortsTimerStarted = true;

  setInterval(() => {
    if (document.body.dataset.view !== 'shorts') {
      shortsSecondsSpent = 0;
      return;
    }
    if (shortsWarningShown || localStorage.getItem('verblume_cat_silent') === '1') return;

    shortsSecondsSpent++;
    // Срабатывает только один раз, если непрерывно смотреть шортсы дольше 2 минут (120 сек)
    if (shortsSecondsSpent >= 120 && appData.books.length > 0) {
      shortsWarningShown = true;
      const favBook = appData.books[Math.floor(Math.random() * appData.books.length)];
      showMascotBubble(
        `Мяу! Ты уже 2 минуты в шортсах. Может, заглянем почитать «${favBook.title}»?`,
        [
          { label: 'Пойти почитать', onClick: () => openBookPage(favBook.id) },
          { label: 'Больше не напоминать', secondary: true, onClick: () => {} }
        ],
        12000
      );
    }
  }, 1000);
}

function applyCatVisibilitySettings() {
  const isSilent = localStorage.getItem('verblume_cat_silent') === '1';
  const isHidden = localStorage.getItem('verblume_cat_hidden') === '1';
  const isMinimized = localStorage.getItem('verblume_cat_minimized') === '1';

  const widget = document.getElementById('mascotWidget');
  const miniBtn = document.getElementById('catMinimizedBtn');
  if (widget) {
    widget.classList.toggle('hidden', isHidden);
    widget.classList.toggle('is-minimized', isMinimized);
  }
  if (miniBtn) {
    miniBtn.classList.toggle('hidden', !isMinimized);
  }

  if (isSilent || isHidden) hideMascotBubble();

  const silentCb = document.getElementById('settingCatSilent');
  const hiddenCb = document.getElementById('settingCatHidden');
  if (silentCb) silentCb.checked = isSilent;
  if (hiddenCb) hiddenCb.checked = isHidden;

  const muteBtn = document.getElementById('quickMuteCatBtn');
  if (muteBtn) muteBtn.textContent = isSilent ? '🔇 Тихо' : '🔔 Голос';
}

function updateCatSettings() {
  const isSilent = document.getElementById('settingCatSilent')?.checked;
  const isHidden = document.getElementById('settingCatHidden')?.checked;

  localStorage.setItem('verblume_cat_silent', isSilent ? '1' : '0');
  localStorage.setItem('verblume_cat_hidden', isHidden ? '1' : '0');
  applyCatVisibilitySettings();
}

function toggleCatSilentQuick() {
  const nextSilent = localStorage.getItem('verblume_cat_silent') !== '1';
  localStorage.setItem('verblume_cat_silent', nextSilent ? '1' : '0');
  applyCatVisibilitySettings();
}

function hideCatCompletely() {
  localStorage.setItem('verblume_cat_hidden', '1');
  hideMascotBubble();
  document.getElementById('mascotChatBox')?.classList.add('hidden');
  applyCatVisibilitySettings();
}

// === УМНЫЙ ПОЭКРАННЫЙ ГИД БЛУМА С ПОДСВЕТКОЙ ЗОН ===
const SECTION_TOURS = {
  feed: [
    {
      selector: '.top-search-bar, .mobile-header-search',
      title: '1. Умный поиск по всему сайту',
      text: 'Здесь можно мгновенно найти любую книгу, цикл, жанр или профиль автора по имени.'
    },
    {
      selector: '#homeGenrePills',
      title: '2. Быстрый фильтр по жанрам',
      text: 'Нажмите на любой жанр, чтобы оставить на витрине только книги выбранного направления.'
    },
    {
      selector: '#homeBookSections',
      title: '3. Витрина и поддержка новичков',
      text: 'Полки «Топ книг», «Новинки» и «Недавно обновлённые». Новые книги сразу попадают на главную, чтобы их заметили читатели!'
    },
    {
      selector: '.right-panel',
      title: '4. Сообщества, клубы и гильдии',
      text: 'Здесь живут группы читателей, клубы конкретных книг и жанровые сообщества. Нажмите на иконку, чтобы открыть список.'
    },
    {
      selector: '#newPostForm',
      title: '5. Лента обсуждений и блогов',
      text: 'Здесь можно написать отзыв, поделиться цитатой из книги или почитать посты любимых авторов.'
    }
  ],
  shorts: [
    {
      selector: '.tiktok-story',
      title: '1. Тизер и атмосфера книги',
      text: 'Листайте ленту вертикально! Здесь показан самый цепляющий отрывок и краткая аннотация, чтобы понять, заходит ли история.'
    },
    {
      selector: '.tiktok-bottom-info',
      title: '2. Переход к чтению и автору',
      text: 'Нажмите «Открыть книгу», чтобы перейти к оглавлению и начать читать, или кликните по имени автора.'
    },
    {
      selector: '.tiktok-side-actions',
      title: '3. Быстрые действия',
      text: 'Ставьте лайки, переходите сразу в чат-клуб этой книги или сохраняйте её на свою «Полку» на потом.'
    }
  ],
  messenger: [
    {
      selector: '.tg-sidebar-top',
      title: '1. Фильтры и поиск диалогов',
      text: 'Переключайтесь между клубами книг, жанровыми гильдиями и личными сообщениями с авторами.'
    },
    {
      selector: '#chatList',
      title: '2. Ветки каждой книги',
      text: 'У каждой книги автоматически создаются две ветки: закрытый канал «Анонсы автора» и открытый «Общий чат» для читателей.'
    },
    {
      selector: '.chat-window',
      title: '3. Переписка и офлайн-очередь',
      text: 'Общайтесь в реальном времени. Даже если пропал интернет, ваше сообщение сохранится и уйдёт само при появлении сети.'
    }
  ],
  more: [
    {
      selector: '#studioTabBooks',
      title: '1. Разделы Студии автора',
      text: 'Здесь можно опубликовать новую книгу, объединить тома в единый цикл, отредактировать старые главы или вести свой блог.'
    },
    {
      selector: '#newBookForm',
      title: '2. Настройки книги, циклы и соавторство',
      text: 'Укажите название, выберите жанры и стиль, привяжите книгу к циклу кнопкой «+», загрузите обложку или видео-тизер.'
    },
    {
      selector: '.word-toolbar',
      title: '3. Панель редактора и Импорт файлов',
      text: 'Форматируйте текст как в Word или нажмите «Импорт (.txt, .docx, .fb2)» — сайт сам разобьёт готовый файл на главы!'
    },
    {
      selector: '#bookWordEditor',
      title: '4. Рабочий лист с автосохранением',
      text: 'Пишите текст здесь: черновик сохраняется в памяти браузера каждую секунду, даже если вы случайно закроете вкладку.'
    }
  ],
  library: [
    {
      selector: '#libraryTabsBar',
      title: 'Ваша личная библиотека',
      text: 'Здесь собраны все уведомления, отложенные на полку книги, подписки на авторов и ваши сообщества.'
    }
  ],
  settings: [
    {
      selector: '#settingsTabsBar',
      title: 'Настройки профиля и оформления',
      text: 'Во вкладке «Профиль и статусы» можно включить статус «✍️ Автор» (он откроет Студию), а в «Оформлении» — выбрать тему или собрать свою.'
    }
  ]
};

let activeTourSteps = [];
let mascotTourIndex = 0;

function findVisibleTourElement(selectorList) {
  for (const sel of selectorList.split(',')) {
    const el = document.querySelector(sel.trim());
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return el;
    }
  }
  return null;
}

function startSectionTour(forcedView = null) {
  const currentView = forcedView || document.body.dataset.view || 'feed';
  const rawSteps = SECTION_TOURS[currentView] || SECTION_TOURS.feed;

  activeTourSteps = rawSteps.filter((step) => Boolean(findVisibleTourElement(step.selector)));

  if (!activeTourSteps.length) {
    showMascotBubble('Мяу! На этом экране всё просто и интуитивно — нажимай на кнопки, а если что, спрашивай меня в чате!', [], 6000);
    return;
  }

  mascotTourIndex = 0;
  hideMascotBubble();
  document.getElementById('mascotChatBox')?.classList.add('hidden');
  document.getElementById('mascotWidget')?.classList.remove('is-minimized');
  document.getElementById('catMinimizedBtn')?.classList.add('hidden');

  document.body.classList.add('is-bloom-touring');
  document.getElementById('mascotWidget')?.classList.add('is-touring');
  document.getElementById('mascotTourCard')?.classList.remove('hidden');
  document.getElementById('bloomSpotlightFrame')?.classList.remove('hidden');

  renderMascotTourStep();
}

function startMascotTour() {
  startSectionTour();
}

function positionSpotlightOnElement(el) {
  const frame = document.getElementById('bloomSpotlightFrame');
  if (!frame || !el) return;

  const rect = el.getBoundingClientRect();
  const pad = 6;
  frame.style.top = `${Math.max(4, rect.top - pad)}px`;
  frame.style.left = `${Math.max(4, rect.left - pad)}px`;
  frame.style.width = `${Math.min(window.innerWidth - 8, rect.width + pad * 2)}px`;
  frame.style.height = `${Math.min(window.innerHeight - 8, rect.height + pad * 2)}px`;
}

function renderMascotTourStep() {
  const step = activeTourSteps[mascotTourIndex];
  if (!step) return finishMascotTour(false);

  const targetEl = findVisibleTourElement(step.selector);
  if (targetEl) {
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    positionSpotlightOnElement(targetEl);
    setTimeout(() => positionSpotlightOnElement(targetEl), 350);
  }

  document.getElementById('mascotTourStepBadge').textContent = `Гид по экрану • ${mascotTourIndex + 1}/${activeTourSteps.length}`;
  document.getElementById('mascotTourTitle').textContent = step.title;
  document.getElementById('mascotTourText').textContent = step.text;

  const prevBtn = document.getElementById('mascotTourPrevBtn');
  if (prevBtn) prevBtn.style.visibility = mascotTourIndex === 0 ? 'hidden' : 'visible';

  document.getElementById('mascotTourNextBtn').textContent =
    mascotTourIndex === activeTourSteps.length - 1 ? 'Всё понятно! 🐾' : 'Дальше →';

  triggerBloomJump();
}

function prevMascotTourStep() {
  if (mascotTourIndex > 0) {
    mascotTourIndex--;
    renderMascotTourStep();
  }
}

function nextMascotTourStep() {
  mascotTourIndex++;
  if (mascotTourIndex >= activeTourSteps.length) finishMascotTour(false);
  else renderMascotTourStep();
}

function finishMascotTour(wasSkipped) {
  localStorage.setItem('verblume_cat_tour_done', '1');
  document.body.classList.remove('is-bloom-touring');
  document.getElementById('mascotTourCard')?.classList.add('hidden');
  document.getElementById('bloomSpotlightFrame')?.classList.add('hidden');
  document.getElementById('mascotWidget')?.classList.remove('is-touring');

  if (!wasSkipped) {
    showMascotBubble(
      'Мур-р! Теперь ты знаешь, как тут всё устроено. Если перейдёшь в другой раздел и запутаешься — просто нажми «?» над моей головой!',
      [],
      6500
    );
  }
}

window.addEventListener('resize', () => {
  if (document.body.classList.contains('is-bloom-touring') && activeTourSteps[mascotTourIndex]) {
    const el = findVisibleTourElement(activeTourSteps[mascotTourIndex].selector);
    if (el) positionSpotlightOnElement(el);
  }
});

// === ЧАСТЬ 3: УХОД ЗА КОТИКОМ, ГАРДЕРОБ И ЧАТ С GIGACHAT ===
function updateBloomCareUI() {
  const lvl = getBloomLevel();
  if (document.getElementById('bloomLevelLabel')) document.getElementById('bloomLevelLabel').textContent = lvl;
  if (document.getElementById('bloomFishCount')) document.getElementById('bloomFishCount').textContent = bloomState.fish;
  if (document.getElementById('bloomHungerVal')) document.getElementById('bloomHungerVal').textContent = `${bloomState.hunger}%`;
  if (document.getElementById('bloomHungerBar')) document.getElementById('bloomHungerBar').style.width = `${bloomState.hunger}%`;
  if (document.getElementById('bloomMoodVal')) document.getElementById('bloomMoodVal').textContent = `${bloomState.mood}%`;
  if (document.getElementById('bloomMoodBar')) document.getElementById('bloomMoodBar').style.width = `${bloomState.mood}%`;

  const grid = document.getElementById('bloomHatsGrid');
  if (grid) {
    grid.innerHTML = BLOOM_HATS.map(h => {
      const unlocked = lvl >= h.minLvl;
      const isSelected = bloomState.hat === h.id;
      return `
        <button type="button" class="btn ${isSelected ? 'primary' : 'secondary'}"
                style="font-size: 11.5px; padding: 7px 8px; opacity: ${unlocked ? 1 : 0.5};"
                onclick="selectBloomHat('${h.id}', ${h.minLvl})">
          ${unlocked ? h.name : `🔒 ${h.name} (Ур.${h.minLvl})`}
        </button>
      `;
    }).join('');
  }
}

function switchBloomTab(tab) {
  ['chat', 'care', 'hats'].forEach(t => {
    const cap = t.charAt(0).toUpperCase() + t.slice(1);
    document.getElementById(`bloomTab${cap}`)?.classList.toggle('active', t === tab);
    document.getElementById(`bloomPanel${cap}`)?.classList.toggle('hidden', t !== tab);
  });
  updateBloomCareUI();
}

function feedBloomCat() {
  if (bloomState.fish <= 0) { alert('Рыбки закончились! Прочитай любую главу книги на сайте, чтобы получить +1 рыбку.'); return; }
  bloomState.fish--;
  bloomState.hunger = Math.min(100, bloomState.hunger + 25);
  bloomState.mood = Math.min(100, bloomState.mood + 10);
  bloomState.xp += 10;
  bloomState.isSleeping = false;
  triggerBloomJump();
  applyBloomHatMesh();
  saveBloomState();
  appendMascotMsg('Ням-ням-ням! Вкуснейшая рыбка, мур-р-р! Спасибо!', 'bot');
}

function petBloomCat() {
  bloomState.mood = Math.min(100, bloomState.mood + 15);
  bloomState.xp += 5;
  bloomState.isSleeping = false;
  triggerBloomJump();
  applyBloomHatMesh();
  saveBloomState();
  appendMascotMsg('Мур-р-р-р... Как приятно, когда гладят за ушком!', 'bot');
}

function toggleBloomSleep() {
  bloomState.isSleeping = !bloomState.isSleeping;
  const btn = document.getElementById('sleepToggleBtn');
  if (btn) btn.textContent = bloomState.isSleeping ? '☀️ Разбудить' : '💤 Уложить спать';
  applyBloomHatMesh();
  saveBloomState();
}

function toggleBloomLaser() {
  bloom3D.isLaserActive = !bloom3D.isLaserActive;
  const btn = document.getElementById('laserToggleBtn');
  if (btn) btn.textContent = bloom3D.isLaserActive ? '🛑 Выкл. лазер' : '🔴 Лазерная указка';

  let dot = document.getElementById('bloomLaserDot');
  if (bloom3D.isLaserActive) {
    if (!dot) { dot = document.createElement('div'); dot.id = 'bloomLaserDot'; dot.className = 'bloom-laser-dot'; document.body.appendChild(dot); }
    bloomState.isSleeping = false;
    bloomState.mood = Math.min(100, bloomState.mood + 10);
    applyBloomHatMesh();
    saveBloomState();
  } else if (dot) { dot.remove(); }
}

function selectBloomHat(hatId, minLvl) {
  if (getBloomLevel() < minLvl) { alert(`Эта шапочка откроется на ${minLvl}-м уровне дружбы с Блумом!`); return; }
  bloomState.hat = hatId;
  bloom3D.isReadingBook = false;
  applyBloomHatMesh();
  saveBloomState();
}

function rewardBloomForReading() {
  bloomState.fish = (bloomState.fish || 0) + 1;
  bloomState.xp = (bloomState.xp || 0) + 10;
  saveBloomState();
}

function onMascot3dClick() {
  triggerBloomJump();
  hideMascotBubble();
  if (document.getElementById('mascotWidget')?.classList.contains('is-touring')) return;
  toggleMascotChat();
}

function toggleMascotChat() {
  const box = document.getElementById('mascotChatBox');
  if (!box) return;
  hideMascotBubble();
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) {
    updateBloomCareUI();
    updateBloomQuickPills();
    if (window.innerWidth > 768) {
      document.getElementById('mascotInput')?.focus();
    }
  }
}

function insertTextIntoStudioEditor(rawText) {
  const editor = document.getElementById('bookWordEditor');
  if (!editor) return;
  editor.focus();
  const formattedHtml = rawText.split('\n').filter(Boolean).map(p => `<p>${p}</p>`).join('');
  document.execCommand('insertHTML', false, formattedHtml);
  updateEditorStats();
}

function appendMascotMsg(text, sender = 'bot', actionBtn = null) {
  const list = document.getElementById('mascotMessages');
  if (!list) return;
  const div = document.createElement('div');
  div.className = `mascot-msg ${sender}`;
  div.textContent = text;

  if (actionBtn) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn primary';
    btn.style.cssText = 'display:block; margin-top:8px; padding:5px 10px; font-size:11.5px;';
    btn.textContent = actionBtn.label;
    btn.onclick = actionBtn.onClick;
    div.appendChild(btn);
  }

  list.appendChild(div);
  list.scrollTop = list.scrollHeight;
  return div;
}

function askMascotQuick(text) {
  switchBloomTab('chat');
  const input = document.getElementById('mascotInput');
  if (!input) return;
  input.value = text;
  document.getElementById('mascotForm')?.dispatchEvent(new Event('submit', { cancelable: true }));
}

document.addEventListener('DOMContentLoaded', () => {
  initCat3DModel();
  applyCatVisibilitySettings();
  updateBloomCareUI();
  updateBloomQuickPills();
  initShortsAntiDoomscroll();

  if (!localStorage.getItem('verblume_cat_tour_done')) {
    setTimeout(startMascotTour, 700);
  } else {
    setTimeout(() => {
      const name = appData.currentUser?.username ? `, ${appData.currentUser.username}` : '';
      showMascotBubble(`Мяу${name}! С возвращением в Verblume! Я в уголке, если захочешь почитать или поработать над книгой.`, [], 5000);
    }, 1200);
  }

  document.getElementById('mascotForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('mascotInput');
    const q = input.value.trim();
    if (!q) return;

    appendMascotMsg(q, 'user');
    input.value = '';
    triggerBloomJump();

    const isStudio = document.body.dataset.view === 'more';
    const editor = document.getElementById('bookWordEditor');
    const selection = window.getSelection()?.toString().trim();
    const editorText = isStudio ? (selection || editor?.innerText.trim() || '') : '';

    const thinkingEl = appendMascotMsg('Мур-р-р... думаю...', 'bot');

    try {
      const res = await fetch('/api/mascot_chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          mode: isStudio ? 'studio' : 'general',
          editor_text: editorText
        })
      });
      const data = await res.json();
      const replyText = data.reply || 'Мяу! Уточни вопрос, пожалуйста.';
      thinkingEl.textContent = replyText;

      if (isStudio && !replyText.startsWith('Мур-мяу')) {
        const insBtn = document.createElement('button');
        insBtn.type = 'button';
        insBtn.className = 'btn primary';
        insBtn.style.cssText = 'display:block; margin-top:8px; padding:5px 10px; font-size:11.5px;';
        insBtn.textContent = '⬇️ Вставить в главу';
        insBtn.onclick = () => insertTextIntoStudioEditor(replyText);
        thinkingEl.appendChild(insBtn);
      }
    } catch {
      thinkingEl.textContent = 'Мяу! Похоже, нет связи с сервером, но я всё равно рядом.';
    }
  });
});

