// === ЧАСТЬ 1: ЦИКЛЫ КНИГ И СПИСОК ПРОИЗВЕДЕНИЙ АВТОРА ===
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
    box.innerHTML = '<span class="muted-text">У вас пока нет циклов. Создайте первый цикл слева!</span>';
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
            : '<span class="muted-text">Пока нет подключённых книг.</span>'}
        </div>
      </div>
    `;
  }).join('');
}

async function deleteSeriesItem(seriesId) {
  if (!confirm('Удалить цикл? Книги останутся на сайте, но станут одиночными.')) return;
  const res = await fetch(`/api/series/${seriesId}`, { method: 'DELETE' });
  if (res.ok) { await loadAllData(); renderStudioSeries(); }
}

function toggleQuickSeriesBox(prefix) {
  const box = document.getElementById(`quickSeriesBox-${prefix}`);
  if (!box) return;
  box.classList.toggle('hidden');
  if (!box.classList.contains('hidden')) document.getElementById(`quickSeriesTitle-${prefix}`)?.focus();
}

async function submitQuickSeries(prefix) {
  if (!requireAuth()) return;
  const input = document.getElementById(`quickSeriesTitle-${prefix}`);
  const title = input?.value.trim();
  if (!title) { alert('Введите название цикла!'); return; }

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
  if (!res.ok) { alert(data.reason || 'Ошибка создания цикла'); return; }

  input.value = '';
  document.getElementById(`quickSeriesBox-${prefix}`)?.classList.add('hidden');
  await loadAllData();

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

function renderStudioManageBooks() {
  const box = document.getElementById('studioMyBooksManageList');
  if (!box) return;
  const user = getCurrentUser();
  const myBooks = (appData.books || []).filter(b => b.author === user.name || b.coauthor === user.name || user.isAdmin);

  if (!myBooks.length) {
    box.innerHTML = '<p class="muted-text">У вас пока нет опубликованных книг.</p>';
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
// === ЧАСТЬ 2А: ОКНО РЕДАКТИРОВАНИЯ КНИГИ И ГЛАВ ===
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
      <label class="muted-text">Название книги: <input type="text" id="editBookTitle" value="${book.title}" required></label>
      <label class="muted-text">Соавтор (никнейм): <input type="text" id="editBookCoauthor" list="allUsersDatalist" value="${book.coauthor || ''}"></label>
      <div style="display: grid; grid-template-columns: 1fr 42px 74px; gap: 6px; align-items: end;">
        <label class="muted-text">Подключить к циклу:
          <select id="editBookSeriesId">
            <option value="0">Без цикла</option>
            ${(appData.series || []).filter(s => s.author === book.author || s.coauthor === book.author || s.author === getCurrentUser().name || getCurrentUser().isAdmin)
              .map(s => `<option value="${s.id}" ${Number(book.series_id) === Number(s.id) ? 'selected' : ''}>${s.title}</option>`).join('')}
          </select>
        </label>
        <button type="button" class="btn secondary" style="height: 41px; padding: 0; font-size: 16px; font-weight: 700;" onclick="toggleQuickSeriesBox('edit')">+</button>
        <label class="muted-text">Том №: <input type="number" id="editBookSeriesNum" min="1" value="${book.series_num || 1}"></label>
      </div>
      <div id="quickSeriesBox-edit" class="hidden" style="background: var(--bg-main); border: 1px solid var(--accent); border-radius: 12px; padding: 10px; display: flex; flex-direction: column; gap: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <strong style="font-size: 12.5px;">Новый цикл книг</strong>
          <button type="button" class="close-banner" style="font-size: 13px;" onclick="toggleQuickSeriesBox('edit')">✕</button>
        </div>
        <input type="text" id="quickSeriesTitle-edit" placeholder="Название нового цикла...">
        <button type="button" class="btn primary" style="padding: 7px 12px; font-size: 12px;" onclick="submitQuickSeries('edit')">Создать и выбрать</button>
      </div>
      <label class="muted-text">Жанры: <input type="text" id="editBookGenre" value="${book.genre || ''}" required></label>
      <label class="muted-text">Новая обложка: <input type="file" id="editBookCover" accept="image/*"></label>
      <label class="muted-text">Аннотация: <textarea id="editBookDesc" rows="3">${book.description || ''}</textarea></label>
      <label class="muted-text">Тизер: <textarea id="editBookTeaser" rows="2">${book.teaser || ''}</textarea></label>
      <button type="submit" class="btn primary">💾 Сохранить параметры книги</button>
    </form>
    <hr style="margin: 18px 0; border: none; border-top: 1px solid var(--border-color);">
    <h4 style="margin-bottom: 10px;">Оглавление и правка глав (${chapters.length})</h4>
    <div class="trending-list" style="margin-top:0;">
      ${!chapters.length ? '<span class="muted-text">Отдельных глав пока нет.</span>' : chapters.map(ch => `
        <div class="trending-item" style="display:flex; justify-content:space-between; align-items:center; gap:8px; cursor:default;">
          <span><strong>Глава ${ch.chapter_num}:</strong> ${ch.title}</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn secondary" style="padding:4px 10px; font-size:11.5px;" onclick="openChapterInlineEditor(${ch.id}, ${bookId})">Править</button>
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
    if (r.ok) { await loadAllData(); renderStudioManageBooks(); alert('✅ Изменения книги сохранены!'); }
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
    <div id="inlineEditChHtml" contenteditable="true" class="word-sheet" style="min-height:200px; max-height:300px; padding:14px; border:1px solid var(--border-color); border-radius:12px; margin-bottom:10px;">${ch.content_html}</div>
    <div style="display:flex; gap:8px;">
      <button type="button" class="btn primary" onclick="saveInlineChapterEdit(${chapterId}, ${bookId})">Сохранить главу</button>
      <button type="button" class="btn secondary" onclick="document.getElementById('inlineChapterEditorBox').classList.add('hidden')">Отмена</button>
    </div>
  `;
}

async function saveInlineChapterEdit(chapterId, bookId) {
  const title = document.getElementById('inlineEditChTitle')?.value.trim() || 'Глава';
  const htmlEl = document.getElementById('inlineEditChHtml');
  const res = await fetch(`/api/chapters/${chapterId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, content_html: htmlEl?.innerHTML || '', chars_count: (htmlEl?.innerText || '').trim().length })
  });
  if (res.ok) { await loadAllData(); openEditBookModal(bookId); alert('✅ Текст главы обновлён!'); }
}

