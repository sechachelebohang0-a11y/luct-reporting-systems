const express = require('express');
const { pool } = require('../config/database');
const { auth, requireRole } = require('../middleware/auth');
const { validateReport, handleValidationErrors } = require('../middleware/validation');
const { generateExcelReport, formatReport } = require('../utils/helpers');

const router = express.Router();

// Get all reports with search and pagination
router.get('/', auth, async (req, res) => {
  try {
    const { search, page = 1, limit = 10, status, faculty_id } = req.query;
    const offset = (page - 1) * limit;

    let baseQuery = `
      FROM reports r
      JOIN faculties f ON r.faculty_id = f.id
      JOIN classes c ON r.class_id = c.id
      JOIN courses cr ON r.course_id = cr.id
      JOIN users u ON r.lecturer_id = u.id
      WHERE 1=1
    `;
    
    let countQuery = `SELECT COUNT(*) as total ${baseQuery}`;
    let dataQuery = `
      SELECT 
        r.*,
        f.faculty_name,
        c.class_name,
        cr.course_code,
        cr.course_name,
        u.name as lecturer_name
      ${baseQuery}
    `;

    const params = [];

    // Role-based filtering
    if (req.user.role === 'lecturer') {
      baseQuery += ' AND r.lecturer_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'principal_lecturer') {
      // Principal lecturers see reports from their faculty
      baseQuery += ' AND f.id IN (SELECT faculty_id FROM course_assignments WHERE principal_lecturer_id = ?)';
      params.push(req.user.id);
    }

    // Search functionality
    if (search) {
      const searchParam = `%${search}%`;
      baseQuery += ` AND (
        cr.course_name LIKE ? OR 
        cr.course_code LIKE ? OR 
        c.class_name LIKE ? OR 
        u.name LIKE ? OR
        r.topic_taught LIKE ?
      )`;
      params.push(searchParam, searchParam, searchParam, searchParam, searchParam);
    }

    // Status filter
    if (status) {
      baseQuery += ' AND r.status = ?';
      params.push(status);
    }

    // Faculty filter
    if (faculty_id) {
      baseQuery += ' AND r.faculty_id = ?';
      params.push(faculty_id);
    }

    // Add ordering and pagination to data query
    dataQuery += ' ORDER BY r.date_of_lecture DESC, r.created_at DESC LIMIT ? OFFSET ?';
    
    const countParams = [...params];
    const dataParams = [...params, parseInt(limit), offset];

    // Execute queries
    const [countResult] = await pool.execute(countQuery, countParams);
    const [reports] = await pool.execute(dataQuery, dataParams);

    const formattedReports = reports.map(formatReport);

    res.json({
      success: true,
      reports: formattedReports,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult[0].total / limit)
      }
    });

  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch reports'
    });
  }
});

// Create new report
router.post('/', auth, requireRole(['lecturer']), validateReport, handleValidationErrors, async (req, res) => {
  try {
    const {
      faculty_id, class_id, course_id, week_of_reporting, date_of_lecture,
      actual_students_present, total_registered_students, venue, scheduled_lecture_time,
      actual_start_time, actual_end_time, topic_taught, learning_outcomes,
      teaching_methods, resources_used, challenges_encountered, lecturer_recommendations
    } = req.body;

    // Verify that the lecturer is assigned to this course and class
    const [assignments] = await pool.execute(
      `SELECT id FROM course_assignments 
       WHERE lecturer_id = ? AND course_id = ? AND class_id = ? AND is_active = TRUE`,
      [req.user.id, course_id, class_id]
    );

    if (assignments.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not assigned to teach this course in the specified class'
      });
    }

    const [result] = await pool.execute(
      `INSERT INTO reports (
        faculty_id, class_id, course_id, lecturer_id, week_of_reporting, date_of_lecture,
        actual_students_present, total_registered_students, venue, scheduled_lecture_time,
        actual_start_time, actual_end_time, topic_taught, learning_outcomes,
        teaching_methods, resources_used, challenges_encountered, lecturer_recommendations, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [
        faculty_id, class_id, course_id, req.user.id, week_of_reporting, date_of_lecture,
        actual_students_present, total_registered_students, venue, scheduled_lecture_time,
        actual_start_time || null, actual_end_time || null, topic_taught, learning_outcomes,
        teaching_methods || null, resources_used || null, challenges_encountered || null,
        lecturer_recommendations || null
      ]
    );

    // Log the activity
    await pool.execute(
      'INSERT INTO system_logs (user_id, action, entity_type, entity_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'CREATE_REPORT', 'report', result.insertId, 'Created new lecture report']
    );

    res.status(201).json({
      success: true,
      message: 'Report created successfully',
      reportId: result.insertId
    });

  } catch (error) {
    console.error('Create report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create report'
    });
  }
});

// Get single report by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const [reports] = await pool.execute(
      `SELECT 
        r.*,
        f.faculty_name,
        c.class_name,
        cr.course_code,
        cr.course_name,
        u.name as lecturer_name
       FROM reports r
       JOIN faculties f ON r.faculty_id = f.id
       JOIN classes c ON r.class_id = c.id
       JOIN courses cr ON r.course_id = cr.id
       JOIN users u ON r.lecturer_id = u.id
       WHERE r.id = ?`,
      [req.params.id]
    );

    if (reports.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Check access permissions
    const report = reports[0];
    if (req.user.role === 'lecturer' && report.lecturer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this report'
      });
    }

    res.json({
      success: true,
      report: formatReport(report)
    });

  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch report'
    });
  }
});

// Update report status (for principal lecturers and program leaders)
router.patch('/:id/status', auth, requireRole(['principal_lecturer', 'program_leader']), async (req, res) => {
  try {
    const { status, feedback } = req.body;

    const [result] = await pool.execute(
      `UPDATE reports 
       SET status = ?, 
           ${req.user.role === 'principal_lecturer' ? 'principal_lecturer_feedback' : 'program_leader_feedback'} = ?,
           reviewed_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [status, feedback || null, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    res.json({
      success: true,
      message: 'Report status updated successfully'
    });

  } catch (error) {
    console.error('Update report status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update report status'
    });
  }
});

// Export reports to CSV
router.get('/export/csv', auth, async (req, res) => {
  try {
    let query = `
      SELECT 
        r.*,
        f.faculty_name,
        c.class_name,
        cr.course_code,
        cr.course_name,
        u.name as lecturer_name
      FROM reports r
      JOIN faculties f ON r.faculty_id = f.id
      JOIN classes c ON r.class_id = c.id
      JOIN courses cr ON r.course_id = cr.id
      JOIN users u ON r.lecturer_id = u.id
      WHERE 1=1
    `;
    
    const params = [];

    // Role-based filtering
    if (req.user.role === 'lecturer') {
      query += ' AND r.lecturer_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY r.date_of_lecture DESC';

    const [reports] = await pool.execute(query, params);

    const csvData = generateCSVReport(reports);

    // Set response headers
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=luct-reports-${new Date().toISOString().split('T')[0]}.csv`);

    res.send(csvData);

  } catch (error) {
    console.error('Export reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export reports'
    });
  }
});

module.exports = router;