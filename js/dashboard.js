// Dashboard Controller for To-Do Task Manager

const DashboardController = {
  productivityTips: [
    "Compiling code? Take a 5-minute stretch! The Pomodoro Technique keeps developers fresh.",
    "Use the Eisenhower Matrix: categorize your tasks by Importance and Urgency to avoid burnout.",
    "Prioritize high-cognitive tasks (like coding algorithms) in the morning and meetings in the afternoon.",
    "A clean workspace leads to clean code. Spend 5 minutes organizing your desk today.",
    "Don't build monolithic tasks! Break them down into smaller milestone sub-tasks.",
    "Write down your top 3 'MITs' (Most Important Tasks) before you start checking emails."
  ],

  init() {
    this.render();
    this.initEvents();
    this.rotateProductivityTip();
  },

  initEvents() {
    // Handle Quick Add form submission
    const quickForm = document.getElementById('quick-add-form');
    if (quickForm) {
      quickForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleQuickAdd();
      });
    }

    // Handle "View All" redirection button
    const viewAllBtn = document.getElementById('btn-go-to-tasks');
    if (viewAllBtn) {
      viewAllBtn.addEventListener('click', () => {
        AppController.switchPage('taskmanager');
      });
    }
  },

  render() {
    const tasks = StorageEngine.getTasks();
    const categories = StorageEngine.getCategories();

    // 1. Calculate and update metrics
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const pending = total - completed;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    document.getElementById('stat-total-tasks').textContent = total;
    document.getElementById('stat-completed-tasks').textContent = completed;
    document.getElementById('stat-pending-tasks').textContent = pending;
    document.getElementById('stat-completion-rate').textContent = `${rate}%`;
    
    const fillBar = document.getElementById('stat-progress-bar-fill');
    if (fillBar) {
      fillBar.style.width = `${rate}%`;
    }

    // 2. Render Categories in Quick Add selector
    const quickCatSelect = document.getElementById('quick-task-category');
    if (quickCatSelect) {
      quickCatSelect.innerHTML = categories.map(cat => 
        `<option value="${cat}">${cat}</option>`
      ).join('');
    }

    // 3. Render Upcoming Due Tasks (Today / Tomorrow / Near Future)
    const upcomingContainer = document.getElementById('dashboard-task-list');
    if (!upcomingContainer) return;

    // Filter pending tasks due in the future (or overdue), sorted by due date
    const nowStr = new Date().toISOString().split('T')[0];
    const upcomingTasks = tasks
      .filter(t => t.status !== 'completed')
      .sort((a, b) => new Date(a.dueDate || '9999-12-31') - new Date(b.dueDate || '9999-12-31'))
      .slice(0, 5); // display top 5

    if (upcomingTasks.length === 0) {
      upcomingContainer.innerHTML = `
        <div style="text-align: center; padding: 24px; color: var(--text-muted);">
          <i data-lucide="sparkles" style="width: 24px; height: 24px; margin-bottom: 8px; color: var(--color-low);"></i>
          <p style="font-size: 0.9rem;">You are completely caught up! No upcoming tasks.</p>
        </div>
      `;
    } else {
      upcomingContainer.innerHTML = upcomingTasks.map(task => {
        const isOverdue = task.dueDate && task.dueDate < nowStr;
        const dateLabel = isOverdue ? 'Overdue!' : task.dueDate || 'No Date';
        const dateColorClass = isOverdue ? 'color: var(--color-high); font-weight:700;' : '';

        return `
          <div class="task-card card" data-id="${task.id}" style="padding: 12px 16px;">
            <div class="task-checkbox-container">
              <div class="task-checkbox" onclick="DashboardController.toggleTaskComplete('${task.id}')">
                <i data-lucide="check"></i>
              </div>
            </div>
            <div class="task-card-content" onclick="AppController.showTaskDetails('${task.id}')" style="cursor:pointer;">
              <div class="task-card-header">
                <span class="task-title">${task.title}</span>
                <span class="badge category-tag">${task.category}</span>
                <span class="badge priority-${task.priority}">${task.priority}</span>
              </div>
              <div class="task-meta">
                <span style="${dateColorClass}"><i data-lucide="calendar"></i> ${dateLabel} ${task.dueTime ? '@ ' + task.dueTime : ''}</span>
              </div>
            </div>
            <div class="task-actions">
              <button class="icon-btn" onclick="event.stopPropagation(); AppController.editTask('${task.id}')" title="Edit">
                <i data-lucide="edit-2"></i>
              </button>
              <button class="icon-btn delete-btn" onclick="event.stopPropagation(); DashboardController.deleteTask('${task.id}')" title="Delete">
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

  handleQuickAdd() {
    const titleInput = document.getElementById('quick-task-title');
    const prioritySelect = document.getElementById('quick-task-priority');
    const catSelect = document.getElementById('quick-task-category');
    const dateInput = document.getElementById('quick-task-date');
    const timeInput = document.getElementById('quick-task-time');

    const title = titleInput.value.trim();
    if (!title) return;

    // Fallback date: today
    const dueDate = dateInput.value || new Date().toISOString().split('T')[0];
    const dueTime = timeInput.value || '12:00';

    const newTask = {
      title,
      description: '',
      priority: prioritySelect.value,
      category: catSelect.value || 'Personal',
      dueDate,
      dueTime,
      status: 'todo'
    };

    StorageEngine.addTask(newTask);

    // Reset inputs
    titleInput.value = '';
    dateInput.value = '';
    if (timeInput) timeInput.value = '';
    
    // Custom chime feedback for adding task
    try {
      NotificationEngine.playChime();
    } catch(e) {}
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

  rotateProductivityTip() {
    const tipText = document.getElementById('productivity-tip');
    if (!tipText) return;

    // Pick a random tip
    const randIndex = Math.floor(Math.random() * this.productivityTips.length);
    tipText.innerHTML = this.productivityTips[randIndex];
  }
};
