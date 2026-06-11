// Kanban Board Controller for To-Do Task Manager

const KanbanController = {
  init() {
    this.initDragAndDrop();
  },

  initDragAndDrop() {
    // Add drag and drop listeners on columns
    const columns = document.querySelectorAll('.kanban-column');
    columns.forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });

      col.addEventListener('dragenter', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });

      col.addEventListener('dragleave', () => {
        col.classList.remove('drag-over');
      });

      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        
        const taskId = e.dataTransfer.getData('text/plain');
        const newStatus = col.getAttribute('data-status');
        
        if (taskId && newStatus) {
          this.handleTaskDrop(taskId, newStatus);
        }
      });
    });
  },

  render() {
    let tasks = StorageEngine.getTasks();
    const searchVal = document.getElementById('global-search').value.toLowerCase().trim();
    const catFilter = document.getElementById('filter-category').value;
    const priorityFilter = document.getElementById('filter-priority').value;

    // Apply active Task Manager filters to Kanban cards as well
    if (searchVal) {
      tasks = tasks.filter(t => 
        t.title.toLowerCase().includes(searchVal) || 
        t.description.toLowerCase().includes(searchVal)
      );
    }
    if (catFilter !== 'all') {
      tasks = tasks.filter(t => t.category === catFilter);
    }
    if (priorityFilter !== 'all') {
      tasks = tasks.filter(t => t.priority === priorityFilter);
    }

    // Split tasks into lists by status
    const statusLists = {
      todo: tasks.filter(t => t.status === 'todo'),
      inprogress: tasks.filter(t => t.status === 'inprogress'),
      completed: tasks.filter(t => t.status === 'completed')
    };

    // Update Counts
    document.getElementById('count-todo').textContent = statusLists.todo.length;
    document.getElementById('count-inprogress').textContent = statusLists.inprogress.length;
    document.getElementById('count-completed').textContent = statusLists.completed.length;

    // Render columns
    const columns = ['todo', 'inprogress', 'completed'];
    columns.forEach(status => {
      const container = document.getElementById(`kanban-wrapper-${status}`);
      if (!container) return;

      const columnTasks = statusLists[status];

      if (columnTasks.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 24px 12px; color: var(--text-muted); border: 1px dashed var(--border-color); border-radius: var(--radius-sm); font-size: 0.82rem;">
            No tasks here
          </div>
        `;
      } else {
        container.innerHTML = columnTasks.map(task => {
          const isCompleted = task.status === 'completed';
          const isOverdue = task.dueDate && task.dueDate < new Date().toISOString().split('T')[0] && !isCompleted;
          const dateColor = isOverdue ? 'color: var(--color-high); font-weight:700;' : '';

          return `
            <div class="card kanban-card" draggable="true" data-id="${task.id}" ondragstart="KanbanController.handleDragStart(event, '${task.id}')">
              <div style="display: flex; flex-direction: column; gap: 8px;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px;">
                  <span class="badge category-tag" style="padding: 2px 6px; font-size:0.68rem;">${task.category}</span>
                  <span class="badge priority-${task.priority}" style="padding: 2px 6px; font-size:0.65rem;">${task.priority}</span>
                </div>
                
                <h4 class="task-title" onclick="AppController.showTaskDetails('${task.id}')" style="cursor:pointer; font-size:0.95rem;">${task.title}</h4>
                
                ${task.description ? `<p class="task-desc" style="font-size:0.8rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${task.description}</p>` : ''}
                
                <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border-color); padding-top: 8px; margin-top: 4px; font-size:0.75rem; color: var(--text-muted);">
                  <span style="${dateColor}">
                    <i data-lucide="calendar" style="width: 12px; height: 12px; vertical-align: middle; margin-right: 4px;"></i>
                    ${task.dueDate ? task.dueDate.split('-').slice(1).join('/') : 'No Date'}
                  </span>
                  
                  <div style="display: flex; gap: 4px;">
                    <button class="icon-btn" onclick="event.stopPropagation(); AppController.editTask('${task.id}')" style="width:24px; height:24px; padding:0;" title="Edit">
                      <i data-lucide="edit-2" style="width:12px; height:12px;"></i>
                    </button>
                    <button class="icon-btn delete-btn" onclick="event.stopPropagation(); KanbanController.deleteTask('${task.id}')" style="width:24px; height:24px; padding:0;" title="Delete">
                      <i data-lucide="trash-2" style="width:12px; height:12px;"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('');
      }
    });

    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  handleDragStart(e, id) {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    
    // Add drag styling
    const card = e.target;
    setTimeout(() => {
      card.classList.add('dragging');
    }, 0);

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
    }, { once: true });
  },

  handleTaskDrop(id, newStatus) {
    const tasks = StorageEngine.getTasks();
    const task = tasks.find(t => t.id === id);
    if (task && task.status !== newStatus) {
      StorageEngine.updateTask(id, { status: newStatus });
      // Play dynamic sound feedback
      try {
        NotificationEngine.playChime();
      } catch(e) {}
    }
  },

  deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
      StorageEngine.deleteTask(id);
    }
  }
};
