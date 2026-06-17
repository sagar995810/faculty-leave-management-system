-- Create Database
CREATE DATABASE IF NOT EXISTS faculty_lms;
USE faculty_lms;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    dept VARCHAR(100),
    role VARCHAR(50),
    cl INT DEFAULT 12,
    sl INT DEFAULT 10,
    el INT DEFAULT 30,
    email VARCHAR(100),
    phone VARCHAR(20),
    password VARCHAR(255) DEFAULT 'password'
);

-- Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    hod VARCHAR(100)
);

-- Leave Requests Table
CREATE TABLE IF NOT EXISTS leave_requests (
    id VARCHAR(50) PRIMARY KEY,
    facultyId VARCHAR(50),
    facultyName VARCHAR(100),
    dept VARCHAR(100),
    type VARCHAR(50),
    durType VARCHAR(50),
    startDate DATE,
    endDate DATE,
    substituteId VARCHAR(50),
    substituteName VARCHAR(100),
    substituteStatus VARCHAR(50),
    reason TEXT,
    status VARCHAR(50),
    workflow_hod VARCHAR(50),
    workflow_principal VARCHAR(50),
    workflow_admin VARCHAR(50),
    submittedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (facultyId) REFERENCES users(id)
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    userId VARCHAR(50),
    message TEXT,
    type VARCHAR(50),
    time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (userId) REFERENCES users(id)
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user VARCHAR(100),
    action VARCHAR(100),
    details TEXT
);

-- Insert Initial Faculty Members
INSERT INTO users (id, name, dept, role, cl, sl, el, email, phone) VALUES
('FAC101', 'Dr. Ramesh Kumar', 'Computer Science', 'Faculty', 12, 10, 30, 'ramesh@college.edu', '9876543210'),
('FAC102', 'Prof. Anitha Singh', 'Electronics', 'HOD', 12, 10, 30, 'anitha@college.edu', '9876543211'),
('FAC103', 'Dr. Vikram Seth', 'Mathematics', 'Principal', 12, 10, 30, 'vikram@college.edu', '9876543212'),
('FAC104', 'Admin User', 'Administration', 'Admin', 12, 10, 30, 'admin@college.edu', '9876543213'),
('FAC110', 'Dr. Amit Trivedi', 'Computer Science', 'HOD', 12, 10, 30, 'amit@college.edu', '9876543219');

-- Insert Initial Departments
INSERT INTO departments (id, name, hod) VALUES
('D1', 'Computer Science', 'Dr. Amit Trivedi'),
('D2', 'Electronics', 'Prof. Anitha Singh'),
('D3', 'Mathematics', 'Dr. Vikram Seth'),
('D8', 'Administration', 'Admin User');
