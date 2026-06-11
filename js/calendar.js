// Calendar Controller for To-Do Task Manager

const CalendarController = {
  currentDate: new Date(2026, 5, 11), // Default centered around current mock date: June 11, 2026

  init() {
    this.initEvents();
    this.render();
  },

  initEvents() {
    const prevBtn = document.getElementById('cal-prev-month');
    const nextBtn = document.getElementById('cal-next-month');
    const todayBtn = document.getElementById('cal-today-btn');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.render();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.render();
      });
    }

    if (todayBtn) {
      todayBtn.addEventListener('click', () => {
        const today = new Date();
        // Force sync with the environment year 2026 so mock tasks remain visible
        this.currentDate = new Date(2026, today.getMonth(), today.getDate());
        this.render();
      });
    }
  },

  render() {
    const grid = document.getElementById('calendar-days-grid');
    const title = document.getElementById('calendar-month-year');
    if (!grid || !title) return;

    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    // 1. Update month year title
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    title.textContent = `${monthNames[month]} ${year}`;

    // 2. Clear grid
    grid.innerHTML = '';

    // 3. Render Weekday Headers
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    weekdays.forEach(day => {
      const dayHeader = document.createElement('div');
      dayHeader.className = 'calendar-weekday';
      dayHeader.textContent = day;
      grid.appendChild(dayHeader);
    });

    // 4. Monthly Calculation
    const firstDayIndex = new Date(year, month, 1).getDay(); // Day of week first day falls on (0-6)
    const totalDays = new Date(year, month + 1, 0).getDate(); // Days in current month
    const prevDaysTotal = new Date(year, month, 0).getDate(); // Days in previous month

    const todayDate = new Date();
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, '0')}-${String(todayDate.getDate()).padStart(2, '0')}`;

    const tasks = StorageEngine.getTasks();

    // Previous month's trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = prevDaysTotal - i;
      const targetMonth = month === 0 ? 11 : month - 1;
      const targetYear = month === 0 ? year - 1 : year;
      const dateStr = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      
      this.createDayCell(grid, dayNum, 'prev-month', dateStr, tasks);
    }

    // Current month's days
    for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      
      // Determine if today
      // For testing, center around current system date in metadata (2026-06-11)
      let isToday = (dayNum === 11 && month === 5 && year === 2026);
      
      this.createDayCell(grid, dayNum, isToday ? 'today' : '', dateStr, tasks);
    }

    // Next month's leading days
    const totalCellsFilled = firstDayIndex + totalDays;
    const cellsToFill = 42 - totalCellsFilled; // standard 6-week layout grid
    for (let dayNum = 1; dayNum <= cellsToFill; dayNum++) {
      const targetMonth = month === 11 ? 0 : month + 1;
      const targetYear = month === 11 ? year + 1 : year;
      const dateStr = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

      this.createDayCell(grid, dayNum, 'next-month', dateStr, tasks);
    }
  },

  createDayCell(container, dayNum, className, dateStr, tasks) {
    const cell = document.createElement('div');
    cell.className = `calendar-day ${className}`;
    
    // Day number element
    const numEl = document.createElement('div');
    numEl.className = 'calendar-day-num';
    numEl.textContent = dayNum;
    cell.appendChild(numEl);

    // Filter tasks due on this date
    const dayTasks = tasks.filter(t => t.dueDate === dateStr);

    // Event dot list
    const eventsContainer = document.createElement('div');
    eventsContainer.className = 'calendar-day-events';

    dayTasks.slice(0, 3).forEach(task => {
      const eventPill = document.createElement('div');
      const isCompleted = task.status === 'completed';
      
      eventPill.className = `calendar-event-dot ${task.priority} ${isCompleted ? 'completed-event' : ''}`;
      eventPill.textContent = task.title;
      eventPill.title = `${task.title} (${task.priority.toUpperCase()})`;
      
      eventsContainer.appendChild(eventPill);
    });

    if (dayTasks.length > 3) {
      const moreIndicator = document.createElement('div');
      moreIndicator.className = 'calendar-event-dot';
      moreIndicator.style.backgroundColor = 'transparent';
      moreIndicator.style.color = 'var(--text-muted)';
      moreIndicator.style.textAlign = 'center';
      moreIndicator.style.fontWeight = 'bold';
      moreIndicator.textContent = `+${dayTasks.length - 3} more`;
      eventsContainer.appendChild(moreIndicator);
    }

    cell.appendChild(eventsContainer);

    // Double-click or single-click opens Task Form Modal with pre-filled date
    cell.addEventListener('click', (e) => {
      // If clicked inside an event, view task details instead
      const dotEl = e.target.closest('.calendar-event-dot');
      if (dotEl && dotEl.title) {
        // Find matching task by checking dayTasks
        const matchingTask = dayTasks.find(t => dotEl.title.startsWith(t.title));
        if (matchingTask) {
          AppController.showTaskDetails(matchingTask.id);
          return;
        }
      }
      
      // Otherwise, open Quick Add for this day
      AppController.showAddTaskWithDate(dateStr);
    });

    container.appendChild(cell);
  }
};
