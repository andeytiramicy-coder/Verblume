const MSG_ICONS = {
  book: '<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(245,158,11,0.2)" stroke="#f59e0b" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
  lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="rgba(251,191,36,0.2)" stroke="#fbbf24" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
  unlock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="rgba(52,211,153,0.2)" stroke="#34d399" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>',
  guild: '<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(250,204,21,0.22)" stroke="#facc15" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>',
  mail: '<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>',
  crown: '<svg width="13" height="13" viewBox="0 0 24 24" fill="rgba(251,191,36,0.25)" stroke="#fbbf24" stroke-width="2"><path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"></path></svg>',
  chat: '<svg width="15" height="15" viewBox="0 0 24 24" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>'
};

function closeMobileChat() {
  document.getElementById('tgMessengerBox')?.classList.remove('chat-active');
}

function renderChatList() {
  const container = document.getElementById('chatList');
  if (!container) return;
  container.innerHTML = '';

  const tab = appData.activeTab;
  const search = (document.getElementById('tgChatSearch')?.value || '').trim().toLowerCase();

  if (tab === 'all' || tab === 'books') {
    appData.books.forEach(book => {
      const bookChannels = appData.channels.filter(c => c.book_id === book.id);
      const matchesBook = !search || book.title.toLowerCase().includes(search) || bookChannels.some(c => c.name.toLowerCase().includes(search));
      if (!matchesBook) return;

      const groupTitle = document.createElement('div');
      groupTitle.className = 'chat-group-title';
      groupTitle.style.cursor = 'pointer';
      groupTitle.title = 'Открыть страницу книги';
      groupTitle.innerHTML = `${MSG_ICONS.book} <span style="text-decoration: underline dotted;">${book.title}</span>`;
      groupTitle.onclick = () => openBookPage(book.id);
      container.appendChild(groupTitle);

      bookChannels.forEach(ch => {
        const isActive = appData.activeChat?.type === 'channel' && appData.activeChat?.id === String(ch.id);
        const item = document.createElement('div');
        item.className = 'chat-item' + (isActive ? ' active' : '');
        const cleanChName = ch.name.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();

        item.innerHTML = `
          <div class="tg-chat-avatar" style="background: ${book.color || 'var(--accent)'};">${book.title.charAt(0).toUpperCase()}</div>
          <div style="flex: 1; min-width: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
              <strong style="font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${cleanChName}</strong>
              ${ch.is_locked ? MSG_ICONS.lock : ''}
            </div>
            <div class="muted-text" style="font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${ch.is_locked ? 'Канал автора' : 'Клуб читателей'} • ${book.author}
            </div>
          </div>
        `;
        item.onclick = () => selectChat({
          type: 'channel',
          id: String(ch.id),
          title: `${book.title} • ${cleanChName}`,
          subtitle: `Автор: ${book.author}`,
          avatarLetter: book.title.charAt(0).toUpperCase(),
          avatarColor: book.color || 'var(--accent)',
          bookId: book.id,
          bookAuthor: book.author,
          isLocked: ch.is_locked
        });
        container.appendChild(item);
      });
    });
  }

  if (tab === 'all' || tab === 'genres') {
    const myGuildNames = typeof getUserGuilds === 'function' ? getUserGuilds() : [];
    const allSiteGenres = typeof getAllSiteGenres === 'function' ? getAllSiteGenres() : [];
    const filteredGenres = allSiteGenres.filter(g => myGuildNames.includes(g.name) && (!search || g.name.toLowerCase().includes(search)));

    if (filteredGenres.length > 0) {
      const gTitle = document.createElement('div');
      gTitle.className = 'chat-group-title';
      gTitle.innerHTML = `${MSG_ICONS.guild} <span>Жанровые сообщества</span>`;
      container.appendChild(gTitle);

      filteredGenres.forEach(g => {
        const isActive = appData.activeChat?.type === 'genre' && appData.activeChat?.id === String(g.id);
        const item = document.createElement('div');
        item.className = 'chat-item' + (isActive ? ' active' : '');
        item.innerHTML = `
          <div class="tg-chat-avatar" style="background: linear-gradient(135deg, #2f6f4e, #064e3b);">${g.name.charAt(0).toUpperCase()}</div>
          <div style="flex: 1; min-width: 0;">
            <strong style="display: block; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${g.name}</strong>
            <div class="muted-text" style="font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${g.description}</div>
          </div>
        `;
        item.onclick = () => selectChat({
          type: 'genre',
          id: String(g.id),
          title: `Сообщество: ${g.name}`,
          subtitle: g.description,
          avatarLetter: g.name.charAt(0).toUpperCase(),
          avatarColor: '#2f6f4e'
        });
        container.appendChild(item);
      });
    }
  }

  if (tab === 'all' || tab === 'dm') {
    const authors = [...new Set(appData.books.map(b => b.author))].filter(a => !search || a.toLowerCase().includes(search));
    if (authors.length > 0) {
      const dmTitle = document.createElement('div');
      dmTitle.className = 'chat-group-title';
      dmTitle.innerHTML = `${MSG_ICONS.mail} <span>Личные сообщения</span>`;
      container.appendChild(dmTitle);

      authors.forEach(authorName => {
        const isActive = appData.activeChat?.type === 'dm' && appData.activeChat?.id === authorName;
        const item = document.createElement('div');
        item.className = 'chat-item' + (isActive ? ' active' : '');
        item.innerHTML = `
          <div class="tg-chat-avatar">${authorName.charAt(0).toUpperCase()}</div>
          <div style="flex: 1; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 5px;">
              <strong style="font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${authorName}</strong>
              ${MSG_ICONS.crown}
            </div>
            <div class="muted-text" style="font-size: 11.5px;">Личный диалог с автором</div>
          </div>
        `;
        item.onclick = () => selectChat({
          type: 'dm',
          id: authorName,
          title: authorName,
          subtitle: 'Прямой диалог с автором',
          avatarLetter: authorName.charAt(0).toUpperCase(),
          avatarColor: 'var(--accent)'
        });
        container.appendChild(item);
      });
    }
  }
}
async function selectChat(chatObj) {
  appData.activeChat = chatObj;
  markAllAsRead();
  renderChatList();

  // На телефоне плавно открываем экран диалога
  document.getElementById('tgMessengerBox')?.classList.add('chat-active');
  document.getElementById('unreadBadge').classList.add('hidden');

  document.getElementById('activeChatTitle').textContent = chatObj.title;
  document.getElementById('activeChatSubtitle').textContent = chatObj.subtitle;

  const avEl = document.getElementById('activeChatAvatar');
  if (avEl) {
    avEl.textContent = chatObj.avatarLetter || chatObj.title.charAt(0).toUpperCase();
    avEl.style.background = chatObj.avatarColor || 'var(--accent)';
    avEl.style.color = '#ffffff';
  }

  const controls = document.getElementById('chatHeaderControls');
  controls.innerHTML = '';

  if (chatObj.type === 'channel' && chatObj.bookId) {
    const readBtn = document.createElement('button');
    readBtn.className = 'btn primary';
    readBtn.style.cssText = 'display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; font-size: 12px;';
    readBtn.innerHTML = `${MSG_ICONS.book} <span>Читать</span>`;
    readBtn.onclick = () => openBookPage(chatObj.bookId);
    controls.appendChild(readBtn);
  }

  const user = getCurrentUser();
  const isOwner = chatObj.type === 'channel' && (user.name === chatObj.bookAuthor || user.isAdmin);

  if (isOwner) {
    const lockBtn = document.createElement('button');
    lockBtn.className = 'btn secondary';
    lockBtn.style.cssText = 'display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px; font-size: 12px;';
    lockBtn.innerHTML = chatObj.isLocked ? `${MSG_ICONS.unlock} <span>Открыть</span>` : `${MSG_ICONS.lock} <span>Закрыть</span>`;
    lockBtn.onclick = async () => {
      await fetch(`/api/channels/${chatObj.id}/toggle_lock`, { method: 'POST' });
      await loadAllData();
      chatObj.isLocked = chatObj.isLocked ? 0 : 1;
      selectChat(chatObj);
    };

    const addBranchBtn = document.createElement('button');
    addBranchBtn.className = 'btn secondary';
    addBranchBtn.style.cssText = 'padding: 6px 10px; font-size: 12px;';
    addBranchBtn.textContent = '+ Ветка';
    addBranchBtn.onclick = async () => {
      const name = prompt('Название новой ветки:');
      if (!name) return;
      await fetch('/api/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book_id: chatObj.bookId, name, is_locked: 0 })
      });
      await loadAllData();
    };

    controls.appendChild(lockBtn);
    controls.appendChild(addBranchBtn);
  }

  document.getElementById('genreFilterBar').classList.toggle('hidden', chatObj.type !== 'genre');

  const inputBar = document.getElementById('sendMessageForm');
  const lockNotice = document.getElementById('chatLockedNotice');
  const isBanned = chatObj.type === 'channel' &&
    appData.bans.some(b => b.book_id === chatObj.bookId && b.user_name === user.name);

  if (!appData.currentUser) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.innerHTML = 'Вы в режиме предпросмотра. <button class="btn primary" style="margin-left:8px" onclick="openAuthModal()">Войти</button>, чтобы писать в чат.';
  } else if (isBanned && !isOwner) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.textContent = 'Автор ограничил вам доступ к этому клубу.';
  } else if (chatObj.type === 'channel' && chatObj.isLocked && !isOwner) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.innerHTML = `${MSG_ICONS.lock} <span>Режим канала: публикации доступны только автору книги.</span>`;
  } else {
    inputBar.classList.remove('hidden');
    lockNotice.classList.add('hidden');
  }

  await loadMessages();
}

