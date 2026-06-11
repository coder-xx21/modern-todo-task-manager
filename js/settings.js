// Settings Controller for To-Do Task Manager

const SettingsController = {
  init() {
    this.loadSettings();
    this.initEvents();
    this.renderCategories();
  },

  initEvents() {
    // 1. Theme selection radio change events
    const themeRadios = document.querySelectorAll('input[name="app-theme"]');
    themeRadios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        const selectedTheme = e.target.value;
        this.updateSettingField('theme', selectedTheme);
        AppController.applyTheme(selectedTheme);
      });
    });

    // 2. Notification and Sound switches
    const notifSwitch = document.getElementById('settings-enable-notif');
    if (notifSwitch) {
      notifSwitch.addEventListener('change', (e) => {
        this.updateSettingField('enableNotifications', e.target.checked);
        if (e.target.checked) {
          NotificationEngine.requestPermission();
        }
      });
    }

    const soundSwitch = document.getElementById('settings-enable-sound');
    if (soundSwitch) {
      soundSwitch.addEventListener('change', (e) => {
        this.updateSettingField('soundEnabled', e.target.checked);
      });
    }

    // 3. Alert Window Buffer Selector
    const bufferSelect = document.getElementById('settings-notif-buffer');
    if (bufferSelect) {
      bufferSelect.addEventListener('change', (e) => {
        this.updateSettingField('alertWindow', parseInt(e.target.value, 10));
      });
    }

    // 4. Custom Category Form
    const addCatForm = document.getElementById('add-cat-form');
    if (addCatForm) {
      addCatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleAddCategory();
      });
    }

    // 5. Database Actions: Reset
    const resetBtn = document.getElementById('btn-reset-system');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (confirm('CAUTION: This will wipe all custom tasks, custom categories, and restore initial defaults. Proceed?')) {
          StorageEngine.resetAllData();
          alert('Database has been reset successfully!');
          window.location.reload();
        }
      });
    }

    // 6. Database Actions: Export JSON
    const exportJsonBtn = document.getElementById('btn-export-json');
    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        this.exportDatabaseToJson();
      });
    }

    // 7. Database Actions: Import JSON File loading
    const importFileInput = document.getElementById('import-json-file');
    if (importFileInput) {
      importFileInput.addEventListener('change', (e) => {
        this.importDatabaseFromJson(e);
      });
    }

    // 8. PDF Export Trigger
    const exportPdfBtn = document.getElementById('btn-export-pdf');
    if (exportPdfBtn) {
      exportPdfBtn.addEventListener('click', () => {
        PDFExportEngine.exportAllTasks();
      });
    }
  },

  loadSettings() {
    const settings = StorageEngine.getSettings();

    // Theme selector checked states
    const themeRadio = document.getElementById(`theme-${settings.theme}`);
    if (themeRadio) {
      themeRadio.checked = true;
    }

    // Checkboxes and select states
    const notifSwitch = document.getElementById('settings-enable-notif');
    if (notifSwitch) notifSwitch.checked = settings.enableNotifications;

    const soundSwitch = document.getElementById('settings-enable-sound');
    if (soundSwitch) soundSwitch.checked = settings.soundEnabled;

    const bufferSelect = document.getElementById('settings-notif-buffer');
    if (bufferSelect) bufferSelect.value = settings.alertWindow.toString();
  },

  updateSettingField(field, value) {
    const settings = StorageEngine.getSettings();
    settings[field] = value;
    StorageEngine.saveSettings(settings);
  },

  renderCategories() {
    const container = document.getElementById('settings-categories-chips');
    if (!container) return;

    const categories = StorageEngine.getCategories();

    if (categories.length === 0) {
      container.innerHTML = `<p class="text-muted" style="font-size:0.85rem;">No custom categories defined.</p>`;
    } else {
      container.innerHTML = categories.map(cat => {
        // Prevent deleting core categories to avoid empty state issues (or allow delete with fallback)
        const isCoreCategory = ['Work', 'Personal'].includes(cat);
        const deleteBtn = isCoreCategory 
          ? '' 
          : `<button type="button" onclick="SettingsController.deleteCategory('${cat}')" title="Delete Category"><i data-lucide="x"></i></button>`;

        return `
          <div class="category-chip">
            <span>${cat}</span>
            ${deleteBtn}
          </div>
        `;
      }).join('');
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  },

  handleAddCategory() {
    const input = document.getElementById('new-category-input');
    const value = input.value.trim();
    if (!value) return;

    // Capitalize first letter
    const formattedVal = value.charAt(0).toUpperCase() + value.slice(1);

    const success = StorageEngine.addCategory(formattedVal);
    if (success) {
      input.value = '';
      this.renderCategories();
      // Sync other page drops
      TaskManagerController.render();
    } else {
      alert('This category already exists!');
    }
  },

  deleteCategory(catName) {
    if (confirm(`Are you sure you want to delete "${catName}"? Tasks under this category will be re-assigned to "Personal".`)) {
      StorageEngine.deleteCategory(catName);
      this.renderCategories();
      // Sync lists
      TaskManagerController.render();
    }
  },

  exportDatabaseToJson() {
    try {
      const data = {
        tasks: StorageEngine.getTasks(),
        categories: StorageEngine.getCategories(),
        settings: StorageEngine.getSettings(),
        exportedAt: new Date().toISOString()
      };

      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `mtdm-database-backup-${new Date().toISOString().split('T')[0]}.json`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('JSON Export Failed', e);
      alert('Failed to generate export file. Check console for logs.');
    }
  },

  importDatabaseFromJson(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        
        // Basic validations
        if (!importedData.tasks || !importedData.categories) {
          throw new Error('Invalid file structure. Make sure this is an MTDM backup.');
        }

        // Save imported items
        StorageEngine.saveTasks(importedData.tasks);
        StorageEngine.saveCategories(importedData.categories);
        if (importedData.settings) {
          StorageEngine.saveSettings(importedData.settings);
        }

        alert('Backup successfully imported! Reloading page...');
        window.location.reload();

      } catch (err) {
        console.error('JSON Import Failed', err);
        alert(`Failed to load backup: ${err.message}`);
      }
    };
    reader.readAsText(file);
  }
};
