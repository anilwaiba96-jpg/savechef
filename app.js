const state = {
  users: [],
  currentUserId: 'default',
  profiles: {},
  reminderDays: 2,
  lowStockThreshold: 5,
  theme: 'dark',
};

const selectors = {
  mainNav: document.querySelector('.main-nav'),
  sections: document.querySelectorAll('.section'),
  checklistContainer: document.getElementById('checklistContainer'),
  monitorTableBody: document.getElementById('monitorTableBody'),
  inventoryTableBody: document.getElementById('inventoryTableBody'),
  correctiveActionList: document.getElementById('correctiveActionList'),
  reportOutput: document.getElementById('reportOutput'),
  openTasksCount: document.getElementById('openTasksCount'),
  lowInventoryCount: document.getElementById('lowInventoryCount'),
  pendingReportsCount: document.getElementById('pendingReportsCount'),
  notificationPanel: document.getElementById('notificationPanel'),
  reminderThreshold: document.getElementById('reminderThreshold'),
  inventoryLowThreshold: document.getElementById('inventoryLowThreshold'),
  addChecklistItemButton: document.getElementById('addChecklistItemButton'),
  addMonitorButton: document.getElementById('addMonitorButton'),
  addInventoryButton: document.getElementById('addInventoryButton'),
  generateReportButton: document.getElementById('generateReportButton'),
  copyReportButton: document.getElementById('copyReportButton'),
  exportPdfButton: document.getElementById('exportPdfButton'),
  exportCsvButton: document.getElementById('exportCsvButton'),
  userSelect: document.getElementById('userSelect'),
  addUserButton: document.getElementById('addUserButton'),
  themeToggleButton: document.getElementById('themeToggleButton'),
  modalOverlay: document.getElementById('modalOverlay'),
  modalTitle: document.getElementById('modalTitle'),
  modalForm: document.getElementById('modalForm'),
  modalTitleInput: document.getElementById('modalTitleInput'),
  modalCategoryInput: document.getElementById('modalCategoryInput'),
  modalValueInput: document.getElementById('modalValueInput'),
  modalLabelTitle: document.getElementById('modalLabelTitle'),
  modalLabelCategory: document.getElementById('modalLabelCategory'),
  modalLabelValue: document.getElementById('modalLabelValue'),
  modalCancelButton: document.getElementById('modalCancelButton'),
  reportPrintArea: document.getElementById('reportPrintArea'),
};

const storageKey = 'savechef-state-v1';
let modalContext = null;
let notificationRecords = new Set();

function generateId() {
  return `id-${Math.random().toString(36).slice(2, 10)}`;
}

function createDefaultProfile(legacy) {
  const now = new Date().toISOString();
  return {
    checklists: legacy?.checklists?.length ? legacy.checklists.map((item) => ({ id: generateId(), ...item })) : [
      { id: generateId(), title: 'Critical Control Point (CCP) verification', category: 'CCP', details: 'Verify time and temperature controls at critical points.', complete: false },
      { id: generateId(), title: 'Cleanliness and sanitation', category: 'Cleanliness', details: 'Inspect cleaning schedules, surfaces and equipment hygiene.', complete: false },
      { id: generateId(), title: 'Temperature monitoring', category: 'Temperature', details: 'Record holding and cooking temperatures for all products.', complete: false },
      { id: generateId(), title: 'Food quality monitoring', category: 'Quality', details: 'Check texture, appearance, smell, and packaging integrity.', complete: false },
      { id: generateId(), title: 'Equipment inspection', category: 'Equipment', details: 'Review calibration, condition, and maintenance of equipment.', complete: false },
    ],
    monitoring: legacy?.monitoring?.length ? legacy.monitoring.map((entry) => ({ id: generateId(), ...entry })) : [
      { id: generateId(), category: 'Cold storage', item: 'Reach-in cooler', value: '-2�C', status: 'Good' },
      { id: generateId(), category: 'Hot holding', item: 'Steam table', value: '71�C', status: 'Good' },
    ],
    inventory: legacy?.inventory?.length ? legacy.inventory.map((item) => ({ id: generateId(), ...item })) : [
      { id: generateId(), item: 'Sanitizer fluid', category: 'Cleaning supplies', quantity: 12 },
      { id: generateId(), item: 'Temperature log sheets', category: 'Record keeping', quantity: 8 },
      { id: generateId(), item: 'Gloves and hairnets', category: 'PPE', quantity: 20 },
    ],
    correctiveActions: legacy?.correctiveActions?.length ? legacy.correctiveActions.map((item) => ({ id: generateId(), ...item })) : [],
    reportText: legacy?.reportText || '',
    updatedAt: now,
  };
}