async function loadMessages() {
  const chat = appData.activeChat;
  if (!chat) return;

  const res = await fetch(`/api/messages/${chat.type}/${encodeURIComponent(chat.id)}`);
  const data = await res.json();
  const list = document.getElementById('messagesList');
  list.innerHTML = '';

  const user = getCurrentUser();
  const isOwner = chat.type === 'channel' && (user.name === chat.bookAuthor || user.isAdmin);
  const minChars = chat.type === 'genre' ? Number(document.getElementById('genreSizeFilter').value) : 0;

  data.messages.forEach(msg => {
    if (chat.type === 'genre' && msg.attached_book_id && msg.book_chars < minChars) return;

    const isOwn = msg.sender === user.name;
    const row = document.createElement('div');
    row.className = 'tg-msg-row' + (isOwn ? ' own' : '');

    const isSenderBanned = chat.type === 'channel' &&
      appData.bans.some(b => b.book_id === chat.bookId && b.user_name === msg.sender);

    row.innerHTML = `
      ${!isOwn ? `<div class="tg-msg-sender-av" title="${msg.sender}" onclick="openAuthorSite('${msg.sender}')" style="cursor:pointer;">${msg.sender.charAt(0).toUpperCase()}</div>` : ''}
      <div class="msg-bubble${isOwn ? ' own' : ''}">
        ${!isOwn ? `
          <div class="tg-sender-name">
            <span style="display:inline-flex; align-items:center; gap:4px; cursor:pointer;" onclick="openAuthorSite('${msg.sender}')">
              ${msg.sender} ${msg.is_author ? MSG_ICONS.crown : ''}
            </span>
            <span>
              ${isOwner ? `<button class="btn danger" style="padding:1px 6px; font-size:10px;" onclick="toggleBan(${chat.bookId}, '${msg.sender}')">${isSenderBanned ? 'Разбан' : 'Бан'}</button>` : ''}
              ${user.isAdmin ? `<button class="btn danger" style="padding:1px 6px; font-size:10px; margin-left:3px;" onclick="adminDeleteItem('message', ${msg.id})">✕</button>` : ''}
            </span>
          </div>
        ` : (user.isAdmin ? `<div style="text-align:right; margin-bottom:2px;"><button class="btn danger" style="padding:1px 6px; font-size:10px;" onclick="adminDeleteItem('message', ${msg.id})">✕</button></div>` : '')}

        <div class="tg-msg-body">${msg.text}</div>
        <span class="tg-msg-time">${msg.time}${isOwn ? ' ✓✓' : ''}</span>

        ${msg.attached_book_id ? `
          <div class="genre-book-card" style="border-left-color: ${msg.book_color}">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:4px;">${MSG_ICONS.book} <strong>${msg.book_title}</strong> (${msg.book_author})</div>
            <div class="muted-text" style="font-size: 12.5px;">${msg.book_teaser}</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
              <button class="btn primary" style="padding: 5px 12px; font-size: 12px;" onclick="openBookPage(${msg.attached_book_id})">Открыть книгу</button>
              <button class="btn secondary" style="padding: 5px 12px; font-size: 12px;" onclick="openBookChat(${msg.attached_book_id})">В клуб</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;
    list.appendChild(row);
  });

  list.scrollTop = list.scrollHeight;
}

