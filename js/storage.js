// Storage Engine for To-Do Task Manager

const STORAGE_KEYS = {
  TASKS: 'mtdm_tasks',
  CATEGORIES: 'mtdm_categories',
  SETTINGS: 'mtdm_settings'
};

const DEFAULT_CATEGORIES = ['Work', 'Personal', 'Shopping', 'Health', 'Finance'];

const DEFAULT_SETTINGS = {
  theme: 'system', // 'light', 'dark', or 'system'
  enableNotifications: true,
  alertWindow: 60, // minutes before due date to trigger notification
  soundEnabled: true
};

// Generates dynamic mock data relative to current time so the app starts fully loaded
function getMockTasks() {
  const today = new Date();
  const format = (d) => d.toISOString().split('T')[0];

  const tToday = new Date(today);
  const tTomorrow = new Date(today);
  tTomorrow.setDate(today.getDate() + 1);
  const tYesterday = new Date(today);
  tYesterday.setDate(today.getDate() - 1);
  const tNextWeek = new Date(today);
  tNextWeek.setDate(today.getDate() + 5);

  return [
    {
      id: 'mock-1',
      title: 'Design CSE Portfolio Web App',
      description: 'Create architectural blueprints and choose colors for the B.Tech CSE frontend web application project.',
      priority: 'high',
      dueDate: format(tToday),
      category: 'Work',
      status: 'inprogress',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: null
    },
    {
      id: 'mock-2',
      title: 'Submit Database Lab Report',
      description: 'Compile SQL statements, transaction query outputs, and normalization explanations for lab assessment.',
      priority: 'high',
      dueDate: format(tTomorrow),
      category: 'Work',
      status: 'todo',
      createdAt: new Date().toISOString(),
      completedAt: null
    },
    {
      id: 'mock-3',
      title: 'Buy Groceries & Organic Snacks',
      description: 'Apples, milk, whole wheat bread, almonds, and green tea.',
      priority: 'low',
      dueDate: format(tToday),
      category: 'Shopping',
      status: 'completed',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: new Date(tToday).toISOString()
    },
    {
      id: 'mock-4',
      title: 'Annual Dental Checkup',
      description: 'Visit Dr. Sharma for a routine cleaning and dental health inspection.',
      priority: 'medium',
      dueDate: format(tNextWeek),
      category: 'Health',
      status: 'todo',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: null
    },
    {
      id: 'mock-5',
      title: 'Plan Monthly Finance Budget',
      description: 'Review expenses from last month and allocate budgets for utilities, food, and entertainment.',
      priority: 'medium',
      dueDate: format(tYesterday),
      category: 'Finance',
      status: 'completed',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: new Date(tYesterday).toISOString()
    }
  ];
}

const StorageEngine = {
  // --- TASKS API ---
  getTasks() {
    const tasksJson = localStorage.getItem(STORAGE_KEYS.TASKS);
    if (!tasksJson) {
      const mockTasks = getMockTasks();
      this.saveTasks(mockTasks);
      return mockTasks;
    }
    try {
      return JSON.parse(tasksJson);
    } catch (e) {
      console.error('Error parsing tasks storage, resetting...', e);
      return [];
    }
  },

  saveTasks(tasks) {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
    // Dispatch custom event to notify all components of data updates
    window.dispatchEvent(new CustomEvent('tasksUpdated', { detail: tasks }));
  },

  addTask(task) {
    const tasks = this.getTasks();
    const newTask = {
      id: 'task-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      completedAt: null,
      ...task
    };
    tasks.push(newTask);
    this.saveTasks(tasks);
    return newTask;
  },

  updateTask(id, updatedFields) {
    const tasks = this.getTasks();
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      const existingTask = tasks[index];
      const wasCompleted = existingTask.status === 'completed';
      const isCompleted = updatedFields.status === 'completed';

      let completedAt = existingTask.completedAt;
      if (isCompleted && !wasCompleted) {
        completedAt = new Date().toISOString();
      } else if (!isCompleted && wasCompleted) {
        completedAt = null;
      }

      tasks[index] = {
        ...existingTask,
        ...updatedFields,
        completedAt
      };
      this.saveTasks(tasks);
      return tasks[index];
    }
    return null;
  },

  deleteTask(id) {
    let tasks = this.getTasks();
    tasks = tasks.filter(t => t.id !== id);
    this.saveTasks(tasks);
  },

  // --- CATEGORIES API ---
  getCategories() {
    const categoriesJson = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!categoriesJson) {
      this.saveCategories(DEFAULT_CATEGORIES);
      return DEFAULT_CATEGORIES;
    }
    try {
      return JSON.parse(categoriesJson);
    } catch (e) {
      return DEFAULT_CATEGORIES;
    }
  },

  saveCategories(categories) {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    window.dispatchEvent(new CustomEvent('categoriesUpdated', { detail: categories }));
  },

  addCategory(category) {
    const trimmed = category.trim();
    if (!trimmed) return false;
    const categories = this.getCategories();
    if (categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
      return false; // already exists
    }
    categories.push(trimmed);
    this.saveCategories(categories);
    return true;
  },

  deleteCategory(categoryName) {
    let categories = this.getCategories();
    categories = categories.filter(c => c !== categoryName);
    this.saveCategories(categories);

    // Re-assign tasks with this deleted category to "General" or "Work"
    const tasks = this.getTasks();
    let updated = false;
    tasks.forEach(t => {
      if (t.category === categoryName) {
        t.category = 'Personal'; // Fallback
        updated = true;
      }
    });
    if (updated) {
      this.saveTasks(tasks);
    }
  },

  // --- SETTINGS API ---
  getSettings() {
    const settingsJson = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!settingsJson) {
      this.saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(settingsJson) };
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('settingsUpdated', { detail: settings }));
  },

  // --- SYSTEM RESET ---
  resetAllData() {
    localStorage.removeItem(STORAGE_KEYS.TASKS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    // Reload components
    this.getTasks();
    this.getCategories();
    this.getSettings();
  }
};
