const MSG_ICONS = {
  book: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
  lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
  unlock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>',
  guild: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>',
  mail: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>',
  crown: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" style="vertical-align:-2px;"><path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"></path></svg>',
  chat: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-2px;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>'
};

function renderChatList() {
  const container = document.getElementById('chatList');
  container.innerHTML = '';
  const tab = appData.activeTab;

  if (tab === 'all' || tab === 'books') {
    appData.books.forEach(book => {
      const groupTitle = document.createElement('div');
      groupTitle.className = 'chat-group-title';
      groupTitle.style.cursor = 'pointer';
      groupTitle.title = 'Открыть книгу и читать';
      groupTitle.innerHTML = `${MSG_ICONS.book} <span style="text-decoration: underline dotted;">${book.title}</span>`;
      groupTitle.onclick = () => openBookReader(book.id);
      container.appendChild(groupTitle);

      const bookChannels = appData.channels.filter(c => c.book_id === book.id);
      bookChannels.forEach(ch => {
        const item = document.createElement('div');
        item.className = 'chat-item';
        if (appData.activeChat?.type === 'channel' && appData.activeChat?.id === String(ch.id)) {
          item.classList.add('active');
        }
        item.innerHTML = `<span>${ch.name}</span><span>${ch.is_locked ? MSG_ICONS.lock : ''}</span>`;
        item.onclick = () => selectChat({
          type: 'channel',
          id: String(ch.id),
          title: `${book.title} • ${ch.name}`,
          subtitle: `Автор книги: ${book.author}`,
          bookId: book.id,
          bookAuthor: book.author,
          isLocked: ch.is_locked
        });
        container.appendChild(item);
      });
    });
  }

  if (tab === 'all' || tab === 'genres') {
    const gTitle = document.createElement('div');
    gTitle.className = 'chat-group-title';
    gTitle.innerHTML = `${MSG_ICONS.guild} <span>Жанровые гильдии</span>`;
    container.appendChild(gTitle);

    appData.genres.forEach(g => {
      const item = document.createElement('div');
      item.className = 'chat-item';
      if (appData.activeChat?.type === 'genre' && appData.activeChat?.id === String(g.id)) {
        item.classList.add('active');
      }
      item.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${MSG_ICONS.guild} ${g.name}</span>`;
      item.onclick = () => selectChat({
        type: 'genre',
        id: String(g.id),
        title: `Гильдия: ${g.name}`,
        subtitle: g.description
      });
      container.appendChild(item);
    });
  }

  if (tab === 'all' || tab === 'dm') {
    const dmTitle = document.createElement('div');
    dmTitle.className = 'chat-group-title';
    dmTitle.innerHTML = `${MSG_ICONS.mail} <span>Личные сообщения</span>`;
    container.appendChild(dmTitle);

    const authors = [...new Set(appData.books.map(b => b.author))];
    authors.forEach(authorName => {
      const item = document.createElement('div');
      item.className = 'chat-item';
      if (appData.activeChat?.type === 'dm' && appData.activeChat?.id === authorName) {
        item.classList.add('active');
      }
      item.innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${MSG_ICONS.crown} ${authorName}</span>`;
      item.onclick = () => selectChat({
        type: 'dm',
        id: authorName,
        title: `Личный чат: ${authorName}`,
        subtitle: 'Прямой диалог с автором'
      });
      container.appendChild(item);
    });
  }
}


async function selectChat(chatObj) {
  appData.activeChat = chatObj;
  markAllAsRead();
  renderChatList();

  document.getElementById('unreadBadge').classList.add('hidden');

  document.getElementById('activeChatTitle').textContent = chatObj.title;
  document.getElementById('activeChatSubtitle').textContent = chatObj.subtitle;

  const controls = document.getElementById('chatHeaderControls');
  controls.innerHTML = '';

  const user = getCurrentUser();
  const isOwner = chatObj.type === 'channel' && (user.name === chatObj.bookAuthor || user.isAdmin);

  if (isOwner) {
    const lockBtn = document.createElement('button');
    lockBtn.className = 'btn secondary';
    lockBtn.innerHTML = chatObj.isLocked
      ? `${MSG_ICONS.unlock} <span>Открыть чат</span>`
      : `${MSG_ICONS.lock} <span>Закрыть для читателей</span>`;
    lockBtn.onclick = async () => {
      await fetch(`/api/channels/${chatObj.id}/toggle_lock`, { method: 'POST' });
      await loadAllData();
      chatObj.isLocked = chatObj.isLocked ? 0 : 1;
      selectChat(chatObj);
    };

    const addBranchBtn = document.createElement('button');
    addBranchBtn.className = 'btn primary';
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
    lockNotice.innerHTML = 'Вы в режиме предпросмотра. <button class="btn primary" style="margin-left:8px" onclick="openAuthModal()">Войдите по почте</button>, чтобы писать в чат.';
  } else if (isBanned && !isOwner) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.textContent = 'Автор заблокировал вам доступ в этой книге.';
  } else if (chatObj.type === 'channel' && chatObj.isLocked && !isOwner) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.innerHTML = `${MSG_ICONS.lock} <span>Режим канала: писать сюда может только автор книги.</span>`;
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
    if (chat.type === 'genre' && msg.attached_book_id && msg.book_chars < minChars) {
      return;
    }

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble' + (msg.sender === user.name ? ' own' : '');

    const isSenderBanned = chat.type === 'channel' &&
      appData.bans.some(b => b.book_id === chat.bookId && b.user_name === msg.sender);

    bubble.innerHTML = `
      <div class="msg-meta">
        <span style="display:inline-flex;align-items:center;gap:4px;"><strong>${msg.sender}</strong> ${msg.is_author ? MSG_ICONS.crown : ''}</span>
        <div>
          <span>${msg.time}</span>
          ${isOwner && msg.sender !== user.name ? `
            <button class="btn danger" style="margin-left:6px" onclick="toggleBan(${chat.bookId}, '${msg.sender}')">
              ${isSenderBanned ? 'Разбанить' : 'Бан'}
            </button>
          ` : ''}
          ${user.isAdmin ? `
            <button class="btn danger" style="margin-left:4px" onclick="adminDeleteItem('message', ${msg.id})">✕</button>
          ` : ''}
        </div>
      </div>
      <div>${msg.text}</div>
      ${msg.attached_book_id ? `
        <div class="genre-book-card" style="border-left-color: ${msg.book_color}">
          <strong>${MSG_ICONS.book} ${msg.book_title}</strong> (${msg.book_author})<br>
          <span class="muted-text">${msg.book_teaser}</span><br>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
            <button class="btn primary" style="display:inline-flex;align-items:center;gap:6px;" onclick="openBookReader(${msg.attached_book_id})">
              ${MSG_ICONS.book} <span>Читать книгу</span>
            </button>
            <button class="btn secondary" style="display:inline-flex;align-items:center;gap:6px;" onclick="openBookChat(${msg.attached_book_id})">
              ${MSG_ICONS.chat} <span>В клуб</span>
            </button>
          </div>
        </div>
      ` : ''}
    `;
    list.appendChild(bubble);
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
