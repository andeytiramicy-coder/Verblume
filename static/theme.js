// === УПРАВЛЕНИЕ ТЕМАМИ И УМНОЙ ПАЛИТРОЙ С АВТО-КОНТРАСТОМ ===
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

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return `#${[r, g, b].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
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

  // Переводим цвет в HSL, чтобы менять яркость БЕЗ потери насыщенности (чтобы кнопки не были блеклыми)
  const rawRgb = hexToRgb(cfg.accent);
  let { h, s, l } = rgbToHsl(rawRgb.r, rawRgb.g, rawRgb.b);
  if (s > 8) s = Math.max(s, 72); // Делаем цвет сочным и выразительным

  let safeAccent = hslToHex(h, s, l);
  let bgCard = isDark ? mixHex('#14161c', safeAccent, 0.07) : '#ffffff';

  // Жёстко подтягиваем контраст кнопки относительно карточки до уровня >= 4.8
  let guard = 0;
  while (contrastRatio(safeAccent, bgCard) < 4.8 && guard < 40) {
    l = isDark ? Math.min(82, l + 2.5) : Math.max(24, l - 2.5);
    safeAccent = hslToHex(h, s, l);
    bgCard = isDark ? mixHex('#14161c', safeAccent, 0.07) : '#ffffff';
    guard++;
  }

  const onAccent = contrastRatio(safeAccent, '#ffffff') >= contrastRatio(safeAccent, '#090d16')
    ? '#ffffff'
    : '#090d16';

  const bgMain = isDark ? mixHex('#0b0c10', safeAccent, 0.05) : mixHex('#f1f5f9', safeAccent, 0.04);
  const bgHover = isDark ? mixHex('#1e222d', safeAccent, 0.14) : mixHex('#e2e8f0', safeAccent, 0.09);
  const border = isDark ? mixHex('#2e3444', safeAccent, 0.32) : mixHex('#94a3b8', safeAccent, 0.32);

  const root = document.documentElement;
  root.setAttribute('data-theme', 'custom');
  root.style.setProperty('--bg-main', bgMain);
  root.style.setProperty('--bg-card', bgCard);
  root.style.setProperty('--bg-hover', bgHover);
  root.style.setProperty('--border-color', border);
  root.style.setProperty('--text-main', isDark ? '#f8fafc' : '#0f172a');
  root.style.setProperty('--text-muted', isDark ? '#cbd5e1' : '#334155');
  root.style.setProperty('--accent', safeAccent);
  root.style.setProperty('--accent-hover', hslToHex(h, s, isDark ? Math.min(88, l + 7) : Math.max(18, l - 7)));
  root.style.setProperty('--accent-soft', `${safeAccent}2b`);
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

(function initSavedTheme() {
  const saved = localStorage.getItem('verblume_theme') || 'default';
  setAppTheme(saved);
})();
