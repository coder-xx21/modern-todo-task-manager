// Main Application Coordinator & Router - With Demo Authentication

const AppController = {
  activePage: 'dashboard',
  currentUser: null,

  init() {
    this.applyInitialTheme();
    this.initAuthEvents();
    
    // Check if session exists on load
    if (this.checkSession()) {
      this.initNavigation();
      this.initGlobalEvents();
      this.initModals();
      
      // Initialize child controllers
      DashboardController.init();
      TaskManagerController.init();
      KanbanController.init();
      CalendarController.init();
      AnalyticsController.init();
      SettingsController.init();
      
      // Start notifications engine
      NotificationEngine.init();

      // Trigger initial page render to format 'Welcome, [User Name]' header
      this.switchPage('dashboard');
    }
    
    // Set up responsive layout sizing check
    window.addEventListener('resize', () => this.handleResize());
    this.handleResize();
  },

  // --- Session Checker ---
  checkSession() {
    const sessionUser = StorageEngine.getCurrentUser();
    const authContainer = document.getElementById('auth-container');
    const appRoot = document.getElementById('app-root');

    if (sessionUser) {
      this.currentUser = sessionUser;
      
      // Update UI elements with logged-in user profile details
      document.getElementById('profile-name').textContent = sessionUser.name;
      document.getElementById('profile-email').textContent = sessionUser.email;
      
      // Set initials avatar
      const initials = sessionUser.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
      document.getElementById('avatar-initials').textContent = initials || 'US';

      // Hide auth screens, show app screen
      if (authContainer) authContainer.style.display = 'none';
      if (appRoot) appRoot.style.display = 'block';
      
      return true;
    } else {
      this.currentUser = null;
      
      // Show auth screen, hide app screen
      if (authContainer) authContainer.style.display = 'flex';
      if (appRoot) appRoot.style.display = 'none';
      
      // Force display Login Card on empty session
      this.toggleAuthCard('login');
      
      return false;
    }
  },

  // --- Auth Card Actions ---
  initAuthEvents() {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const gotoSignup = document.getElementById('link-goto-signup');
    const gotoLogin = document.getElementById('link-goto-login');

    const logoutBtn = document.getElementById('btn-logout');
    const logoutHeaderBtn = document.getElementById('btn-logout-header');

    // Toggle between login and signup cards
    if (gotoSignup) {
      gotoSignup.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleAuthCard('signup');
      });
    }

    if (gotoLogin) {
      gotoLogin.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleAuthCard('login');
      });
    }

    // Submit forms
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleLogin();
      });
    }

    if (signupForm) {
      signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSignup();
      });
    }

    // Bind logouts
    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.handleLogout();
      });
    }

    if (logoutHeaderBtn) {
      logoutHeaderBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.handleLogout();
      });
    }
  },

  toggleAuthCard(cardType) {
    const loginCard = document.getElementById('login-card');
    const signupCard = document.getElementById('signup-card');
    const loginErr = document.getElementById('login-error-msg');
    const signupErr = document.getElementById('signup-error-msg');

    if (loginErr) loginErr.style.display = 'none';
    if (signupErr) signupErr.style.display = 'none';

    if (cardType === 'login') {
      if (loginCard) loginCard.style.display = 'block';
      if (signupCard) signupCard.style.display = 'none';
    } else {
      if (loginCard) loginCard.style.display = 'none';
      if (signupCard) signupCard.style.display = 'block';
    }
  },

  handleSignup() {
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const confirmPass = document.getElementById('signup-confirm-password').value;
    const errorMsg = document.getElementById('signup-error-msg');

    errorMsg.style.display = 'none';

    // Validation checks
    if (password !== confirmPass) {
      this.showAuthError(errorMsg, 'Passwords do not match!');
      return;
    }

    const result = StorageEngine.registerUser(name, email, password);
    if (result.success) {
      alert('Account registered successfully! Please log in.');
      document.getElementById('signup-form').reset();
      this.toggleAuthCard('login');
      document.getElementById('login-email').value = email.toLowerCase().trim();
    } else {
      this.showAuthError(errorMsg, result.message);
    }
  },

  handleLogin() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorMsg = document.getElementById('login-error-msg');

    errorMsg.style.display = 'none';

    const result = StorageEngine.loginUser(email, password);
    if (result.success) {
      document.getElementById('login-form').reset();
      
      // Page reload secures clean garbage collection of previous users cached items
      window.location.reload();
    } else {
      this.showAuthError(errorMsg, result.message);
    }
  },

  handleLogout() {
    if (confirm('Are you sure you want to log out of MTDM?')) {
      StorageEngine.logoutUser();
      window.location.reload();
    }
  },

  showAuthError(element, text) {
    element.textContent = text;
    element.style.display = 'block';
    
    // Trigger CSS shake animation restart
    element.style.animation = 'none';
    element.offsetHeight; /* trigger reflow */
    element.style.animation = null;
  },

  // --- Theme Controller ---
  applyInitialTheme() {
    const settings = StorageEngine.getSettings();
    this.applyTheme(settings.theme);
    
    // Listen to system theme changes if set to system
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      const currentSettings = StorageEngine.getSettings();
      if (currentSettings.theme === 'system') {
        this.applyTheme('system');
      }
    });
  },

  applyTheme(theme) {
    const html = document.documentElement;
    const themeIcon = document.getElementById('theme-icon');
    
    let activeTheme = theme;
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      activeTheme = prefersDark ? 'dark' : 'light';
    }

    html.setAttribute('data-theme', activeTheme);
    
    // Update theme toggle button icon
    if (themeIcon) {
      if (activeTheme === 'dark') {
        themeIcon.setAttribute('data-lucide', 'sun');
      } else {
        themeIcon.setAttribute('data-lucide', 'moon');
      }
      if (window.lucide) window.lucide.createIcons();
    }

    // Force Charts to redraw with correct grids/labels contrast
    if (AnalyticsController && typeof AnalyticsController.render === 'function') {
      AnalyticsController.render();
    }
  },

  // --- Router & Nav Manager ---
  initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const mobileNavItems = document.querySelectorAll('.mobile-nav-item');

    const handleSwitch = (pageName) => {
      this.switchPage(pageName);
    };

    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const pageName = item.getAttribute('data-page');
        handleSwitch(pageName);
      });
    });

    mobileNavItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const pageName = item.getAttribute('data-page');
        handleSwitch(pageName);
      });
    });

    // Theme Toggle Quick Button
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const settings = StorageEngine.getSettings();
        let nextTheme = 'light';
        if (settings.theme === 'light') nextTheme = 'dark';
        else if (settings.theme === 'dark') nextTheme = 'system';
        
        settings.theme = nextTheme;
        StorageEngine.saveSettings(settings);
        this.applyTheme(nextTheme);
        
        // Sync setting options if open
        if (typeof SettingsController.loadSettings === 'function') {
          SettingsController.loadSettings();
        }
      });
    }

    // Header Search Input
    const searchInput = document.getElementById('global-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        if (this.activePage !== 'taskmanager') {
          this.switchPage('taskmanager');
        }
        TaskManagerController.render();
      });
    }
  },

  switchPage(pageName) {
    this.activePage = pageName;

    // Toggle active classes on sidebar links
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-page') === pageName);
    });

    // Toggle active classes on mobile nav links
    document.querySelectorAll('.mobile-nav-item').forEach(el => {
      el.classList.toggle('active', el.getAttribute('data-page') === pageName);
    });

    // Toggle pages visibility
    document.querySelectorAll('.page').forEach(el => {
      el.classList.toggle('active', el.id === `page-${pageName}`);
    });

    // Update Header Text & Search Bars
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    const searchContainer = document.getElementById('header-search-container');

    const headersText = {
      dashboard: { title: `Welcome, ${this.currentUser ? this.currentUser.name : 'User'}`, sub: 'Get ready to dominate your day and track your progress.', search: true },
      taskmanager: { title: 'Task Manager', sub: 'Organize, schedule, and complete your tasks.', search: true },
      calendar: { title: 'Calendar View', sub: 'Visualize milestones and deadlines chronologically.', search: false },
      analytics: { title: 'Productivity Analytics', sub: 'Analyze category splits and performance trends.', search: false },
      settings: { title: 'Application Settings', sub: 'Manage local data backups and alerts.', search: false }
    };

    if (headersText[pageName]) {
      pageTitle.textContent = headersText[pageName].title;
      pageSubtitle.textContent = headersText[pageName].sub;
      searchContainer.style.display = headersText[pageName].search ? 'block' : 'none';
    }

    // Refresh view controllers
    this.refreshControllers();
  },

  refreshControllers() {
    if (this.activePage === 'dashboard') DashboardController.render();
    else if (this.activePage === 'taskmanager') TaskManagerController.render();
    else if (this.activePage === 'calendar') CalendarController.render();
    else if (this.activePage === 'analytics') AnalyticsController.render();
  },

  // --- Modals Manager ---
  initModals() {
    const addBtnHeader = document.getElementById('btn-add-task-header');
    if (addBtnHeader) {
      addBtnHeader.addEventListener('click', () => this.showTaskModal());
    }

    const addBtnFab = document.getElementById('btn-add-task-fab');
    if (addBtnFab) {
      addBtnFab.addEventListener('click', () => this.showTaskModal());
    }
  },

  showTaskModal(prefilledData = null) {
    const modal = document.getElementById('task-modal');
    const form = document.getElementById('task-form');
    const titleHeader = document.getElementById('task-modal-title');
    
    form.reset();

    // Populate categories select
    const categories = StorageEngine.getCategories();
    const catSelect = document.getElementById('task-form-category');
    catSelect.innerHTML = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

    // Pre-fill fields if editing, else set default dates
    if (prefilledData && prefilledData.id) {
      titleHeader.textContent = 'Edit Task';
      document.getElementById('task-form-id').value = prefilledData.id;
      document.getElementById('task-form-title').value = prefilledData.title;
      document.getElementById('task-form-desc').value = prefilledData.description || '';
      document.getElementById('task-form-priority').value = prefilledData.priority;
      document.getElementById('task-form-category').value = prefilledData.category;
      document.getElementById('task-form-date').value = prefilledData.dueDate;
      document.getElementById('task-form-time').value = prefilledData.dueTime || '12:00';
      document.getElementById('task-form-status').value = prefilledData.status;
    } else {
      titleHeader.textContent = 'Create Task';
      document.getElementById('task-form-id').value = '';
      
      const todayStr = prefilledData && prefilledData.dueDate 
        ? prefilledData.dueDate 
        : new Date().toISOString().split('T')[0];
        
      document.getElementById('task-form-date').value = todayStr;
      document.getElementById('task-form-time').value = '12:00';
      document.getElementById('task-form-status').value = 'todo';
    }

    modal.classList.add('active');
  },

  hideTaskModal() {
    document.getElementById('task-modal').classList.remove('active');
  },

  showAddTaskWithDate(dateStr) {
    this.showTaskModal({ dueDate: dateStr });
  },

  editTask(id) {
    const tasks = StorageEngine.getTasks();
    const task = tasks.find(t => t.id === id);
    if (task) {
      this.showTaskModal(task);
    }
  },

  // --- Detail Task Modal ---
  showTaskDetails(id) {
    const tasks = StorageEngine.getTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const modal = document.getElementById('task-detail-modal');

    // Fill badges & values
    const priBadge = document.getElementById('detail-priority-badge');
    priBadge.className = `badge priority-${task.priority}`;
    priBadge.textContent = task.priority;

    document.getElementById('detail-category-tag').textContent = task.category;
    document.getElementById('detail-title').textContent = task.title;
    document.getElementById('detail-desc').textContent = task.description || 'No description provided for this task.';
    
    const statusLabels = { todo: 'To Do', inprogress: 'In Progress', completed: 'Completed' };
    document.getElementById('detail-status').textContent = statusLabels[task.status] || task.status;

    const timeLabel = task.dueTime ? ` at ${task.dueTime}` : '';
    document.getElementById('detail-datetime').textContent = task.dueDate 
      ? new Date(task.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + timeLabel
      : 'No Due Date';

    const completeBtn = document.getElementById('detail-complete-btn');
    if (task.status === 'completed') {
      completeBtn.innerHTML = '<i data-lucide="x-circle"></i> Mark Active';
      completeBtn.style.backgroundColor = 'var(--bg-secondary)';
      completeBtn.style.color = 'var(--text-primary)';
      completeBtn.style.border = '1px solid var(--border-color)';
    } else {
      completeBtn.innerHTML = '<i data-lucide="check-circle"></i> Complete';
      completeBtn.style.backgroundColor = 'var(--accent-primary)';
      completeBtn.style.color = 'white';
      completeBtn.style.border = 'none';
    }

    const deleteBtn = document.getElementById('detail-delete-btn');
    deleteBtn.onclick = () => {
      if (confirm('Are you sure you want to delete this task?')) {
        StorageEngine.deleteTask(task.id);
        this.hideDetailModal();
      }
    };

    const editBtn = document.getElementById('detail-edit-btn');
    editBtn.onclick = () => {
      this.hideDetailModal();
      this.showTaskModal(task);
    };

    completeBtn.onclick = () => {
      const newStatus = task.status === 'completed' ? 'todo' : 'completed';
      StorageEngine.updateTask(task.id, { status: newStatus });
      this.hideDetailModal();
    };

    modal.classList.add('active');
    if (window.lucide) window.lucide.createIcons();
  },

  hideDetailModal() {
    document.getElementById('task-detail-modal').classList.remove('active');
  },

  // --- Observer Data Synchronization ---
  initGlobalEvents() {
    window.addEventListener('tasksUpdated', () => {
      this.refreshControllers();
      // Instantly check reminders when tasks are updated/added (no delay)
      if (typeof NotificationEngine !== 'undefined' && typeof NotificationEngine.checkUpcomingTasks === 'function') {
        NotificationEngine.checkUpcomingTasks();
      }
    });

    window.addEventListener('categoriesUpdated', () => {
      this.refreshControllers();
      if (typeof SettingsController.renderCategories === 'function') {
        SettingsController.renderCategories();
      }
    });

    window.addEventListener('settingsUpdated', (e) => {
      const newSettings = e.detail;
      this.applyTheme(newSettings.theme);
    });
  },

  // --- Layout helpers ---
  handleResize() {
    const searchContainer = document.getElementById('header-search-container');
    const width = window.innerWidth;
    
    if (width <= 768) {
      if (searchContainer) searchContainer.style.width = '100%';
    } else {
      if (searchContainer) searchContainer.style.width = '260px';
    }
  }
};

// Start application when DOM loads
document.addEventListener('DOMContentLoaded', () => {
  AppController.init();
});
