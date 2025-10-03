const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId }, 
    process.env.JWT_SECRET, 
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

// Hash password
const hashPassword = async (password) => {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
};

// Compare password
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

// Format database results
const formatReport = (report) => {
  return {
    ...report,
    attendance_percentage: Math.round((report.actual_students_present / report.total_registered_students) * 100)
  };
};

// Simple CSV export (we'll add Excel later)
const generateCSVReport = (reports) => {
  const headers = ['ID', 'Week', 'Date', 'Faculty', 'Class', 'Course', 'Lecturer', 'Students Present', 'Total Students', 'Attendance %', 'Venue', 'Topic', 'Status'];
  
  const csvRows = reports.map(report => [
    report.id,
    report.week_of_reporting,
    report.date_of_lecture,
    report.faculty_name,
    report.class_name,
    report.course_name,
    report.lecturer_name,
    report.actual_students_present,
    report.total_registered_students,
    `${Math.round((report.actual_students_present / report.total_registered_students) * 100)}%`,
    report.venue,
    report.topic_taught,
    report.status
  ]);

  return [headers, ...csvRows].map(row => row.join(',')).join('\n');
};

module.exports = {
  generateToken,
  hashPassword,
  comparePassword,
  generateCSVReport,
  formatReport
};