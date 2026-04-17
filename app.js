import { setupRealtime, teardownRealtime } from './realtime.js';
import { createChart } from 'https://cdn.jsdelivr.net/npm/chart.js@3.9.1/dist/chart.esm.js';

// Language translations
const translations = {
  en: {
    'app-title': 'Todo Global',
    'auth-heading': 'Sign In',
    'email': 'Email',
    'password': 'Password',
    'sign-up': 'Sign Up',
    'sign-in': 'Sign In',
    'task-label': 'Add a new task',
    'add-task': 'Add',
    'tasks-heading': 'Your Tasks',
    'empty-state': 'No tasks yet. Add one above!',
    'analytics-heading': 'Analytics',
    'total-tasks-label': 'Total Tasks',
    'completed-tasks-label': 'Completed',
    'completion-rate-label': 'Completion Rate',
    'sign-out': 'Sign Out'
  },
  es: {
    'app-title': 'Tareas Globales',
    'auth-heading': 'Iniciar Sesión',
    'email': 'Correo electrónico',
    'password': 'Contraseña',
    'sign-up': 'Registrarse',
    'sign-in': 'Iniciar sesión',
    'task-label': 'Añadir una nueva tarea',
    'add-task': 'Añadir',
    'tasks-heading': 'Tus Tareas',
    'empty-state': 'No hay tareas aún. ¡Añade una arriba!',
    'analytics-heading': 'Analíticas',
    'total-tasks-label': 'Tareas Totales',
    'completed-tasks-label': 'Completadas',
    'completion-rate-label': 'Tasa de Completación',
    'sign-out': 'Cerrar sesión'
  },
  fr: {
    'app-title': 'Tâches Globales',
    'auth-heading': 'Se Connecter',
    'email': 'Email',
    'password': 'Mot de passe',
    'sign-up': 'S\'inscrire',
    'sign-in': 'Se connecter',
    'task-label': 'Ajouter une nouvelle tâche',
    'add-task': 'Ajouter',
    'tasks-heading': 'Vos Tâches',
    'empty-state': 'Aucune tâche pour le moment. En ajouter une ci-dessus !',
    'analytics-heading': 'Analytiques',
    'total-tasks-label': 'Tâches Totales',
    'completed-tasks-label': 'Terminées',
    'completion-rate-label': 'Taux de complétion',
    'sign-out': 'Se déconnecter'
  },
  de: {
    'app-title': 'Aufgaben Global',
    'auth-heading': 'Anmelden',
    'email': 'E-Mail',
    'password': 'Passwort',
    'sign-up': 'Registrieren',
    'sign-in': 'Anmelden',
    'task-label': 'Neue Aufgabe hinzufügen',
    'add-task': 'Hinzufügen',
    'tasks-heading': 'Ihre Aufgaben',
    'empty-state': 'Keine Aufgaben vorhanden. Fügen Sie oben eine hinzu!',
    'analytics-heading': 'Statistiken',
    'total-tasks-label': 'Gesamtaufgaben',
    'completed-tasks-label': 'Abgeschlossen',
    'completion-rate-label': 'Abschlussrate',
    'sign-out': 'Abmelden'
  }
};

// Initialize Supabase client
let supabase;
let currentUser = null;
let currentLang = 'en';
let chart = null;

// DOM elements
const elements = {
  loading: document.getElementById('loading'),
  app: document.getElementById('app'),
  authSection: document.getElementById('auth-section'),
  todoSection: document.getElementById('todo-section'),
  analyticsSection: document.getElementById('analytics-section'),
  analyticsContent: document.getElementById('analytics-content'),
  toggleAnalytics: document.getElementById('toggle-analytics'),
  taskForm: document.getElementById('task-form'),
  taskInput: document.getElementById('task-input'),
  taskList: document.getElementById('task-list'),
  emptyState: document.getElementById('empty-state'),
  authForm: document.getElementById('auth-form'),
  emailInput: document.getElementById('email'),
  passwordInput: document.getElementById('password'),
  signUpButton: document.getElementById('sign-up'),
  signInButton: document.getElementById('sign-in'),
  authError: document.getElementById('auth-error'),
  signOutButton: document.getElementById('sign-out'),
  languageSelect: document.getElementById('language-select'),
  themeToggle: document.getElementById('theme-toggle'),
  totalTasks: document.getElementById('total-tasks'),
  completedTasks: document.getElementById('completed-tasks'),
  completionRate: document.getElementById('completion-rate')
};

