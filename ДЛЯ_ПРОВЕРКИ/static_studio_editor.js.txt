// === СТУДИЯ АВТОРА: WORD-РЕДАКТОР И ИМПОРТ ФАЙЛОВ ===
let studioMode = 'new';

function switchStudioMode(mode) {
  studioMode = mode;
  document.getElementById('studioModeNewBtn').classList.toggle('active', mode === 'new');
  document.getElementById('studioModeChapterBtn').classList.toggle('active', mode === 'chapter');
  document.getElementById('newBookFields').classList.toggle('hidden', mode === 'chapter');
  document.getElementById('existingBookSelectWrap').classList.toggle('hidden', mode === 'new');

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

// === ИМПОРТ КНИГИ ИЗ ФАЙЛА ===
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

    const titleInput = document.getElementById('bookTitle');
    if (titleInput && !titleInput.value.trim()) titleInput.value = data.detected_title;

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
    if (data.chapters.length === 1) loadSelectedImportedChapter();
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
  if (studioMode !== 'chapter') switchStudioMode('chapter');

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
// === ЧАСТЬ 2А: СЛОВАРИ ЖАНРОВ И СТИЛЕЙ ===
const GENRE_TREE = {
  'Фэнтези': [
    'Эпическое фэнтези', 'Тёмное фэнтези', 'Городское фэнтези', 'Славянское фэнтези',
    'Скандинавское фэнтези', 'Восточное фэнтези', 'Кельтское фэнтези', 'Магическая академия',
    'Бояръ-аниме', 'Уся и Сянься', 'Бытовое фэнтези', 'Некромантия',
    'Драконы и всадники', 'Вампиры и оборотни', 'Ведьмы и ковены', 'Героическое фэнтези'
  ],
  'Фантастика и ЛитРПГ': [
    'ЛитРПГ', 'РеалРПГ', 'Киберпанк', 'Космическая фантастика', 'Космоопера',
    'Твёрдая научная фантастика', 'Хронофантастика', 'Попаданцы в магические миры',
    'Попаданцы во времени', 'Альтернативная история', 'Стимпанк', 'Биопанк',
    'Виртуальная реальность', 'Антиутопия', 'ИИ и нейросети', 'Первый контакт'
  ],
  'Постапокалипсис и Выживание': [
    'Классический постапокалипсис', 'Зомби-апокалипсис', 'S.T.A.L.K.E.R. / Зона',
    'Ядерная зима', 'Выживание в дикой природе', 'Королевская битва', 'Бункеры и убежища'
  ],
  'Триллер и Хоррор': [
    'Психологический триллер', 'Хоррор / Ужасы', 'Мистика', 'Лавкрафтовский ужас',
    'Слэшер', 'Готика', 'Паранормальное', 'Медицинский триллер', 'Технотриллер'
  ],
  'Детектив и Криминал': [
    'Классический детектив', 'Нуар', 'Криминальный роман', 'Полицейский детектив',
    'Исторический детектив', 'Фэнтези-детектив', 'Уютный детектив', 'Ограбления и аферы'
  ],
  'Романтика и Отношения': [
    'Современный любовный роман', 'Романтическое фэнтези (Ромфант)', 'От ненависти до любви',
    'Служебный роман', 'Дарк-романс', 'Исторический любовный роман', 'Второй шанс'
  ],
  'Молодёжная проза (YA)': [
    'Young Adult (YA)', 'Школьная / Студенческая драма', 'Дарк Академия',
    'Светлая Академия', 'Подростковый триллер', 'Первая любовь и взросление'
  ],
  'Проза и Драма': [
    'Психологическая драма', 'Социальная драма', 'Семейная сага', 'Исторический роман',
    'Военная проза', 'Магический реализм', 'Философская проза', 'Повседневность'
  ],
  'Приключения и Экшн': [
    'Приключения и экспедиции', 'Морские приключения и пираты', 'Вестерн', 'Боевик'
  ],
  'Комиксы и Манга': [
    'Комиксы и Графические романы', 'Манга', 'Манхва', 'Маньхуа', 'Вебтун'
  ],
  'Малая проза и Нон-фикшн': [
    'Сборник рассказов', 'Поэзия и стихи', 'Фанфикшн', 'Биографии и мемуары', 'Психология'
  ]
};

const WRITING_STYLES_GROUPS = {
  'Подача и энергетика': ['📖 Традиционный', '🔥 Агрессивный / Жёсткий', '⚡ Динамичный / Экшн', '🗣️ Свободный / Разговорный', '▫️ Минимализм'],
  'Атмосфера и настроение': ['🖤 Мрачный / Дарк', '🧠 Психологический / Напряжённый', '😏 Ироничный / Сарказм', '🌸 Лирический / Романтичный', '✨ Сказочный / Притчевый'],
  'Форма и глубина': ['🎬 Кинематографичный', '🌌 Философский / Глубокий', '🌀 Поток сознания / Авангард', '📜 Документальный / Хроника']
};
// === ЧАСТЬ 2Б: ЛОГИКА ВЫБОРА ЖАНРОВ, СТИЛЕЙ И АВТОСОХРАНЕНИЯ ===
let selectedMainGenres = new Set();
let selectedSubgenres = new Set();
let expandedMainGenres = new Set();
let selectedWritingStyles = new Set();

function openGenreDropdown() {
  const dropdown = document.getElementById('genreAccordionDropdown');
  if (!dropdown) return;
  dropdown.classList.remove('hidden');
  renderGenreAccordion(document.getElementById('inlineGenreSearch')?.value || '');
}

function toggleMainGenreExpand(mainGenre, event) {
  event.stopPropagation();
  expandedMainGenres.has(mainGenre) ? expandedMainGenres.delete(mainGenre) : expandedMainGenres.add(mainGenre);
  renderGenreAccordion(document.getElementById('inlineGenreSearch')?.value || '');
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
  renderGenreAccordion(document.getElementById('inlineGenreSearch')?.value || '');
}

function toggleSubgenreSelect(mainGenre, subGenre, event) {
  event.stopPropagation();
  if (selectedSubgenres.has(subGenre)) selectedSubgenres.delete(subGenre);
  else { selectedSubgenres.add(subGenre); selectedMainGenres.add(mainGenre); }
  renderSelectedGenres();
  renderGenreAccordion(document.getElementById('inlineGenreSearch')?.value || '');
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
      html += `<div class="acc-sub-list">${subsToShow.map(sub => `<span class="acc-sub-pill ${selectedSubgenres.has(sub) ? 'selected' : ''}" onclick="toggleSubgenreSelect('${mainGenre}', '${sub}', event)">${sub}</span>`).join('')}</div>`;
    }
  }
  dropdown.innerHTML = html || `<div style="padding: 12px; color: var(--text-muted); font-size: 13px;">Ничего не найдено</div>`;
}

