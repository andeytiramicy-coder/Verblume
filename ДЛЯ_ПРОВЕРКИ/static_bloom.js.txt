// === ЧАСТЬ 1: СОСТОЯНИЕ БЛУМА, 2.5D-МОДЕЛЬ, ОБЛАЧКО И НАСТРОЙКИ ВИДИМОСТИ ===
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
  if (miniBtn) miniBtn.classList.toggle('hidden', !isMinimized);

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
  if (!confirm('Скрыть помощника Блума с экрана? Вернуть его всегда можно в разделе «Настройки → Помощник Блум».')) return;
  localStorage.setItem('verblume_cat_hidden', '1');
  hideMascotBubble();
  document.getElementById('mascotChatBox')?.classList.add('hidden');
  applyCatVisibilitySettings();
}
// === ЧАСТЬ 2: ПОЭКРАННЫЙ ГИД С ПОДСВЕТКОЙ ЗОН (SPOTLIGHT) ===
const SECTION_TOURS = {
  feed: [
    {
      selector: '.top-search-bar, .mobile-header-search',
      title: '1. Умный поиск по всему сайту',
      text: 'Ищите книги, циклы, жанры или профили авторов по имени в реальном времени.'
    },
    {
      selector: '#homeGenrePills',
      title: '2. Быстрый фильтр по жанрам',
      text: 'Нажмите на любой жанр, чтобы оставить на витрине только книги выбранного направления.'
    },
    {
      selector: '#homeBookSections',
      title: '3. Витрина и поддержка новичков',
      text: 'Полки «Топ книг», «Новинки» и «Недавно обновлённые». Свежие книги сразу попадают на главную, а на обложке видно точное число выложенных знаков.'
    },
    {
      selector: '.right-panel',
      title: '4. Сообщества, клубы и гильдии',
      text: 'Справа живут группы читателей, клубы конкретных книг и жанровые сообщества.'
    },
    {
      selector: '#newPostForm',
      title: '5. Лента, комменты и летающие реакции',
      text: 'Пишите отзывы, открывайте комментарии и нажимайте «Реакция», чтобы запустить фонтан эмодзи!'
    }
  ],
  shorts: [
    {
      selector: '#shortsSubBtn-live',
      title: '1. Переключатель Шортсов и LIVE-эфиров',
      text: 'Здесь можно переключиться с вертикальных тизеров на прямые эфиры и вечерние читки с живым чатом и фонтаном смайликов!'
    },
    {
      selector: '.tiktok-story',
      title: '2. Тизер и атмосфера книги',
      text: 'Листайте ленту вертикально: тут собраны самые цепляющие цитаты и видео-трейлеры.'
    },
    {
      selector: '.tiktok-side-actions',
      title: '3. Лайки, клуб и книжная полка',
      text: 'Ставьте честные лайки, переходите в чат книги или сохраняйте её на свою «Полку».'
    }
  ],
  'book-page': [
    {
      selector: '#view-book-page .card:first-of-type',
      title: '1. Карточка книги и прямая ссылка',
      text: 'Здесь указаны автор, соавтор, цикл, реальный объём в знаках и кнопка копирования прямой ссылки на книгу.'
    },
    {
      selector: '#bookCommentForm',
      title: '2. Отзывы и реакции на комментарии',
      text: 'Оставляйте отзывы под книгой и прикрепляйте смайлики-реакции к чужим комментариям.'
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
      text: 'Публикуйте новые книги, объединяйте тома в циклы, редактируйте старые главы или ведите свой блог.'
    },
    {
      selector: '#newBookForm',
      title: '2. Настройки книги, циклы и соавторство',
      text: 'Выберите жанры и стиль, привяжите книгу к циклу кнопкой «+», загрузите обложку или видео-тизер для шортсов.'
    },
    {
      selector: '.word-toolbar',
      title: '3. Панель редактора и Импорт файлов',
      text: 'Форматируйте текст как в Word или нажмите «Импорт (.txt, .docx, .fb2)» — сайт сам разобьёт готовый файл на главы!'
    },
    {
      selector: '#bookWordEditor',
      title: '4. Рабочий лист с автосохранением',
      text: 'Черновик сохраняется в памяти браузера каждую секунду, даже если пропал интернет.'
    }
  ],
  library: [
    {
      selector: '#libraryTabsBar',
      title: 'Ваша личная библиотека',
      text: 'Здесь собраны уведомления, отложенные на полку книги, подписки на авторов и ваши сообщества.'
    }
  ],
  settings: [
    {
      selector: '#settingsTabsBar',
      title: 'Настройки профиля и умная палитра',
      text: 'В «Профиле» можно включить статус «Автор» (он откроет Студию), а в «Оформлении» — выбрать тему или собрать свою с авто-контрастом кнопок.'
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
// === ЧАСТЬ 3А: УХОД ЗА БЛУМОМ, ГАРДЕРОБ И КНОПКИ ЧАТА ===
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
  if (bloomState.fish <= 0) {
    alert('Рыбки закончились! Прочитай любую главу книги на сайте, чтобы получить +1 рыбку.');
    return;
  }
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
    if (!dot) {
      dot = document.createElement('div');
      dot.id = 'bloomLaserDot';
      dot.className = 'bloom-laser-dot';
      document.body.appendChild(dot);
    }
    bloomState.isSleeping = false;
    bloomState.mood = Math.min(100, bloomState.mood + 10);
    applyBloomHatMesh();
    saveBloomState();
  } else if (dot) {
    dot.remove();
  }
}

function selectBloomHat(hatId, minLvl) {
  if (getBloomLevel() < minLvl) {
    alert(`Эта шапочка откроется на ${minLvl}-м уровне дружбы с Блумом!`);
    return;
  }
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
    if (window.innerWidth > 768) document.getElementById('mascotInput')?.focus();
  }
}
// === ЧАСТЬ 3Б: АВТО-ПАУЗА, АНТИ-ДУМСКРОЛЛ И ЧАТ С GIGACHAT ===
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
      <button type="button" onclick="startSectionTour()">🔍 Гид по разделу</button>
      <button type="button" onclick="askMascotQuick('Посоветуй интересную книгу с сайта')">Посоветуй книгу</button>
      <button type="button" onclick="askMascotQuick('Что нового появилось на сайте?')">Новые фичи</button>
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

function insertTextIntoStudioEditor(rawText) {
  const editor = document.getElementById('bookWordEditor');
  if (!editor) return;
  editor.focus();
  const formattedHtml = rawText.split('\n').filter(Boolean).map(p => `<p>${p}</p>`).join('');
  document.execCommand('insertHTML', false, formattedHtml);
  if (typeof updateEditorStats === 'function') updateEditorStats();
}

function appendMascotMsg(text, sender = 'bot') {
  const list = document.getElementById('mascotMessages');
  if (!list) return;
  const div = document.createElement('div');
  div.className = `mascot-msg ${sender}`;
  div.textContent = text;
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

  setTimeout(() => {
    const name = appData.currentUser?.username ? `, ${appData.currentUser.username}` : '';
    showMascotBubble(
      `Мяу${name}! Я Блум — помогу подобрать книгу или провести быстрый гид с подсветкой по этому разделу.`,
      [{ label: '🔍 Показать гид', secondary: true, onClick: () => startSectionTour() }],
      6500
    );
  }, 1400);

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
        body: JSON.stringify({ question: q, mode: isStudio ? 'studio' : 'general', editor_text: editorText })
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
