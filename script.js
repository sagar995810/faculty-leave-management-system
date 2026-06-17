// --- 1. STATE & API CONFIG ---
const API_BASE = 'http://localhost:3001/api';
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let leaveRequests = [];
let facultyMembers = [];
let notifications = [];
let departments = [];
let auditLogs = [];
let currentTheme = localStorage.getItem('theme') || 'light';
let currentCalendarDate = new Date();

// --- 2. API HELPERS ---
async function apiFetch(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers }
    });
    if (!response.ok) throw new Error(`API Error: ${response.statusText}`);
    return await response.json();
  } catch (err) {
    console.error(err);
    showToast('Network Error: Backend unreachable', 'error');
    return null;
  }
}

async function loadAllData() {
  facultyMembers = await apiFetch('/faculty') || [];
  leaveRequests = await apiFetch('/leave-requests') || [];
  departments = await apiFetch('/departments') || [];
  auditLogs = await apiFetch('/audit-logs') || [];
  if (currentUser) {
    notifications = await apiFetch(`/notifications/${currentUser.id}`) || [];
  }
}

// --- 3. DOM ELEMENTS ---
const dom = {
  loginScreen: document.getElementById('login-screen'),
  appShell: document.getElementById('app-shell'),
  loginForm: document.getElementById('login-form'),
  leaveForm: document.getElementById('leave-form'),
  profileForm: document.getElementById('profile-form'),
  navLinks: document.querySelectorAll('.nav-link'),
  tabContents: document.querySelectorAll('.tab-content'),
  substituteSelect: document.getElementById('substitute-faculty'),
  approvalsTable: document.getElementById('approvals-table-body'),
  historyTable: document.getElementById('history-table-body'),
  dashboardHistory: document.getElementById('dashboard-history'),
  notifList: document.getElementById('notifications-list'),
  dutyList: document.getElementById('duty-requests-list'),
  deptTable: document.getElementById('departments-table-body'),
  calendarGrid: document.getElementById('calendar-grid'),
  calMonthYear: document.getElementById('cal-month-year'),
  auditTable: document.getElementById('audit-table-body'),
  substituteSelect: document.getElementById('substitute-faculty')
};

// --- 4. INITIALIZATION ---
async function init() {
  lucide.createIcons();
  applyTheme(currentTheme);
  
  if (currentUser) {
    await loadAllData();
    showApp();
  } else {
    showLogin();
  }
  setupEvents();
}

function setupEvents() {
  dom.loginForm.addEventListener('submit', handleLogin);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  
  document.getElementById('mobile-toggle').addEventListener('click', toggleSidebar);
  document.getElementById('mobile-close').addEventListener('click', toggleSidebar);
  document.getElementById('sidebar-overlay').addEventListener('click', toggleSidebar);

  dom.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(link.getAttribute('data-target'), link);
      if(window.innerWidth <= 1024) toggleSidebar();
    });
  });

  dom.leaveForm.addEventListener('submit', handleLeaveSubmission);
  dom.profileForm.addEventListener('submit', handleProfileUpdate);
  
  dom.substituteSelect.addEventListener('change', (e) => {
    const customInput = document.getElementById('custom-substitute-name');
    if (e.target.value === 'OTHER') {
      customInput.style.display = 'block';
      customInput.required = true;
    } else {
      customInput.style.display = 'none';
      customInput.required = false;
    }
  });

  document.getElementById('start-date').addEventListener('change', checkConflicts);
  document.getElementById('end-date').addEventListener('change', checkConflicts);
  document.getElementById('clear-notifications-btn').addEventListener('click', clearNotifications);
  document.getElementById('export-csv').addEventListener('click', exportHistoryCSV);

  document.getElementById('cal-prev').addEventListener('click', () => {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById('cal-next').addEventListener('click', () => {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
    renderCalendar();
  });
}

// --- 5. AUTH & THEME ---
async function handleLogin(e) {
  e.preventDefault();
  const id = document.getElementById('login-id').value.trim();
  const role = document.getElementById('login-role').value;

  const res = await apiFetch('/login', {
    method: 'POST',
    body: JSON.stringify({ id, role })
  });

  if (res && res.success) {
    currentUser = res.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    await loadAllData();
    showApp();
    showToast(`Welcome, ${currentUser.name}`, 'success');
    await logAction(currentUser.name, 'Login', 'User successfully logged in');
  } else {
    showToast('Invalid Credentials', 'error');
  }
}

function handleLogout() {
  localStorage.removeItem('currentUser');
  location.reload();
}

function applyTheme(theme) {
  if (theme === 'dark') {
    document.body.classList.add('dark-theme');
    document.getElementById('theme-icon').setAttribute('data-lucide', 'sun');
  } else {
    document.body.classList.remove('dark-theme');
    document.getElementById('theme-icon').setAttribute('data-lucide', 'moon');
  }
  lucide.createIcons();
}

function toggleTheme() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  localStorage.setItem('theme', currentTheme);
  applyTheme(currentTheme);
}