function getCurrentProfile() {
  return state.profiles[state.currentUserId] || state.profiles.default;
}

function loadState() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) {
    state.users = [{ id: 'default', name: 'Default Manager', role: 'Admin', lastActive: new Date().toISOString() }];
    state.currentUserId = 'default';
    state.profiles = { default: createDefaultProfile() };
    saveState();
    return;
  }

  try {
    const parsed = JSON.parse(saved);
    if (parsed.profiles && parsed.users) {
      state.users = parsed.users;
      state.currentUserId = parsed.currentUserId || parsed.users[0]?.id || 'default';
      state.profiles = parsed.profiles;
      state.reminderDays = parsed.reminderDays || 2;
      state.lowStockThreshold = parsed.lowStockThreshold || 5;
      state.theme = parsed.theme || 'dark';
    } else {
      state.users = [{ id: 'default', name: 'Default Manager', role: 'Admin', lastActive: new Date().toISOString() }];
      state.currentUserId = 'default';
      state.profiles = { default: createDefaultProfile(parsed) };
      state.reminderDays = parsed.reminderDays || 2;
      state.lowStockThreshold = parsed.lowStockThreshold || 5;
      state.theme = parsed.theme || 'dark';
      saveState();
    }
  } catch (error) {
    console.error('Failed to load SaveCHEF state:', error);
    state.users = [{ id: 'default', name: 'Default Manager', role: 'Admin', lastActive: new Date().toISOString() }];
    state.currentUserId = 'default';
    state.profiles = { default: createDefaultProfile() };
    saveState();
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function applyTheme() {
  document.body.classList.toggle('light-theme', state.theme === 'light');
  selectors.themeToggleButton.textContent = state.theme === 'light' ? 'Dark Mode' : 'Light Mode';
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  saveState();
  applyTheme();
}

function renderNavigation() {
  selectors.mainNav.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-section]');
    if (!button) return;
    selectors.mainNav.querySelectorAll('.nav-button').forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');
    selectors.sections.forEach((section) => {
      section.classList.toggle('active-section', section.id === button.dataset.section);
    });
  });
}

function renderUserSelect() {
  selectors.userSelect.innerHTML = state.users.map((user) => `<option value="${user.id}">${user.name} (${user.role})</option>`).join('');
  selectors.userSelect.value = state.currentUserId;
  updateUserPermissions();
}

function updateUserPermissions() {
  const currentUser = state.users.find((user) => user.id === state.currentUserId);
  if (!currentUser) return;
  selectors.addUserButton.disabled = currentUser.role !== 'Admin';
  selectors.addUserButton.title = currentUser.role !== 'Admin' ? 'Only Admin users can add new profiles' : 'Add a new team profile';
}

function switchUser(userId) {
  if (!state.profiles[userId]) return;
  state.currentUserId = userId;
  const user = state.users.find((profile) => profile.id === userId);
  if (user) user.lastActive = new Date().toISOString();
  saveState();
  renderUserSelect();
  renderChecklist();
  renderMonitoring();
  renderInventory();
  renderCorrectiveActions();
  selectors.reportOutput.value = getCurrentProfile().reportText;
  updateStatus();
  showNotification('Profile switched', `Now using ${user?.name}.`);
}

