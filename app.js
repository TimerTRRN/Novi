(() => {
  const STORE_KEY = 'novi-desktop-v1';
  const wallpapers = {
    aurora: 'linear-gradient(145deg,#191919,#101010 58%,#171717)',
    sunset: 'linear-gradient(145deg,#211b19,#151211 58%,#1c1716)',
    ocean: 'linear-gradient(145deg,#171c20,#101315 58%,#171a1d)',
    bloom: 'linear-gradient(145deg,#1e1a20,#131116 58%,#19151c)',
  };
  const appCatalog = [
    { id: 'links', name: 'WIP', icon: '', color: '#ffffff', description: 'Website shortcuts' },
    { id: 'notes', name: 'WIP', icon: '', color: '#ffffff', description: 'Notes' },
    { id: 'calculator', name: 'WIP', icon: '', color: '#ffffff', description: 'Calculator' },
    { id: 'clock', name: 'WIP', icon: '', color: '#ffffff', description: 'Clock' },
    { id: 'settings', name: 'WIP', icon: '', color: '#ffffff', description: 'Settings' },
  ];
  // Change each WIP app's name, icon, color, and href when adding your sites.
  const siteApps = Array.from({ length: 10 }, (_, index) => ({
    id: `site-${index + 1}`,
    name: 'WIP',
    icon: '',
    color: '#ffffff',
    description: 'Website shortcut',
    placeholder: true,
  }));
  const defaultState = {
    name: 'Novi',
    profile: 'Guest',
    wallpaper: 'aurora',
    customWallpaper: '',
    sound: true,
    links: [],
    notes: '',
  };
  let state = loadState();
  let zIndex = 3;
  let toastTimer;
  let soundContext;
  let performanceCounterStarted = false;
  const openWindows = new Set();
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return { ...defaultState, ...saved, links: Array.isArray(saved.links) ? saved.links : [] };
    } catch (error) {
      console.error('Could not load saved Novi settings.', error);
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error('Could not save Novi settings.', error);
      showToast('Could not save. This browser may be out of storage space.');
      return false;
    }
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
  }

  function chirp() {
    if (!state.sound) return;
    try {
      soundContext ??= new (window.AudioContext || window.webkitAudioContext)();
      if (soundContext.state === 'suspended') soundContext.resume();
      const oscillator = soundContext.createOscillator();
      const gain = soundContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(660, soundContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, soundContext.currentTime + 0.07);
      gain.gain.setValueAtTime(0.055, soundContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, soundContext.currentTime + 0.19);
      oscillator.connect(gain).connect(soundContext.destination);
      oscillator.start();
      oscillator.stop(soundContext.currentTime + 0.2);
    } catch (error) {
      console.error('Could not play the Novi interface sound.', error);
    }
  }

  function allApps() {
    return [...appCatalog, ...siteApps, ...state.links.map((link, index) => ({
      id: `link-${index}`,
      name: link.name,
      icon: link.icon || '↗',
      color: link.color || '#b8a2ff',
      description: link.url,
      href: link.url,
    }))];
  }

  function iconMarkup(app, compact = false) {
    const placeholderClass = app.placeholder || !app.icon ? ' app-glyph-placeholder' : '';
    return `<span class="app-glyph${placeholderClass}" style="--glyph:${esc(app.color)}">${esc(app.icon || '')}</span>${compact ? '' : `<span>${esc(app.name)}</span>`}`;
  }

  function updateBrand() {
    $('#welcome-name').textContent = state.name;
    $('#topbar-name').textContent = state.name;
    document.title = state.name;
    const wallpaper = state.customWallpaper ? `url("${state.customWallpaper}")` : (wallpapers[state.wallpaper] || wallpapers.aurora);
    document.documentElement.style.setProperty('--wallpaper', wallpaper);
    $('#sound-button').classList.toggle('muted', !state.sound);
    $('#sound-button').setAttribute('aria-label', state.sound ? 'Turn sounds off' : 'Turn sounds on');
    $('.avatar-button').textContent = state.profile.slice(0, 1).toUpperCase() || 'N';
  }

  function renderIcons() {
    const apps = allApps();
    const icons = apps.map((app) => `<button class="desktop-icon" data-open-app="${esc(app.id)}" type="button" aria-label="Open ${esc(app.name)}">${iconMarkup(app)}</button>`).join('');
    $('#desktop-icons').innerHTML = icons;
    $('#launcher-grid').innerHTML = icons;
    filterApps();
    $('#dock-apps').innerHTML = apps.slice(0, 6).map((app) => `<button data-open-app="${esc(app.id)}" type="button" title="${esc(app.name)}" aria-label="Open ${esc(app.name)}">${iconMarkup(app, true)}</button>`).join('');
  }

  function appById(id) {
    if (id.startsWith('link-')) return allApps().find((app) => app.id === id);
    return [...appCatalog, ...siteApps].find((app) => app.id === id);
  }

  function contentFor(app) {
    if (app.placeholder) return '';
    if (app.id === 'links') return linksContent();
    if (app.id === 'notes') return notesContent();
    if (app.id === 'calculator') return calculatorContent();
    if (app.id === 'clock') return clockContent();
    if (app.id === 'settings') return settingsContent();
    return `<h2>${esc(app.name)}</h2><p class="subheading">Open your shortcut in a new tab.</p><button class="small-button primary" data-visit-link="${esc(app.id)}" type="button">Open website ↗</button>`;
  }

  function linksContent() {
    const cards = state.links.map((link, index) => `
      <button class="link-card" data-visit-index="${index}" type="button">
        ${iconMarkup({ icon: link.icon || '↗', color: link.color || '#b8a2ff' }, true)}
        <span><strong>${esc(link.name)}</strong><small>${esc(link.url)}</small></span>
      </button>`).join('');
    return `<h2>Your links</h2><p class="subheading">Add your own shortcuts in Settings. Websites open in a new tab.</p>${cards ? `<div class="app-grid">${cards}</div>` : '<div class="empty-state">No links yet. Open Settings and add your first website shortcut.</div>'}`;
  }

  function notesContent() {
    return `<h2>Notes</h2><p class="subheading">Saved on this device as you type.</p><label class="form-field"><span class="hidden">Your notes</span><textarea id="notes-editor" placeholder="Jot something down...">${esc(state.notes)}</textarea></label><div id="notes-status" class="note-status">Saved locally in this browser.</div>`;
  }

  function calculatorContent() {
    return `<div class="calculator"><h2>Calculator</h2><p class="subheading">A little help with the numbers.</p><div id="calc-display" class="calc-display" aria-live="polite">0</div><div class="calc-grid">${['7','8','9','÷','4','5','6','×','1','2','3','−','C','0','.','+','='].map((key) => `<button type="button" class="${['÷','×','−','+'].includes(key) ? 'operator' : ''} ${key === '=' ? 'equals' : ''}" data-calc="${key}">${key}</button>`).join('')}</div></div>`;
  }

  function clockContent() {
    return `<div class="clock-view"><h2>Clock</h2><div class="clock-time" data-live-time></div><div class="clock-date" data-live-date></div></div>`;
  }

  function settingsContent() {
    const choices = Object.entries(wallpapers).map(([id, value]) => `<button class="wallpaper-choice ${state.wallpaper === id && !state.customWallpaper ? 'selected' : ''}" style="background-image:${value}" data-wallpaper="${id}" type="button" aria-label="${esc(id)} wallpaper"><span>${esc(id)}</span></button>`).join('');
    return `<h2>Settings</h2><p class="subheading">Desktop preferences and shortcuts.</p>
      <div class="profile-row"><span class="profile-avatar">${esc((state.profile[0] || 'N').toUpperCase())}</span><span><strong>${esc(state.profile)}</strong><small>Local profile · saved on this device</small></span></div>
      <label class="form-field">Desktop name<input id="name-input" maxlength="28" value="${esc(state.name)}" placeholder="Name your desktop"></label>
      <label class="form-field">Profile name<input id="profile-input" maxlength="28" value="${esc(state.profile)}" placeholder="Your name"></label>
      <p class="form-field">Choose a wallpaper</p><div class="wallpaper-grid">${choices}</div>
      <label class="form-field">Or upload your own image<input id="wallpaper-upload" type="file" accept="image/*"><small>Images up to 1.5 MB are saved in this browser.</small></label>
      <label class="form-field">Add a website shortcut
        <input id="link-name-input" maxlength="32" placeholder="Shortcut name">
        <input id="link-url-input" type="url" placeholder="https://example.com">
      </label>
      <div class="button-row"><button class="small-button primary" data-action="add-link" type="button">Add link</button><button class="small-button" data-action="toggle-sound" type="button">${state.sound ? 'Turn sounds off' : 'Turn sounds on'}</button></div>
      <p class="subheading" style="margin:15px 0 0">Novi saves settings and notes in this browser. Sign-in and cloud sync are not configured in this starter.</p>`;
  }

  function openApp(id) {
    const app = appById(id);
    if (!app) return;
    if (app.href) {
      window.open(app.href, '_blank', 'noopener,noreferrer');
      chirp();
      return;
    }
    const existing = $(`#window-${CSS.escape(id)}`);
    if (existing) {
      existing.hidden = false;
      existing.style.zIndex = ++zIndex;
      return;
    }
    const win = document.createElement('section');
    win.id = `window-${id}`;
    win.className = 'app-window';
    win.style.zIndex = ++zIndex;
    win.dataset.appId = id;
    win.innerHTML = `<header class="window-titlebar"><div class="window-title">${iconMarkup(app, true)}<span>${esc(app.name)}</span></div><div class="window-controls"><button data-window-action="left" type="button" aria-label="Snap left" title="Split left">◧</button><button data-window-action="right" type="button" aria-label="Snap right" title="Split right">◨</button><button data-window-action="maximize" type="button" aria-label="Maximize" title="Maximize">□</button><button data-window-action="close" class="window-close" type="button" aria-label="Close">×</button></div></header><div class="window-content">${contentFor(app)}</div>`;
    $('#window-layer').append(win);
    openWindows.add(id);
    $('#launcher').classList.add('hidden');
    $('#app-search').value = '';
    filterApps();
    chirp();
    if (id === 'notes') bindNotes(win);
    if (id === 'settings') bindSettings(win);
    if (id === 'calculator') bindCalculator(win);
    if (id === 'clock') updateClock(win);
    win.addEventListener('pointerdown', () => { win.style.zIndex = ++zIndex; });
  }

  function bindNotes(win) {
    const editor = $('#notes-editor', win);
    const status = $('#notes-status', win);
    editor.addEventListener('input', () => {
      state.notes = editor.value;
      status.textContent = saveState() ? 'Saved locally in this browser.' : 'Could not save changes.';
    });
  }

  function bindSettings(win) {
    $('#name-input', win).addEventListener('change', (event) => {
      state.name = event.target.value.trim() || 'Novi';
      event.target.value = state.name;
      saveState();
      updateBrand();
    });
    $('#profile-input', win).addEventListener('change', (event) => {
      state.profile = event.target.value.trim() || 'Guest';
      event.target.value = state.profile;
      saveState();
      updateBrand();
      win.querySelector('.profile-avatar').textContent = state.profile[0].toUpperCase();
      win.querySelector('.profile-row strong').textContent = state.profile;
    });
    win.querySelectorAll('[data-wallpaper]').forEach((button) => button.addEventListener('click', () => {
      state.customWallpaper = '';
      state.wallpaper = button.dataset.wallpaper;
      saveState();
      updateBrand();
      win.querySelectorAll('[data-wallpaper]').forEach((choice) => choice.classList.toggle('selected', choice === button));
    }));
    $('#wallpaper-upload', win).addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('Choose an image file for your wallpaper.');
        event.target.value = '';
        return;
      }
      if (file.size > 1.5 * 1024 * 1024) {
        showToast('Choose an image smaller than 1.5 MB.');
        event.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        const previous = state.customWallpaper;
        state.customWallpaper = reader.result;
        if (!saveState()) {
          state.customWallpaper = previous;
          return;
        }
        updateBrand();
        win.querySelectorAll('[data-wallpaper]').forEach((choice) => choice.classList.remove('selected'));
        showToast('Your wallpaper is saved on this device.');
      });
      reader.addEventListener('error', () => showToast('Could not read that image.'));
      reader.readAsDataURL(file);
    });
    win.querySelector('[data-action="toggle-sound"]').addEventListener('click', () => {
      state.sound = !state.sound;
      saveState();
      updateBrand();
      bindSettingsRefresh();
      buttonSound.textContent = state.sound ? 'Turn sounds off' : 'Turn sounds on';
      chirp();
    });
    const buttonSound = win.querySelector('[data-action="toggle-sound"]');
    win.querySelector('[data-action="add-link"]').addEventListener('click', () => {
      const nameInput = $('#link-name-input', win);
      const urlInput = $('#link-url-input', win);
      let url;
      try {
        url = new URL(urlInput.value.trim());
      } catch {
        showToast('Enter a complete website address, like https://example.com');
        urlInput.focus();
        return;
      }
      if (!['http:', 'https:'].includes(url.protocol)) {
        showToast('Only http and https website links are supported.');
        return;
      }
      const name = nameInput.value.trim();
      if (!name) {
        showToast('Add a name for your shortcut first.');
        nameInput.focus();
        return;
      }
      state.links.push({ name, url: url.href, icon: '↗', color: '#b8a2ff' });
      if (!saveState()) {
        state.links.pop();
        return;
      }
      renderIcons();
      win.querySelector('.window-content').innerHTML = settingsContent();
      bindSettings(win);
      showToast(`${name} added to your desktop.`);
    });
  }

  function bindSettingsRefresh() {
    $('#sound-button').classList.toggle('muted', !state.sound);
  }

  function bindCalculator(win) {
    let expression = '';
    const display = $('#calc-display', win);
    win.querySelectorAll('[data-calc]').forEach((button) => button.addEventListener('click', () => {
      const key = button.dataset.calc;
      if (key === 'C') expression = '';
      else if (key === '=') {
        if (!/^[\d+\-*/().\s]+$/.test(expression)) return;
        try {
          const result = Function(`"use strict"; return (${expression})`)();
          expression = Number.isFinite(result) ? String(result) : '';
        } catch {
          expression = '';
          showToast('That calculation is not valid.');
        }
      } else {
        const translated = ({ '÷': '/', '×': '*', '−': '-' })[key] || key;
        if (expression.length < 48) expression += translated;
      }
      display.textContent = expression.replaceAll('*', '×').replaceAll('/', '÷').replaceAll('-', '−') || '0';
    }));
  }

  function updateClock(win) {
    const time = $('[data-live-time]', win);
    const date = $('[data-live-date]', win);
    const update = () => {
      if (!time.isConnected) return;
      const now = new Date();
      time.textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      date.textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    };
    update();
    setInterval(update, 1000);
  }

  function visitLink(link) {
    if (!link || !link.href) return;
    window.open(link.href, '_blank', 'noopener,noreferrer');
  }

  $('#enter-button').addEventListener('click', () => {
    $('#loading-screen').classList.add('hidden');
    $('#desktop').classList.remove('hidden');
    startPerformanceCounter();
    chirp();
  });
  $('#brand-button').addEventListener('click', () => $('#launcher').classList.toggle('hidden'));
  $('#launcher-button').addEventListener('click', () => $('#launcher').classList.toggle('hidden'));
  $('#close-launcher').addEventListener('click', () => $('#launcher').classList.add('hidden'));
  $('#app-search').addEventListener('input', filterApps);
  function filterApps() {
    const query = ($('#app-search')?.value || '').trim().toLowerCase();
    $('#launcher-grid')?.querySelectorAll('.desktop-icon').forEach((button) => {
      button.hidden = !button.textContent.toLowerCase().includes(query);
    });
  }
  function startPerformanceCounter() {
    if (performanceCounterStarted) return;
    performanceCounterStarted = true;
    let frameCount = 0;
    let sampleStart = performance.now();
    const sampleFrame = (now) => {
      if (!document.hidden) frameCount += 1;
      if (now - sampleStart >= 1000) {
        $('#fps-counter').textContent = `${Math.round(frameCount * 1000 / (now - sampleStart))} FPS`;
        frameCount = 0;
        sampleStart = now;
      }
      requestAnimationFrame(sampleFrame);
    };
    requestAnimationFrame(sampleFrame);
  }
  $('#sound-button').addEventListener('click', () => {
    state.sound = !state.sound;
    saveState();
    updateBrand();
    if (state.sound) chirp();
  });
  document.addEventListener('click', (event) => {
    const appButton = event.target.closest('[data-open-app]');
    if (appButton) {
      openApp(appButton.dataset.openApp);
      return;
    }
    const windowButton = event.target.closest('[data-window-action]');
    if (windowButton) {
      const win = windowButton.closest('.app-window');
      const action = windowButton.dataset.windowAction;
      if (action === 'close') {
        openWindows.delete(win.dataset.appId);
        win.remove();
      } else if (action === 'maximize') {
        win.classList.toggle('maximized');
        win.classList.remove('snapped-left', 'snapped-right');
      } else {
        win.classList.remove('maximized', 'snapped-left', 'snapped-right');
        win.classList.add(action === 'left' ? 'snapped-left' : 'snapped-right');
      }
      return;
    }
    const wall = event.target.closest('[data-wallpaper]');
    if (wall) return;
    const action = event.target.closest('[data-action]');
    if (action) return;
    const linkCard = event.target.closest('[data-visit-index]');
    if (linkCard) visitLink(state.links[Number(linkCard.dataset.visitIndex)]);
    const appLink = event.target.closest('[data-visit-link]');
    if (appLink) visitLink(appById(appLink.dataset.visitLink));
  });

  $('#window-layer').addEventListener('pointerdown', (event) => {
    const bar = event.target.closest('.window-titlebar');
    if (!bar || event.target.closest('button')) return;
    const win = bar.closest('.app-window');
    if (win.classList.contains('maximized') || win.classList.contains('snapped-left') || win.classList.contains('snapped-right')) return;
    win.style.zIndex = ++zIndex;
    const startX = event.clientX;
    const startY = event.clientY;
    const startLeft = win.offsetLeft;
    const startTop = win.offsetTop;
    const move = (moveEvent) => {
      win.style.left = `${Math.max(0, Math.min(window.innerWidth - 80, startLeft + moveEvent.clientX - startX))}px`;
      win.style.top = `${Math.max(0, Math.min(window.innerHeight - 100, startTop + moveEvent.clientY - startY))}px`;
    };
    const stop = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', stop);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', stop, { once: true });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') $('#launcher').classList.add('hidden');
    if (event.key === 'Enter' && event.target === $('#loading-screen')) $('#enter-button').click();
  });

  renderIcons();
  updateBrand();
  const tips = [
    'Pick a wallpaper and make this space yours.',
    'Drag a window by its title bar to rearrange your desktop.',
    'Use the split buttons to put two apps side by side.',
    'Add your favorite website shortcuts from Settings.',
    'Your notes and preferences stay saved in this browser.',
  ];
  $('#loading-tip').textContent = tips[Math.floor(Math.random() * tips.length)];
  setInterval(() => {
    const now = new Date();
    $('#topbar-clock').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    $('#desktop-greeting').textContent = state.profile;
    $('#taskbar-date').textContent = now.toLocaleDateString([], { month: 'short', day: 'numeric' });
    $('#taskbar-time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }, 1000);
})();
