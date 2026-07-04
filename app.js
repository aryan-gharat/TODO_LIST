// --- STATE MANAGEMENT ---
let state = {
  todos: [],
  filters: {
    status: 'all', // all, active, completed
    orbit: 'all',  // all, personal, work, fitness, ideas
    search: '',
    sortBy: 'createdAt-desc' // createdAt-desc, createdAt-asc, dueDate-asc, priority-desc
  },
  soundEnabled: true
};

// Load initial state from LocalStorage
function loadState() {
  const savedTodos = localStorage.getItem('nebula_todos');
  if (savedTodos) {
    try {
      state.todos = JSON.parse(savedTodos);
    } catch (e) {
      state.todos = [];
    }
  } else {
    // Demo data for fresh load
    state.todos = [
      {
        id: 'demo-1',
        title: 'Launch the Nebula task manager',
        completed: true,
        priority: 'high',
        orbit: 'work',
        dueDate: new Date().toISOString().split('T')[0],
        createdAt: Date.now() - 10000000,
        subtasks: []
      },
      {
        id: 'demo-2',
        title: 'Design high-fidelity cosmic assets',
        completed: false,
        priority: 'medium',
        orbit: 'ideas',
        dueDate: '',
        createdAt: Date.now() - 5000000,
        subtasks: [
          { id: 'sub-1', title: 'Choose neon gradient accents', completed: true },
          { id: 'sub-2', title: 'Write responsive grid styles', completed: false }
        ]
      },
      {
        id: 'demo-3',
        title: 'Do a morning orbit run (5km)',
        completed: false,
        priority: 'low',
        orbit: 'fitness',
        dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        createdAt: Date.now(),
        subtasks: []
      }
    ];
    saveState();
  }

  const savedSound = localStorage.getItem('nebula_sound_enabled');
  if (savedSound !== null) {
    state.soundEnabled = savedSound === 'true';
  }
}

function saveState() {
  localStorage.setItem('nebula_todos', JSON.stringify(state.todos));
}

// --- AUDIO CUES SYNTHESIS (Web Audio API) ---
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSynthesizedSound(type) {
  if (!state.soundEnabled) return;
  
  try {
    initAudio();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const now = audioCtx.currentTime;
    
    if (type === 'complete') {
      // Pleasant rising double tone (perfect for completion)
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc1.type = 'sine';
      osc2.type = 'triangle';
      
      // E5 -> B5
      osc1.frequency.setValueAtTime(659.25, now); // E5
      osc2.frequency.setValueAtTime(659.25, now);
      osc1.frequency.setValueAtTime(987.77, now + 0.12); // B5
      osc2.frequency.setValueAtTime(987.77, now + 0.12);
      
      gainNode.gain.setValueAtTime(0.12, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.42);
      osc2.stop(now + 0.42);
      
    } else if (type === 'create') {
      // Soft bubble pop chime (light & feedback)
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.08); // A5
      
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(now);
      osc.stop(now + 0.26);
      
    } else if (type === 'delete') {
      // Soft downward clean wave
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(329.63, now); // E4
      osc.frequency.exponentialRampToValueAtTime(196.00, now + 0.15); // G3
      
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(now);
      osc.stop(now + 0.21);
    }
  } catch (e) {
    console.warn('Audio synthesis failed to initialize:', e);
  }
}