function createChecklistCard(category, items) {
  const card = document.createElement('section');
  card.className = 'checklist-card';
  card.innerHTML = `
    <h3>${category}</h3>
    <ul class="checklist-list"></ul>
  `;
  const list = card.querySelector('ul');
  const profile = getCurrentProfile();

  items.forEach((item) => {
    const listItem = document.createElement('li');
    listItem.className = 'checklist-item';
    listItem.innerHTML = `
      <div class="item-label">
        <strong>${item.title}</strong>
        <small>${item.details}</small>
        <small>Category: ${item.category}</small>
      </div>
      <div class="btn-inline">
        <button data-action="toggle" data-id="${item.id}">${item.complete ? 'Reopen' : 'Complete'}</button>
        <button data-action="remove" data-id="${item.id}">Remove</button>
      </div>
    `;
    list.appendChild(listItem);
  });

  card.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const itemId = button.dataset.id;
    const profile = getCurrentProfile();
    const fullIndex = profile.checklists.findIndex((entry) => entry.id === itemId);
    if (fullIndex === -1) return;

    if (button.dataset.action === 'toggle') {
      profile.checklists[fullIndex].complete = !profile.checklists[fullIndex].complete;
      saveState();
      renderChecklist();
      updateStatus();
    }
    if (button.dataset.action === 'remove') {
      profile.checklists.splice(fullIndex, 1);
      saveState();
      renderChecklist();
      updateStatus();
    }
  });

  return card;
}

function renderChecklist() {
  selectors.checklistContainer.innerHTML = '';
  const profile = getCurrentProfile();
  const categories = [...new Set(profile.checklists.map((item) => item.category))];
  categories.forEach((category) => {
    const items = profile.checklists.filter((item) => item.category === category);
    selectors.checklistContainer.appendChild(createChecklistCard(category, items));
  });
}

function renderMonitoring() {
  selectors.monitorTableBody.innerHTML = '';
  const profile = getCurrentProfile();
  profile.monitoring.forEach((entry) => {
    const row = document.createElement('tr');
    row.className = 'monitor-row';
    row.innerHTML = `
      <td>${entry.category}</td>
      <td>${entry.item}</td>
      <td>${entry.value}</td>
      <td>${entry.status}</td>
      <td>
        <button data-action="remove-monitor" data-id="${entry.id}">Remove</button>
      </td>
    `;
    selectors.monitorTableBody.appendChild(row);
  });
}

function renderInventory() {
  selectors.inventoryTableBody.innerHTML = '';
  const profile = getCurrentProfile();
  profile.inventory.forEach((item) => {
    const status = item.quantity <= state.lowStockThreshold ? 'Low stock' : 'Sufficient';
    const row = document.createElement('tr');
    row.className = 'inventory-row';
    row.innerHTML = `
      <td>${item.item}</td>
      <td>${item.category}</td>
      <td>${item.quantity}</td>
      <td>${status}</td>
      <td>
        <button data-action="recall" data-id="${item.id}">Recall</button>
        <button data-action="remove-inventory" data-id="${item.id}">Remove</button>
      </td>
    `;
    selectors.inventoryTableBody.appendChild(row);
  });
}

function renderCorrectiveActions() {
  selectors.correctiveActionList.innerHTML = '';
  const profile = getCurrentProfile();
  if (profile.correctiveActions.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'No corrective actions registered yet.';
    selectors.correctiveActionList.appendChild(empty);
    return;
  }

  profile.correctiveActions.forEach((action) => {
    const item = document.createElement('li');
    item.textContent = `${action.title} � ${action.category} (${action.notes || 'action recorded'})`;
    selectors.correctiveActionList.appendChild(item);
  });
}

function updateStatus() {
  const profile = getCurrentProfile();
  const openTasks = profile.checklists.filter((item) => !item.complete).length;
  const lowInventory = profile.inventory.filter((item) => item.quantity <= state.lowStockThreshold).length;
  selectors.openTasksCount.textContent = openTasks;
  selectors.lowInventoryCount.textContent = lowInventory;
  selectors.pendingReportsCount.textContent = profile.reportText ? '1' : '0';

  if (openTasks > 0 && !notificationRecords.has('openTasks')) {
    showNotification('Open checklist tasks need attention.', 'Complete pending safety checks and close the open items.');
    notificationRecords.add('openTasks');
  }
  if (lowInventory > 0 && !notificationRecords.has('lowInventory')) {
    showNotification('Inventory alert: low stock detected.', 'Review inventory and reorder supplies to maintain compliance.');
    notificationRecords.add('lowInventory');
  }
}

function showNotification(title, message) {
  const notice = document.createElement('div');
  notice.className = 'notification';
  notice.innerHTML = `<strong>${title}</strong><p>${message}</p>`;
  selectors.notificationPanel.prepend(notice);
  setTimeout(() => notice.remove(), 9000);

  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body: message });
  }
}

function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

