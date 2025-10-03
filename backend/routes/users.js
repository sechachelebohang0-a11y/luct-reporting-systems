const express = require('express');
const { pool } = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get users by role
router.get('/role/:role', auth, requireRole(['program_leader', 'principal_lecturer']), async (req, res) => {
  try {
    const { role } = req.params;
    const { faculty, department } = req.query;

    let query = `
      SELECT id, name, email, role, faculty, department, phone, created_at
      FROM users 
      WHERE role = ? AND is_active = TRUE
    `;
    
    const params = [role];

    // Filter by faculty
    if (faculty) {
      query += ` AND faculty = ?`;
      params.push(faculty);
    }

    // Filter by department
    if (department) {
      query += ` AND department = ?`;
      params.push(department);
    }

    query += ` ORDER BY name ASC`;

    const [users] = await pool.execute(query, params);

    res.json({
      success: true,
      users
    });

  } catch (error) {
    console.error('Get users by role error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// Get user profile
router.get('/profile', auth, async (req, res) => {
  try {
    const [users] = await pool.execute(
      `SELECT 
        id, name, email, role, faculty, department, phone, created_at, updated_at
       FROM users 
       WHERE id = ?`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: users[0]
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile'
    });
  }
});

// Update user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, phone, faculty, department } = req.body;

    await pool.execute(
      `UPDATE users 
       SET name = ?, phone = ?, faculty = ?, department = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, phone, faculty, department, req.user.id]
    );

    // Get updated user
    const [users] = await pool.execute(
      'SELECT id, name, email, role, faculty, department, phone, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: users[0]
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
});

// Get faculties
router.get('/faculties/list', auth, async (req, res) => {
  try {
    const [faculties] = await pool.execute(
      'SELECT id, faculty_code, faculty_name, dean_name FROM faculties ORDER BY faculty_name'
    );

    res.json({
      success: true,
      faculties
    });

  } catch (error) {
    console.error('Get faculties error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch faculties'
    });
  }
});

// Get departments
router.get('/departments/list', auth, async (req, res) => {
  try {
    const { faculty_id } = req.query;

    let query = `
      SELECT d.*, f.faculty_name 
      FROM departments d
      JOIN faculties f ON d.faculty_id = f.id
      WHERE 1=1
    `;
    
    const params = [];

    if (faculty_id) {
      query += ` AND d.faculty_id = ?`;
      params.push(faculty_id);
    }

    query += ` ORDER BY d.department_name ASC`;

    const [departments] = await pool.execute(query, params);

    res.json({
      success: true,
      departments
    });

  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch departments'
    });
  }
});

// Get programs
router.get('/programs/list', auth, async (req, res) => {
  try {
    const { department_id } = req.query;

    let query = `
      SELECT p.*, d.department_name, f.faculty_name
      FROM programs p
      JOIN departments d ON p.department_id = d.id
      JOIN faculties f ON d.faculty_id = f.id
      WHERE 1=1
    `;
    
    const params = [];

    if (department_id) {
      query += ` AND p.department_id = ?`;
      params.push(department_id);
    }

    query += ` ORDER BY p.program_name ASC`;

    const [programs] = await pool.execute(query, params);

    res.json({
      success: true,
      programs
    });

  } catch (error) {
    console.error('Get programs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch programs'
    });
  }
});

// Get user statistics (for dashboard)
router.get('/stats', auth, async (req, res) => {
  try {
    let stats = {};

    if (req.user.role === 'lecturer') {
      // Lecturer statistics
      const [reportStats] = await pool.execute(
        `SELECT 
          COUNT(*) as total_reports,
          SUM(actual_students_present) as total_students_taught,
          AVG(actual_students_present / total_registered_students) * 100 as avg_attendance_rate
         FROM reports 
         WHERE lecturer_id = ?`,
        [req.user.id]
      );

      const [courseStats] = await pool.execute(
        `SELECT COUNT(DISTINCT course_id) as total_courses
         FROM course_assignments 
         WHERE lecturer_id = ? AND is_active = TRUE`,
        [req.user.id]
      );

      const [ratingStats] = await pool.execute(
        `SELECT AVG(r.rating) as avg_rating
         FROM ratings r
         JOIN reports rep ON r.report_id = rep.id
         WHERE rep.lecturer_id = ?`,
        [req.user.id]
      );

      stats = {
        ...reportStats[0],
        ...courseStats[0],
        ...ratingStats[0]
      };
    } else if (req.user.role === 'principal_lecturer') {
      // Principal lecturer statistics
      const [facultyStats] = await pool.execute(
        `SELECT 
          COUNT(*) as total_reports,
          COUNT(DISTINCT r.lecturer_id) as total_lecturers,
          AVG(r.actual_students_present / r.total_registered_students) * 100 as avg_attendance_rate
         FROM reports r
         JOIN faculties f ON r.faculty_id = f.id
         WHERE f.id IN (SELECT faculty_id FROM course_assignments WHERE principal_lecturer_id = ?)`,
        [req.user.id]
      );

      stats = facultyStats[0];
    } else if (req.user.role === 'program_leader') {
      // Program leader statistics
      const [programStats] = await pool.execute(
        `SELECT 
          COUNT(*) as total_reports,
          COUNT(DISTINCT r.lecturer_id) as total_lecturers,
          COUNT(DISTINCT r.course_id) as total_courses
         FROM reports r
         JOIN courses c ON r.course_id = c.id
         WHERE c.program_leader_id = ?`,
        [req.user.id]
      );

      stats = programStats[0];
    }

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics'
    });
  }
});

module.exports = router;