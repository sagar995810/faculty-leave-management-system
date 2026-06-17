const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;
const dbFile = path.join(__dirname, 'db.json');

function createDefaultData() {
  return {
    facultyMembers: [
      { id: 'FAC101', name: 'Dr. Ramesh Kumar', dept: 'Computer Science', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'ramesh@college.edu', phone: '9876543210' },
      { id: 'FAC102', name: 'Prof. Anitha Singh', dept: 'Electronics', role: 'HOD', cl: 12, sl: 10, el: 30, email: 'anitha@college.edu', phone: '9876543211' },
      { id: 'FAC103', name: 'Dr. Vikram Seth', dept: 'Mathematics', role: 'Principal', cl: 12, sl: 10, el: 30, email: 'vikram@college.edu', phone: '9876543212' },
      { id: 'FAC104', name: 'Admin User', dept: 'Administration', role: 'Admin', cl: 12, sl: 10, el: 30, email: 'admin@college.edu', phone: '9876543213' },
      { id: 'FAC105', name: 'Dr. Sunita Sharma', dept: 'Computer Science', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'sunita@college.edu', phone: '9876543214' },
      { id: 'FAC106', name: 'Prof. Manoj Verma', dept: 'Computer Science', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'manoj@college.edu', phone: '9876543215' },
      { id: 'FAC107', name: 'Dr. Janaki Iyer', dept: 'Electronics', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'janaki@college.edu', phone: '9876543216' },
      { id: 'FAC108', name: 'Dr. K. Reddy', dept: 'Mathematics', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'reddy@college.edu', phone: '9876543217' },
      { id: 'FAC109', name: 'Ms. L. Dsouza', dept: 'Administration', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'dsouza@college.edu', phone: '9876543218' },
      { id: 'FAC110', name: 'Dr. Amit Trivedi', dept: 'Computer Science', role: 'HOD', cl: 12, sl: 10, el: 30, email: 'amit@college.edu', phone: '9876543219' },
      { id: 'FAC111', name: 'Prof. Sneha Rao', dept: 'Physics', role: 'HOD', cl: 12, sl: 10, el: 30, email: 'sneha@college.edu', phone: '9876543220' },
      { id: 'FAC112', name: 'Mr. Rahul Gupta', dept: 'Physics', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'rahul@college.edu', phone: '9876543221' },
      { id: 'FAC113', name: 'Dr. Priya Nair', dept: 'Chemistry', role: 'HOD', cl: 12, sl: 10, el: 30, email: 'priya@college.edu', phone: '9876543222' },
      { id: 'FAC114', name: 'Prof. Suresh Babu', dept: 'Chemistry', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'suresh@college.edu', phone: '9876543223' },
      { id: 'FAC115', name: 'Dr. Arjun Singh', dept: 'Mechanical', role: 'HOD', cl: 12, sl: 10, el: 30, email: 'arjun@college.edu', phone: '9876543224' },
      { id: 'FAC116', name: 'Prof. Lakshmi P.', dept: 'Mechanical', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'lakshmi@college.edu', phone: '9876543225' },
      { id: 'FAC117', name: 'Dr. Vikas Khanna', dept: 'Civil', role: 'HOD', cl: 12, sl: 10, el: 30, email: 'vikas@college.edu', phone: '9876543226' },
      { id: 'FAC118', name: 'Prof. Savita Patil', dept: 'Civil', role: 'Faculty', cl: 12, sl: 10, el: 30, email: 'savita@college.edu', phone: '9876543227' }
    ],
    departments: [
      { id: 'D1', name: 'Computer Science', hod: 'Dr. Amit Trivedi' },
      { id: 'D2', name: 'Electronics', hod: 'Prof. Anitha Singh' },
      { id: 'D3', name: 'Mathematics', hod: 'Dr. Vikram Seth' },
      { id: 'D4', name: 'Physics', hod: 'Prof. Sneha Rao' },
      { id: 'D5', name: 'Chemistry', hod: 'Dr. Priya Nair' },
      { id: 'D6', name: 'Mechanical', hod: 'Dr. Arjun Singh' },
      { id: 'D7', name: 'Civil', hod: 'Dr. Vikas Khanna' },
      { id: 'D8', name: 'Administration', hod: 'Admin User' }
    ],
    leaveRequests: [],
    notifications: [],
    auditLogs: []
  };
}

function loadDatabase() {
  try {
    const raw = fs.readFileSync(dbFile, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    const defaultData = createDefaultData();
    fs.writeFileSync(dbFile, JSON.stringify(defaultData, null, 2), 'utf-8');
    return defaultData;
  }
}

function saveDatabase(data) {
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2), 'utf-8');
}

const db = loadDatabase();

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

app.post('/api/login', (req, res) => {
  const { id, role } = req.body;
  const user = db.facultyMembers.find((item) => item.id === id && item.role === role);
  if (user) {
    return res.json({ success: true, user });
  }
  return res.status(401).json({ success: false, message: 'Invalid credentials' });
});

app.get('/api/faculty', (req, res) => {
  res.json(db.facultyMembers);
});

app.get('/api/departments', (req, res) => {
  res.json(db.departments);
});

app.get('/api/leave-requests', (req, res) => {
  const sorted = [...db.leaveRequests].sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  res.json(sorted);
});

app.post('/api/leave-requests', (req, res) => {
  const request = req.body;
  db.leaveRequests.push(request);
  saveDatabase(db);
  res.json({ success: true });
});

app.patch('/api/leave-requests/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  const request = db.leaveRequests.find((item) => item.id === id);
  if (!request) {
    return res.status(404).json({ success: false, message: 'Leave request not found' });
  }

  if (updates.substituteStatus) request.substituteStatus = updates.substituteStatus;
  if (updates.status) request.status = updates.status;
  if (updates.workflow) {
    request.workflow = request.workflow || {};
    if (updates.workflow.hod) request.workflow.hod = updates.workflow.hod;
    if (updates.workflow.principal) request.workflow.principal = updates.workflow.principal;
    if (updates.workflow.admin) request.workflow.admin = updates.workflow.admin;
  }

  saveDatabase(db);
  res.json({ success: true });
});

app.get('/api/notifications/:userId', (req, res) => {
  const userNotifications = db.notifications
    .filter((item) => item.userId === req.params.userId)
    .sort((a, b) => new Date(b.time) - new Date(a.time));
  res.json(userNotifications);
});

app.post('/api/notifications', (req, res) => {
  db.notifications.push(req.body);
  saveDatabase(db);
  res.json({ success: true });
});

app.delete('/api/notifications/:userId', (req, res) => {
  db.notifications = db.notifications.filter((item) => item.userId !== req.params.userId);
  saveDatabase(db);
  res.json({ success: true });
});

app.get('/api/audit-logs', (req, res) => {
  const sorted = [...db.auditLogs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(sorted);
});

app.post('/api/audit-logs', (req, res) => {
  db.auditLogs.push(req.body);
  saveDatabase(db);
  res.json({ success: true });
});

app.delete('/api/audit-logs', (req, res) => {
  db.auditLogs = [];
  saveDatabase(db);
  res.json({ success: true });
});

app.patch('/api/faculty/:id', (req, res) => {
  const { id } = req.params;
  const { name, email, phone } = req.body;
  const user = db.facultyMembers.find((item) => item.id === id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  if (name) user.name = name;
  if (email) user.email = email;
  if (phone) user.phone = phone;
  saveDatabase(db);
  res.json({ success: true, user });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});