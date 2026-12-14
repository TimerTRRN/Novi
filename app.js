(() => {
  const STORE_KEY = 'novi-desktop-v2';
  const wallpapers = {
    aurora: 'radial-gradient(ellipse at 18% 15%,#334b58 0,transparent 42%),linear-gradient(145deg,#171d26,#11131a 58%,#26202d)',
    midnight: 'radial-gradient(ellipse at 80% 10%,#343050 0,transparent 38%),linear-gradient(145deg,#161525,#0f1019 62%,#242239)',
    ocean: 'radial-gradient(ellipse at 15% 80%,#22515b 0,transparent 45%),linear-gradient(135deg,#10232d,#121723 60%,#1d3340)',
    ember: 'radial-gradient(ellipse at 80% 15%,#5a3b36 0,transparent 40%),linear-gradient(145deg,#21191b,#15151a 58%,#382526)',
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
    userGroups: [],
    homeVisibility: {},
    wallpaper: 'aurora',
    autoHideTaskbar: true,
  };
  let state = loadState();
  let zIndex = 3;
  let toastTimer;
  let soundContext;
  let performanceCounterStarted = false;
  let taskbarTimer;
  let pointerDrag;
  let suppressAppClick = false;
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
        userGroups: Array.isArray(saved.userGroups) ? saved.userGroups.filter((group) => typeof group === 'string') : [],
        homeVisibility: saved.homeVisibility && typeof saved.homeVisibility === 'object' && !Array.isArray(saved.homeVisibility) ? saved.homeVisibility : {},
        wallpaper: wallpapers[saved.wallpaper] ? saved.wallpaper : defaultState.wallpaper,
        autoHideTaskbar: typeof saved.autoHideTaskbar === 'boolean' ? saved.autoHideTaskbar : defaultState.autoHideTaskbar,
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
      showOnHome: Object.hasOwn(state.homeVisibility, app.id)
        ? Boolean(state.homeVisibility[app.id])
        : app.showOnHome !== false,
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
    const wallpaperImage = uiImages.wallpapers[state.wallpaper];
    const wallpaper = wallpaperImage ? `url("${wallpaperImage}")` : wallpapers[state.wallpaper];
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
        <h2>${esc(group)}<span>${groupApps.length}</span></h2>
        <div class="desktop-app-grid">${groupApps.map((app) => appButtonMarkup(app, true)).join('')}</div>
      </section>`).join('');
    $('#launcher-grid').innerHTML = ordered.map((app) => appButtonMarkup(app, false)).join('');
    $('#desktop-summary').textContent = `${homeApps.length} shortcuts`;
    filterApps();
    $('#dock-apps').innerHTML = apps.slice(0, 6).map((app) => `<button data-open-app="${esc(app.id)}" type="button" title="${esc(app.name)}" aria-label="Open ${esc(app.name)}">${iconMarkup(app, true)}</button>`).join('');
    if (!$('#settings-panel').classList.contains('hidden')) renderSettings();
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

  function groupNames() {
    return [...new Set([...allApps().map((app) => app.group), ...state.userGroups])];
  }

  function renderSettings() {
    const groups = groupNames();
    const wallpaperNames = {
      aurora: 'Aurora',
      midnight: 'Midnight',
      ocean: 'Ocean',
      ember: 'Ember',
    };
    $('#settings-content').innerHTML = `
      <section class="settings-section">
        <h3>Desktop</h3>
        <form id="desktop-name-form" class="name-form">
          <label for="desktop-name-input">Desktop name</label>
          <div class="name-input-row"><input id="desktop-name-input" name="desktopName" maxlength="24" value="${esc(state.name)}"><button type="submit">Save</button></div>
        </form>
        <div class="wallpaper-section">
          <span class="settings-label">Wallpaper</span>
          <div class="wallpaper-choices">${Object.entries(wallpaperNames).map(([id, name]) => `
            <button type="button" class="wallpaper-choice${state.wallpaper === id ? ' selected' : ''}" data-wallpaper-choice="${id}" style="--wallpaper-preview:${wallpapers[id]}" aria-pressed="${state.wallpaper === id}">
              <span></span><small>${name}</small>
            </button>`).join('')}</div>
        </div>
        <button type="button" class="setting-switch" data-toggle-setting="autoHideTaskbar" role="switch" aria-checked="${state.autoHideTaskbar}">
          <span><strong>Auto-hide taskbar</strong><small>Show it when you move to the bottom edge</small></span><i></i>
        </button>
        <button type="button" class="setting-switch" data-toggle-setting="sound" role="switch" aria-checked="${state.sound}">
          <span><strong>Interface sounds</strong><small>Play a short sound when opening apps</small></span><i></i>
        </button>
      </section>
      <section class="settings-section">
        <div class="section-title-row"><div><h3>Home screen</h3><p>Choose what appears and organize shortcuts into groups.</p></div></div>
        <form id="new-group-form" class="new-group-form"><input name="groupName" maxlength="24" placeholder="New group name" aria-label="New group name"><button type="submit">Create group</button></form>
        <div class="app-settings-list">${orderApps(allApps()).map((app) => `
          <article class="app-settings-row">
            <div class="app-settings-identity">${iconMarkup(app, true)}<span>${esc(app.name)}</span></div>
            <select data-app-group-select="${esc(app.id)}" aria-label="Group for ${esc(app.name)}">${groups.map((group) => `<option value="${esc(group)}"${app.group === group ? ' selected' : ''}>${esc(group)}</option>`).join('')}</select>
            <button type="button" class="home-visibility-button" data-home-visibility="${esc(app.id)}" aria-pressed="${app.showOnHome}">${app.showOnHome ? 'On home' : 'Hidden'}</button>
          </article>`).join('')}</div>
      </section>`;
  }

  function openSettings() {
    $('#launcher').classList.add('hidden');
    closeContextMenu();
    renderSettings();
    $('#settings-panel').classList.remove('hidden');
    setTaskbarVisible(true);
  }

  function closeContextMenu() {
    $('#app-context-menu').classList.add('hidden');
    $('#app-context-menu').replaceChildren();
  }

  function showAppContextMenu(event, app) {
    event.preventDefault();
    const menu = $('#app-context-menu');
    const groups = groupNames();
    menu.innerHTML = `
      <div class="context-menu-label">${esc(app.name)}</div>
      <button type="button" role="menuitem" data-context-action="open" data-app-id="${esc(app.id)}">Open</button>
      <button type="button" role="menuitem" data-context-action="visibility" data-app-id="${esc(app.id)}">${app.showOnHome ? 'Remove from home' : 'Add to home'}</button>
      <div class="context-menu-label">Move to group</div>
      ${groups.map((group) => `<button type="button" role="menuitem" data-context-action="set-group" data-app-id="${esc(app.id)}" data-group="${esc(group)}"${app.group === group ? ' disabled' : ''}>${esc(group)}${app.group === group ? ' ✓' : ''}</button>`).join('')}
      <button type="button" role="menuitem" data-context-action="new-group" data-app-id="${esc(app.id)}">Create a new group…</button>`;
    menu.classList.remove('hidden');
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    menu.style.left = `${Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8))}px`;
  }

  function nextGroupName() {
    const names = new Set(groupNames());
    let index = 1;
    while (names.has(`Group ${index}`)) index += 1;
    return `Group ${index}`;
  }

  function appButtonMarkup(app, draggable) {
    return `<button class="desktop-icon" data-open-app="${esc(app.id)}" data-movable-app${draggable ? ' data-home-app="true"' : ''} type="button" aria-label="Open ${esc(app.name)}">${iconMarkup(app)}</button>`;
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
      setTaskbarVisible(true);
      setTimeout(scheduleTaskbarHide, 1500);
      chirp();
    }, 220);
  });
  $('#widget-settings').addEventListener('click', openSettings);
  $('#widget-apps').addEventListener('click', () => {
    $('#launcher').classList.remove('hidden');
    $('#app-search').focus();
    setTaskbarVisible(true);
  });
  $('#launcher-button').addEventListener('click', () => {
    $('#settings-panel').classList.add('hidden');
    $('#launcher').classList.toggle('hidden');
    closeContextMenu();
    setTaskbarVisible(true);
  });
  $('#settings-button').addEventListener('click', () => {
    if ($('#settings-panel').classList.contains('hidden')) openSettings();
    else {
      $('#settings-panel').classList.add('hidden');
      scheduleTaskbarHide();
    }
  });
  $('#close-settings').addEventListener('click', () => {
    $('#settings-panel').classList.add('hidden');
    scheduleTaskbarHide();
  });
  $('#close-launcher').addEventListener('click', () => $('#launcher').classList.add('hidden'));
  $('#app-search').addEventListener('input', filterApps);
  $('#settings-content').addEventListener('submit', (event) => {
    event.preventDefault();
    if (event.target.id === 'desktop-name-form') {
      const input = $('#desktop-name-input');
      state.name = input.value.trim() || defaultState.name;
      updateBrand();
      saveState();
      renderSettings();
      showToast('Desktop name saved.');
    } else if (event.target.id === 'new-group-form') {
      const input = event.target.elements.groupName;
      const group = input.value.trim().slice(0, 24);
      if (!group) return;
      if (groupNames().some((name) => name.toLowerCase() === group.toLowerCase())) {
        showToast('That group already exists.');
        return;
      }
      state.userGroups.push(group);
      if (saveState()) {
        renderIcons();
        renderSettings();
        showToast(`Created ${group}. Choose it for apps below.`);
      }
    }
  });
  $('#settings-content').addEventListener('change', (event) => {
    const select = event.target.closest('[data-app-group-select]');
    if (!select) return;
    state.appGroups[select.dataset.appGroupSelect] = select.value;
    if (saveState()) {
      renderIcons();
      renderSettings();
    }
  });
  $('#settings-content').addEventListener('click', (event) => {
    event.stopPropagation();
    const wallpaperChoice = event.target.closest('[data-wallpaper-choice]');
    if (wallpaperChoice) {
      state.wallpaper = wallpaperChoice.dataset.wallpaperChoice;
      if (saveState()) {
        updateBrand();
        renderSettings();
      }
      return;
    }
    const toggle = event.target.closest('[data-toggle-setting]');
    if (toggle) {
      const setting = toggle.dataset.toggleSetting;
      state[setting] = !state[setting];
      if (saveState()) {
        renderSettings();
        if (setting === 'autoHideTaskbar') {
          if (state.autoHideTaskbar) scheduleTaskbarHide();
          else setTaskbarVisible(true);
        }
      }
      return;
    }
    const visibility = event.target.closest('[data-home-visibility]');
    if (visibility) {
      const app = appById(visibility.dataset.homeVisibility);
      if (!app) return;
      state.homeVisibility[app.id] = !app.showOnHome;
      if (saveState()) {
        renderIcons();
        renderSettings();
      }
    }
  });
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

  function setTaskbarVisible(visible) {
    clearTimeout(taskbarTimer);
    $('#desktop').classList.toggle('taskbar-hidden', !visible);
  }

  function scheduleTaskbarHide() {
    clearTimeout(taskbarTimer);
    if (!state.autoHideTaskbar || $('#settings-panel').classList.contains('hidden') === false || $('#launcher').classList.contains('hidden') === false) return;
    taskbarTimer = setTimeout(() => {
      if (!$('#dock').matches(':hover')) setTaskbarVisible(false);
    }, 750);
  }

  function saveAppDrop(drag, targetElement) {
    const targetTile = targetElement?.closest('.desktop-icon[data-open-app]');
    const targetGroup = targetElement?.closest('[data-app-group]');
    const draggedApp = appById(drag.id);
    if (!draggedApp) return;
    const targetApp = targetTile ? appById(targetTile.dataset.openApp) : null;
    if (targetApp?.id === draggedApp.id) return;

    if (drag.source === 'launcher') {
      state.homeVisibility[draggedApp.id] = true;
      if (targetApp) {
        if (targetApp.group === draggedApp.group) {
          const group = nextGroupName();
          state.userGroups.push(group);
          state.appGroups[targetApp.id] = group;
          state.appGroups[draggedApp.id] = group;
        } else {
          state.appGroups[draggedApp.id] = targetApp.group;
        }
      } else {
        state.appGroups[draggedApp.id] = targetGroup?.dataset.appGroup || targetGroupName();
      }
    } else if (targetApp) {
      if (targetApp.group === draggedApp.group) {
        const group = nextGroupName();
        state.userGroups.push(group);
        state.appGroups[targetApp.id] = group;
        state.appGroups[draggedApp.id] = group;
      } else {
        state.appGroups[draggedApp.id] = targetApp.group;
      }
    } else if (targetGroup) {
      state.appGroups[draggedApp.id] = targetGroup.dataset.appGroup;
    }

    const currentOrder = orderApps(allApps()).map((app) => app.id).filter((id) => id !== draggedApp.id);
    const targetIndex = targetApp ? currentOrder.indexOf(targetApp.id) : -1;
    if (targetIndex >= 0) currentOrder.splice(targetIndex, 0, draggedApp.id);
    else currentOrder.push(draggedApp.id);
    state.appOrder = currentOrder;
    if (saveState()) {
      renderIcons();
      showToast(drag.source === 'launcher' ? 'Shortcut added to your home screen.' : 'Apps organized.');
    }
  }

  function targetGroupName() {
    return $('#desktop-icons [data-app-group]')?.dataset.appGroup || 'Websites';
  }

  document.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button:not(.desktop-icon)')) return;
    const tile = event.target.closest('.desktop-icon[data-open-app]');
    if (!tile) return;
    const source = tile.closest('#launcher-grid') ? 'launcher' : tile.closest('#desktop-icons') ? 'desktop' : null;
    if (!source) return;
    pointerDrag = {
      id: tile.dataset.openApp,
      source,
      tile,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
  });

  document.addEventListener('pointermove', (event) => {
    if (!pointerDrag) return;
    const distance = Math.hypot(event.clientX - pointerDrag.startX, event.clientY - pointerDrag.startY);
    if (!pointerDrag.moved && distance < 8) return;
    pointerDrag.moved = true;
    pointerDrag.tile.classList.add('dragging');
    if (pointerDrag.source === 'launcher' && !$('#launcher').classList.contains('hidden')) {
      $('#launcher').classList.add('hidden');
      setTaskbarVisible(true);
    }
    const target = document.elementFromPoint(event.clientX, event.clientY);
    document.querySelectorAll('.drop-target').forEach((element) => element.classList.remove('drop-target'));
    const targetTile = target?.closest('.desktop-icon[data-open-app]');
    const targetGroup = target?.closest('[data-app-group]');
    if (pointerDrag.source === 'launcher' && $('#desktop-icons').contains(target)) {
      (targetTile || targetGroup || $('#desktop-icons')).classList.add('drop-target');
    } else if (pointerDrag.source === 'desktop' && $('#desktop-icons').contains(target)) {
      (targetTile || targetGroup || $('#desktop-icons')).classList.add('drop-target');
    }
  });

  document.addEventListener('pointerup', (event) => {
    if (!pointerDrag) return;
    const drag = pointerDrag;
    pointerDrag = null;
    drag.tile.classList.remove('dragging');
    document.querySelectorAll('.drop-target').forEach((element) => element.classList.remove('drop-target'));
    if (!drag.moved) return;
    const target = document.elementFromPoint(event.clientX, event.clientY);
    if (target && $('#desktop-icons').contains(target)) saveAppDrop(drag, target);
    else if (drag.source === 'launcher' && target === $('#desktop-icons')) saveAppDrop(drag, target);
    suppressAppClick = true;
    setTimeout(() => { suppressAppClick = false; }, 250);
    event.preventDefault();
  });

  document.addEventListener('contextmenu', (event) => {
    const tile = event.target.closest('.desktop-icon[data-open-app]');
    if (!tile) return;
    const app = appById(tile.dataset.openApp);
    if (app) showAppContextMenu(event, app);
  });

  document.addEventListener('click', (event) => {
    const contextAction = event.target.closest('[data-context-action]');
    if (contextAction) {
      const app = appById(contextAction.dataset.appId);
      const action = contextAction.dataset.contextAction;
      closeContextMenu();
      if (!app) return;
      if (action === 'open') openApp(app.id);
      else if (action === 'visibility') {
        state.homeVisibility[app.id] = !app.showOnHome;
        if (saveState()) renderIcons();
      } else if (action === 'set-group') {
        state.appGroups[app.id] = contextAction.dataset.group;
        if (saveState()) renderIcons();
      } else if (action === 'new-group') {
        const requested = window.prompt('Name this app group:', nextGroupName());
        const group = requested?.trim().slice(0, 24);
        if (group) {
          if (!groupNames().some((name) => name.toLowerCase() === group.toLowerCase())) state.userGroups.push(group);
          state.appGroups[app.id] = group;
          if (saveState()) renderIcons();
        }
      }
      return;
    }
    if (suppressAppClick) {
      event.preventDefault();
      event.stopPropagation();
      suppressAppClick = false;
      return;
    }
    if (!event.target.closest('#app-context-menu')) closeContextMenu();
    if (!event.target.closest('#settings-panel') && !event.target.closest('#settings-button') && !event.target.closest('#widget-settings') && !event.target.closest('#launcher')) {
      $('#settings-panel').classList.add('hidden');
      scheduleTaskbarHide();
    }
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
    if (event.key === 'Escape') {
      $('#launcher').classList.add('hidden');
      $('#settings-panel').classList.add('hidden');
      closeContextMenu();
      scheduleTaskbarHide();
    }
    if (event.key === 'Enter' && event.target === $('#loading-screen')) $('#enter-button').click();
    if (event.key === 'Tab' && !event.repeat && !$('#desktop').classList.contains('hidden')) {
      setTaskbarVisible($('#desktop').classList.contains('taskbar-hidden'));
    }
  });
  $('#desktop').addEventListener('pointermove', (event) => {
    if (event.clientY >= window.innerHeight - 24) setTaskbarVisible(true);
    else scheduleTaskbarHide();
  });
  $('#dock').addEventListener('pointerenter', () => setTaskbarVisible(true));
  $('#dock').addEventListener('pointerleave', scheduleTaskbarHide);

  renderIcons();
  updateBrand();
  const tips = [
    'Change app names, icons, and website links in siteApps at the top of app.js.',
    'Right-click a shortcut to hide it, add it back, or move it into a group.',
    'Drag an app from Browse sites onto your desktop to add a shortcut.',
    'Drop one shortcut onto another to make a group.',
    'Your wallpaper, groups, and layout are saved in this browser.',
  ];
  $('#loading-tip').textContent = tips[Math.floor(Math.random() * tips.length)];
  setInterval(() => {
    const now = new Date();
    $('#taskbar-date').textContent = now.toLocaleDateString([], { month: 'short', day: 'numeric' });
    $('#taskbar-time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }, 1000);
})();
