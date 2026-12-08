window.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'bubbletasks_plain_v1';
  const TASK_VIEW='bubbletasks_task_view_v1';
  const WEATHER_LOCATION_LABEL = 'Springfield, MO 65810';
  const WEATHER_LAT = 37.1375;
  const WEATHER_LON = -93.2982;
  const categories = [
    { key: 'Work', color: 'var(--work)', gif: 'assets/green.gif' },
    { key: 'Business', color: 'var(--business)', gif: 'assets/blue.gif' },
    { key: 'Home', color: 'var(--home)', gif: 'assets/pink.gif' },
    { key: 'Personal', color: 'var(--personal)', gif: 'assets/orange.gif' },
    { key: 'Creative', color: 'var(--creative)', gif: 'assets/yellow.gif' },
    { key: 'Writing', color: 'var(--school)', gif: 'assets/teal.gif' },
    { key: '3D', color: 'var(--other)', gif: 'assets/purple.gif' },
    { key: 'Custom', color: 'var(--other)', gif: 'assets/purple.gif' },
  ];
  const personalMode=()=>window.BubbleTasksPersonal?.isEnabled()===true;
  const categoryName=c=>c.key==='Custom'?(state.customCategoryLabel||'Fill in your own'):c.key;
  const projectCategory=key=>!personalMode()&&['Writing','3D'].includes(key)?'Custom':key;
  const visibleCategories=()=>categories.filter(c=>personalMode()?(c.key!=='Custom'||state.customCategoryLabel||[...state.tasks,...state.archived].some(t=>t.category==='Custom')):!['Writing','3D'].includes(c.key));
  const categoryHeading=c=>`<div class="category-title"><h3>${escapeHtml(categoryName(c))}</h3>${c.key==='Custom'?'<button type="button" data-action="rename-custom-category" aria-label="Name your custom category">Name category</button>':''}</div>`;
  const categoryByWeekday = ['Home', 'Personal', 'Work', 'Writing', 'Business', 'Creative', '3D'];

  const STORY_TASK_LIMIT = 3;
  const storyVisibleCounts = {};
  const stories = [
    ['BOTA', 'BOTAbkg.gif', 'placeholder.png'], ['APEX', 'apexbkg.gif', 'placeholder.png'],
    ['Parallel', 'parallelbkg.gif', 'placeholder.png'], ['Black & Blue', 'blackandbluebkg.gif', 'blackandblue.png'],
    ['Wild Sky', 'wildskiesbkg.gif', 'wildsky.png'], ['Mask', 'maskbkg.gif', 'placeholder.png'],
    ['Teeth', 'teethbkg.gif', 'placeholder.png'], ['Ruse', 'rusebkg.gif', 'ruse.png'],
    ['Horizon Line', 'horizonlinebkg.gif', 'placeholder.png'], ['Sleeper', 'sleeperbkg.gif', 'placeholder.png'],
    ['Kaleidoscope', 'kaleidoscopebkg.gif', 'placeholder.png'],
  ];
  const STORY_LINKS = {
    "Other Writing": "https://app.notion.com/p/Story-Homepage-26b86c3bb6b980299a04f9a09417eb31",
    "BOTA": "https://app.notion.com/p/BOTA-10586c3bb6b980dbadddf8e6568086d1",
    "APEX": "https://app.notion.com/p/APEX-23286c3bb6b980ffbeddd4a8cf15d2e6",
    "Parallel": "https://app.notion.com/p/Parallel-2f586c3bb6b980378a77ca9cdb8974dc",
    "Black & Blue": "https://app.notion.com/p/Black-Blue-32d86c3bb6b980af93e9f24c62fab064",
    "Wild Sky": "https://app.notion.com/p/Wild-Sky-23686c3bb6b980ef8bb1d8df1e223ba2",
    "Mask": "https://app.notion.com/p/Mask-91e86c3bb6b983d483100177d2dd582b?pvs=25",
    "Teeth": "https://app.notion.com/p/Teeth-25886c3bb6b980839c48c00157c46ca1?pvs=25",
    "Ruse": "https://app.notion.com/p/Ruse-2f586c3bb6b980ce99bdf967093012f2",
    "Horizon Line": "https://app.notion.com/p/Horizon-Line-3cb86c3bb6b980198915e8f8aa37f43f",
    "Sleeper": "https://app.notion.com/p/Sleeper-23286c3bb6b980598dd2e7b427af60f1",
    "Coup": "https://app.notion.com/p/Coup-2f886c3bb6b98012933cca7662856251",
    "Kaleidoscope": "https://app.notion.com/p/Kaleidoscope-2f886c3bb6b9805db85cfea1f0adcc62"
};
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const normalizeStoryName = (name) => name === 'Wild Skies' ? 'Wild Sky' : (name || '');
  const normalizeTask = (task) => ({
    ...task, id: String(task.id || crypto.randomUUID()), title: task.title || 'Untitled Task',
    hoverNote: typeof task.hoverNote==='string'?task.hoverNote.slice(0,2000):'',
    category: normalizeCategoryKey(task.category), story: normalizeStoryName(task.story),
    status: task.status || (task.done ? 'Complete' : 'Not Started'),
    dueDate: task.dueDate || task.due || null, createdAt: task.createdAt || nowISO(),
  });
  // Defaults belong to an existing personal agenda, never to a new/guest workspace.
  const agendaDefaults = () => window.BubbleTasksWorkspace?.isGuest() ? [] : [...new Set([...(state.agenda?.items || []), ...(state.agenda?.previousDayItems || [])].filter(item => item?.isDefault).map(item => item.title === 'Add daily tasks' ? 'Update daily tasks' : item.title))];

  const state = {
    storyDetails: {},
    tasks: [],
    archived: [],
    bored: [],
    completions: [],
    layout: 'columns',
    activeTab: 'Work',
    customCategoryLabel: '',
    weatherSummary: 'Loading weather...',
    boardVisibleByCategory: {},
    agenda: {
      dateKey: '',
      items: [],
      previousDayItems: [],
    },
  };

  const elements = {
    dateTimeCard: document.getElementById('dateTimeCard'),
    feedCard: document.getElementById('feedCard'),
    completionCard: document.getElementById('completionCard'),
    agendaCard: document.getElementById('agendaCard'),
    boardContainer: document.getElementById('boardContainer'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    taskHoverNoteInput: document.getElementById('taskHoverNoteInput'),
    taskStoryInput: document.getElementById('taskStoryInput'),
    taskCategoryInput: document.getElementById('taskCategoryInput'),
    taskDueDateInput: document.getElementById('taskDueDateInput'),
    taskPriorityInput: document.getElementById('taskPriorityInput'),
    addTaskButton: document.getElementById('addTaskButton'),
    layoutToggleButton: document.getElementById('layoutToggleButton'),
    backupTasksButton: document.getElementById('backupTasksButton'),
    loadBackupButton: document.getElementById('loadBackupButton'),
    backupFileInput: document.getElementById('backupFileInput'),
    openArchiveButton: document.getElementById('openArchiveButton'),
    openBoredButton: document.getElementById('openBoredButton'),
    archiveModal: document.getElementById('archiveModal'),
    archiveList: document.getElementById('archiveList'),
    closeArchiveButton: document.getElementById('closeArchiveButton'),
    clearArchiveButton: document.getElementById('clearArchiveButton'),
    resetInsightsButton: document.getElementById('resetInsightsButton'),
    boredModal: document.getElementById('boredModal'),
    boredList: document.getElementById('boredList'),
    boredInput: document.getElementById('boredInput'),
    addBoredButton: document.getElementById('addBoredButton'),
    closeBoredButton: document.getElementById('closeBoredButton'),
  };

  const normalizeStoryDetails = (details) => !personalMode() ? (details&&typeof details==='object'?details:{}) : Object.fromEntries(
    [...stories.map(([name]) => name), 'Coup', 'Other Writing'].map((name) => {
      const detail = details && typeof details === 'object' ? (details[name] || (name === 'Wild Sky' ? details['Wild Skies'] : null)) : null;
      return [name, {
        pinned: detail?.pinned === true,
        label: typeof detail?.label === 'string' ? detail.label.slice(0, 100) : '',
        value: typeof detail?.value === 'string' ? detail.value.slice(0, 300) : '',
        note: typeof detail?.note === 'string' ? detail.note.slice(0, 2000) : '',
      }];
    }),
  );
  const statusDialog = document.getElementById('storyStatusDialog');
  const statusForm = document.getElementById('storyStatusForm');
  let editingStory = null;
  let statusOpener = null;
  statusForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!editingStory) return;
    state.storyDetails[editingStory] = {
      ...state.storyDetails[editingStory],
      label: statusForm.elements.statusLabel.value.trim(),
      value: statusForm.elements.statusValue.value.trim(),
      note: statusForm.elements.statusNote.value.trim(),
    };
    statusDialog.close();
    renderAll();
    [...elements.boardContainer.querySelectorAll('[data-story-action="edit"]')]
      .find((button) => button.dataset.storyName === editingStory)?.focus();
  });
  document.getElementById('cancelStoryStatus').addEventListener('click', () => statusDialog.close());
  statusDialog.addEventListener('close', () => statusOpener?.isConnected && statusOpener.focus());

  const save = () => {
    const raw=localStorage.getItem(STORAGE_KEY),shared=raw?JSON.parse(raw):{};
    // Keep legacy defaults in the shared document, but never publish this tab's navigation.
    const payload={...state,layout:shared.layout||'columns',activeTab:shared.activeTab||'Work',boardVisibleByCategory:shared.boardVisibleByCategory||{},weatherSummary:shared.weatherSummary??state.weatherSummary};
    const value=JSON.stringify(payload);if(value!==raw)localStorage.setItem(STORAGE_KEY,value);
  };
  const normalizeCategoryKey = (categoryKey) => {
    if (categoryKey === 'Other') return '3D';
    if (categoryKey === 'School' || categoryKey === 'X') return 'Writing';
    return categories.some((category) => category.key === categoryKey) ? categoryKey : '3D';
  };
  const load = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(state, parsed);
      state.tasks = (state.tasks || []).map((task) => ({ ...task, category: normalizeCategoryKey(task.category) }));
      state.archived = (state.archived || []).map((task) => ({ ...task, category: normalizeCategoryKey(task.category) }));
    }
    let taskView;try{taskView=JSON.parse(sessionStorage.getItem(TASK_VIEW))||{};}catch{taskView={};}
    if(['columns','tabs','day'].includes(taskView.layout))state.layout=taskView.layout;
    if(typeof taskView.activeTab==='string')state.activeTab=taskView.activeTab;
    if(taskView.boardVisibleByCategory&&typeof taskView.boardVisibleByCategory==='object'&&!Array.isArray(taskView.boardVisibleByCategory))state.boardVisibleByCategory=taskView.boardVisibleByCategory;
    state.customCategoryLabel=typeof state.customCategoryLabel==='string'?state.customCategoryLabel.trim().slice(0,60):'';
    state.storyDetails = normalizeStoryDetails(state.storyDetails);
    state.tasks = (state.tasks || []).map(normalizeTask);
    state.archived = (state.archived || []).map(normalizeTask);
    if (!state.migratedV2Tasks) {
      const imported = JSON.parse(localStorage.getItem('bubbleTasks') || '[]');
      const ids = new Set([...state.tasks, ...state.archived].map((task) => task.id));
      if (Array.isArray(imported)) imported.forEach((task) => {
        if (ids.has(String(task.id))) return;
        const normalized = normalizeTask(task);
        (normalized.status === 'Complete' ? state.archived : state.tasks).push(normalized);
        ids.add(normalized.id);
      });
      const layout = localStorage.getItem('bubbleTasksLayout');
      if (!raw && ['tabs', 'columns'].includes(layout)) { state.layout = layout; state.activeTab = 'Writing'; }
      state.migratedV2Tasks = true;
    }
    state.activeTab=normalizeCategoryKey(state.activeTab);
    state.boardVisibleByCategory ||= {};
    if(state.boardVisibleByCategory.Other!==undefined&&state.boardVisibleByCategory['3D']===undefined)state.boardVisibleByCategory['3D']=state.boardVisibleByCategory.Other;
    ensureAgendaForToday();
    categories.forEach((category) => {
      if (!Number.isFinite(state.boardVisibleByCategory?.[category.key])) {
        state.boardVisibleByCategory[category.key] = 4;
      }
    });
  };

  const nowISO = () => new Date().toISOString();
  const stars = (n) => (n ? '★'.repeat(n) : '');
  const todayKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  const parseLocalDate = (isoDate) => {
    const [year, month, day] = isoDate.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const normalizeAgendaItem = (item, fallbackTitle) => ({
    id: item?.id || crypto.randomUUID(),
    title: (item?.title || fallbackTitle || 'Untitled Agenda Task').trim(),
    completed: Boolean(item?.completed),
    isDefault: Boolean(item?.isDefault),
    ...(item?.isPermanent === true ? {isPermanent:true} : {}),
  });

  const buildDefaultAgendaItems = () =>
    [...agendaDefaults().map((title) => ({ id: crypto.randomUUID(), title, completed: false, isDefault: true })), ...(Array.isArray(state.agenda?.items)?state.agenda.items:[]).filter(item=>item?.isPermanent&&!item.isDefault).map(item=>({...normalizeAgendaItem(item),completed:false}))];

  const ensureAgendaForToday = () => {
    if(window.BubbleTasksPersonal&&!window.BubbleTasksPersonal.isEnabled())return;
    const today = todayKey();
    const hasAgendaObject = state.agenda && typeof state.agenda === 'object';
    if (!hasAgendaObject) {
      state.agenda = { dateKey: today, items: buildDefaultAgendaItems(), previousDayItems: [] };
    }

    if (!Array.isArray(state.agenda.items)) {
      state.agenda.items = buildDefaultAgendaItems();
    } else {
      const customItems = state.agenda.items.filter((item) => !item?.isDefault).map((item) => normalizeAgendaItem(item));
      const existingDefaults = new Map(
        state.agenda.items.filter((item) => item?.isDefault).map((item) => [item.title, normalizeAgendaItem(item)]),
      );
      if (!existingDefaults.has('Update daily tasks') && existingDefaults.has('Add daily tasks')) {
        existingDefaults.set('Update daily tasks', {
          ...existingDefaults.get('Add daily tasks'),
          title: 'Update daily tasks',
        });
      }
      state.agenda.items = [
        ...agendaDefaults().map(
          (title) => existingDefaults.get(title) || { id: crypto.randomUUID(), title, completed: false, isDefault: true },
        ),
        ...customItems,
      ];
    }

    if (!Array.isArray(state.agenda.previousDayItems)) {
      state.agenda.previousDayItems = [];
    } else {
      state.agenda.previousDayItems = state.agenda.previousDayItems.filter(item => !window.BubbleTasksWorkspace?.isGuest() || !item?.isDefault).map((item) => normalizeAgendaItem(item));
    }

    if (!state.agenda.dateKey) {
      state.agenda.dateKey = today;
    }

    if (state.agenda.dateKey !== today) {
      state.agenda.previousDayItems = state.agenda.items.map((item) => ({ ...item, completed: false }));
      state.agenda.items = buildDefaultAgendaItems();
      state.agenda.dateKey = today;
    }
  };

  const sortedTasks = (tasks) => {
    return [...tasks].sort((a, b) => {
      const priorityDifference = (Number(b.priority) || 0) - (Number(a.priority) || 0);
      if (priorityDifference) return priorityDifference;
      const da = a.dueDate ? new Date(a.dueDate).getTime() : null;
      const db = b.dueDate ? new Date(b.dueDate).getTime() : null;
      if (da !== null && db !== null) {
        if (da !== db) return da - db;
        return (b.priority || 0) - (a.priority || 0);
      }
      if (da !== null) return -1;
      if (db !== null) return 1;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  };

  const formatDayLabel = (isoDate) => {
    if (!isoDate) return 'No Due Date';
    const parsedDate = parseLocalDate(isoDate);
    if (Number.isNaN(parsedDate.getTime())) return 'No Due Date';
    return parsedDate.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });
  };

  const categoryForDay = (dayKey) => {
    if (dayKey === 'no-due-date') return categories.find((category) => category.key === '3D');

    const weekday = parseLocalDate(dayKey).getDay();
    const categoryKey = categoryByWeekday[weekday] || '3D';
    return categories.find((category) => category.key === categoryKey);
  };

  const renderDateTime = () => {
    const now = new Date();
    elements.dateTimeCard.innerHTML = `
      <h2>Now</h2>
      <p class="date-big">${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
      <p class="time-big"><strong>${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</strong></p>
      <p>${WEATHER_LOCATION_LABEL}: ${state.weatherSummary}</p>
    `;
  };

  const updateWeather = async () => {
    const weatherApiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER_LAT}&longitude=${WEATHER_LON}&current=temperature_2m,apparent_temperature,weather_code&temperature_unit=fahrenheit`;

    try {
      const response = await fetch(weatherApiUrl);
      const payload = await response.json();
      const currentWeather = payload.current;

      if (currentWeather && typeof currentWeather.temperature_2m === 'number') {
        state.weatherSummary = `${Math.round(currentWeather.temperature_2m)}°F (feels like ${Math.round(currentWeather.apparent_temperature)}°F)`;
      } else {
        state.weatherSummary = 'Weather unavailable';
      }
    } catch (error) {
      state.weatherSummary = 'Weather unavailable';
    }

    renderDateTime();
  };

  const renderFeed = () => {
    const date = new Date();
    const now = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const in3 = now + 3 * 24 * 60 * 60 * 1000;
    const overdue = state.tasks.filter((t) => t.dueDate && parseLocalDate(t.dueDate).getTime() < now);
    const soon = state.tasks.filter((t) => t.dueDate && parseLocalDate(t.dueDate).getTime() >= now && parseLocalDate(t.dueDate).getTime() <= in3);
    const stale = state.tasks.filter((t) => t.dueDate && now - new Date(t.createdAt).getTime() > 30 * 24 * 60 * 60 * 1000 && t.status !== 'Complete');

    const list = (arr) => arr.map((t) => `<li>${escapeHtml(t.title)}</li>`).join('') || '<li>None</li>';
    elements.feedCard.innerHTML = `
      <h2>Feed</h2>
      <h4>Overdue</h4><ul>${list(overdue)}</ul>
      <h4>Due in 3 days</h4><ul>${list(soon)}</ul>
      <h4>Stale for 1 month</h4><ul>${list(stale)}</ul>
    `;
  };

  const renderCompletion = () => {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    weekStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const yearStart = new Date(now.getFullYear(), 0, 1).getTime();

    const count = (from) => state.completions.filter((c) => new Date(c).getTime() >= from).length;
    elements.completionCard.innerHTML = `
      <h2>Wins</h2>
      <p>You've completed ${count(dayStart)} tasks today!</p>
      <p>You've completed ${count(weekStart.getTime())} tasks this week!</p>
      <p>Month: ${count(monthStart)} • Year: ${count(yearStart)}</p>
    `;
  };

  function editTask(task){
    const dialog=document.createElement('dialog');dialog.className='task-edit-dialog';dialog.setAttribute('aria-label','Edit task');const form=document.createElement('form'),heading=document.createElement('h2');heading.textContent='Edit Task';form.append(heading);
    const field=(label,node)=>{const wrap=document.createElement('label');wrap.textContent=label;node.setAttribute('aria-label',label);wrap.append(node);form.append(wrap);};
    const title=document.createElement('input');title.required=true;title.value=task.title;field('Task title',title);
    const category=document.createElement('select');visibleCategories().forEach(c=>category.add(new Option(categoryName(c),c.key)));category.value=projectCategory(task.category);field('Category',category);
    const note=document.createElement('textarea');note.rows=4;note.maxLength=2000;note.value=task.hoverNote||'';field('Title hover note (optional)',note);
    const error=document.createElement('p');error.setAttribute('role','status');form.append(error);const actions=document.createElement('div'),cancel=document.createElement('button'),submit=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';submit.type='submit';submit.textContent='Save task';actions.append(cancel,submit);form.append(actions);dialog.append(form);
    let dirty=false;form.addEventListener('input',()=>dirty=true);form.addEventListener('change',()=>dirty=true);cancel.addEventListener('click',()=>{if(!dirty||confirm('Discard these task changes?'))dialog.close();});dialog.addEventListener('cancel',e=>{if(dirty&&!confirm('Discard these task changes?'))e.preventDefault();});const accountChanged=()=>dialog.close();window.addEventListener('bubbletasks-account-changed',accountChanged);dialog.addEventListener('close',()=>{window.removeEventListener('bubbletasks-account-changed',accountChanged);dialog.remove();});
    form.addEventListener('submit',e=>{e.preventDefault();const current=state.tasks.find(t=>t.id===task.id);if(!current){error.textContent='This task is no longer available.';return;}if(!title.value.trim())return;current.title=title.value.trim();if(personalMode()||projectCategory(current.category)!==category.value)current.category=category.value;current.hoverNote=note.value.trim();dialog.close();renderAll();});document.body.append(dialog);dialog.showModal();title.focus();
  }
  const taskCardHTML = (task) => {
    const due = task.dueDate ? `Due: ${parseLocalDate(task.dueDate).toLocaleDateString()}` : '&nbsp;';
    const priority = task.priority ? `Priority: ${stars(task.priority)}` : '&nbsp;';
    return `
      <article class="task-card" data-id="${escapeHtml(task.id)}">
        <strong class="task-title${task.hoverNote ? ' has-hover-note' : ''}" ${task.hoverNote ? `title="${escapeHtml(task.hoverNote)}" aria-description="${escapeHtml(task.hoverNote)}" tabindex="0"` : ''}>${escapeHtml(task.title)}</strong>
        <div>Status: ${escapeHtml(task.status)}</div>
        ${personalMode()&&task.story ? `<div class="story-chip">${escapeHtml(task.story)}</div>` : ''}
        <div class="task-meta"><div>${due}</div><div>${priority}</div></div>
        <div class="task-actions">
          <button data-action="status" data-status="Not Started">Not Started</button>
          <button data-action="status" data-status="In Progress">In Progress</button>
          <button data-action="complete">Complete</button>
        </div>
        <div class="task-edit-actions">
          <button data-action="edit">Edit</button>
          <button data-action="delete">Delete</button>
        </div>
      </article>
    `;
  };

  const renderBoard = () => {
    sessionStorage.setItem(TASK_VIEW,JSON.stringify({layout:state.layout,activeTab:state.activeTab,boardVisibleByCategory:state.boardVisibleByCategory}));
    const grouped = Object.fromEntries(categories.map((c) => [c.key, []]));
    sortedTasks(state.tasks).forEach((t) => grouped[projectCategory(t.category)].push(t));
    const shownCategories=visibleCategories();

    if (state.layout === 'columns') {
      elements.boardContainer.className = 'board columns';

      const renderCategorySection = (category) => `
        <section class="category-column" data-category="${category.key}" style="background-color:${category.color}; background-image:url(${category.gif});">
          ${categoryHeading(category)}
          ${grouped[category.key].slice(0, state.boardVisibleByCategory[category.key]).map(taskCardHTML).join('') || '<p>No tasks</p>'}
          <div class="column-expand-controls">
            ${
              grouped[category.key].length > state.boardVisibleByCategory[category.key]
                ? `<button class="load-more-button" data-action="load-more" data-category="${category.key}">Load more</button>`
                : ''
            }
            ${
              state.boardVisibleByCategory[category.key] > 4
                ? `<button class="load-more-button" data-action="collapse-more" data-category="${category.key}">Collapse</button>`
                : ''
            }
          </div>
        </section>
      `;

      const columnBuckets = [[], [], []];
      const columnHeights = [0, 0, 0];
      shownCategories.forEach((category) => {
        const estimatedHeight = Math.max(1, Math.min(state.boardVisibleByCategory[category.key], grouped[category.key].length)) + 1;
        let targetColumn = 0;
        if (columnHeights[1] < columnHeights[targetColumn]) targetColumn = 1;
        if (columnHeights[2] < columnHeights[targetColumn]) targetColumn = 2;
        columnBuckets[targetColumn].push(renderCategorySection(category));
        columnHeights[targetColumn] += estimatedHeight;
      });

      elements.boardContainer.innerHTML = columnBuckets
        .map(
          (bucket) => `
        <div class="board-column-stack">
          ${bucket.join('')}
        </div>
      `,
        )
        .join('');
    } else if (state.layout === 'tabs') {
      elements.boardContainer.className = 'board tabs';
      const active = shownCategories.find((c) => c.key === projectCategory(state.activeTab)) || shownCategories[0];
      elements.boardContainer.innerHTML = `
        <div class="tab-buttons">
          ${shownCategories
            .map(
              (c) =>
                `<button class="${c.key === active.key ? 'is-active' : ''}" style="background-color:${c.color};" data-tab="${c.key}">${escapeHtml(categoryName(c))}</button>`,
            )
            .join('')}
        </div>
        <section class="category-column" data-category="${active.key}" style="background-color:${active.color}; background-image:url(${active.gif});">
          ${categoryHeading(active)}
          ${grouped[active.key].map(taskCardHTML).join('') || '<p>No tasks</p>'}
        </section>
      `;
      if (active.key === 'Writing'&&personalMode()) {
        const renderStory = ([title, gif, banner], tasks, key) => {
          const limit = storyVisibleCounts[key] || STORY_TASK_LIMIT;
          const detail = state.storyDetails[title] || {};
          const hasStatus = detail.label || detail.value;
          return `<section class="category-column story-column" data-story="${escapeHtml(title)}" style="background-color:var(--school);background-image:url('assets/backgrounds/${gif}')">
            ${title === 'Other Writing' ? `<h3><a class="story-home-link" href="${escapeHtml(STORY_LINKS[title])}" target="_blank" rel="noopener noreferrer" aria-label="Open Other Writing in Notion (new tab)">${escapeHtml(title)}</a></h3>` : `<a class="story-banner-link" href="${escapeHtml(STORY_LINKS[title])}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(title)} in Notion (new tab)"><img class="story-banner" src="assets/banners/${banner}" alt="${escapeHtml(title)} banner"></a>${banner === 'placeholder.png' ? `<h3>${escapeHtml(title)}</h3>` : ''}`}
            <div class="story-status-row">
              <button type="button" class="story-status" data-story-action="edit" data-story-name="${escapeHtml(title)}" aria-label="Edit status for ${escapeHtml(title)}">
                ${hasStatus ? `${detail.label ? `<strong>${escapeHtml(detail.label)}</strong>` : ''}${detail.value ? `<span class="story-status-value" ${detail.note ? `aria-describedby="note-${key}"` : ''}>${escapeHtml(detail.value)}${detail.note ? `<span class="story-status-note" role="tooltip" id="note-${key}">${escapeHtml(detail.note)}</span>` : ''}</span>` : ''}` : '<span class="story-status-placeholder">Add status…</span>'}
              </button>
            </div>
            ${sortedTasks(tasks).slice(0, limit).map(taskCardHTML).join('') || '<p>No tasks</p>'}
            ${tasks.length > limit ? `<button data-action="load-story" data-story-key="${key}">Load more (${tasks.length - limit})</button>` : ''}
            <button type="button" class="story-pin" data-story-action="pin" data-story-name="${escapeHtml(title)}" aria-label="${detail.pinned ? 'Unpin' : 'Pin'} ${escapeHtml(title)}" aria-pressed="${Boolean(detail.pinned)}" title="${detail.pinned ? 'Unpin story' : 'Pin story first'}">📌</button>
          </section>`;
        };
        const storyEntries = stories.map((story, index) => ({ story, tasks: grouped.Writing.filter((task) => task.story === story[0]), key: `story-${index}` }));
        const unassigned = grouped.Writing.filter((task) => !stories.some(([name]) => name === task.story));
        storyEntries.push({ story: ['Other Writing', 'BOTAbkg.gif', 'placeholder.png'], tasks: unassigned, key: 'story-other' });
        storyEntries.sort((a, b) => Number(Boolean(state.storyDetails[b.story[0]]?.pinned)) - Number(Boolean(state.storyDetails[a.story[0]]?.pinned)));
        const storyCards = storyEntries.map(({story, tasks, key}) => renderStory(story, tasks, key));
        const categorySection = elements.boardContainer.querySelector('.category-column');
        categorySection.outerHTML = `<div class="writing-grid">${storyCards.join('')}</div>`;
      }
      elements.taskCategoryInput.value = active.key;
    } else {
      elements.boardContainer.className = 'board day';
      const dayGroups = {};
      sortedTasks(state.tasks).forEach((task) => {
        const dayKey = task.dueDate || 'no-due-date';
        if (!dayGroups[dayKey]) {
          dayGroups[dayKey] = [];
        }
        dayGroups[dayKey].push(task);
      });

      const orderedDayKeys = Object.keys(dayGroups).sort((a, b) => {
        if (a === 'no-due-date') return 1;
        if (b === 'no-due-date') return -1;
        return new Date(a).getTime() - new Date(b).getTime();
      });

      elements.boardContainer.innerHTML = orderedDayKeys
        .map((dayKey) => {
          const label = dayKey === 'no-due-date' ? 'No Due Date' : formatDayLabel(dayKey);
          const dayCategory = categoryForDay(dayKey);
          return `
            <section class="category-column day-column" data-day-category="${dayCategory.key}" style="background-color:${dayCategory.color}; background-image:url(${dayCategory.gif});">
              <div class="category-title"><h3>${label}</h3></div>
              ${dayGroups[dayKey].map(taskCardHTML).join('') || '<p>No tasks</p>'}
            </section>
          `;
        })
        .join('');
    }
  };

  const renderArchive = () => {
    elements.archiveList.innerHTML =
      state.archived
        .map(
          (task) => `
      <div class="task-card">
        <strong class="task-title${task.hoverNote ? ' has-hover-note' : ''}" ${task.hoverNote ? `title="${escapeHtml(task.hoverNote)}" aria-description="${escapeHtml(task.hoverNote)}" tabindex="0"` : ''}>${escapeHtml(task.title)}</strong>
        <div class="task-actions">
          <button data-archive-action="restore" data-id="${escapeHtml(task.id)}">Restore</button>
        </div>
      </div>
    `,
        )
        .join('') || '<p>Archive is empty.</p>';
  };

  const renderAgenda = () => {
    const enabled=!window.BubbleTasksPersonal||window.BubbleTasksPersonal.isEnabled();elements.agendaCard.hidden=!enabled;if(!enabled){elements.agendaCard.replaceChildren();return;}
    ensureAgendaForToday();
    const agendaItems = state.agenda.items;
    const completedCount = agendaItems.filter((item) => item.completed).length;
    const progressPercent = agendaItems.length > 0 ? Math.round((completedCount / agendaItems.length) * 100) : 0;

    elements.agendaCard.innerHTML = `
      <h2>Today's Agenda</h2>
      <p class="agenda-progress">Progress: ${progressPercent}% (${completedCount}/${agendaItems.length})</p>
      <div class="agenda-progress-track" aria-hidden="true">
        <div class="agenda-progress-fill" style="width:${progressPercent}%;"></div>
      </div>
      <div class="agenda-add-row">
        <input id="agendaAddInput" type="text" placeholder="Add agenda task" />
        <button id="agendaAddButton" type="button">Add</button>
      </div>
      <label class="agenda-repeat-option"><input id="agendaRepeatInput" type="checkbox" /> Repeat daily</label>
      <div class="agenda-restore-row">
        <button id="restoreYesterdayAgendaButton" type="button">Bring back yesterday's tasks</button>
      </div>
      <ul class="agenda-list">
        ${
          agendaItems
            .map(
              (item) => `
          <li>
            <label class="agenda-item ${item.completed ? 'is-done' : ''}">
              <input type="checkbox" data-agenda-action="toggle" data-id="${escapeHtml(item.id)}" ${item.completed ? 'checked' : ''} />
              <span>${escapeHtml(item.title)}</span>
            </label>
            ${item.isDefault ? '' : `<button type="button" data-agenda-action="repeat" data-id="${escapeHtml(item.id)}" aria-label="Repeat daily: ${escapeHtml(item.title)}" aria-pressed="${!!item.isPermanent}">${item.isPermanent ? 'Repeats daily' : 'Repeat daily'}</button><button type="button" data-agenda-action="remove" data-id="${escapeHtml(item.id)}">Remove</button>`}
          </li>
        `,
            )
            .join('') || '<li>No agenda items yet.</li>'
        }
      </ul>
    `;
  };

  const renderBored = () => {
    elements.boredList.innerHTML =
      state.bored
        .map(
          (item) => `
      <div class="task-card">
        <span>${escapeHtml(item.title)}</span>
        <div class="task-actions">
          <button data-bored-did="${escapeHtml(item.id)}">Did Today</button>
          <button data-bored-remove="${escapeHtml(item.id)}">Remove</button>
        </div>
      </div>
    `,
        )
        .join('') || '<p>No bored tasks yet.</p>';
  };

  const renderAll = () => {
    renderDateTime();
    renderFeed();
    renderCompletion();
    renderAgenda();
    renderBoard();
    updateStoryControl();
    renderArchive();
    renderBored();
    elements.layoutToggleButton.textContent = `Layout: ${state.layout}`;
    save();
  };

  const backupTasksToDevice = () => {
    const backupPayload = {
      exportedAt: nowISO(),
      taskCount: state.tasks.length,
      tasks: state.tasks,
      archived: state.archived,
      bored: state.bored,
      completions: state.completions,
      layout: state.layout,
      activeTab: state.activeTab,
      customCategoryLabel: state.customCategoryLabel,
      agenda: state.agenda,
      storyDetails: state.storyDetails,
    };

    const backupBlob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const backupUrl = URL.createObjectURL(backupBlob);
    const backupLink = document.createElement('a');
    const safeDate = new Date().toISOString().replace(/[:.]/g, '-');
    backupLink.href = backupUrl;
    backupLink.download = `bubbletasks-backup-${safeDate}.json`;
    document.body.appendChild(backupLink);
    backupLink.click();
    document.body.removeChild(backupLink);
    URL.revokeObjectURL(backupUrl);
  };

  const loadTasksFromBackup = async (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    try {
      const fileText = await selectedFile.text();
      const parsed = JSON.parse(fileText);
      const restoredTasks = Array.isArray(parsed) ? parsed : parsed.tasks;
      if (!Array.isArray(restoredTasks)) throw new Error('Missing tasks');
      const safeTasks = Array.isArray(restoredTasks) ? restoredTasks : [];
      const safeArchived = Array.isArray(parsed?.archived) ? parsed.archived : [];
      const safeBored = Array.isArray(parsed?.bored) ? parsed.bored : [];
      const safeCompletions = Array.isArray(parsed?.completions) ? parsed.completions : [];

      state.tasks = safeTasks.map((task) => ({
        id: task.id || crypto.randomUUID(),
        title: task.title || 'Untitled Task',
        hoverNote: typeof task.hoverNote==='string'?task.hoverNote.slice(0,2000):'',
        category: normalizeCategoryKey(task.category),
        story: normalizeStoryName(task.story),
        status: task.status || (task.done ? 'Complete' : 'Not Started'),
        dueDate: task.dueDate || task.due || null,
        priority: Number.isFinite(task.priority) ? task.priority : null,
        createdAt: task.createdAt || nowISO(),
      }));
      state.archived = safeArchived.map((task) => ({
        id: task.id || crypto.randomUUID(),
        title: task.title || 'Untitled Task',
        hoverNote: typeof task.hoverNote==='string'?task.hoverNote.slice(0,2000):'',
        category: normalizeCategoryKey(task.category),
        story: normalizeStoryName(task.story),
        status: 'Complete',
        dueDate: task.dueDate || task.due || null,
        priority: Number.isFinite(task.priority) ? task.priority : null,
        createdAt: task.createdAt || nowISO(),
      }));
      state.bored = safeBored.map((item) => ({
        id: item.id || crypto.randomUUID(),
        title: item.title || 'Untitled Bored Task',
      }));
      state.completions = safeCompletions.filter((value) => Number.isFinite(new Date(value).getTime()));
      if (!(state.layout==='day'&&sessionStorage.getItem('bubbletasks_calendar_content_v1')==='weekly') && (parsed?.layout === 'columns' || parsed?.layout === 'tabs' || parsed?.layout === 'day')) {
        state.layout = parsed.layout;
      }
      state.activeTab = normalizeCategoryKey(parsed?.activeTab);
      if(typeof parsed?.customCategoryLabel==='string')state.customCategoryLabel=parsed.customCategoryLabel.trim().slice(0,60);
      updateCategoryOptions();
      if (parsed?.storyDetails && typeof parsed.storyDetails === 'object') state.storyDetails = normalizeStoryDetails(parsed.storyDetails);
      if (parsed?.agenda && typeof parsed.agenda === 'object') state.agenda = parsed.agenda;
    } catch (error) {
      window.alert('Invalid backup file format. Please select a BubbleTasks backup JSON file.');
    }

    event.target.value = '';
    renderAll();
  };

  const addTask = () => {
    const title = elements.taskTitleInput.value.trim();
    if (!title) return;
    const priorityRaw = Number(elements.taskPriorityInput.value);
    state.tasks.push({
      id: crypto.randomUUID(),
      title,
      hoverNote: elements.taskHoverNoteInput.value.trim().slice(0,2000),
      category: elements.taskCategoryInput.value,
      story: elements.taskCategoryInput.value === 'Writing' ? elements.taskStoryInput.value : '',
      status: 'Not Started',
      dueDate: elements.taskDueDateInput.value || null,
      priority: Number.isFinite(priorityRaw) && priorityRaw >= 1 && priorityRaw <= 5 ? priorityRaw : null,
      createdAt: nowISO(),
    });
    elements.taskTitleInput.value = '';
    elements.taskHoverNoteInput.value = '';
    elements.taskDueDateInput.value = '';
    elements.taskPriorityInput.value = '';
    renderAll();
  };

  const updateCategoryOptions=()=>{elements.taskCategoryInput.innerHTML=visibleCategories().map(c=>`<option value="${c.key}">${escapeHtml(categoryName(c))}</option>`).join('');};
  updateCategoryOptions();

  elements.taskStoryInput.innerHTML = '<option value="">Other</option>' + (personalMode()?stories:[]).map(([name]) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
  const updateStoryControl = () => {
    const writing = personalMode()&&elements.taskCategoryInput.value === 'Writing';
    elements.taskStoryInput.hidden = !writing;
    elements.taskStoryInput.disabled = !writing;
  };
  elements.taskCategoryInput.addEventListener('change', updateStoryControl);

  elements.addTaskButton.addEventListener('click', addTask);
  elements.layoutToggleButton.addEventListener('click', () => {
    const layoutOrder = ['columns', 'tabs', 'day'];
    const currentIndex = layoutOrder.indexOf(state.layout);
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % layoutOrder.length;
    state.layout = layoutOrder[nextIndex];
    if (state.layout === 'tabs') {
      elements.taskCategoryInput.value = state.activeTab;
    }
    renderAll();
  });
  elements.backupTasksButton.addEventListener('click', backupTasksToDevice);
  elements.loadBackupButton.addEventListener('click', () => elements.backupFileInput.click());
  elements.backupFileInput.addEventListener('change', loadTasksFromBackup);

  elements.boardContainer.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if(target.closest('[data-action="rename-custom-category"]')){
      const name=window.prompt('Name this category:',state.customCategoryLabel||'');if(name===null)return;const label=name.trim().slice(0,60);if(!label){window.alert('Enter a category name.');return;}if(categories.some(c=>c.key!=='Custom'&&c.key.toLowerCase()===label.toLowerCase())){window.alert('Choose a name different from the existing categories.');return;}state.customCategoryLabel=label;updateCategoryOptions();renderAll();return;
    }
    const storyControl = target.closest('[data-story-action]');
    if (storyControl) {
      if(!personalMode())return;
      const name = storyControl.dataset.storyName;
      if (!Object.hasOwn(state.storyDetails, name)) return;
      if (storyControl.dataset.storyAction === 'pin') {
        state.storyDetails[name].pinned = !state.storyDetails[name].pinned;
        renderAll();
        [...elements.boardContainer.querySelectorAll('[data-story-action="pin"]')]
          .find((button) => button.dataset.storyName === name)?.focus();
      } else {
        editingStory = name;
        statusOpener = storyControl;
        document.getElementById('storyStatusHeading').textContent = `${name} status`;
        const detail = state.storyDetails[name];
        statusForm.elements.statusLabel.value = detail.label;
        statusForm.elements.statusValue.value = detail.value;
        statusForm.elements.statusNote.value = detail.note;
        statusDialog.showModal();
      }
      return;
    }

    const tab = target.dataset.tab;
    if (tab) {
      state.activeTab = tab;
      elements.taskCategoryInput.value = tab;
      renderAll();
    }

    const loadMoreCategory = target.dataset.action === 'load-more' ? target.dataset.category : null;
    if (loadMoreCategory && categories.some((c) => c.key === loadMoreCategory)) {
      state.boardVisibleByCategory[loadMoreCategory] = (state.boardVisibleByCategory[loadMoreCategory] || 4) + 4;
      renderAll();
    }

    const collapseCategory = target.dataset.action === 'collapse-more' ? target.dataset.category : null;
    if (collapseCategory && categories.some((c) => c.key === collapseCategory)) {
      state.boardVisibleByCategory[collapseCategory] = 4;
      renderAll();
    }

    if (target.dataset.action === 'load-story') {
      const key = target.dataset.storyKey;
      storyVisibleCounts[key] = (storyVisibleCounts[key] || STORY_TASK_LIMIT) + STORY_TASK_LIMIT;
      renderAll();
    }
    const card = target.closest('.task-card');
    if (!card) return;
    const id = card.dataset.id;
    if (!id) return;
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;

    const action = target.dataset.action;
    if (action === 'status') {
      task.status = target.dataset.status;
    }
    if (action === 'edit') { editTask(task); return; }
    if (action === 'delete') {
      if (window.confirm('Delete this task?')) {
        state.tasks = state.tasks.filter((t) => t.id !== id);
      }
    }
    if (action === 'complete') {
      task.status = 'Complete';
      state.archived.unshift(task);
      state.tasks = state.tasks.filter((t) => t.id !== id);
      state.completions.push(nowISO());
    }

    renderAll();
  });

  elements.openArchiveButton.addEventListener('click', () => (elements.archiveModal.classList.remove('hidden'), elements.archiveModal.setAttribute('aria-hidden', 'false')));
  elements.closeArchiveButton.addEventListener('click', () => (elements.archiveModal.classList.add('hidden'), elements.archiveModal.setAttribute('aria-hidden', 'true')));
  elements.clearArchiveButton.addEventListener('click', () => {
    if (window.confirm('Delete all archived tasks?')) {
      state.archived = [];
      renderAll();
    }
  });

  elements.resetInsightsButton.addEventListener('click', () => {
    if (window.confirm('Reset all completion insights to zero?')) {
      state.completions = [];
      renderAll();
    }
  });
  elements.archiveList.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const restoreId = target.dataset.archiveAction === 'restore' ? target.dataset.id : null;
    if (!restoreId) return;
    const task = state.archived.find((t) => t.id === restoreId);
    if (!task) return;
    task.status = 'Not Started';
    state.tasks.push(task);
    state.archived = state.archived.filter((t) => t.id !== restoreId);
    renderAll();
  });

  elements.openBoredButton.addEventListener('click', () => (elements.boredModal.classList.remove('hidden'), elements.boredModal.setAttribute('aria-hidden', 'false')));
  elements.closeBoredButton.addEventListener('click', () => (elements.boredModal.classList.add('hidden'), elements.boredModal.setAttribute('aria-hidden', 'true')));
  elements.addBoredButton.addEventListener('click', () => {
    const title = elements.boredInput.value.trim();
    if (!title) return;
    state.bored.push({ id: crypto.randomUUID(), title });
    elements.boredInput.value = '';
    renderAll();
  });
  elements.boredList.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const id = target.dataset.boredRemove;
    const completedBoredId = target.dataset.boredDid;
    if (completedBoredId) {
      state.completions.push(nowISO());
      renderAll();
    }
    if (!id) return;
    state.bored = state.bored.filter((item) => item.id !== id);
    renderAll();
  });

  elements.agendaCard.addEventListener('click', (event) => {
    if(window.BubbleTasksPersonal&&!window.BubbleTasksPersonal.isEnabled())return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (target.id === 'agendaAddButton') {
      const agendaInput = elements.agendaCard.querySelector('#agendaAddInput');
      if (!(agendaInput instanceof HTMLInputElement)) {
        renderAll();
      }
      if (agendaInput instanceof HTMLInputElement) {
        const title = agendaInput.value.trim();
        if (title) {
          state.agenda.items.push({
            id: crypto.randomUUID(),
            title,
            completed: false,
            isDefault: false,
            isPermanent: elements.agendaCard.querySelector('#agendaRepeatInput')?.checked === true,
          });
          agendaInput.value = '';
          renderAll();
        }
      }
    }

    if (target.id === 'restoreYesterdayAgendaButton') {
      const existingTitles = new Set(state.agenda.items.map((item) => item.title.toLowerCase()));
      state.agenda.previousDayItems.forEach((item) => {
        if (!existingTitles.has(item.title.toLowerCase())) {
          state.agenda.items.push({
            id: crypto.randomUUID(),
            title: item.title,
            completed: false,
            isDefault: false,
          });
        }
      });
      renderAll();
    }

    const action = target.dataset.agendaAction;
    const itemId = target.dataset.id;
    if (!action || !itemId) return;
    const agendaItem = state.agenda.items.find((item) => item.id === itemId);
    if (!agendaItem) return;

    if (action === 'toggle') {
      agendaItem.completed = !agendaItem.completed;
    }
    if (action === 'repeat' && !agendaItem.isDefault) agendaItem.isPermanent = !agendaItem.isPermanent;
    if (action === 'remove' && !agendaItem.isDefault) {
      state.agenda.items = state.agenda.items.filter((item) => item.id !== itemId);
    }

    renderAll();
  });

  elements.agendaCard.addEventListener('keydown', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (event.key !== 'Enter') return;
    if (target.id !== 'agendaAddInput') return;
    const addButton = elements.agendaCard.querySelector('#agendaAddButton');
    if (addButton instanceof HTMLElement) {
      addButton.click();
    }
  });

  setInterval(() => {
    if (state.agenda.dateKey !== todayKey()) renderAll();
    else renderDateTime();
  }, 1000 * 30);
  setInterval(updateWeather, 1000 * 60 * 15);
  load();
  updateCategoryOptions();
  updateWeather();
  renderAll();
  console.log('✅ script validated');
});