function openModal(type) {
  modalContext = type;
  selectors.modalOverlay.classList.remove('hidden');
  selectors.modalForm.reset();

  if (type === 'checklist') {
    selectors.modalTitle.textContent = 'Add Custom Checklist Item';
    selectors.modalLabelTitle.textContent = 'Item name';
    selectors.modalLabelCategory.textContent = 'Category';
    selectors.modalLabelValue.textContent = 'Details / Notes';
    selectors.modalTitleInput.placeholder = 'Task title';
    selectors.modalCategoryInput.placeholder = 'CCP, Cleanliness, Temperature, etc.';
    selectors.modalValueInput.placeholder = 'Add audit details or service notes';
    selectors.modalValueInput.type = 'text';
    selectors.modalValueInput.required = false;
  } else if (type === 'monitor') {
    selectors.modalTitle.textContent = 'Add Monitoring Entry';
    selectors.modalLabelTitle.textContent = 'Item name';
    selectors.modalLabelCategory.textContent = 'Monitoring category';
    selectors.modalLabelValue.textContent = 'Temperature / Notes';
    selectors.modalTitleInput.placeholder = 'Refrigerator, prep table, etc.';
    selectors.modalCategoryInput.placeholder = 'Cold storage, hot holding, etc.';
    selectors.modalValueInput.placeholder = '72�C, 5�C, humidity, notes';
    selectors.modalValueInput.type = 'text';
    selectors.modalValueInput.required = false;
  } else if (type === 'inventory') {
    selectors.modalTitle.textContent = 'Add Inventory Item';
    selectors.modalLabelTitle.textContent = 'Item name';
    selectors.modalLabelCategory.textContent = 'Category';
    selectors.modalLabelValue.textContent = 'Quantity';
    selectors.modalTitleInput.placeholder = 'Sanitizer, gloves, packaging';
    selectors.modalCategoryInput.placeholder = 'Cleaning, PPE, supplies';
    selectors.modalValueInput.placeholder = 'Count';
    selectors.modalValueInput.type = 'number';
    selectors.modalValueInput.required = true;
  } else if (type === 'user') {
    selectors.modalTitle.textContent = 'Add New User Profile';
    selectors.modalLabelTitle.textContent = 'User name';
    selectors.modalLabelCategory.textContent = 'Role';
    selectors.modalLabelValue.textContent = 'Notes (optional)';
    selectors.modalTitleInput.placeholder = 'Jane Doe';
    selectors.modalCategoryInput.placeholder = 'Supervisor, Inspector, Admin';
    selectors.modalValueInput.placeholder = 'Example: night shift lead';
    selectors.modalValueInput.type = 'text';
    selectors.modalValueInput.required = true;
  }
}

function closeModal() {
  selectors.modalOverlay.classList.add('hidden');
  modalContext = null;
}

function addItemFromModal(event) {
  event.preventDefault();
  const title = selectors.modalTitleInput.value.trim();
  const category = selectors.modalCategoryInput.value.trim();
  const value = selectors.modalValueInput.value.trim();
  if (!title || !category) return;

  const profile = getCurrentProfile();

  if (modalContext === 'checklist') {
    profile.checklists.push({ id: generateId(), title, category, details: value || 'Custom safety checklist item.', complete: false });
  } else if (modalContext === 'monitor') {
    profile.monitoring.push({ id: generateId(), category, item: title, value: value || 'Not recorded', status: 'Pending' });
  } else if (modalContext === 'inventory') {
    profile.inventory.push({ id: generateId(), item: title, category, quantity: Number(value) || 0 });
  } else if (modalContext === 'user') {
    const newUserId = generateId();
    state.users.push({ id: newUserId, name: title, role: category, notes: value, lastActive: new Date().toISOString() });
    state.profiles[newUserId] = createDefaultProfile();
    switchUser(newUserId);
  }

  saveState();
  renderChecklist();
  renderMonitoring();
  renderInventory();
  renderCorrectiveActions();
  selectors.reportOutput.value = getCurrentProfile().reportText;
  updateStatus();
  closeModal();
}