// --- INTERACTIVE BACKGROUND CANVAS ---
function initCanvasParticles() {
  const canvas = document.getElementById('particles-canvas');
  const ctx = canvas.getContext('2d');
  
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;
  
  let particles = [];
  let mouse = { x: null, y: null, radius: 180 };
  
  // Set up resize observer
  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    createParticles();
  });
  
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  
  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
  });
  
  class Particle {
    constructor() {
      this.reset(true);
    }
    
    reset(init = false) {
      this.x = Math.random() * width;
      this.y = init ? Math.random() * height : height + 10;
      this.size = Math.random() * 2 + 0.5;
      this.speedX = Math.random() * 0.4 - 0.2;
      this.speedY = -(Math.random() * 0.5 + 0.1);
      this.alpha = Math.random() * 0.5 + 0.2;
      this.color = Math.random() > 0.85 ? '#00f0ff' : (Math.random() > 0.85 ? '#ff2e93' : '#908aa7');
      this.originalAlpha = this.alpha;
    }
    
    update() {
      this.y += this.speedY;
      this.x += this.speedX;
      
      // Mouse gravity/repulsion effect
      if (mouse.x !== null && mouse.y !== null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < mouse.radius) {
          const force = (mouse.radius - distance) / mouse.radius;
          // Pull slightly toward mouse
          this.x += dx * force * 0.02;
          this.y += dy * force * 0.02;
          this.alpha = Math.min(1, this.originalAlpha + force * 0.4);
        } else {
          this.alpha = this.originalAlpha;
        }
      } else {
        this.alpha = this.originalAlpha;
      }
      
      if (this.y < -10 || this.x < -10 || this.x > width + 10) {
        this.reset(false);
      }
    }
    
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.globalAlpha = this.alpha;
      ctx.fill();
    }
  }
  
  // Ambient Soft Nebula Blobs
  const nebulae = [
    { x: width * 0.2, y: height * 0.3, r: 350, color: 'rgba(142, 68, 173, 0.08)' },
    { x: width * 0.8, y: height * 0.7, r: 400, color: 'rgba(0, 240, 255, 0.06)' },
    { x: width * 0.5, y: height * 0.5, r: 500, color: 'rgba(255, 46, 147, 0.05)' }
  ];
  
  function createParticles() {
    particles = [];
    const count = Math.min(100, Math.floor((width * height) / 15000));
    for (let i = 0; i < count; i++) {
      particles.push(new Particle());
    }
  }
  
  function animate() {
    ctx.clearRect(0, 0, width, height);
    
    // Draw Space Gradient background
    const bgGrad = ctx.createRadialGradient(width/2, height/2, 10, width/2, height/2, Math.max(width, height));
    bgGrad.addColorStop(0, '#0d091e');
    bgGrad.addColorStop(1, '#05030a');
    ctx.fillStyle = bgGrad;
    ctx.globalAlpha = 1;
    ctx.fillRect(0, 0, width, height);
    
    // Draw Nebula gas
    nebulae.forEach(n => {
      // Dynamic soft drift
      n.x += Math.sin(Date.now() * 0.0005 + n.r) * 0.05;
      n.y += Math.cos(Date.now() * 0.0005 + n.r) * 0.05;
      
      const radGrad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      radGrad.addColorStop(0, n.color);
      radGrad.addColorStop(1, 'transparent');
      
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = radGrad;
      ctx.globalAlpha = 1;
      ctx.fill();
    });
    
    // Draw Stars
    particles.forEach(p => {
      p.update();
      p.draw();
    });
    
    requestAnimationFrame(animate);
  }
  
  createParticles();
  animate();
}

// --- TASK OPERATIONS & EVENT HANDLERS ---
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  initCanvasParticles();
  updateGreeting();
  updateStats();
  renderTodos();
  setupEventListeners();
  
  // Set default due date placeholder of tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('task-due-date').min = new Date().toISOString().split('T')[0];
});

// Update Greetings and Time
function updateGreeting() {
  const hr = new Date().getHours();
  const greetingEl = document.getElementById('greeting-text');
  let greetText = 'Good Orbit';
  
  if (hr >= 5 && hr < 12) {
    greetText = 'Good Morning';
  } else if (hr >= 12 && hr < 17) {
    greetText = 'Good Afternoon';
  } else if (hr >= 17 && hr < 22) {
    greetText = 'Good Evening';
  } else {
    greetText = 'Late Night Orbit';
  }
  
  greetingEl.textContent = greetText + ', Commander';
  
  // Format Cosmic Date
  const dateEl = document.getElementById('current-date-text');
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  dateEl.textContent = `Stardate: ${year}.${month}.${day}`;
}

