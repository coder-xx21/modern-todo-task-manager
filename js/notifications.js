// Notification Engine for To-Do Task Manager

const NotificationEngine = {
  alertedTasks: new Set(), // Track task IDs alerted in the current session
  checkInterval: null,

  init() {
    this.requestPermission();
    this.startChecking();
  },

  requestPermission() {
    if ('Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }
  },

  startChecking() {
    // Check immediately on load
    this.checkUpcomingTasks();

    // Check every 30 seconds
    if (this.checkInterval) clearInterval(this.checkInterval);
    this.checkInterval = setInterval(() => {
      this.checkUpcomingTasks();
    }, 30000);
  },

  checkUpcomingTasks() {
    const settings = StorageEngine.getSettings();
    if (!settings.enableNotifications) return;

    const tasks = StorageEngine.getTasks();
    const now = new Date();

    tasks.forEach(task => {
      // Skip completed tasks or already notified tasks
      if (task.status === 'completed' || this.alertedTasks.has(task.id)) {
        return;
      }

      if (!task.dueDate) return;

      // Parse task due datetime. Task may have an optional dueTime (e.g., "14:30"). If not, default to 23:59:59.
      const timeStr = task.dueTime || '23:59';
      const [hours, minutes] = timeStr.split(':').map(Number);
      
      const dueDateTime = new Date(task.dueDate);
      dueDateTime.setHours(hours, minutes, 0, 0);

      const diffMs = dueDateTime - now;
      const diffMins = Math.floor(diffMs / 60000);

      // If the task is overdue or due within the alert window (e.g. 60 minutes)
      const alertWindow = settings.alertWindow || 60;

      // We trigger alert if it is due in the next 'alertWindow' minutes AND not overdue by more than 24 hours
      if (diffMins >= 0 && diffMins <= alertWindow) {
        this.triggerNotification(task, `Due in ${diffMins} minute${diffMins !== 1 ? 's' : ''}!`);
        this.alertedTasks.add(task.id);
      } else if (diffMs < 0 && Math.abs(diffMins) <= 120) {
        // Trigger alert if it went overdue in the last 2 hours and hasn't been notified
        this.triggerNotification(task, 'Task is overdue!');
        this.alertedTasks.add(task.id);
      }
    });
  },

  triggerNotification(task, alertLabel) {
    const settings = StorageEngine.getSettings();

    // 1. Play Audio Chime (if enabled)
    if (settings.soundEnabled) {
      this.playChime();
    }

    // 2. In-App Toast Notification
    this.showToast(task, alertLabel);

    // 3. System Browser Notification (if permission granted)
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`Task Alert: ${task.title}`, {
          body: `${alertLabel}\nCategory: ${task.category} | Priority: ${task.priority.toUpperCase()}`,
          icon: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%236366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>'
        });
      } catch (e) {
        console.error('Failed to trigger native notification', e);
      }
    }
  },

  showToast(task, label) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-card ${task.priority}`;
    
    // Icon based on priority
    let iconClass = 'info';
    if (task.priority === 'high') iconClass = 'alert-triangle';
    else if (task.priority === 'medium') iconClass = 'bell';

    toast.innerHTML = `
      <div class="toast-icon">
        <i data-lucide="${iconClass}"></i>
      </div>
      <div class="toast-content">
        <h4 class="toast-title">${task.title}</h4>
        <p class="toast-meta">${label} • ${task.category}</p>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">
        <i data-lucide="x"></i>
      </button>
    `;

    container.appendChild(toast);
    if (window.lucide) {
      window.lucide.createIcons();
    }

    // Auto remove after 6 seconds
    setTimeout(() => {
      toast.classList.add('toast-fade-out');
      toast.addEventListener('animationend', () => toast.remove());
    }, 6000);
  },

  // Synthesize a premium chime sound via Web Audio API (no external file dependency)
  playChime() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      
      const ctx = new AudioContext();
      
      // Dual-tone chime (crystal bell style)
      const playTone = (freq, startTime, duration, volume) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.value = freq;
        
        gainNode.gain.setValueAtTime(volume, startTime);
        // Exponential decay
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      
      const now = ctx.currentTime;
      // High-quality notification chime
      playTone(523.25, now, 0.4, 0.1); // C5
      playTone(659.25, now + 0.1, 0.5, 0.08); // E5
      playTone(783.99, now + 0.2, 0.6, 0.06); // G5
      
    } catch (e) {
      console.warn('Web Audio playback blocked or unsupported', e);
    }
  }
};