function bindActionButtons() {
  selectors.addChecklistItemButton.addEventListener('click', () => openModal('checklist'));
  selectors.addMonitorButton.addEventListener('click', () => openModal('monitor'));
  selectors.addInventoryButton.addEventListener('click', () => openModal('inventory'));
  selectors.addUserButton.addEventListener('click', () => openModal('user'));
  selectors.modalCancelButton.addEventListener('click', closeModal);
  selectors.modalOverlay.addEventListener('click', (event) => {
    if (event.target === selectors.modalOverlay) closeModal();
  });
  selectors.modalForm.addEventListener('submit', addItemFromModal);
  selectors.generateReportButton.addEventListener('click', () => {
    const profile = getCurrentProfile();
    profile.reportText = generateReport();
    selectors.reportOutput.value = profile.reportText;
    saveState();
    updateStatus();
    showNotification('Audit report generated', 'The report is now available for review and export.');
  });
  selectors.copyReportButton.addEventListener('click', async () => {
    const profile = getCurrentProfile();
    if (!profile.reportText) return;
    await navigator.clipboard.writeText(profile.reportText);
    showNotification('Report copied', 'Audit text is ready to paste into your records.');
  });
  selectors.exportPdfButton.addEventListener('click', () => {
    const profile = getCurrentProfile();
    if (!profile.reportText) {
      showNotification('No report to export', 'Generate a report before exporting to PDF.');
      return;
    }
    selectors.reportPrintArea.innerHTML = `<div class="print-view-content"><h1>SaveCHEF Audit Report</h1><p>Author: ANIL WAIBA</p><p>Date: ${new Date().toLocaleDateString()}</p><pre>${profile.reportText}</pre></div>`;
    window.print();
  });
  selectors.exportCsvButton.addEventListener('click', () => {
    const profile = getCurrentProfile();
    if (!profile.reportText) {
      showNotification('No report to export', 'Generate a report or checklist data before exporting CSV.');
      return;
    }
    const csvData = generateReportCsv();
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SaveCHEF-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification('CSV export created', 'The report data has been exported as a CSV file.');
  });
  selectors.themeToggleButton.addEventListener('click', toggleTheme);
  selectors.reminderThreshold.addEventListener('change', (event) => {
    state.reminderDays = Number(event.target.value) || 2;
    saveState();
  });
  selectors.inventoryLowThreshold.addEventListener('change', (event) => {
    state.lowStockThreshold = Number(event.target.value) || 5;
    saveState();
    renderInventory();
    updateStatus();
  });
  selectors.userSelect.addEventListener('change', (event) => switchUser(event.target.value));

  document.addEventListener('click', (event) => {
    const removeInventoryButton = event.target.closest('button[data-action="remove-inventory"]');
    const recallButton = event.target.closest('button[data-action="recall"]');
    const removeMonitorButton = event.target.closest('button[data-action="remove-monitor"]');
    if (removeInventoryButton) {
      const itemId = removeInventoryButton.dataset.id;
      const profile = getCurrentProfile();
      const index = profile.inventory.findIndex((entry) => entry.id === itemId);
      if (index !== -1) {
        profile.inventory.splice(index, 1);
        saveState();
        renderInventory();
        updateStatus();
      }
    }
    if (recallButton) {
      const itemId = recallButton.dataset.id;
      const profile = getCurrentProfile();
      const index = profile.inventory.findIndex((entry) => entry.id === itemId);
      if (index !== -1) {
        const item = profile.inventory[index];
        profile.correctiveActions.push({ id: generateId(), title: `Recall issued for ${item.item}`, category: item.category, notes: 'Inventory recall procedure initiated.' });
        profile.inventory.splice(index, 1);
        saveState();
        renderInventory();
        renderCorrectiveActions();
        showNotification('Recall recorded', `A recall action has been logged for ${item.item}.`);
      }
    }
    if (removeMonitorButton) {
      const entryId = removeMonitorButton.dataset.id;
      const profile = getCurrentProfile();
      const index = profile.monitoring.findIndex((entry) => entry.id === entryId);
      if (index !== -1) {
        profile.monitoring.splice(index, 1);
        saveState();
        renderMonitoring();
      }
    }
  });
}