async function deleteSingleChapter(chapterId, bookId) {
  if (!confirm('Удалить эту главу?')) return;
  const res = await fetch(`/api/chapters/${chapterId}`, { method: 'DELETE' });
  if (res.ok) { await loadAllData(); openEditBookModal(bookId); }
}

async function deleteAuthorBook(bookId) {
  if (!confirm('Точно удалить всю книгу?')) return;
  const res = await fetch(`/api/books/${bookId}/manage`, { method: 'DELETE' });
  if (res.ok) { await loadAllData(); renderStudioManageBooks(); }
}
// === ЧАСТЬ 2Б: БЛОГ АВТОРА В СТУДИИ ===
function renderStudioBlog() {
  const user = getCurrentUser();
  if (!user) return;
  const bookSel = document.getElementById('studioBlogBookSelect');
  if (bookSel) {
    bookSel.innerHTML = '<option value="">Без привязки к книге</option>' + appData.books.map(b => `<option value="${b.id}">${b.title}</option>`).join('');
  }
  const myPosts = appData.posts.filter(p => p.user_name === user.name);
  const totalLikes = myPosts.reduce((sum, p) => sum + (p.likes || 0), 0);
  const statsEl = document.getElementById('studioBlogStats');
  if (statsEl) statsEl.textContent = `Записей: ${myPosts.length} • Лайков: ${totalLikes}`;

  const listEl = document.getElementById('studioMyPostsList');
  if (!listEl) return;
  listEl.innerHTML = !myPosts.length
    ? `<p class="muted-text">Вы ещё не опубликовали ни одной записи на своей стене.</p>`
    : myPosts.map(post => `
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
          <span class="muted-text" style="display:inline-flex; align-items:center; gap:5px;">${UI_ICONS.heart} ${post.likes} лайков</span>
          <button type="button" class="btn secondary" style="padding: 4px 10px; font-size: 12px;" onclick="toggleStudioComments(${post.id})">💬 Комментарии</button>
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
  if (!confirm('Удалить эту запись?')) return;
  const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
  if (res.ok) { await loadAllData(); renderStudioBlog(); }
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
    if (res.ok) { e.target.reset(); await loadAllData(); renderStudioSeries(); alert('✅ Цикл создан!'); }
  });

  document.getElementById('studioBlogForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAuth()) return;
    const user = getCurrentUser();
    const editingId = document.getElementById('editingPostId').value;
    const content = document.getElementById('studioBlogText').value.trim();
    const bookId = document.getElementById('studioBlogBookSelect').value;
    if (!content) return;

    if (editingId) {
      const res = await fetch(`/api/posts/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
      if (res.ok) { cancelEditBlogPost(); await loadAllData(); renderStudioBlog(); }
    } else {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_name: user.name, user_role: user.isAdmin ? 'Администратор' : (user.isAuthor ? 'Автор' : 'Читатель'), book_id: bookId, content })
      });
      if (res.ok) { cancelEditBlogPost(); await loadAllData(); renderStudioBlog(); }
    }
  });
});