// Translate text
function t(key) {
  return translations[currentLang][key] || key;
}

// Update all text in the UI
function updateTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      el.placeholder = t(key);
    } else {
      el.textContent = t(key);
    }
  });

  // Special cases for labels that are not data-i18n
  const labels = {
    'app-title': document.getElementById('app-title'),
    'task-label': document.getElementById('task-label'),
    'empty-state': elements.emptyState,
    'analytics-heading': document.getElementById('analytics-heading'),
    'total-tasks-label': document.getElementById('total-tasks-label'),
    'completed-tasks-label': document.getElementById('completed-tasks-label'),
    'completion-rate-label': document.getElementById('completion-rate-label')
  };

  Object.entries(labels).forEach(([key, el]) => {
    if (el) el.textContent = t(key);
  });

  // Update ARIA labels
  elements.signOutButton.setAttribute('aria-label', t('sign-out'));
}

// Initialize Supabase
async function initSupabase() {
  if (!window.__SUPABASE_URL__ || !window.__SUPABASE_ANON_KEY__) {
    showError('Supabase credentials not injected');
    return false;
  }

  supabase = supabase.createClient(window.__SUPABASE_URL__, window.__SUPABASE_ANON_KEY__);

  try {
    const { data: { session } } = await supabase.auth.getSession();
    currentUser = session?.user ?? null;
  } catch (error) {
    // SecurityError from sandbox - treat as no session
    currentUser = null;
  }

  // Listen for auth changes
  supabase.auth.onAuthStateChange(async (event, session) => {
    currentUser = session?.user ?? null;
    await render();
  });

  return true;
}

// Show error message
function showError(message) {
  const errorEl = document.createElement('div');
  errorEl.className = 'error';
  errorEl.textContent = message;
  errorEl.setAttribute('role', 'alert');
  errorEl.setAttribute('aria-live', 'polite');
  document.body.prepend(errorEl);
  setTimeout(() => errorEl.remove(), 5000);
}

// Format date to week start (Monday)
function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust to Monday
  const weekStart = new Date(d.setDate(diff));
  return weekStart.toISOString().split('T')[0];
}

// Update analytics in the database
async function updateAnalytics() {
  if (!currentUser) return;

  const weekStart = getWeekStart(new Date());
  const today = new Date().toISOString().split('T')[0];

  // Get today's date object for unique days active
  const { data: tasks, error: tasksError } = await supabase
    .from('app_4040_tasks')
    .select('created_at, is_completed')
    .eq('user_id', currentUser.id)
    .gte('created_at', new Date().toISOString().split('T')[0]); // today's tasks

  if (tasksError) {
    console.error('Error fetching today\'s tasks:', tasksError);
    return;
  }

  const { data: analytics, error: selectError } = await supabase
    .from('app_4040_analytics')
    .select('*')
    .eq('user_id', currentUser.id)
    .eq('week_start', weekStart)
    .single();

  if (selectError && selectError.code !== 'PGRST116') {
    console.error('Error selecting analytics:', selectError);
    return;
  }

  const updates = {
    user_id: currentUser.id,
    week_start: weekStart,
    total_tasks_created: (analytics?.total_tasks_created || 0) + (tasks?.length || 0),
    total_tasks_completed: (analytics?.total_tasks_completed || 0) + tasks.filter(t => t.is_completed).length,
    unique_days_active: analytics?.unique_days_active || 0
  };

  // Only add today if not already counted
  if (!analytics?.created_at || !analytics.unique_days_active_dates?.includes(today)) {
    updates.unique_days_active = (analytics?.unique_days_active || 0) + 1;
    updates.unique_days_active_dates = [...(analytics?.unique_days_active_dates || []), today];
  }

  const { error: upsertError } = await supabase
    .from('app_4040_analytics')
    .upsert(updates, { onConflict: 'user_id,week_start' });

  if (upsertError) {
    console.error('Error upserting analytics:', upsertError);
  }
}

