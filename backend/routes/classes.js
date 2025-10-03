const express = require('express');
const { pool } = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all classes
router.get('/', auth, async (req, res) => {
  try {
    const { search, faculty_id, program_id, academic_year } = req.query;

    let query = `
      SELECT 
        c.*,
        f.faculty_name,
        p.program_name
      FROM classes c
      JOIN faculties f ON c.faculty_id = f.id
      JOIN programs p ON c.program_id = p.id
      WHERE 1=1
    `;
    
    const params = [];

    // Role-based filtering
    if (req.user.role === 'lecturer') {
      query += ` AND c.id IN (
        SELECT class_id FROM course_assignments WHERE lecturer_id = ? AND is_active = TRUE
      )`;
      params.push(req.user.id);
    }

    // Search functionality
    if (search) {
      query += ` AND (c.class_name LIKE ? OR c.class_code LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    // Faculty filter
    if (faculty_id) {
      query += ` AND c.faculty_id = ?`;
      params.push(faculty_id);
    }

    // Program filter
    if (program_id) {
      query += ` AND c.program_id = ?`;
      params.push(program_id);
    }

    // Academic year filter
    if (academic_year) {
      query += ` AND c.academic_year = ?`;
      params.push(academic_year);
    }

    query += ` ORDER BY c.academic_year DESC, c.class_name ASC`;

    const [classes] = await pool.execute(query, params);

    res.json({
      success: true,
      classes
    });

  } catch (error) {
    console.error('Get classes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch classes'
    });
  }
});

// Get class by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const [classes] = await pool.execute(
      `SELECT 
        c.*,
        f.faculty_name,
        p.program_name
       FROM classes c
       JOIN faculties f ON c.faculty_id = f.id
       JOIN programs p ON c.program_id = p.id
       WHERE c.id = ?`,
      [req.params.id]
    );

    if (classes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Get class schedules
    const [schedules] = await pool.execute(
      'SELECT * FROM class_schedules WHERE class_id = ? ORDER BY day_of_week, start_time',
      [req.params.id]
    );

    // Get course assignments for this class
    const [assignments] = await pool.execute(
      `SELECT 
        ca.*,
        cr.course_code,
        cr.course_name,
        u.name as lecturer_name
       FROM course_assignments ca
       JOIN courses cr ON ca.course_id = cr.id
       JOIN users u ON ca.lecturer_id = u.id
       WHERE ca.class_id = ? AND ca.is_active = TRUE`,
      [req.params.id]
    );

    res.json({
      success: true,
      class: {
        ...classes[0],
        schedules,
        assignments
      }
    });

  } catch (error) {
    console.error('Get class error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class'
    });
  }
});

// Create new class (Program Leader only)
router.post('/', auth, requireRole(['program_leader']), async (req, res) => {
  try {
    const {
      class_code,
      class_name,
      faculty_id,
      program_id,
      academic_year,
      semester,
      total_registered_students
    } = req.body;

    // Check if class code already exists
    const [existingClasses] = await pool.execute(
      'SELECT id FROM classes WHERE class_code = ?',
      [class_code]
    );

    if (existingClasses.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Class with this code already exists'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO classes 
       (class_code, class_name, faculty_id, program_id, academic_year, semester, total_registered_students) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [class_code, class_name, faculty_id, program_id, academic_year, semester, total_registered_students]
    );

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      classId: result.insertId
    });

  } catch (error) {
    console.error('Create class error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create class'
    });
  }
});

// Add class schedule
router.post('/:id/schedules', auth, requireRole(['program_leader']), async (req, res) => {
  try {
    const { venue, day_of_week, start_time, end_time } = req.body;

    const [result] = await pool.execute(
      `INSERT INTO class_schedules 
       (class_id, venue, day_of_week, start_time, end_time) 
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.id, venue, day_of_week, start_time, end_time]
    );

    res.status(201).json({
      success: true,
      message: 'Class schedule added successfully',
      scheduleId: result.insertId
    });

  } catch (error) {
    console.error('Add class schedule error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add class schedule'
    });
  }
});

// Get class reports
router.get('/:id/reports', auth, async (req, res) => {
  try {
    const [reports] = await pool.execute(
      `SELECT 
        r.*,
        cr.course_code,
        cr.course_name,
        u.name as lecturer_name
       FROM reports r
       JOIN courses cr ON r.course_id = cr.id
       JOIN users u ON r.lecturer_id = u.id
       WHERE r.class_id = ?
       ORDER BY r.date_of_lecture DESC`,
      [req.params.id]
    );

    res.json({
      success: true,
      reports
    });

  } catch (error) {
    console.error('Get class reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class reports'
    });
  }
});

module.exports = router;