async function logAction(user, action, details) {
  await apiFetch('/audit-logs', {
    method: 'POST',
    body: JSON.stringify({ timestamp: new Date().toLocaleString(), user, action, details })
  });
}

// --- 6. CORE LOGIC ---
async function handleLeaveSubmission(e) {
  e.preventDefault();
  const type = document.getElementById('leave-type').value;
  const durType = document.getElementById('duration-type').value;
  const start = document.getElementById('start-date').value;
  const end = document.getElementById('end-date').value;
  
  let subName = dom.substituteSelect.value;
  if (subName === 'OTHER') subName = document.getElementById('custom-substitute-name').value;
  
  const subFaculty = facultyMembers.find(f => f.name === subName);

  const request = {
    id: 'REQ' + Date.now(),
    facultyId: currentUser.id,
    facultyName: currentUser.name,
    dept: currentUser.dept,
    type, durType, startDate: start, endDate: end,
    substituteId: subFaculty ? subFaculty.id : null,
    substituteName: subName || 'None',
    substituteStatus: subName ? 'Pending' : 'Not Required',
    reason: document.getElementById('reason').value,
    status: 'Pending',
    workflow: { hod: 'Pending', principal: 'Pending', admin: 'Pending' },
    submittedAt: new Date().toISOString()
  };

  const res = await apiFetch('/leave-requests', {
    method: 'POST',
    body: JSON.stringify(request)
  });

  if (res && res.success) {
    if (subFaculty) {
      await apiFetch('/notifications', {
        method: 'POST',
        body: JSON.stringify({ userId: subFaculty.id, message: `${currentUser.name} requested duty replacement.`, type: 'info', time: new Date().toISOString(), read: false })
      });
    }
    await loadAllData();
    renderAll();
    dom.leaveForm.reset();
    document.getElementById('custom-substitute-name').style.display = 'none';
    showToast('Application submitted', 'success');
    switchTab('dashboard-view', document.querySelector('[data-target="dashboard-view"]'));
    await logAction(currentUser.name, 'Leave Application', `${type} submitted`);
  }
}

async function handleDutyAction(requestId, action) {
  const res = await apiFetch(`/leave-requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify({ substituteStatus: action })
  });

  if (res && res.success) {
    const req = leaveRequests.find(r => r.id === requestId);
    await apiFetch('/notifications', {
      method: 'POST',
      body: JSON.stringify({ userId: req.facultyId, message: `${currentUser.name} ${action} duty.`, type: action === 'Accepted' ? 'success' : 'danger', time: new Date().toISOString(), read: false })
    });
    await loadAllData();
    renderAll();
    showToast(`Duty ${action}`, action === 'Accepted' ? 'success' : 'error');
  }
}

async function updateWorkflow(requestId, level, decision) {
  const req = leaveRequests.find(r => r.id === requestId);
  const update = { workflow: { ...req.workflow, [level]: decision } };
  
  if (decision === 'Rejected') {
    update.status = 'Rejected';
  } else if (update.workflow.hod === 'Approved' && update.workflow.principal === 'Approved') {
    update.status = 'Approved';
    // Balance deduction logic would ideally happen on backend
  }

  const res = await apiFetch(`/leave-requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify(update)
  });

  if (res && res.success) {
    if (update.status) {
        await apiFetch('/notifications', {
            method: 'POST',
            body: JSON.stringify({ userId: req.facultyId, message: `Leave ${update.status} by ${level.toUpperCase()}.`, type: update.status === 'Approved' ? 'success' : 'danger', time: new Date().toISOString(), read: false })
        });
    }
    await loadAllData();
    renderAll();
    showToast(`Request ${decision}`, 'success');
  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  const update = {
    name: document.getElementById('prof-name').value,
    email: document.getElementById('prof-email').value,
    phone: document.getElementById('prof-phone').value
  };

  const res = await apiFetch(`/faculty/${currentUser.id}`, {
    method: 'PATCH',
    body: JSON.stringify(update)
  });

  if (res && res.success) {
    currentUser = res.user;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    await loadAllData();
    updateUserUI();
    showToast('Profile updated', 'success');
  }
}

