// Task Manager Controller for To-Do Task Manager

const TaskManagerController = {
  currentView: 'list', // 'list' or 'kanban'

  init() {
    this.initEvents();
    this.render();
  },

  initEvents() {
    // Tab Toggling
    const tabList = document.getElementById('tab-list-view');
    const tabKanban = document.getElementById('tab-kanban-view');
    const listPane = document.getElementById('taskmanager-list-pane');
    const kanbanPane = document.getElementById('taskmanager-kanban-pane');

    if (tabList && tabKanban && listPane && kanbanPane) {
      tabList.addEventListener('click', () => {
        this.currentView = 'list';
        tabList.classList.add('active-tab');
        tabList.style.background = 'var(--bg-sidebar)';
        tabList.style.boxShadow = 'var(--shadow-sm)';
        
        tabKanban.classList.remove('active-tab');
        tabKanban.style.background = 'transparent';
        tabKanban.style.boxShadow = 'none';

        listPane.style.display = 'block';
        kanbanPane.style.display = 'none';
        this.render();
      });

      tabKanban.addEventListener('click', () => {
        this.currentView = 'kanban';
        tabKanban.classList.add('active-tab');
        tabKanban.style.background = 'var(--bg-sidebar)';
        tabKanban.style.boxShadow = 'var(--shadow-sm)';
        
        tabList.classList.remove('active-tab');
        tabList.style.background = 'transparent';
        tabList.style.boxShadow = 'none';

        listPane.style.display = 'none';
        kanbanPane.style.display = 'block';
        this.render();
      });
    }

    // Filter Change Listeners
    const filters = ['filter-status', 'filter-category', 'filter-priority', 'sort-by'];
    filters.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => this.render());
      }
    });

    // Add task modal close/cancel events
    const closeBtn = document.getElementById('btn-close-task-modal');
    const cancelBtn = document.getElementById('btn-cancel-task-modal');
    if (closeBtn) closeBtn.addEventListener('click', () => AppController.hideTaskModal());
    if (cancelBtn) cancelBtn.addEventListener('click', () => AppController.hideTaskModal());

    // Task details modal close
    const closeDetailBtn = document.getElementById('btn-close-detail-modal');
    if (closeDetailBtn) closeDetailBtn.addEventListener('click', () => AppController.hideDetailModal());

    // Form submission
    const form = document.getElementById('task-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleFormSubmit();
      });
    }
  },

  render() {
    const categories = StorageEngine.getCategories();
    
    // 1. Refresh filter categories dropdown
    const filterCatSelect = document.getElementById('filter-category');
    if (filterCatSelect) {
      const currentSelected = filterCatSelect.value;
      filterCatSelect.innerHTML = '<option value="all">All Categories</option>' + 
        categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
      filterCatSelect.value = currentSelected || 'all';
    }

    // 2. Refresh form categories dropdown
    const formCatSelect = document.getElementById('task-form-category');
    if (formCatSelect) {
      formCatSelect.innerHTML = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    }

    // 3. Render appropriate sub-view
    if (this.currentView === 'list') {
      this.renderListView();
    } else {
      KanbanController.render();
    }
  },

  renderListView() {
    const container = document.getElementById('tasks-ledger-container');
    if (!container) return;

    let tasks = StorageEngine.getTasks();
    const searchVal = document.getElementById('global-search').value.toLowerCase().trim();
    const statusFilter = document.getElementById('filter-status').value;
    const catFilter = document.getElementById('filter-category').value;
    const priorityFilter = document.getElementById('filter-priority').value;
    const sortBy = document.getElementById('sort-by').value;

    // Apply Search Filter
    if (searchVal) {
      tasks = tasks.filter(t => 
        t.title.toLowerCase().includes(searchVal) || 
        t.description.toLowerCase().includes(searchVal)
      );
    }

    // Apply Status Filter
    if (statusFilter !== 'all') {
      tasks = tasks.filter(t => t.status === statusFilter);
    }

    // Apply Category Filter
    if (catFilter !== 'all') {
      tasks = tasks.filter(t => t.category === catFilter);
    }

    // Apply Priority Filter
    if (priorityFilter !== 'all') {
      tasks = tasks.filter(t => t.priority === priorityFilter);
    }

    // Apply Sorting
    tasks.sort((a, b) => {
      if (sortBy === 'dueDateAsc') {
        return new Date(a.dueDate || '9999-12-31') - new Date(b.dueDate || '9999-12-31');
      } else if (sortBy === 'dueDateDesc') {
        return new Date(b.dueDate || '1970-01-01') - new Date(a.dueDate || '1970-01-01');
      } else if (sortBy === 'createdAtDesc') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      } else if (sortBy === 'priorityDesc') {
        const priorityWeight = { high: 3, medium: 2, low: 1 };
        return priorityWeight[b.priority] - priorityWeight[a.priority];
      } else if (sortBy === 'priorityAsc') {
        const priorityWeight = { high: 3, medium: 2, low: 1 };
        return priorityWeight[a.priority] - priorityWeight[b.priority];
      }
      return 0;
    });

    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align: center; padding: 48px; color: var(--text-muted);">
          <i data-lucide="folder-open" style="width: 48px; height: 48px; margin-bottom: 16px;"></i>
          <h3>No tasks found</h3>
          <p style="margin-top: 8px;">Try adjusting your search query, clearing filters, or create a new task!</p>
        </div>
      `;
    } else {
      container.innerHTML = tasks.map(task => {
        const isCompleted = task.status === 'completed';
        const isOverdue = task.dueDate && task.dueDate < new Date().toISOString().split('T')[0] && !isCompleted;
        const dateColorClass = isOverdue ? 'color: var(--color-high); font-weight:700;' : '';

        return `
          <div class="task-card card ${isCompleted ? 'completed-task' : ''}" data-id="${task.id}">
            <div class="task-checkbox-container">
              <div class="task-checkbox" onclick="TaskManagerController.toggleTaskComplete('${task.id}')">
                <i data-lucide="check"></i>
              </div>
            </div>
            
            <div class="task-card-content" onclick="AppController.showTaskDetails('${task.id}')" style="cursor:pointer;">
              <div class="task-card-header">
                <span class="task-title">${task.title}</span>
                <span class="badge category-tag">${task.category}</span>
                <span class="badge priority-${task.priority}">${task.priority}</span>
              </div>
              ${task.description ? `<p class="task-desc">${task.description}</p>` : ''}
              <div class="task-meta">
                <span style="${dateColorClass}">
                  <i data-lucide="calendar"></i> 
                  ${isOverdue ? 'Overdue: ' : ''}${task.dueDate || 'No Date'} 
                  ${task.dueTime ? '@ ' + task.dueTime : ''}
                </span>
                ${isCompleted && task.completedAt ? `
                  <span style="color: var(--color-low)">
                    <i data-lucide="check-circle-2"></i> Finished: ${new Date(task.completedAt).toLocaleDateString()}
                  </span>
                ` : ''}
              </div>
            </div>
            
            <div class="task-actions">
              <button class="icon-btn" onclick="event.stopPropagation(); AppController.editTask('${task.id}')" title="Edit">
                <i data-lucide="edit-2"></i>
              </button>
              <button class="icon-btn delete-btn" onclick="event.stopPropagation(); TaskManagerController.deleteTask('${task.id}')" title="Delete">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  toggleTaskComplete(id) {
    const tasks = StorageEngine.getTasks();
    const task = tasks.find(t => t.id === id);
    if (task) {
      const newStatus = task.status === 'completed' ? 'todo' : 'completed';
      StorageEngine.updateTask(id, { status: newStatus });
    }
  },

  deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
      StorageEngine.deleteTask(id);
    }
  },

  handleFormSubmit() {
    const idInput = document.getElementById('task-form-id');
    const titleInput = document.getElementById('task-form-title');
    const descInput = document.getElementById('task-form-desc');
    const prioritySelect = document.getElementById('task-form-priority');
    const catSelect = document.getElementById('task-form-category');
    const dateInput = document.getElementById('task-form-date');
    const timeInput = document.getElementById('task-form-time');
    const statusSelect = document.getElementById('task-form-status');

    const id = idInput.value;
    const taskData = {
      title: titleInput.value.trim(),
      description: descInput.value.trim(),
      priority: prioritySelect.value,
      category: catSelect.value,
      dueDate: dateInput.value,
      dueTime: timeInput.value || '12:00',
      status: statusSelect.value
    };

    if (!taskData.title) return;

    if (id) {
      // Edit mode
      StorageEngine.updateTask(id, taskData);
    } else {
      // Add mode
      StorageEngine.addTask(taskData);
    }

    AppController.hideTaskModal();
    
    // Quick notification audio feedback
    try {
      NotificationEngine.playChime();
    } catch(e) {}
  }
};