// Fetch and display analytics
async function displayAnalytics() {
  if (!currentUser) return;

  const { data: tasks, error: tasksError } = await supabase
    .from('app_4040_tasks')
    .select('*')
    .eq('user_id', currentUser.id);

  if (tasksError) {
    elements.totalTasks.textContent = '—';
    elements.completedTasks.textContent = '—';
    elements.completionRate.textContent = '—';
    return;
  }

  const total = tasks.length;
  const completed = tasks.filter(t => t.is_completed).length;
  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

  elements.totalTasks.textContent = total;
  elements.completedTasks.textContent = completed;
  elements.completionRate.textContent = `${rate}%`;

  // Fetch weekly trend data
  const { data: weeklyData, error: weeklyError } = await supabase
    .from('app_4040_analytics')
    .select('week_start, total_tasks_completed')
    .eq('user_id', currentUser.id)
    .order('week_start', { ascending: true })
    .limit(6);

  if (weeklyError || !weeklyData || weeklyData.length === 0) {
    return;
  }

  const labels = weeklyData.map(d => {
    const date = new Date(d.week_start);
    return date.toLocaleDateString(currentLang, { month: 'short', day: 'numeric' });
  });

  const data = weeklyData.map(d => d.total_tasks_completed);

  // Destroy existing chart
  if (chart) {
    chart.destroy();
  }

  // Create new chart
  const ctx = document.getElementById('trend-chart').getContext('2d');
  chart = new createChart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: t('completed-tasks-label'),
        data,
        borderColor: '#3a6ea5',
        backgroundColor: 'rgba(58, 110, 165, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 }
        }
      }
    }
  });
}

// Fetch user language preference
async function loadUserLanguage() {
  if (!currentUser) return;

  try {
    const { data, error } = await supabase
      .from('app_4040_profiles')
      .select('language_preference')
      .eq('user_id', currentUser.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error loading language preference:', error);
      return;
    }

    if (data) {
      currentLang = data.language_preference;
      elements.languageSelect.value = currentLang;
    }
  } catch (err) {
    console.error('Exception loading language:', err);
  }
}

// Save user language preference
async function saveUserLanguage(lang) {
  if (!currentUser) return;

  const { error } = await supabase
    .from('app_4040_profiles')
    .upsert({
      user_id: currentUser.id,
      language_preference: lang
    }, { onConflict: 'user_id' });

  if (error) {
    console.error('Error saving language preference:', error);
  }
}

// Fetch tasks
async function fetchTasks() {
  if (!currentUser) return [];

  const { data, error } = await supabase
    .from('app_4040_tasks')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) {
    showError('Failed to load tasks');
    return [];
  }

  return data;
}

// Add task
async function addTask(title) {
  if (!currentUser || !title.trim()) return;

  const { data, error } = await supabase
    .from('app_4040_tasks')
    .insert({
      user_id: currentUser.id,
      title: title.trim()
    })
    .select()
    .single();

  if (error) {
    showError('Failed to add task');
    return;
  }

  await updateAnalytics();
  return data;
}

// Update task
async function updateTask(id, updates) {
  if (!currentUser) return;

  const { error } = await supabase
    .from('app_4040_tasks')
    .update(updates)
    .eq('id', id)
    .eq('user_id', currentUser.id);

  if (error) {
    showError('Failed to update task');
    return;
  }

  await updateAnalytics();
}

// Delete task
async function deleteTask(id) {
  if (!currentUser) return;

  const { error } = await supabase
    .from('app_4040_tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', currentUser.id);

  if (error) {
    showError('Failed to delete task');
    return;
  }

  await updateAnalytics();
}

