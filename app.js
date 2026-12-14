(() => {
  const STORE_KEY = 'novi-desktop-v2';
  const wallpapers = {
    aurora: 'linear-gradient(145deg,#191919,#101010 58%,#171717)',
  };
  const uiImages = {
    brand: 'assets/novi-mark.png',
    launcher: '',
    wallpapers: { aurora: '' },
  };
  // Change each WIP app's name, icon/image, href, and group here.
  const siteApps = [
    { id: 'site-1', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-2', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-3', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-4', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-5', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-6', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-7', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-8', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-9', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
    { id: 'site-10', name: 'WIP', icon: '', image: '', color: '#ffffff', href: '', group: 'Websites', showOnHome: true, placeholder: true },
  ];
  const defaultState = {
    name: 'Novi',
    sound: true,
    appOrder: [],
    appGroups: {},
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
      return {
        ...defaultState,
        ...saved,
        appOrder: Array.isArray(saved.appOrder) ? saved.appOrder : [],
        appGroups: saved.appGroups && typeof saved.appGroups === 'object' && !Array.isArray(saved.appGroups) ? saved.appGroups : {},
      };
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
    return siteApps.map((app) => ({
      ...app,
      group: state.appGroups[app.id] || app.group || 'Apps',
    }));
  }

  function iconMarkup(app, compact = false) {
    const placeholderClass = app.placeholder || (!app.icon && !app.image) ? ' app-glyph-placeholder' : '';
    const graphic = app.image
      ? `<img class="app-icon-image" src="${esc(app.image)}" alt="">`
      : esc(app.icon || '');
    return `<span class="app-glyph${placeholderClass}" style="--glyph:${esc(app.color)}">${graphic}</span>${compact ? '' : `<span>${esc(app.name)}</span>`}`;
  }

  function updateBrand() {
    $('#welcome-name').textContent = state.name;
    document.title = state.name;
    const wallpaperImage = uiImages.wallpapers.aurora;
    const wallpaper = wallpaperImage ? `url("${wallpaperImage}")` : wallpapers.aurora;
    document.documentElement.style.setProperty('--wallpaper', wallpaper);
    const loadingBrandImage = $('#loading-brand-image');
    const loadingBrandFallback = $('#loading-brand-fallback');
    loadingBrandImage.src = uiImages.brand;
    loadingBrandImage.hidden = !uiImages.brand;
    loadingBrandFallback.hidden = Boolean(uiImages.brand);
    const launcherImage = $('#launcher-image');
    const launcherFallback = $('#launcher-fallback');
    launcherImage.src = uiImages.launcher;
    launcherImage.hidden = !uiImages.launcher;
    launcherFallback.hidden = Boolean(uiImages.launcher);
  }

  function renderIcons() {
    const apps = allApps();
    const ordered = orderApps(apps);
    const homeApps = ordered.filter((app) => app.showOnHome !== false);
    const groups = new Map();
    homeApps.forEach((app) => {
      if (!groups.has(app.group)) groups.set(app.group, []);
      groups.get(app.group).push(app);
    });
    $('#desktop-icons').innerHTML = [...groups].map(([group, groupApps]) => `
      <section class="desktop-app-group" data-app-group="${esc(group)}">
        <h2>${esc(group)}</h2>
        <div class="desktop-app-grid">${groupApps.map((app) => appButtonMarkup(app, true)).join('')}</div>
      </section>`).join('');
    $('#launcher-grid').innerHTML = ordered.map((app) => appButtonMarkup(app, false)).join('');
    filterApps();
    $('#dock-apps').innerHTML = apps.slice(0, 6).map((app) => `<button data-open-app="${esc(app.id)}" type="button" title="${esc(app.name)}" aria-label="Open ${esc(app.name)}">${iconMarkup(app, true)}</button>`).join('');
  }

  function orderApps(apps) {
    const positions = new Map(state.appOrder.map((id, index) => [id, index]));
    return [...apps].sort((a, b) => {
      const aPosition = positions.get(a.id);
      const bPosition = positions.get(b.id);
      if (aPosition === undefined && bPosition === undefined) return 0;
      if (aPosition === undefined) return 1;
      if (bPosition === undefined) return -1;
      return aPosition - bPosition;
    });
  }

  function appButtonMarkup(app, draggable) {
    return `<button class="desktop-icon" data-open-app="${esc(app.id)}" ${draggable ? 'draggable="true" data-movable-app' : ''} type="button" aria-label="Open ${esc(app.name)}">${iconMarkup(app)}</button>`;
  }

  function appById(id) {
    return allApps().find((app) => app.id === id);
  }

  function contentFor(app) {
    if (app.href) {
      let url;
      try {
        url = new URL(app.href);
      } catch {
        return '<p class="frame-message">Set a valid website URL in <code>siteApps</code> in app.js.</p>';
      }
      if (!['http:', 'https:'].includes(url.protocol)) {
        return '<p class="frame-message">Website apps can only use http or https URLs.</p>';
      }
      return `<iframe class="site-frame" src="${esc(url.href)}" title="${esc(app.name)}" sandbox="allow-forms allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe><p class="frame-note">Some websites block being shown inside other sites.</p>`;
    }
    if (app.placeholder) return '<div class="wip-message">Add an <code>https://</code> website URL to this app in <code>siteApps</code> in app.js.</div>';
    return '<div class="wip-message">Configure this app in <code>siteApps</code> in app.js.</div>';
  }

  function openApp(id) {
    const app = appById(id);
    if (!app) return;
    const existing = $(`#window-${CSS.escape(id)}`);
    if (existing) {
      existing.classList.remove('closing');
      existing.hidden = false;
      existing.style.zIndex = ++zIndex;
      return;
    }
    const win = document.createElement('section');
    win.id = `window-${id}`;
    win.className = 'app-window';
    win.style.zIndex = ++zIndex;
    win.dataset.appId = id;
    win.innerHTML = `<header class="window-titlebar"><div class="window-title">${iconMarkup(app, true)}<span>${esc(app.name)}</span></div><div class="window-controls"><button data-window-action="left" type="button" aria-label="Snap left" title="Split left">◧</button><button data-window-action="right" type="button" aria-label="Snap right" title="Split right">◨</button><button data-window-action="maximize" type="button" aria-label="Maximize" title="Maximize">□</button><button data-window-action="close" class="window-close" type="button" aria-label="Close">×</button></div></header><div class="window-content ${app.href ? 'site-content' : ''}">${contentFor(app)}</div>`;
    $('#window-layer').append(win);
    openWindows.add(id);
    $('#launcher').classList.add('hidden');
    $('#app-search').value = '';
    filterApps();
    chirp();
    win.addEventListener('pointerdown', () => { win.style.zIndex = ++zIndex; });
  }

  $('#enter-button').addEventListener('click', () => {
    const button = $('#enter-button');
    button.disabled = true;
    $('#loading-screen').classList.add('loading-exit');
    setTimeout(() => {
      $('#loading-screen').classList.add('hidden');
      $('#desktop').classList.remove('hidden');
      startPerformanceCounter();
      chirp();
    }, 220);
  });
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
        win.classList.add('closing');
        setTimeout(() => {
          if (win.classList.contains('closing')) win.remove();
        }, 190);
      } else if (action === 'maximize') {
        setWindowMode(win, win.classList.contains('maximized') ? 'restore' : 'maximized');
      } else {
        setWindowMode(win, action === 'left' ? 'snapped-left' : 'snapped-right');
      }
      return;
    }
    const wall = event.target.closest('[data-wallpaper]');
    if (wall) return;
    const action = event.target.closest('[data-action]');
    if (action) return;
  });

  function setWindowMode(win, mode) {
    const alreadySnapped = win.classList.contains('snapped-left') || win.classList.contains('snapped-right');
    const alreadyMaximized = win.classList.contains('maximized');
    if (mode === 'restore' || (mode === 'maximized' && alreadyMaximized)) {
      win.classList.remove('maximized', 'snapped-left', 'snapped-right');
      if (win.dataset.restoreBounds) {
        Object.assign(win.style, JSON.parse(win.dataset.restoreBounds));
        delete win.dataset.restoreBounds;
      }
      return;
    }
    if (!alreadySnapped && !alreadyMaximized) {
      win.dataset.restoreBounds = JSON.stringify({
        left: win.style.left,
        top: win.style.top,
        width: win.style.width,
        height: win.style.height,
      });
    }
    win.classList.remove('maximized', 'snapped-left', 'snapped-right');
    win.classList.add(mode);
  }

  const homeAppsContainer = $('#desktop-icons');
  homeAppsContainer.addEventListener('dragstart', (event) => {
    const tile = event.target.closest('[data-movable-app]');
    if (!tile) return;
    event.dataTransfer.setData('text/plain', tile.dataset.openApp);
    event.dataTransfer.effectAllowed = 'move';
    tile.classList.add('dragging');
  });
  homeAppsContainer.addEventListener('dragend', (event) => {
    event.target.closest('[data-movable-app]')?.classList.remove('dragging');
  });
  homeAppsContainer.addEventListener('dragover', (event) => {
    if (event.dataTransfer.types.includes('text/plain')) event.preventDefault();
  });
  homeAppsContainer.addEventListener('drop', (event) => {
    event.preventDefault();
    const draggedId = event.dataTransfer.getData('text/plain');
    const draggedApp = appById(draggedId);
    if (!draggedApp) return;
    const targetTile = event.target.closest('[data-movable-app]');
    const targetGroup = event.target.closest('[data-app-group]');
    const targetId = targetTile?.dataset.openApp;
    if (targetId && targetId !== draggedId) {
      const currentOrder = orderApps(allApps()).map((app) => app.id).filter((id) => id !== draggedId);
      const targetPosition = currentOrder.indexOf(targetId);
      currentOrder.splice(targetPosition < 0 ? currentOrder.length : targetPosition, 0, draggedId);
      state.appOrder = currentOrder;
      const targetApp = appById(targetId);
      if (targetApp) state.appGroups[draggedId] = targetApp.group;
    } else if (targetGroup) {
      state.appGroups[draggedId] = targetGroup.dataset.appGroup;
      state.appOrder = [...orderApps(allApps()).map((app) => app.id).filter((id) => id !== draggedId), draggedId];
    } else {
      return;
    }
    if (saveState()) renderIcons();
  });

  $('#window-layer').addEventListener('pointerdown', (event) => {
    const bar = event.target.closest('.window-titlebar');
    if (!bar || event.target.closest('button')) return;
    const win = bar.closest('.app-window');
    win.style.zIndex = ++zIndex;
    const startX = event.clientX;
    const startY = event.clientY;
    if (win.classList.contains('maximized') || win.classList.contains('snapped-left') || win.classList.contains('snapped-right')) {
      setWindowMode(win, 'restore');
      const layerTop = $('#window-layer').getBoundingClientRect().top;
      win.style.left = `${Math.max(0, event.clientX - win.offsetWidth / 2)}px`;
      win.style.top = `${Math.max(0, event.clientY - layerTop - 18)}px`;
    }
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
    if (event.key === 'Tab' && !event.repeat && !$('#desktop').classList.contains('hidden')) {
      $('#desktop').classList.toggle('taskbar-hidden');
    }
  });
  $('#desktop').addEventListener('pointermove', (event) => {
    if (event.clientY >= window.innerHeight - 22) $('#desktop').classList.remove('taskbar-hidden');
  });

  renderIcons();
  updateBrand();
  const tips = [
    'Change app names, icons, and website links in siteApps at the top of app.js.',
    'Drag a window by its title bar to rearrange your desktop.',
    'Use the split buttons to put two apps side by side.',
    'Drag desktop apps onto each other or a group to organize them.',
    'Your app layout and groups are saved in this browser.',
  ];
  $('#loading-tip').textContent = tips[Math.floor(Math.random() * tips.length)];
  setInterval(() => {
    const now = new Date();
    $('#taskbar-date').textContent = now.toLocaleDateString([], { month: 'short', day: 'numeric' });
    $('#taskbar-time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }, 1000);
})();