function renderSelectedGenres() {
  const inlineBox = document.getElementById('selectedGenresInline');
  if (!inlineBox) return;
  const mains = Array.from(selectedMainGenres);
  const subs = Array.from(selectedSubgenres);
  document.getElementById('bookGenre').value = mains.join(', ');
  document.getElementById('bookSubgenre').value = subs.join(', ');
  document.getElementById('inlineGenreSearch').placeholder = (mains.length === 0 && subs.length === 0) ? 'Жанры и поджанры (нажмите для выбора)...' : 'Добавить ещё...';

  inlineBox.innerHTML =
    mains.map(m => `<span class="genre-chip">${m} <button type="button" onclick="toggleMainGenreSelect('${m}', event)">×</button></span>`).join('') +
    subs.map(s => `<span class="genre-chip sub">${s} <button type="button" onclick="removeSingleSubgenre('${s}', event)">×</button></span>`).join('');
}

function removeSingleSubgenre(subGenre, event) {
  event.stopPropagation();
  selectedSubgenres.delete(subGenre);
  renderSelectedGenres();
  renderGenreAccordion(document.getElementById('inlineGenreSearch')?.value || '');
}

function openStyleDropdown() {
  const dropdown = document.getElementById('styleAccordionDropdown');
  if (!dropdown) return;
  dropdown.classList.remove('hidden');
  renderStyleDropdown(document.getElementById('inlineStyleSearch')?.value || '');
}

function filterStyleDropdown(query) {
  openStyleDropdown();
  renderStyleDropdown(query);
}

function toggleWritingStyle(styleName, event) {
  event.stopPropagation();
  selectedWritingStyles.has(styleName) ? selectedWritingStyles.delete(styleName) : selectedWritingStyles.add(styleName);
  renderSelectedStyles();
  renderStyleDropdown(document.getElementById('inlineStyleSearch')?.value || '');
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
        ${filtered.map(st => `<span class="acc-sub-pill ${selectedWritingStyles.has(st) ? 'selected' : ''}" onclick="toggleWritingStyle('${st}', event)">${st}</span>`).join('')}
      </div>
    `;
  }
  dropdown.innerHTML = html || `<div style="padding: 12px; color: var(--text-muted); font-size: 13px;">Стиль не найден</div>`;
}

function renderSelectedStyles() {
  const inlineBox = document.getElementById('selectedStylesInline');
  if (!inlineBox) return;
  const arr = Array.from(selectedWritingStyles);
  document.getElementById('bookStyle').value = arr.length > 0 ? arr.join(', ') : '📖 Традиционный';
  document.getElementById('inlineStyleSearch').placeholder = arr.length === 0 ? 'Стиль написания (нажмите, чтобы выбрать)...' : 'Добавить стиль...';
  inlineBox.innerHTML = arr.map(st => `<span class="genre-chip">${st} <button type="button" onclick="toggleWritingStyle('${st}', event)">×</button></span>`).join('');
}

document.addEventListener('click', (e) => {
  if (!document.getElementById('genreMultiselectWrapper')?.contains(e.target)) {
    document.getElementById('genreAccordionDropdown')?.classList.add('hidden');
  }
  if (!document.getElementById('styleMultiselectWrapper')?.contains(e.target)) {
    document.getElementById('styleAccordionDropdown')?.classList.add('hidden');
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const editor = document.getElementById('bookWordEditor');
  if (editor) {
    const savedDraft = localStorage.getItem('verblume_editor_draft');
    if (savedDraft) editor.innerHTML = savedDraft;
    updateEditorStats();
    editor.addEventListener('input', updateEditorStats);
  }
});
