// Storage Engine for To-Do Task Manager - With Demo Authentication

const STORAGE_KEYS = {
  TASKS: 'mtdm_tasks',
  CATEGORIES: 'mtdm_categories',
  SETTINGS: 'mtdm_settings',
  USERS: 'mtdm_users',
  SESSION: 'mtdm_session'
};

const DEFAULT_CATEGORIES = ['Work', 'Personal', 'Shopping', 'Health', 'Finance'];

const DEFAULT_SETTINGS = {
  theme: 'system', // 'light', 'dark', or 'system'
  enableNotifications: true,
  alertWindow: 60, // minutes before due date to trigger notification
  soundEnabled: true
};

// Generates dynamic mock data relative to current time for a specific user
function getMockTasks(ownerEmail) {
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
      id: 'mock-1-' + Math.random().toString(36).substr(2, 5),
      title: 'Design CSE Portfolio Web App',
      description: 'Create architectural blueprints and choose colors for the B.Tech CSE frontend web application project.',
      priority: 'high',
      dueDate: format(tToday),
      dueTime: '18:00',
      category: 'Work',
      status: 'inprogress',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: null,
      ownerEmail: ownerEmail
    },
    {
      id: 'mock-2-' + Math.random().toString(36).substr(2, 5),
      title: 'Submit Database Lab Report',
      description: 'Compile SQL statements, transaction query outputs, and normalization explanations for lab assessment.',
      priority: 'high',
      dueDate: format(tTomorrow),
      dueTime: '10:00',
      category: 'Work',
      status: 'todo',
      createdAt: new Date().toISOString(),
      completedAt: null,
      ownerEmail: ownerEmail
    },
    {
      id: 'mock-3-' + Math.random().toString(36).substr(2, 5),
      title: 'Buy Groceries & Organic Snacks',
      description: 'Apples, milk, whole wheat bread, almonds, and green tea.',
      priority: 'low',
      dueDate: format(tToday),
      dueTime: '13:00',
      category: 'Shopping',
      status: 'completed',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: new Date(tToday).toISOString(),
      ownerEmail: ownerEmail
    },
    {
      id: 'mock-4-' + Math.random().toString(36).substr(2, 5),
      title: 'Annual Dental Checkup',
      description: 'Visit Dr. Sharma for a routine cleaning and dental health inspection.',
      priority: 'medium',
      dueDate: format(tNextWeek),
      dueTime: '15:30',
      category: 'Health',
      status: 'todo',
      createdAt: new Date(tYesterday).toISOString(),
      completedAt: null,
      ownerEmail: ownerEmail
    }
  ];
}

const StorageEngine = {
  // --- AUTHENTICATION API ---
  getUsers() {
    const usersJson = localStorage.getItem(STORAGE_KEYS.USERS);
    try {
      return usersJson ? JSON.parse(usersJson) : [];
    } catch (e) {
      return [];
    }
  },

  registerUser(name, email, password) {
    const normEmail = email.toLowerCase().trim();
    const users = this.getUsers();
    
    // Check duplicate email
    if (users.some(u => u.email.toLowerCase() === normEmail)) {
      return { success: false, message: 'An account with this email already exists!' };
    }

    const newUser = {
      name: name.trim(),
      email: normEmail,
      password: password // In a real app we'd hash this, but for a local demo it's standard text
    };
    
    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    return { success: true };
  },

  loginUser(email, password) {
    const normEmail = email.toLowerCase().trim();
    const users = this.getUsers();
    
    const user = users.find(u => u.email.toLowerCase() === normEmail && u.password === password);
    if (!user) {
      return { success: false, message: 'Invalid email or password.' };
    }

    const session = {
      name: user.name,
      email: user.email
    };
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    return { success: true, user: session };
  },

  getCurrentUser() {
    const sessionJson = localStorage.getItem(STORAGE_KEYS.SESSION);
    try {
      return sessionJson ? JSON.parse(sessionJson) : null;
    } catch (e) {
      return null;
    }
  },

  logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  // --- RAW TASKS READ/WRITE ---
  getAllRawTasks() {
    const tasksJson = localStorage.getItem(STORAGE_KEYS.TASKS);
    try {
      return tasksJson ? JSON.parse(tasksJson) : [];
    } catch (e) {
      return [];
    }
  },

  saveRawTasks(allTasks) {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(allTasks));
  },

  // --- USER SCOPED TASKS API ---
  getTasks() {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return [];

    const allTasks = this.getAllRawTasks();
    const userTasks = allTasks.filter(t => t.ownerEmail === currentUser.email);

    // If the user has no tasks (e.g. newly registered), create dynamic mock tasks
    if (userTasks.length === 0 && allTasks.filter(t => t.ownerEmail === currentUser.email).length === 0) {
      const mockTasks = getMockTasks(currentUser.email);
      const updatedAllTasks = [...allTasks, ...mockTasks];
      this.saveRawTasks(updatedAllTasks);
      return mockTasks;
    }

    return userTasks;
  },

  saveTasks(userTasks) {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return;

    // Filter out existing tasks for this user from global array
    let allTasks = this.getAllRawTasks();
    allTasks = allTasks.filter(t => t.ownerEmail !== currentUser.email);

    // Merge in updated user tasks
    const updatedAllTasks = [...allTasks, ...userTasks];
    this.saveRawTasks(updatedAllTasks);

    // Dispatch update notification
    window.dispatchEvent(new CustomEvent('tasksUpdated', { detail: userTasks }));
  },

  addTask(task) {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return null;

    const userTasks = this.getTasks();
    const newTask = {
      id: 'task-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      completedAt: null,
      ownerEmail: currentUser.email,
      ...task
    };
    
    userTasks.push(newTask);
    this.saveTasks(userTasks);
    return newTask;
  },

  updateTask(id, updatedFields) {
    const userTasks = this.getTasks();
    const index = userTasks.findIndex(t => t.id === id);
    if (index !== -1) {
      const existingTask = userTasks[index];
      const wasCompleted = existingTask.status === 'completed';
      const isCompleted = updatedFields.status === 'completed';

      let completedAt = existingTask.completedAt;
      if (isCompleted && !wasCompleted) {
        completedAt = new Date().toISOString();
      } else if (!isCompleted && wasCompleted) {
        completedAt = null;
      }

      userTasks[index] = {
        ...existingTask,
        ...updatedFields,
        completedAt
      };
      this.saveTasks(userTasks);
      return userTasks[index];
    }
    return null;
  },

  deleteTask(id) {
    let userTasks = this.getTasks();
    userTasks = userTasks.filter(t => t.id !== id);
    this.saveTasks(userTasks);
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

    // Re-assign tasks with this deleted category to fallback
    const currentUser = this.getCurrentUser();
    if (currentUser) {
      const userTasks = this.getTasks();
      let updated = false;
      userTasks.forEach(t => {
        if (t.category === categoryName) {
          t.category = 'Personal';
          updated = true;
        }
      });
      if (updated) {
        this.saveTasks(userTasks);
      }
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
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    // Reload defaults
    this.getTasks();
    this.getCategories();
    this.getSettings();
  }
};