// Render tasks list
function renderTasks(tasks) {
  elements.taskList.innerHTML = '';
  elements.emptyState.textContent = tasks.length === 0 ? t('empty-state') : '';

  tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = `task-item ${task.is_completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    li.innerHTML = `
      <input type="checkbox" class="task-checkbox" ${task.is_completed ? 'checked' : ''} aria-label="Mark task as ${task.is_completed ? 'incomplete' : 'complete'}">
      <span class="task-text ${task.is_completed ? 'completed' : ''}" ${task.is_completed ? 'aria-label="Completed: ' + task.title + '"' : ''}>${task.title}</span>
      <div class="task-actions">
        <button class="edit-btn" aria-label="Edit task">${t('edit')}</button>
        <button class="delete-btn" aria-label="Delete task">✕</button>
      </div>
    `;

    const checkbox = li.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => {
      updateTask(task.id, { is_completed: checkbox.checked });
    });

    const deleteBtn = li.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => {
      li.remove();
      deleteTask(task.id);
    });

    elements.taskList.appendChild(li);
  });
}

// Setup event listeners
function setupEventListeners() {
  // Auth form
  elements.authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    elements.authError.textContent = '';
    const email = elements.emailInput.value;
    const password = elements.passwordInput.value;

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (error) {
      elements.authError.textContent = error.message;
    }
  });

  elements.signUpButton.addEventListener('click', async () => {
    elements.authError.textContent = '';
    const email = elements.emailInput.value;
    const password = elements.passwordInput.value;

    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      elements.authError.textContent = 'Check your email for the confirmation link.';
    } catch (error) {
      elements.authError.textContent = error.message;
    }
  });

  elements.signOutButton.addEventListener('click', async () => {
    await supabase.auth.signOut();
    teardownRealtime();
    chart?.destroy();
    chart = null;
  });

  // Task form
  elements.taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = elements.taskInput.value;
    if (!title.trim()) return;

    const task = await addTask(title);
    if (task) {
      elements.taskInput.value = '';
      const tasks = await fetchTasks();
      renderTasks(tasks);
    }
  });

  // Language selector
  elements.languageSelect.addEventListener('change', async (e) => {
    currentLang = e.target.value;
    await saveUserLanguage(currentLang);
    updateTranslations();
    if (currentUser) {
      await displayAnalytics();
    }
  });

  // Theme toggle
  elements.themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('high-contrast');
    elements.themeToggle.textContent = document.body.classList.contains('high-contrast') ? 'A-' : 'A+';
    elements.themeToggle.setAttribute('aria-label', 
      document.body.classList.contains('high-contrast') ? 'Disable high contrast mode' : 'Enable high contrast mode'
    );
  });

  // Analytics toggle
  elements.toggleAnalytics.addEventListener('click', () => {
    const isExpanded = elements.toggleAnalytics.getAttribute('aria-expanded') === 'true';
    elements.toggleAnalytics.setAttribute('aria-expanded', String(!isExpanded));
    elements.analyticsContent.classList.toggle('hidden');
  });

  // Realtime setup
  if (currentUser) {
    setupRealtime(supabase, async (payload) => {
      const tasks = await fetchTasks();
      renderTasks(tasks);
      await displayAnalytics();
    });
  }
}

// Main render function
async function render() {
  try {
    if (!currentUser) {
      elements.authSection.classList.remove('hidden');
      elements.todoSection.classList.add('hidden');
      elements.analyticsSection.classList.add('hidden');
      elements.signOutButton.classList.add('hidden');
      elements.themeToggle.classList.add('hidden');
      elements.languageSelect.classList.add('hidden');
      return;
    }

    elements.authSection.classList.add('hidden');
    elements.todoSection.classList.remove('hidden');
    elements.analyticsSection.classList.remove('hidden');
    elements.signOutButton.classList.remove('hidden');
    elements.themeToggle.classList.remove('hidden');
    elements.languageSelect.classList.remove('hidden');

    await loadUserLanguage();
    updateTranslations();

    const tasks = await fetchTasks();
    renderTasks(tasks);
    await displayAnalytics();

    setupRealtime(supabase, async (payload) => {
      const tasks = await fetchTasks();
      renderTasks(tasks);
      await displayAnalytics();
    });
  } catch (error) {