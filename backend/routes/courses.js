const express = require('express');
const { pool } = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all courses
router.get('/', auth, async (req, res) => {
  try {
    const { search, program_id, faculty_id } = req.query;

    let query = `
      SELECT 
        c.*,
        p.program_name,
        f.faculty_name,
        u.name as program_leader_name
      FROM courses c
      LEFT JOIN programs p ON c.program_id = p.id
      LEFT JOIN faculties f ON c.faculty_id = f.id
      LEFT JOIN users u ON c.program_leader_id = u.id
      WHERE 1=1
    `;
    
    const params = [];

    // Search functionality
    if (search) {
      query += ` AND (c.course_name LIKE ? OR c.course_code LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    // Program filter
    if (program_id) {
      query += ` AND c.program_id = ?`;
      params.push(program_id);
    }

    // Faculty filter
    if (faculty_id) {
      query += ` AND c.faculty_id = ?`;
      params.push(faculty_id);
    }

    query += ` ORDER BY c.course_code ASC`;

    const [courses] = await pool.execute(query, params);

    res.json({
      success: true,
      courses
    });

  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses'
    });
  }
});

// Get course by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const [courses] = await pool.execute(
      `SELECT 
        c.*,
        p.program_name,
        f.faculty_name,
        u.name as program_leader_name
       FROM courses c
       LEFT JOIN programs p ON c.program_id = p.id
       LEFT JOIN faculties f ON c.faculty_id = f.id
       LEFT JOIN users u ON c.program_leader_id = u.id
       WHERE c.id = ?`,
      [req.params.id]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    res.json({
      success: true,
      course: courses[0]
    });

  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course'
    });
  }
});

// Create new course (Program Leader only)
router.post('/', auth, requireRole(['program_leader']), async (req, res) => {
  try {
    const {
      course_code,
      course_name,
      credits,
      semester,
      program_id,
      faculty_id,
      course_description
    } = req.body;

    // Check if course code already exists
    const [existingCourses] = await pool.execute(
      'SELECT id FROM courses WHERE course_code = ?',
      [course_code]
    );

    if (existingCourses.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Course with this code already exists'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO courses 
       (course_code, course_name, credits, semester, program_id, faculty_id, course_description, program_leader_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [course_code, course_name, credits, semester, program_id, faculty_id, course_description, req.user.id]
    );

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      courseId: result.insertId
    });

  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create course'
    });
  }
});

// Assign lecturer to course
router.post('/:id/assign', auth, requireRole(['program_leader']), async (req, res) => {
  try {
    const { lecturer_id, class_id, principal_lecturer_id, academic_year, semester } = req.body;

    // Verify lecturer exists and has correct role
    const [lecturers] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND role = "lecturer"',
      [lecturer_id]
    );

    if (lecturers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Lecturer not found'
      });
    }

    // Verify principal lecturer exists and has correct role
    const [principalLecturers] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND role = "principal_lecturer"',
      [principal_lecturer_id]
    );

    if (principalLecturers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Principal lecturer not found'
      });
    }

    // Check if assignment already exists
    const [existingAssignments] = await pool.execute(
      `SELECT id FROM course_assignments 
       WHERE course_id = ? AND lecturer_id = ? AND class_id = ? AND academic_year = ? AND semester = ?`,
      [req.params.id, lecturer_id, class_id, academic_year, semester]
    );

    if (existingAssignments.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Course assignment already exists'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO course_assignments 
       (course_id, lecturer_id, class_id, principal_lecturer_id, academic_year, semester, assigned_date) 
       VALUES (?, ?, ?, ?, ?, ?, CURDATE())`,
      [req.params.id, lecturer_id, class_id, principal_lecturer_id, academic_year, semester]
    );

    res.status(201).json({
      success: true,
      message: 'Lecturer assigned to course successfully',
      assignmentId: result.insertId
    });

  } catch (error) {
    console.error('Assign course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign lecturer to course'
    });
  }
});

// Get course assignments
router.get('/:id/assignments', auth, async (req, res) => {
  try {
    const [assignments] = await pool.execute(
      `SELECT 
        ca.*,
        u.name as lecturer_name,
        pl.name as principal_lecturer_name,
        c.class_name,
        cr.course_name
       FROM course_assignments ca
       JOIN users u ON ca.lecturer_id = u.id
       JOIN users pl ON ca.principal_lecturer_id = pl.id
       JOIN classes c ON ca.class_id = c.id
       JOIN courses cr ON ca.course_id = cr.id
       WHERE ca.course_id = ? AND ca.is_active = TRUE
       ORDER BY ca.academic_year DESC, ca.semester ASC`,
      [req.params.id]
    );

    res.json({
      success: true,
      assignments
    });

  } catch (error) {
    console.error('Get course assignments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course assignments'
    });
  }
});

module.exports = router;