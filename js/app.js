// Main Application Coordinator & Router

const AppController = {
  activePage: 'dashboard',

  init() {
    this.applyInitialTheme();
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
    
    // Set up responsive layout sizing check
    window.addEventListener('resize', () => this.handleResize());
    this.handleResize();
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
        // Switch to task manager page if searching from another page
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
      dashboard: { title: 'Dashboard', sub: 'Welcome back, get ready to dominate your day.', search: true },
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
    // Header Add Task button
    const addBtnHeader = document.getElementById('btn-add-task-header');
    if (addBtnHeader) {
      addBtnHeader.addEventListener('click', () => this.showTaskModal());
    }

    // Floating action button add task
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
      
      // Default date to today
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
    
    // Status text format
    const statusLabels = { todo: 'To Do', inprogress: 'In Progress', completed: 'Completed' };
    document.getElementById('detail-status').textContent = statusLabels[task.status] || task.status;

    // Date formatting
    const timeLabel = task.dueTime ? ` at ${task.dueTime}` : '';
    document.getElementById('detail-datetime').textContent = task.dueDate 
      ? new Date(task.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + timeLabel
      : 'No Due Date';

    // Complete button toggles text depending on state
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

    // Re-bind click events on detail action buttons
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
    // Watch tasksUpdated events fired by StorageEngine
    window.addEventListener('tasksUpdated', () => {
      this.refreshControllers();
    });

    // Watch categoriesUpdated
    window.addEventListener('categoriesUpdated', () => {
      this.refreshControllers();
      if (typeof SettingsController.renderCategories === 'function') {
        SettingsController.renderCategories();
      }
    });

    // Watch settingsUpdated
    window.addEventListener('settingsUpdated', (e) => {
      const newSettings = e.detail;
      this.applyTheme(newSettings.theme);
    });
  },

  // --- Layout helpers ---
  handleResize() {
    const searchContainer = document.getElementById('header-search-container');
    const width = window.innerWidth;
    
    // Simple adjustments for narrow viewports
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
