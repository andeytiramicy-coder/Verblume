// === ГЛАВНЫЙ ЗАПУСК ПРИЛОЖЕНИЯ И СВЯЗКА ФОРМ ===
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
    if (document.body.dataset.view !== 'feed') switchView('feed');
    renderFeed();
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

  // Отправка поста в ленту
  document.getElementById('newPostForm')?.addEventListener('submit', async (e) => {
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
    if (res.ok) { document.getElementById('postContent').value = ''; await loadAllData(); }
  });

  // Отправка сообщения в мессенджер (с офлайн-очередью)
  document.getElementById('sendMessageForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text || !appData.activeChat) return;

    const user = getCurrentUser();
    const msgPayload = { chat_type: appData.activeChat.type, chat_id: appData.activeChat.id, sender: user.name, is_author: user.isAuthor, text };

    try {
      const res = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msgPayload) });
      const data = await res.json();
      if (!res.ok) { alert(data.reason); return; }
      input.value = '';
      await loadMessages();
    } catch {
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

  // Публикация новой книги или главы из Студии
  document.getElementById('newBookForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const user = getCurrentUser();
    const editor = document.getElementById('bookWordEditor');
    const chapterHtml = editor.innerHTML.trim();
    const charsCount = Number(document.getElementById('bookChars').value) || 0;
    const chapterTitle = document.getElementById('chapterTitleInput').value.trim() || 'Глава 1';

    if (studioMode === 'chapter') {
      const bookId = document.getElementById('studioExistingBookSelect').value;
      if (!bookId) { alert('У вас пока нет опубликованных книг.'); return; }
      if (!chapterHtml || charsCount === 0) { alert('Напишите текст главы в редакторе справа!'); return; }

      const res = await fetch(`/api/books/${bookId}/chapters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: chapterTitle, content_html: chapterHtml, chars_count: charsCount })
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

    if (!document.getElementById('bookGenre').value.trim()) {
      alert('Выберите хотя бы один жанр или поджанр для книги!');
      return;
    }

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
    if (coverInput?.files.length > 0) formData.append('cover', coverInput.files[0]);
    const videoInput = document.getElementById('bookVideo');
    if (videoInput?.files.length > 0) formData.append('video', videoInput.files[0]);

    const res = await fetch('/api/books', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) { alert(data.reason); return; }

    e.target.reset();
    localStorage.removeItem('verblume_editor_draft');
    editor.innerHTML = '';
    updateEditorStats();
    await loadAllData();
    switchView('shorts');
  });

  // Создание группы и посты в группе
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
    if (res.ok) { document.getElementById('communityPostContent').value = ''; await loadAllData(); renderCommunityPage(); }
  });

  // Управление правой панелью по клику на значок
  const rightPanel = document.querySelector('.right-panel');
  if (rightPanel) {
    const cards = rightPanel.querySelectorAll('.card');
    cards.forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.trending-list') && rightPanel.classList.contains('is-open')) return;
        const isSameTab = rightPanel.classList.contains('is-open') && card.classList.contains('active-tab');
        cards.forEach(c => c.classList.remove('active-tab'));
        if (isSameTab) rightPanel.classList.remove('is-open');
        else { rightPanel.classList.add('is-open'); card.classList.add('active-tab'); }
      });
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.right-panel')) {
        rightPanel.classList.remove('is-open');
        cards.forEach(c => c.classList.remove('active-tab'));
      }
    });
  }
});