async function toggleBan(bookId, userName) {
  await fetch('/api/ban', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ book_id: bookId, user_name: userName })
  });
  await loadAllData();
  await loadMessages();
}

function openBookChat(bookId) {
  switchView('messenger');
  const ch = appData.channels.find(c => c.book_id === bookId && c.is_locked === 0) ||
             appData.channels.find(c => c.book_id === bookId);
  const book = appData.books.find(b => b.id === bookId);
  if (ch && book) {
    selectChat({
      type: 'channel',
      id: String(ch.id),
      title: `${book.title} • ${ch.name}`,
      subtitle: `Автор книги: ${book.author}`,
      bookId: book.id,
      bookAuthor: book.author,
      isLocked: ch.is_locked
    });
  }
}
let latestServerMsgId = 0;

function markAllAsRead() {
  if (latestServerMsgId > 0) {
    localStorage.setItem('verblume_last_seen_id', String(latestServerMsgId));
  }
  const badge = document.getElementById('unreadBadge');
  if (badge) {
    badge.textContent = '0';
    badge.classList.add('hidden');
  }
}

async function checkNewNotifications() {
  try {
    const user = getCurrentUser();
    const userName = user ? user.name : '';
    const lastSeenId = Number(localStorage.getItem('verblume_last_seen_id') || 0);

    const res = await fetch(`/api/unread_info?user=${encodeURIComponent(userName)}&last_id=${lastSeenId}`);
    const data = await res.json();

    latestServerMsgId = data.max_id;

    if (lastSeenId === 0 && latestServerMsgId > 0) {
      localStorage.setItem('verblume_last_seen_id', String(latestServerMsgId));
      return;
    }

    const badge = document.getElementById('unreadBadge');
    if (!badge) return;

    if (data.unread > 0) {
      badge.textContent = data.unread;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  } catch (e) {}
}

checkNewNotifications();
setInterval(checkNewNotifications, 3000);