// --- 7. UI RENDERING ---
function showApp() {
  dom.loginScreen.style.display = 'none';
  dom.appShell.style.display = 'grid';
  document.body.classList.remove('login-page');
  updateUserUI();
  renderAll();
}

function showLogin() {
  dom.loginScreen.style.display = 'flex';
  dom.appShell.style.display = 'none';
  document.body.classList.add('login-page');
}

function updateUserUI() {
  document.getElementById('user-role-label').textContent = currentUser.role;
  document.getElementById('nav-name').textContent = currentUser.name;
  document.getElementById('nav-dept').textContent = currentUser.dept;
  const initials = currentUser.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  document.getElementById('nav-avatar').textContent = initials;
  document.getElementById('hod-nav').style.display = (['HOD', 'Principal', 'Admin'].includes(currentUser.role)) ? 'block' : 'none';
  document.getElementById('admin-nav').style.display = (currentUser.role === 'Admin') ? 'block' : 'none';
  
  // Profile Pre-fill
  document.getElementById('profile-avatar-large').textContent = initials;
  document.getElementById('profile-name-large').textContent = currentUser.name;
  document.getElementById('profile-role-large').textContent = currentUser.role;
  document.getElementById('profile-id-text').textContent = currentUser.id;
  document.getElementById('profile-dept-text').textContent = currentUser.dept;
  document.getElementById('prof-name').value = currentUser.name;
  document.getElementById('prof-email').value = currentUser.email || '';
  document.getElementById('prof-phone').value = currentUser.phone || '';
}

function renderAll() {
  renderBalances();
  renderApprovals();
  renderHistory();
  renderDashboard();
  populateSubstitutes();
  renderNotifications();
  renderDutyRequests();
  renderCalendar();
  renderDepartments();
  renderAuditLogs();
}

function renderBalances() {
  if (currentUser.role === 'Admin') return;
  document.getElementById('cl-balance').textContent = currentUser.cl || 0;
  document.getElementById('sl-balance').textContent = currentUser.sl || 0;
  document.getElementById('el-balance').textContent = currentUser.el || 0;
  document.getElementById('total-applied').textContent = leaveRequests.filter(r => r.facultyId === currentUser.id).length;
}

function renderApprovals() {
  dom.approvalsTable.innerHTML = '';
  const valid = leaveRequests.filter(r => r.status === 'Pending' && (r.substituteStatus === 'Accepted' || r.substituteStatus === 'Not Required'));
  let toApprove = [];
  if (currentUser.role === 'HOD') toApprove = valid.filter(r => r.dept === currentUser.dept && r.workflow.hod === 'Pending');
  else if (currentUser.role === 'Principal') toApprove = valid.filter(r => r.workflow.hod === 'Approved' && r.workflow.principal === 'Pending');
  else if (currentUser.role === 'Admin') toApprove = valid.filter(r => r.workflow.principal === 'Approved' && r.workflow.admin === 'Pending');

  if (toApprove.length === 0) {
    dom.approvalsTable.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;">No pending approvals.</td></tr>';
    return;
  }
  toApprove.forEach(r => {
    dom.approvalsTable.innerHTML += `
      <tr>
        <td><strong>${r.facultyName}</strong><br><small>${r.dept}</small></td>
        <td>${r.type}<br><small>${r.durType} | ${r.startDate}</small></td>
        <td><span class="status-pill status-${r.substituteStatus.toLowerCase().replace(' ', '-')}">${r.substituteName}</span></td>
        <td><div class="workflow-steps"><span class="step-pill ${r.workflow.hod.toLowerCase()}">HOD</span><span class="step-pill ${r.workflow.principal.toLowerCase()}">PRIN</span></div></td>
        <td><div class="actions-cell">
          <button class="btn-icon approve" onclick="updateWorkflow('${r.id}', '${currentUser.role.toLowerCase()}', 'Approved')"><i data-lucide="check"></i></button>
          <button class="btn-icon reject" onclick="updateWorkflow('${r.id}', '${currentUser.role.toLowerCase()}', 'Rejected')"><i data-lucide="x"></i></button>
        </div></td>
      </tr>`;
  });
  lucide.createIcons();
}

