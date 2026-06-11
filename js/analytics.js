// Analytics Controller for To-Do Task Manager

const AnalyticsController = {
  charts: {},

  init() {
    this.render();
  },

  render() {
    const tasks = StorageEngine.getTasks();
    const categories = StorageEngine.getCategories();

    // 1. Calculate Priority Data (High, Medium, Low)
    const priorityCounts = { high: 0, medium: 0, low: 0 };
    tasks.forEach(t => {
      if (priorityCounts[t.priority] !== undefined) {
        priorityCounts[t.priority]++;
      }
    });

    // 2. Calculate Category Data
    const categoryCounts = {};
    categories.forEach(cat => { categoryCounts[cat] = 0; });
    tasks.forEach(t => {
      if (categoryCounts[t.category] !== undefined) {
        categoryCounts[t.category]++;
      } else {
        categoryCounts[t.category] = 1; // fallback for custom added categories
      }
    });

    // Find most active category
    let activeCategoryName = 'None';
    let maxTasks = 0;
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      if (count > maxTasks) {
        maxTasks = count;
        activeCategoryName = cat;
      }
    });
    document.getElementById('analytics-active-cat').textContent = activeCategoryName + ` (${maxTasks} task${maxTasks !== 1 ? 's' : ''})`;

    // 3. Calculate On-Time Completion Rate
    // Completed tasks: completedAt <= dueDate is "On-Time"
    const completedTasks = tasks.filter(t => t.status === 'completed');
    let onTimeCount = 0;
    completedTasks.forEach(t => {
      if (!t.dueDate) {
        onTimeCount++; // if no due date, count as on time
      } else {
        const compDate = t.completedAt ? t.completedAt.split('T')[0] : '';
        if (compDate <= t.dueDate) {
          onTimeCount++;
        }
      }
    });
    const onTimeRate = completedTasks.length > 0 ? Math.round((onTimeCount / completedTasks.length) * 100) : 100;
    
    const onTimeRateEl = document.getElementById('analytics-ontime-rate');
    if (onTimeRateEl) {
      onTimeRateEl.textContent = `${onTimeRate}%`;
      // Update color based on rate
      if (onTimeRate < 60) onTimeRateEl.style.color = 'var(--color-high)';
      else if (onTimeRate < 80) onTimeRateEl.style.color = 'var(--color-medium)';
      else onTimeRateEl.style.color = 'var(--color-low)';
    }

    // 4. Generate 7-Day Completion Trend Data
    const trendLabels = [];
    const trendData = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      // format label (e.g. "Jun 11")
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      trendLabels.push(label);

      // count completed on this date
      const count = tasks.filter(t => 
        t.status === 'completed' && 
        t.completedAt && 
        t.completedAt.split('T')[0] === dateStr
      ).length;
      
      trendData.push(count);
    }

    // 5. Initialize/Update Chart.js Graphs
    this.renderTrendChart(trendLabels, trendData);
    this.renderPriorityChart(priorityCounts);
    this.renderCategoryChart(categoryCounts);
  },

  renderTrendChart(labels, data) {
    const ctx = document.getElementById('completionTrendChart');
    if (!ctx) return;

    if (this.charts.trend) this.charts.trend.destroy();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.05)';
    const textColor = isDark ? '#cbd5e1' : '#475569';

    this.charts.trend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Completed Tasks',
          data: data,
          borderColor: '#6366f1', // Indigo
          backgroundColor: 'rgba(99, 102, 241, 0.15)',
          fill: true,
          tension: 0.35,
          borderWidth: 3,
          pointRadius: 4,
          pointBackgroundColor: '#6366f1'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { color: gridColor },
            ticks: { color: textColor }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              stepSize: 1,
              precision: 0
            },
            min: 0
          }
        }
      }
    });
  },

  renderPriorityChart(counts) {
    const ctx = document.getElementById('priorityDistributionChart');
    if (!ctx) return;

    if (this.charts.priority) this.charts.priority.destroy();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#f8fafc' : '#0f172a';

    this.charts.priority = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['High', 'Medium', 'Low'],
        datasets: [{
          data: [counts.high, counts.medium, counts.low],
          backgroundColor: ['#f43f5e', '#f59e0b', '#10b981'],
          borderWidth: isDark ? 2 : 1,
          borderColor: isDark ? '#0f172a' : '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, padding: 16 }
          }
        },
        cutout: '65%'
      }
    });
  },

  renderCategoryChart(counts) {
    const ctx = document.getElementById('categoryDistributionChart');
    if (!ctx) return;

    if (this.charts.category) this.charts.category.destroy();

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.05)';
    const textColor = isDark ? '#cbd5e1' : '#475569';

    const labels = Object.keys(counts);
    const data = Object.values(counts);

    this.charts.category = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: 'rgba(6, 182, 212, 0.65)', // Cyan translucent
          borderColor: '#06b6d4',
          borderWidth: 1.5,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              stepSize: 1,
              precision: 0
            },
            min: 0
          }
        }
      }
    });
  }
};
