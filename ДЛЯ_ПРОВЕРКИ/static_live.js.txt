// === ВКЛАДКА LIVE-ЭФИРОВ ВНУТРИ ШОРТСОВ ===
let isLiveSubTabOpen = false;
let liveWebcamStream = null;

const LIVE_DEMO_LINES = [
  '🎙️ «Монитор мигнул янтарным светом, и кружка остывшего кофе плавно оторвалась от стола...»',
  '🎙️ «На экране высветилось сообщение: Ты открыл консоль администратора. У тебя есть 24 часа.»',
  '🎙️ «Счётчик Гейгера молчал, но стрелка старого компаса бешено вращалась по кругу...»',
  '🎙️ «Линии на пергаменте пульсировали тёплым золотом, словно чернила помнили руку мастера.»'
];

const LIVE_DEMO_CHAT = [
  { user: 'Кира_Читает', text: 'Ого, атмосфера просто мурашки! 🔥' },
  { user: 'Дмитрий_К', text: 'Когда выйдет следующая глава?' },
  { user: 'Елена Соколова', text: 'Очень крутой голос и подача!' },
  { user: 'Сталкер_77', text: 'Ждём продолжение про консоль мира 👏' }
];

function switchShortsSubTab(mode) {
  isLiveSubTabOpen = (mode === 'live');
  document.getElementById('shortsSubBtn-trailers')?.classList.toggle('active', !isLiveSubTabOpen);
  document.getElementById('shortsSubBtn-live')?.classList.toggle('active', isLiveSubTabOpen);

  document.getElementById('shortsList')?.classList.toggle('hidden', isLiveSubTabOpen);
  document.getElementById('shortsLiveContainer')?.classList.toggle('hidden', !isLiveSubTabOpen);

  if (isLiveSubTabOpen) {
    initLiveStreamDemo();
  }
}

function initLiveStreamDemo() {
  const box = document.getElementById('liveChatMessages');
  if (!box || box.dataset.started) return;
  box.dataset.started = '1';

  appendLiveChatMsg('Блум (Ведущий)', 'Мяу! Добро пожаловать на вечернюю читку! Жмите на смайлики внизу 👇');

  let step = 0;
  setInterval(() => {
    if (document.body.dataset.view !== 'shorts' || !isLiveSubTabOpen) return;

    const speechEl = document.getElementById('liveCatSpeechLine');
    if (speechEl) speechEl.textContent = LIVE_DEMO_LINES[step % LIVE_DEMO_LINES.length];

    const botMsg = LIVE_DEMO_CHAT[step % LIVE_DEMO_CHAT.length];
    appendLiveChatMsg(botMsg.user, botMsg.text);
    sendLiveReaction(['❤️', '🔥', '👏', '📚'][step % 4]);

    const viewers = document.getElementById('liveViewersCount');
    if (viewers) viewers.textContent = String(125 + Math.floor(Math.random() * 18));
    step++;
  }, 3500);
}

function sendLiveReaction(emoji) {
  const layer = document.getElementById('liveReactionsLayer');
  if (!layer) return;

  const item = document.createElement('div');
  item.className = 'live-fly-item';
  item.textContent = emoji;
  item.style.left = `${15 + Math.random() * 70}%`;
  item.style.setProperty('--sway', `${Math.round((Math.random() - 0.5) * 90)}px`);

  layer.appendChild(item);
  setTimeout(() => item.remove(), 1800);
}

function appendLiveChatMsg(sender, text) {
  const box = document.getElementById('liveChatMessages');
  if (!box) return;
  const div = document.createElement('div');
  div.style.cssText = 'background: var(--bg-card); border: 1px solid var(--border-color); padding: 6px 10px; border-radius: 10px; font-size: 13px;';
  div.innerHTML = `<strong style="color: var(--accent);">${sender}:</strong> <span>${text}</span>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function sendLiveChatMessage(event) {
  event.preventDefault();
  const input = document.getElementById('liveChatInput');
  const text = input?.value.trim();
  if (!text) return;

  const user = getCurrentUser();
  appendLiveChatMsg(user.name, text);
  sendLiveReaction('❤️');
  input.value = '';
}

async function toggleLiveWebcam() {
  const video = document.getElementById('liveWebcamVideo');
  const catStage = document.getElementById('liveCatStage');
  const btn = document.getElementById('toggleWebcamLiveBtn');
  if (!video || !btn) return;

  if (liveWebcamStream) {
    liveWebcamStream.getTracks().forEach(t => t.stop());
    liveWebcamStream = null;
    video.classList.add('hidden');
    catStage?.classList.remove('hidden');
    btn.textContent = '📹 Моя камера';
    return;
  }

  try {
    liveWebcamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    video.srcObject = liveWebcamStream;
    video.classList.remove('hidden');
    catStage?.classList.add('hidden');
    btn.textContent = '🐱 Вернуть Блума';
  } catch {
    alert('Камера не найдена — оставляем анимированного котика!');
  }
}