function renderHistory() {
  dom.historyTable.innerHTML = '';
  const my = (currentUser.role === 'Admin') ? leaveRequests : leaveRequests.filter(r => r.facultyId === currentUser.id);
  if (my.length === 0) { dom.historyTable.innerHTML = '<tr><td colspan="8" style="text-align:center;">No records.</td></tr>'; return; }
  my.forEach(r => {
    dom.historyTable.innerHTML += `
      <tr>
        <td>${r.id}</td>
        <td>${r.type}<br><small>${r.durType}</small></td>
        <td>${calculateDays(r.startDate, r.endDate, r.durType)} d</td>
        <td><span class="status-pill status-${r.substituteStatus.toLowerCase().replace(' ', '-')}">${r.substituteName}</span></td>
        <td><span class="step-pill ${r.workflow.hod.toLowerCase()}">${r.workflow.hod}</span></td>
        <td><span class="step-pill ${r.workflow.principal.toLowerCase()}">${r.workflow.principal}</span></td>
        <td><span class="status-pill status-${r.status.toLowerCase()}">${r.status}</span></td>
        <td>${r.status === 'Pending' ? `<button class="btn-icon cancel" onclick="cancelLeave('${r.id}')"><i data-lucide="x-circle"></i></button>` : ''}</td>
      </tr>`;
  });
  lucide.createIcons();
}

function renderNotifications() {
  const badge = document.getElementById('nav-notif-badge');
  const unread = notifications.filter(n => !n.read).length;
  badge.style.display = unread > 0 ? 'inline-block' : 'none';
  badge.textContent = unread;
  dom.notifList.innerHTML = notifications.length === 0 ? '<p style="text-align:center;padding:2rem;">No notifications.</p>' : '';
  notifications.forEach(n => {
    dom.notifList.innerHTML += `
      <div class="notification-item ${n.read ? '' : 'unread'}">
        <div class="notif-icon ${n.type}"><i data-lucide="bell"></i></div>
        <div class="notif-content"><h4>Alert</h4><p>${n.message}</p><span class="notif-time">${new Date(n.time).toLocaleString()}</span></div>
      </div>`;
  });
  lucide.createIcons();
}

function renderDutyRequests() {
  const my = leaveRequests.filter(r => r.substituteId === currentUser.id && r.substituteStatus === 'Pending' && r.status === 'Pending');
  const badge = document.getElementById('nav-duty-badge');
  badge.style.display = my.length > 0 ? 'inline-block' : 'none';
  badge.textContent = my.length;
  dom.dutyList.innerHTML = my.length === 0 ? '<p style="text-align:center;padding:2rem;">No duty requests.</p>' : '';
  my.forEach(r => {
    dom.dutyList.innerHTML += `
      <div class="duty-request-item unread">
        <div class="duty-icon"><i data-lucide="user-plus"></i></div>
        <div class="duty-content"><h4>Duty Request</h4><p>${r.facultyName} needs cover for ${r.type}.</p>
          <div class="duty-actions">
            <button class="btn-primary" onclick="handleDutyAction('${r.id}', 'Accepted')">Accept</button>
            <button class="btn-outline danger" onclick="handleDutyAction('${r.id}', 'Declined')">Decline</button>
          </div>
        </div>
      </div>`;
  });
  lucide.createIcons();
}

function renderDashboard() {
  const recent = leaveRequests.filter(r => r.facultyId === currentUser.id).slice(0, 4);
  dom.dashboardHistory.innerHTML = recent.length === 0 ? '<tr><td colspan="4">No activity.</td></tr>' : '';
  recent.forEach(r => {
    dom.dashboardHistory.innerHTML += `<tr><td>${new Date(r.submittedAt).toLocaleDateString()}</td><td>${r.type}</td><td>${calculateDays(r.startDate, r.endDate, r.durType)} d</td><td><span class="status-pill status-${r.status.toLowerCase()}">${r.status}</span></td></tr>`;
  });
}

