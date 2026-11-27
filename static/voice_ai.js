// === ЧАСТЬ 1: РАСПОЗНАВАНИЕ РЕЧИ, СТАТУС МИКРОФОНА И ВСТАВКА ТЕКСТА ===
let activeRecognition = null;
let offlineMediaRecorder = null;
let offlineAudioChunks = [];
let interimSpanEl = null;
let speechStartWatchdog = null;

function setVoiceStatus(msg, isError = false) {
  let bar = document.getElementById('voiceDebugStatusBar');
  const editor = document.getElementById('bookWordEditor');
  if (!bar && editor && editor.parentNode) {
    bar = document.createElement('div');
    bar.id = 'voiceDebugStatusBar';
    bar.style.cssText = 'padding:8px 16px;font-size:12.5px;border-bottom:1px solid var(--border-color);background:var(--bg-main);';
    editor.parentNode.insertBefore(bar, editor);
  }
  if (bar) {
    bar.style.color = isError ? '#f87171' : 'var(--accent)';
    bar.textContent = msg;
    bar.classList.remove('hidden');
  }
}

function getOrCreateActiveParagraph(editorEl) {
  if (editorEl.innerHTML === '<br>' || editorEl.innerHTML === '<p><br></p>') {
    editorEl.innerHTML = '';
  }
  let lastP = editorEl.lastElementChild;
  if (!lastP || lastP.tagName !== 'P') {
    lastP = document.createElement('p');
    editorEl.appendChild(lastP);
  }
  return lastP;
}

function appendFinalSpeech(targetEl, rawText, autoSubmit = false) {
  let clean = (rawText || '').trim();
  if (!clean) return;

  if (interimSpanEl) {
    interimSpanEl.remove();
    interimSpanEl = null;
  }

  if (targetEl.isContentEditable) {
    if (/^(абзац|новая строка|с новой строки)$/i.test(clean)) {
      const newP = document.createElement('p');
      targetEl.appendChild(newP);
      targetEl.scrollTop = targetEl.scrollHeight;
      return;
    }

    const p = getOrCreateActiveParagraph(targetEl);
    const prevText = p.textContent.trim();
    if (!prevText || /[.!?…]$/.test(prevText)) {
      clean = clean.charAt(0).toUpperCase() + clean.slice(1);
    }

    p.textContent = prevText ? `${prevText} ${clean}` : clean;
    targetEl.scrollTop = targetEl.scrollHeight;
    if (typeof updateEditorStats === 'function') updateEditorStats();
  } else {
    targetEl.value = (targetEl.value ? targetEl.value + ' ' : '') + clean;
    targetEl.focus();
    if (autoSubmit) {
      document.getElementById('mascotForm')?.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  }
}

function showInterimSpeech(targetEl, interimText) {
  const clean = (interimText || '').trim();
  if (!targetEl.isContentEditable) return;

  if (!clean) {
    if (interimSpanEl) {
      interimSpanEl.remove();
      interimSpanEl = null;
    }
    return;
  }

  const p = getOrCreateActiveParagraph(targetEl);
  if (!interimSpanEl || !p.contains(interimSpanEl)) {
    if (interimSpanEl) interimSpanEl.remove();
    interimSpanEl = document.createElement('span');
    interimSpanEl.style.cssText = 'opacity: 0.55; font-style: italic;';
    p.appendChild(interimSpanEl);
  }
  interimSpanEl.textContent = (p.textContent.trim() ? ' ' : '') + clean;
  targetEl.scrollTop = targetEl.scrollHeight;
}

function setMicBtnState(btnEl, isActive, label) {
  if (!btnEl) return;
  btnEl.style.background = isActive ? '#ef4444' : '';
  btnEl.style.color = isActive ? '#ffffff' : '';
  btnEl.textContent = label;
}
// === ЧАСТЬ 2: ЗАПУСК МИКРОФОНА, ДИКТОФОН И ИИ-СБОРКА С ПАМЯТЬЮ О КНИГЕ ===
function toggleVoiceInput(targetId, btnId, autoSubmit = false) {
  const targetEl = document.getElementById(targetId);
  const btnEl = document.getElementById(btnId);
  if (!targetEl) {
    alert('Ошибка: не найдено поле редактора (' + targetId + ')');
    return;
  }

  if (offlineMediaRecorder && offlineMediaRecorder.state === 'recording') {
    offlineMediaRecorder.stop();
    return;
  }

  if (activeRecognition) {
    clearTimeout(speechStartWatchdog);
    activeRecognition.stop();
    return;
  }

  if (!navigator.onLine && !autoSubmit) {
    startOfflineVoiceFallback(targetEl, btnEl);
    return;
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    startOfflineVoiceFallback(targetEl, btnEl);
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'ru-RU';
  recognition.interimResults = true;
  recognition.continuous = !autoSubmit;

  activeRecognition = recognition;
  let hasStarted = false;
  setMicBtnState(btnEl, true, autoSubmit ? '⏹️' : '⏳ Запуск...');
  if (!autoSubmit) setVoiceStatus('⏳ Подключаем микрофон...');

  speechStartWatchdog = setTimeout(() => {
    if (!hasStarted && activeRecognition) {
      try { activeRecognition.abort(); } catch {}
      activeRecognition = null;
      if (!autoSubmit) {
        startOfflineVoiceFallback(targetEl, btnEl);
      } else {
        setMicBtnState(btnEl, false, '🎤');
      }
    }
  }, 2500);

  recognition.onstart = () => {
    hasStarted = true;
    clearTimeout(speechStartWatchdog);
    setMicBtnState(btnEl, true, autoSubmit ? '⏹️' : '🔴 Стоп');
    if (!autoSubmit) setVoiceStatus('🎙️ Микрофон активен! Говорите текст главы (скажи «абзац» для новой строки)...');
  };

  recognition.onresult = (event) => {
    let interimBuffer = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results.item(i);
      const alt = res && res.item(0);
      const text = alt ? alt.transcript : '';
      if (res.isFinal) {
        appendFinalSpeech(targetEl, text, autoSubmit);
      } else {
        interimBuffer += text;
      }
    }
    if (!autoSubmit) showInterimSpeech(targetEl, interimBuffer);
  };

  recognition.onerror = (e) => {
    clearTimeout(speechStartWatchdog);
    if (interimSpanEl) {
      interimSpanEl.remove();
      interimSpanEl = null;
    }
    activeRecognition = null;
    setMicBtnState(btnEl, false, autoSubmit ? '🎤' : '🎤 Диктовка');

    if (e.error === 'not-allowed') {
      setVoiceStatus('🚫 Доступ к микрофону запрещён браузером (разрешите в значке замка слева от адреса).', true);
    } else if (e.error !== 'no-speech' && e.error !== 'aborted' && !autoSubmit) {
      startOfflineVoiceFallback(targetEl, btnEl);
    } else {
      setVoiceStatus('Диктовка остановлена.');
    }
  };

  recognition.onend = () => {
    clearTimeout(speechStartWatchdog);
    if (interimSpanEl) {
      interimSpanEl.remove();
      interimSpanEl = null;
    }
    if (!offlineMediaRecorder || offlineMediaRecorder.state !== 'recording') {
      setMicBtnState(btnEl, false, autoSubmit ? '🎤' : '🎤 Диктовка');
      if (!autoSubmit && hasStarted) setVoiceStatus('✅ Диктовка завершена. Нажмите «✨ Собрать сцену», чтобы оформить текст.');
    }
    activeRecognition = null;
  };

  try {
    recognition.start();
  } catch {
    clearTimeout(speechStartWatchdog);
    activeRecognition = null;
    if (!autoSubmit) startOfflineVoiceFallback(targetEl, btnEl);
  }
}

async function startOfflineVoiceFallback(targetEl, btnEl) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setVoiceStatus('🚫 Браузер не даёт доступ к микрофону. Откройте сайт через localhost или HTTPS.', true);
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    offlineAudioChunks = [];
    offlineMediaRecorder = new MediaRecorder(stream);

    setMicBtnState(btnEl, true, '⏹️ Стоп (Запись)');
    setVoiceStatus('🔴 Идёт прямая запись голосовой заметки! Нажмите «⏹️ Стоп (Запись)», чтобы вставить аудио в лист.');

    offlineMediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) offlineAudioChunks.push(e.data);
    };

    offlineMediaRecorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setMicBtnState(btnEl, false, '🎤 Диктовка');
      setVoiceStatus('✅ Голосовая заметка добавлена в черновик!');

      const blob = new Blob(offlineAudioChunks, { type: 'audio/webm' });
      const audioUrl = URL.createObjectURL(blob);
      const timeStr = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

      const wrapper = document.createElement('div');
      wrapper.setAttribute('contenteditable', 'false');
      wrapper.style.cssText = 'margin:10px 0;padding:10px;border-radius:10px;background:var(--bg-main);border:1px solid var(--accent);';
      wrapper.innerHTML = `
        <div style="font-size:12px;color:var(--accent);margin-bottom:4px;">🎙️ Аудио-черновик (${timeStr}):</div>
        <audio controls src="${audioUrl}" style="width:100%;height:34px;"></audio>
      `;
      targetEl.appendChild(wrapper);
      if (typeof updateEditorStats === 'function') updateEditorStats();
    };

    offlineMediaRecorder.start();
  } catch (err) {
    setMicBtnState(btnEl, false, '🎤 Диктовка');
    setVoiceStatus('🚫 Ошибка микрофона: ' + err.message, true);
  }
}