// Setup Dashboard Stats
function updateStats() {
  const total = state.todos.length;
  const completed = state.todos.filter(t => t.completed).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  
  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-completed').textContent = completed;
  document.getElementById('progress-percent').textContent = `${percent}%`;
  
  // Progress Ring Circle Math
  const circle = document.getElementById('progress-ring-bar');
  const radius = circle.r.baseVal.value;
  const circumference = radius * 2 * Math.PI;
  
  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  const offset = circumference - (percent / 100) * circumference;
  circle.style.strokeDashoffset = offset;
}

// Setup all Event Listeners
function setupEventListeners() {
  // Sound Toggle Button
  const soundBtn = document.getElementById('sound-toggle');
  const soundOnIcon = soundBtn.querySelector('.icon-sound-on');
  const soundOffIcon = soundBtn.querySelector('.icon-sound-off');
  
  function updateSoundUI() {
    if (state.soundEnabled) {
      soundOnIcon.classList.remove('hide');
      soundOffIcon.classList.add('hide');
    } else {
      soundOnIcon.classList.add('hide');
      soundOffIcon.classList.remove('hide');
    }
  }
  
  updateSoundUI();
  
  soundBtn.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    localStorage.setItem('nebula_sound_enabled', state.soundEnabled);
    updateSoundUI();
    // Play test note to authorize AudioContext if turning on
    if (state.soundEnabled) {
      playSynthesizedSound('create');
    }
  });
  
  // Form submission (Add task)
  const form = document.getElementById('task-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleInput = document.getElementById('task-title-input');
    const priority = document.querySelector('input[name="priority"]:checked').value;
    const orbit = document.getElementById('task-orbit-select').value;
    const dueDate = document.getElementById('task-due-date').value;
    
    const newTodo = {
      id: 'task-' + Date.now() + Math.random().toString(36).substr(2, 5),
      title: titleInput.value.trim(),
      completed: false,
      priority: priority,
      orbit: orbit,
      dueDate: dueDate,
      createdAt: Date.now(),
      subtasks: []
    };
    
    state.todos.unshift(newTodo);
    saveState();
    updateStats();
    renderTodos();
    
    playSynthesizedSound('create');
    
    // Reset Form inputs
    titleInput.value = '';
    document.getElementById('task-due-date').value = '';
    // Restore default priority (medium)
    document.getElementById('prio-med').checked = true;
  });
  
  // Orbit Sidebar Filters
  const orbitBtns = document.querySelectorAll('.orbit-btn');
  orbitBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      orbitBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filters.orbit = btn.dataset.orbit;
      renderTodos();
    });
  });
  
  // Status Filters
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filters.status = btn.dataset.status;
      renderTodos();
    });
  });
  
  // Sorting selection
  const sortSelect = document.getElementById('sort-select');
  sortSelect.addEventListener('change', () => {
    state.filters.sortBy = sortSelect.value;
    renderTodos();
  });
  
  // Searching box
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear-btn');
  
  searchInput.addEventListener('input', () => {
    state.filters.search = searchInput.value.trim().toLowerCase();
    if (state.filters.search.length > 0) {
      searchClear.classList.remove('hide');
    } else {
      searchClear.classList.add('hide');
    }
    renderTodos();
  });
  
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.filters.search = '';
    searchClear.classList.add('hide');
    renderTodos();
  });
  
  // Clear completed (Purge Done)
  document.getElementById('clear-all-btn').addEventListener('click', () => {
    const originalCount = state.todos.length;
    state.todos = state.todos.filter(t => !t.completed);
    
    if (state.todos.length < originalCount) {
      saveState();
      updateStats();
      renderTodos();
      playSynthesizedSound('delete');
    }
  });

  // Drag and Drop reorder behavior
  const listEl = document.getElementById('tasks-list');
  
  listEl.addEventListener('dragover', (e) => {
    e.preventDefault();
    const draggingItem = document.querySelector('.task-item.dragging');
    if (!draggingItem) return;
    
    const siblings = [...listEl.querySelectorAll('.task-item:not(.dragging)')];
    
    const nextSibling = siblings.find(sibling => {
      const box = sibling.getBoundingClientRect();
      const offset = e.clientY - box.top - box.height / 2;
      return offset < 0;
    });
    
    if (nextSibling) {
      listEl.insertBefore(draggingItem, nextSibling);
    } else {
      listEl.appendChild(draggingItem);
    }
  });

  listEl.addEventListener('drop', (e) => {
    e.preventDefault();
    const draggingItem = document.querySelector('.task-item.dragging');
    if (!draggingItem) return;
    
    // Gather new order IDs
    const items = [...listEl.querySelectorAll('.task-item')];
    const newOrderIds = items.map(item => item.dataset.id);
    
    // Sort our state array matching the new visual order
    const orderedTodos = [];
    newOrderIds.forEach(id => {
      const todo = state.todos.find(t => t.id === id);
      if (todo) orderedTodos.push(todo);
    });
    
    // Add back any filtered-out todos that weren't in the list
    state.todos.forEach(todo => {
      if (!newOrderIds.includes(todo.id)) {
        orderedTodos.push(todo);
      }
    });
    
    state.todos = orderedTodos;
    saveState();
  });
}