function renderCalendar() {
  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();
  dom.calMonthYear.textContent = currentCalendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  dom.calendarGrid.innerHTML = '';
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for(let i = 0; i < firstDay; i++) dom.calendarGrid.innerHTML += `<div class="calendar-day empty"></div>`;
  for(let i = 1; i <= daysInMonth; i++) {
    const dStr = `${year}-${String(month+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`;
    const evts = leaveRequests.filter(r => r.dept === currentUser.dept && r.status === 'Approved' && dStr >= r.startDate && dStr <= r.endDate);
    let html = evts.map(e => `<div class="cal-event approved">${e.facultyName.split(' ')[0]}</div>`).join('');
    dom.calendarGrid.innerHTML += `<div class="calendar-day"><div class="day-number">${i}</div><div class="day-events">${html}</div></div>`;
  }
}

function renderDepartments() {
    dom.deptTable.innerHTML = departments.map(d => `<tr><td><strong>${d.name}</strong></td><td>${d.hod}</td><td>${facultyMembers.filter(f => f.dept === d.name).length}</td><td><button class="btn-icon"><i data-lucide="edit-2"></i></button></td></tr>`).join('');
    lucide.createIcons();
}

function renderAuditLogs() {
  if(!dom.auditTable) return;
  dom.auditTable.innerHTML = auditLogs.map(l => `<tr><td>${l.timestamp}</td><td><strong>${l.user}</strong></td><td><span class="step-pill">${l.action}</span></td><td>${l.details}</td></tr>`).join('');
}

function populateSubstitutes() {
  const options = facultyMembers.filter(f => f.id !== currentUser.id && f.dept === currentUser.dept).map(f => `<option value="${f.name}">${f.name}</option>`).join('');
  dom.substituteSelect.innerHTML = '<option value="">Choose replacement...</option><option value="OTHER">-- Add Custom Name --</option>' + options;
}

// --- 8. HELPERS ---
function switchTab(id, link) {
  dom.navLinks.forEach(l => l.classList.remove('active'));
  link.classList.add('active');
  dom.tabContents.forEach(c => c.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.getElementById('view-title').textContent = link.innerText.trim();
  if(id === 'calendar-view') renderCalendar();
  if(id === 'notifications-view') renderNotifications();
  if(id === 'duty-requests-view') renderDutyRequests();
  if(id === 'audit-view') renderAuditLogs();
}

function calculateDays(s, e, dur = 'Full Day') {
  if (dur !== 'Full Day') return 0.5;
  if (!s || !e) return 0;
  return Math.ceil(Math.abs(new Date(e) - new Date(s)) / 86400000) + 1;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('mobile-open');
  document.getElementById('sidebar-overlay').classList.toggle('active');
}

function checkConflicts() {
  const start = document.getElementById('start-date').value;
  const end = document.getElementById('end-date').value;
  if (!start || !end) return;
  const onLeave = leaveRequests.filter(r => (r.status === 'Approved' || r.status === 'Pending') && r.dept === currentUser.dept && (new Date(start) <= new Date(r.endDate) && new Date(end) >= new Date(r.startDate)));
  const alert = document.getElementById('conflict-alert');
  if (onLeave.length > 0) {
    alert.style.display = 'flex';
    document.getElementById('conflict-msg').textContent = `${onLeave.length} staff member(s) already on leave.`;
  } else alert.style.display = 'none';
}

function exportHistoryCSV() {
    let csv = "ID,Type,Duration,Start Date,End Date,Status\n";
    leaveRequests.filter(r => r.facultyId === currentUser.id).forEach(r => csv += `${r.id},${r.type},${calculateDays(r.startDate, r.endDate, r.durType)},${r.startDate},${r.endDate},${r.status}\n`);
    const link = document.createElement("a");
    link.href = encodeURI("data:text/csv;charset=utf-8," + csv);
    link.download = "history.csv";
    link.click();
}

function showToast(msg, type = 'info') {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

init();