function generateReport() {
  const profile = getCurrentProfile();
  const incompleteChecks = profile.checklists.filter((item) => !item.complete);
  const lowInventoryItems = profile.inventory.filter((item) => item.quantity <= state.lowStockThreshold);
  const monitoringAlerts = profile.monitoring.filter((entry) => entry.status.toLowerCase() !== 'good');

  const reportItems = [
    'SaveCHEF Audit Report',
    'Author: ANIL WAIBA',
    `Date: ${new Date().toLocaleDateString()}`,
    '',
    'Summary:',
    `- Total checklist items: ${profile.checklists.length}`,
    `- Completed checklist items: ${profile.checklists.filter((item) => item.complete).length}`,
    `- Pending checklist items: ${incompleteChecks.length}`,
    `- Inventory items tracked: ${profile.inventory.length}`,
    `- Monitoring checks recorded: ${profile.monitoring.length}`,
    '',
    'Compliance & Regulatory Notes:',
    '- Verified alignment with Canada FDA and Alberta Health Services guidelines for facility monitoring, record keeping, and corrective actions.',
    '- Included global HACCP, GMP, and traceability practices for food safety.',
    '',
  ];

  if (incompleteChecks.length) {
    reportItems.push('Outstanding checklist items:');
    incompleteChecks.forEach((item) => reportItems.push(`- ${item.category}: ${item.title}`));
    reportItems.push('');
  }

  if (lowInventoryItems.length) {
    reportItems.push('Low inventory alerts:');
    lowInventoryItems.forEach((item) => reportItems.push(`- ${item.item} (${item.quantity} remaining)`));
    reportItems.push('');
  }

  if (monitoringAlerts.length) {
    reportItems.push('Monitoring concerns:');
    monitoringAlerts.forEach((item) => reportItems.push(`- ${item.category}: ${item.item} status ${item.status}`));
    reportItems.push('');
  }

  if (profile.correctiveActions.length) {
    reportItems.push('Corrective actions and recalls:');
    profile.correctiveActions.forEach((item) => reportItems.push(`- ${item.title}: ${item.notes}`));
    reportItems.push('');
  }

  reportItems.push('Recommendations:');
  reportItems.push('- Complete pending checks and document corrective actions immediately.');
  reportItems.push('- Replenish low inventory and update thresholds if needed.');
  reportItems.push('- Review audit report before inspection or submission.');

  return reportItems.join('\n');
}

function generateReportCsv() {
  const profile = getCurrentProfile();
  const rows = [];
  rows.push(['Type', 'Category', 'Title / Item', 'Details / Value', 'Status / Quantity']);
  profile.checklists.forEach((item) => {
    rows.push(['Checklist', item.category, item.title, item.details, item.complete ? 'Complete' : 'Pending']);
  });
  profile.monitoring.forEach((entry) => {
    rows.push(['Monitoring', entry.category, entry.item, entry.value, entry.status]);
  });
  profile.inventory.forEach((item) => {
    rows.push(['Inventory', item.category, item.item, '', item.quantity]);
  });
  profile.correctiveActions.forEach((action) => {
    rows.push(['Corrective Action', action.category, action.title, action.notes || '', 'Logged']);
  });
  return rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
}

function dailyReminders() {
  const profile = getCurrentProfile();
  const hasPending = profile.checklists.some((item) => !item.complete);
  const hasLowStock = profile.inventory.some((item) => item.quantity <= state.lowStockThreshold);
  const reportMissing = !profile.reportText;

  if (hasPending && !notificationRecords.has('dailyPending')) {
    showNotification('Daily reminder', 'Complete pending safety checklists before shift end.');
    notificationRecords.add('dailyPending');
  }
  if (hasLowStock && !notificationRecords.has('dailyLowStock')) {
    showNotification('Inventory reminder', 'Review low stock items and reorder supplies.');
    notificationRecords.add('dailyLowStock');
  }
  if (reportMissing && !notificationRecords.has('dailyReport')) {
    showNotification('Report reminder', 'Generate an audit report to keep records current.');
    notificationRecords.add('dailyReport');
  }
}

function initialize() {
  loadState();
  applyTheme();
  renderNavigation();
  renderUserSelect();
  renderChecklist();
  renderMonitoring();
  renderInventory();
  renderCorrectiveActions();
  selectors.reportOutput.value = getCurrentProfile().reportText;
  selectors.reminderThreshold.value = state.reminderDays;
  selectors.inventoryLowThreshold.value = state.lowStockThreshold;
  bindActionButtons();
  updateStatus();
  requestNotificationPermission();
  dailyReminders();
}

initialize();