// --- RENDER TODO CARDS ---
function renderTodos() {
  const listEl = document.getElementById('tasks-list');
  const emptyStateEl = document.getElementById('empty-state');
  
  // Filter Tasks
  let filteredTodos = state.todos.filter(todo => {
    // 1. Status Filter
    if (state.filters.status === 'active' && todo.completed) return false;
    if (state.filters.status === 'completed' && !todo.completed) return false;
    
    // 2. Orbit Space Filter
    if (state.filters.orbit !== 'all' && todo.orbit !== state.filters.orbit) return false;
    
    // 3. Search scan query
    if (state.filters.search) {
      const inTitle = todo.title.toLowerCase().includes(state.filters.search);
      const inSubtask = todo.subtasks.some(st => st.title.toLowerCase().includes(state.filters.search));
      if (!inTitle && !inSubtask) return false;
    }
    
    return true;
  });
  
  // Sort Tasks
  filteredTodos.sort((a, b) => {
    const [field, direction] = state.filters.sortBy.split('-');
    const isDesc = direction === 'desc';
    
    if (field === 'createdAt') {
      return isDesc ? b.createdAt - a.createdAt : a.createdAt - b.createdAt;
    }
    
    if (field === 'priority') {
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      const weightA = priorityWeight[a.priority];
      const weightB = priorityWeight[b.priority];
      return isDesc ? weightB - weightA : weightA - weightB;
    }
    
    if (field === 'dueDate') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    
    return 0;
  });
  
  // Empty State Toggle
  if (filteredTodos.length === 0) {
    emptyStateEl.classList.remove('hide');
    listEl.innerHTML = '';
    return;
  } else {
    emptyStateEl.classList.add('hide');
  }
  
  // Re-build DOM items securely and efficiently
  listEl.innerHTML = '';
  
  filteredTodos.forEach(todo => {
    const item = document.createElement('li');
    item.className = `task-item prio-${todo.priority} ${todo.completed ? 'completed' : ''}`;
    item.dataset.id = todo.id;
    item.draggable = true;
    
    // Check if task is overdue
    let isOverdue = false;
    if (todo.dueDate && !todo.completed) {
      const todayStr = new Date().toISOString().split('T')[0];
      if (todo.dueDate < todayStr) {
        isOverdue = true;
      }
    }
    
    // Format Date Display
    let dateStr = '';
    if (todo.dueDate) {
      const parts = todo.dueDate.split('-');
      dateStr = `${parts[1]}/${parts[2]}`; // MM/DD Format
    }
    
    // Card main content row
    const mainRow = document.createElement('div');
    mainRow.className = 'task-main-row';
    
    // Checkbox custom component
    const labelCheckbox = document.createElement('label');
    labelCheckbox.className = 'custom-checkbox';
    
    const inputCheckbox = document.createElement('input');
    inputCheckbox.type = 'checkbox';
    inputCheckbox.checked = todo.completed;
    inputCheckbox.addEventListener('change', () => {
      todo.completed = inputCheckbox.checked;
      
      if (todo.completed) {
        item.classList.add('completed');
        playSynthesizedSound('complete');
      } else {
        item.classList.remove('completed');
      }
      
      saveState();
      updateStats();
      
      // Delay minor re-render slightly for animations to resolve cleanly
      setTimeout(renderTodos, 450);
    });
    
    const checkmarkBox = document.createElement('div');
    checkmarkBox.className = 'checkmark-box';
    
    // SVG icon checkmark path
    checkmarkBox.innerHTML = `
      <svg class="checkmark-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
    `;
    
    labelCheckbox.appendChild(inputCheckbox);
    labelCheckbox.appendChild(checkmarkBox);
    mainRow.appendChild(labelCheckbox);
    
    // Editable title element
    const titleSpan = document.createElement('span');
    titleSpan.className = 'task-title';
    titleSpan.textContent = todo.title;
    titleSpan.contentEditable = 'false';
    
    // Title inline editing trigger
    titleSpan.addEventListener('dblclick', () => {
      titleSpan.contentEditable = 'true';
      titleSpan.focus();
      
      // Select all text on edit focus
      const range = document.createRange();
      range.selectNodeContents(titleSpan);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    });
    
    titleSpan.addEventListener('blur', () => {
      titleSpan.contentEditable = 'false';
      const cleanTitle = titleSpan.textContent.trim();
      if (cleanTitle) {
        todo.title = cleanTitle;
        saveState();
      } else {
        titleSpan.textContent = todo.title; // revert empty
      }
    });
    
    titleSpan.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        titleSpan.blur();
      }
    });
    
    mainRow.appendChild(titleSpan);
    
    // Action Panel
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'task-actions';
    
    // Add subtask button
    const btnSubtask = document.createElement('button');
    btnSubtask.className = 'action-btn btn-subtask';
    btnSubtask.title = 'Add checklist subtask';
    btnSubtask.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="9" y1="12" x2="15" y2="12"></line>
        <line x1="12" y1="9" x2="12" y2="15"></line>
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      </svg>
    `;
    btnSubtask.addEventListener('click', () => {
      todo.subtasks.push({
        id: 'sub-' + Date.now(),
        title: 'New checklist item',
        completed: false
      });
      saveState();
      renderTodos();
      
      // Direct focus to the newly created subtask
      setTimeout(() => {
        const lastSubEl = item.querySelector('.subtasks-container .subtask-item:last-child .subtask-title');
        if (lastSubEl) {
          lastSubEl.contentEditable = 'true';
          lastSubEl.focus();
          const range = document.createRange();
          range.selectNodeContents(lastSubEl);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }, 50);
    });
    
    // Delete action button
    const btnDelete = document.createElement('button');
    btnDelete.className = 'action-btn btn-delete';
    btnDelete.title = 'Vaporize task';
    btnDelete.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
    `;
    btnDelete.addEventListener('click', () => {
      item.classList.add('exit');
      playSynthesizedSound('delete');
      item.addEventListener('animationend', () => {
        state.todos = state.todos.filter(t => t.id !== todo.id);
        saveState();
        updateStats();
        renderTodos();
      });
    });
    
    actionsDiv.appendChild(btnSubtask);
    actionsDiv.appendChild(btnDelete);
    mainRow.appendChild(actionsDiv);
    item.appendChild(mainRow);
    
    // Badges details row
    if (todo.orbit || todo.dueDate) {
      const detailsRow = document.createElement('div');
      detailsRow.className = 'task-details-row';
      
      // Orbit/Space tag
      if (todo.orbit) {
        const orbitBadge = document.createElement('div');
        orbitBadge.className = 'detail-badge';
        orbitBadge.innerHTML = `
          <span class="category-indicator ${todo.orbit}"></span>
          <span>${todo.orbit.charAt(0).toUpperCase() + todo.orbit.slice(1)}</span>
        `;
        detailsRow.appendChild(orbitBadge);
      }
      
      // Due Date Tag
      if (todo.dueDate) {
        const dateBadge = document.createElement('div');
        dateBadge.className = `detail-badge ${isOverdue ? 'overdue' : ''}`;
        dateBadge.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          <span>${isOverdue ? 'Overdue: ' : ''}${dateStr}</span>
        `;
        detailsRow.appendChild(dateBadge);
      }
      
      item.appendChild(detailsRow);
    }
    
    // Checklist Subtasks list builder
    if (todo.subtasks && todo.subtasks.length > 0) {
      const subtasksCont = document.createElement('div');
      subtasksCont.className = 'subtasks-container';
      
      todo.subtasks.forEach(sub => {
        const subItem = document.createElement('div');
        subItem.className = `subtask-item ${sub.completed ? 'completed' : ''}`;
        
        // Small checkbox for subtask
        const subCheck = document.createElement('label');
        subCheck.className = 'custom-checkbox';
        subCheck.style.width = '16px';
        subCheck.style.height = '16px';
        
        const subInput = document.createElement('input');
        subInput.type = 'checkbox';
        subInput.checked = sub.completed;
        subInput.addEventListener('change', () => {
          sub.completed = subInput.checked;
          if (sub.completed) {
            subItem.classList.add('completed');
            playSynthesizedSound('create');
          } else {
            subItem.classList.remove('completed');
          }
          saveState();
        });
        
        const subCheckmark = document.createElement('div');
        subCheckmark.className = 'checkmark-box';
        subCheckmark.style.width = '16px';
        subCheckmark.style.height = '16px';
        subCheckmark.style.borderRadius = '4px';
        subCheckmark.innerHTML = `
          <svg class="checkmark-svg" style="width:10px; height:10px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        `;
        
        subCheck.appendChild(subInput);
        subCheck.appendChild(subCheckmark);
        subItem.appendChild(subCheck);
        
        // Subtask Title text
        const subTitle = document.createElement('span');
        subTitle.className = 'subtask-title';
        subTitle.textContent = sub.title;
        
        subTitle.addEventListener('dblclick', () => {
          subTitle.contentEditable = 'true';
          subTitle.focus();
        });
        
        subTitle.addEventListener('blur', () => {
          subTitle.contentEditable = 'false';
          const cleanText = subTitle.textContent.trim();
          if (cleanText) {
            sub.title = cleanText;
            saveState();
          } else {
            subTitle.textContent = sub.title;
          }
        });
        
        subTitle.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            subTitle.blur();
          }
        });
        
        subItem.appendChild(subTitle);
        
        // Subtask delete button
        const subDelete = document.createElement('button');
        subDelete.className = 'delete-subtask-btn';
        subDelete.innerHTML = '&times;';
        subDelete.title = 'Delete item';
        subDelete.addEventListener('click', () => {
          todo.subtasks = todo.subtasks.filter(s => s.id !== sub.id);
          saveState();
          renderTodos();
        });
        
        subItem.appendChild(subDelete);
        subtasksCont.appendChild(subItem);
      });
      
      item.appendChild(subtasksCont);
    }
    
    // Drag-and-drop mechanics handlers
    item.addEventListener('dragstart', () => {
      item.classList.add('dragging');
    });
    
    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
    });
    
    listEl.appendChild(item);
  });
}
