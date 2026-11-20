function renderChatList() {
  const container = document.getElementById('chatList');
  container.innerHTML = '';
  const tab = appData.activeTab;

  if (tab === 'all' || tab === 'books') {
    appData.books.forEach(book => {
      const groupTitle = document.createElement('div');
      groupTitle.className = 'chat-group-title';
      groupTitle.textContent = `📖 ${book.title}`;
      container.appendChild(groupTitle);

      const bookChannels = appData.channels.filter(c => c.book_id === book.id);
      bookChannels.forEach(ch => {
        const item = document.createElement('div');
        item.className = 'chat-item';
        if (appData.activeChat?.type === 'channel' && appData.activeChat?.id === String(ch.id)) {
          item.classList.add('active');
        }
        item.innerHTML = `<span>${ch.name}</span><span>${ch.is_locked ? '🔒' : ''}</span>`;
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
    gTitle.textContent = '🎭 Жанровые гильдии';
    container.appendChild(gTitle);

    appData.genres.forEach(g => {
      const item = document.createElement('div');
      item.className = 'chat-item';
      if (appData.activeChat?.type === 'genre' && appData.activeChat?.id === String(g.id)) {
        item.classList.add('active');
      }
      item.innerHTML = `<span>${g.icon} ${g.name}</span>`;
      item.onclick = () => selectChat({
        type: 'genre',
        id: String(g.id),
        title: `${g.icon} Гильдия: ${g.name}`,
        subtitle: g.description
      });
      container.appendChild(item);
    });
  }

  if (tab === 'all' || tab === 'dm') {
    const dmTitle = document.createElement('div');
    dmTitle.className = 'chat-group-title';
    dmTitle.textContent = '✉️ Личные сообщения';
    container.appendChild(dmTitle);

    const authors = [...new Set(appData.books.map(b => b.author))];
    authors.forEach(authorName => {
      const item = document.createElement('div');
      item.className = 'chat-item';
      if (appData.activeChat?.type === 'dm' && appData.activeChat?.id === authorName) {
        item.classList.add('active');
      }
      item.innerHTML = `<span>👑 ${authorName}</span>`;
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
  markAllAsRead(); // Сбрасываем уведомления при открытии чата
  renderChatList();
  // ... дальше ваш остальной код функции без изменений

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
    lockBtn.textContent = chatObj.isLocked ? '🔓 Открыть чат' : '🔒 Закрыть для читателей';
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
    lockNotice.innerHTML = '👀 Вы в режиме предпросмотра. <button class="btn primary" style="margin-left:8px" onclick="openAuthModal()">Войдите по почте</button>, чтобы писать в чат.';
  } else if (isBanned && !isOwner) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.textContent = '🚫 Автор заблокировал вам доступ в этой книге.';
  } else if (chatObj.type === 'channel' && chatObj.isLocked && !isOwner) {
    inputBar.classList.add('hidden');
    lockNotice.classList.remove('hidden');
    lockNotice.textContent = '📢 Режим канала: писать сюда может только автор книги.';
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
        <span><strong>${msg.sender}</strong> ${msg.is_author ? '👑' : ''}</span>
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
          <strong>📖 ${msg.book_title}</strong> (${msg.book_author})<br>
          <span class="muted-text">${msg.book_teaser}</span><br>
          <button class="btn primary" style="margin-top:8px" onclick="openBookChat(${msg.attached_book_id})">
            💬 Перейти в клуб книги
          </button>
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
