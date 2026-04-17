import { describe, it, expect, vi, beforeEach } from 'vitest';
import { t, updateTranslations, renderTasks } from '../app.js';

// Mock DOM elements
beforeEach(() => {
  document.body.innerHTML = `
    <div id="app-title"></div>
    <div id="empty-state"></div>
    <ul id="task-list"></ul>
    <button id="sign-out"></button>
  `;
});

describe('Multilingual Support', () => {
  it('should translate keys correctly for English', () => {
    vi.stubGlobal('currentLang', 'en');
    expect(t('app-title')).toBe('Todo Global');
    expect(t('sign-out')).toBe('Sign Out');
  });

  it('should fallback to key if translation is missing', () => {
    vi.stubGlobal('currentLang', 'en');
    expect(t('nonexistent-key')).toBe('nonexistent-key');
  });

  it('should update all UI text when language changes', () => {
    vi.stubGlobal('currentLang', 'es');
    vi.stubGlobal('translations', {
      es: { 'app-title': 'Tareas Globales', 'sign-out': 'Cerrar sesión' }
    });

    updateTranslations();

    expect(document.getElementById('app-title').textContent).toBe('Tareas Globales');
    expect(document.getElementById('sign-out').getAttribute('aria-label')).toBe('Cerrar sesión');
  });
});

describe('Task Rendering', () => {
  it('should render empty state when no tasks', () => {
    vi.stubGlobal('elements', {
      taskList: document.getElementById('task-list'),
      emptyState: document.getElementById('empty-state')
    });

    renderTasks([]);
    
    expect(document.getElementById('empty-state').textContent).toBe('No tasks yet. Add one above!');
    expect(document.getElementById('task-list').children.length).toBe(0);
  });

  it('should render task list correctly', () => {
    vi.stubGlobal('elements', {
      taskList: document.getElementById('task-list'),
      emptyState: document.getElementById('empty-state')
    });

    const tasks = [
      { id: '1', title: 'Test Task', is_completed: false }
    ];
    renderTasks(tasks);

    expect(document.getElementById('empty-state').textContent).toBe('');
    expect(document.getElementById('task-list').children.length).toBe(1);
    const taskText = document.querySelector('.task-text');
    expect(taskText.textContent).toBe('Test Task');
  });

  it('should mark completed tasks with correct class', () => {
    vi.stubGlobal('elements', {
      taskList: document.getElementById('task-list'),
      emptyState: document.getElementById('empty-state')
    });

    const tasks = [
      { id: '1', title: 'Done Task', is_completed: true }
    ];
    renderTasks(tasks);

    const taskItem = document.querySelector('.task-item');
    const taskText = document.querySelector('.task-text');
    expect(taskItem.classList.contains('completed')).toBe(true);
    expect(taskText.classList.contains('completed')).toBe(true);
  });
});

describe('Accessibility Features', () => {
  it('should set correct ARIA labels on sign out button after language change', () => {
    vi.stubGlobal('currentLang', 'fr');
    vi.stubGlobal('elements', {
      signOutButton: document.getElementById('sign-out')
    });

    updateTranslations();

    expect(document.getElementById('sign-out').getAttribute('aria-label')).toBe('Se déconnecter');
  });
});