async function assembleSceneWithBookMemory() {
  if (!navigator.onLine) {
    alert('Сейчас нет интернета. Заметки сохранены в черновике — нажмите «Собрать сцену», когда появится сеть.');
    return;
  }

  const editor = document.getElementById('bookWordEditor');
  const btn = document.getElementById('aiAssembleBtn');
  if (!editor || !btn) return;

  const rawNotes = editor.innerText.trim();
  if (!rawNotes) {
    alert('Сначала надиктуйте или напишите черновые мысли сцены!');
    return;
  }

  const isExistingBook = typeof studioMode !== 'undefined' && studioMode === 'chapter';
  const bookId = isExistingBook ? Number(document.getElementById('studioExistingBookSelect')?.value || 0) : 0;
  const bookTitle = document.getElementById('bookTitle')?.value.trim() || '';
  const bookDesc = document.getElementById('bookDesc')?.value.trim() || '';
  const style = document.getElementById('bookStyle')?.value.trim() || '';

  const origText = btn.textContent;
  btn.disabled = true;
  btn.textContent = '⏳ Блум собирает сцену...';

  try {
    const res = await fetch('/api/ai_assemble_scene', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: rawNotes,
        book_id: bookId,
        book_title: bookTitle,
        book_desc: bookDesc,
        style
      })
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.reason || 'Не удалось собрать сцену');
      return;
    }

    editor.innerHTML = data.text
      .split('\n')
      .map(p => p.trim())
      .filter(Boolean)
      .map(p => `<p>${p}</p>`)
      .join('');

    if (typeof updateEditorStats === 'function') updateEditorStats();
    setVoiceStatus('✨ Сцена собрана с учётом памяти о книге!');
  } catch {
    alert('Ошибка связи с сервером при сборке сцены.');
  } finally {
    btn.disabled = false;
    btn.textContent = origText;
  }
}
