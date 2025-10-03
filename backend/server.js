// server.js - COMPLETELY FIXED VERSION
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2');

const app = express();

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Database connection
const db = mysql.createPool({
  host: 'localhost',
  user: 'luct_user',
  password: 'luct_password_2024',
  database: 'luct_reporting',
  port: 3306
});

const dbPromise = db.promise();

// Test database connection
console.log('🔌 Testing database connection...');
dbPromise.query('SELECT 1 + 1 AS result')
  .then(([rows]) => {
    console.log('✅ Database connected successfully!');
  })
  .catch(error => {
    console.log('❌ Database connection failed:', error.message);
  });

// Generate JWT token
const generateToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    'luct_secret_2024',
    { expiresIn: '24h' }
  );
};

// ============ ROUTES ============

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'LUCT API is running!',
    timestamp: new Date().toISOString()
  });
});

// Debug endpoint to check courses table structure
app.get('/api/debug/courses-structure', async (req, res) => {
  try {
    const [columns] = await dbPromise.query('DESCRIBE courses');
    console.log('📋 Courses table columns:', columns.map(col => ({ Field: col.Field, Type: col.Type })));
    res.json({ success: true, columns });
  } catch (error) {
    console.error('Error checking table structure:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Test database
app.get('/api/test-db', async (req, res) => {
  try {
    const [users] = await dbPromise.query('SELECT COUNT(*) as count FROM users');
    const [reports] = await dbPromise.query('SELECT COUNT(*) as count FROM reports');
    const [ratings] = await dbPromise.query('SELECT COUNT(*) as count FROM ratings');
    
    res.json({
      success: true,
      users: users[0].count,
      reports: reports[0].count,
      ratings: ratings[0].count,
      message: 'Database is working!'
    });
  } catch (error) {
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Login endpoint - AUTO-CREATES ONLY FOR LECTURER, PRL, PL
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    console.log('🔓 Login attempt for:', email, 'Role:', role);

    if (!role) {
      return res.status(400).json({
        success: false,
        message: 'Role selection is required'
      });
    }

    // Try to find user in database
    const [users] = await dbPromise.query(
      'SELECT id, name, email, password, role, faculty FROM users WHERE email = ? AND is_active = TRUE',
      [email]
    );

    let user;
    let isNewUser = false;

    if (users.length === 0) {
      // User doesn't exist
      
      // STUDENTS MUST REGISTER FIRST - No auto-creation for students
      if (role === 'student') {
        return res.status(401).json({
          success: false,
          message: 'Student account not found. Please register first using the registration form.'
        });
      }

      // AUTO-CREATE ONLY FOR LECTURER, PRINCIPAL_LECTURER, PROGRAM_LEADER
      const allowedAutoCreateRoles = ['lecturer', 'principal_lecturer', 'program_leader'];
      
      if (allowedAutoCreateRoles.includes(role)) {
        console.log('👤 Creating new', role, 'account for:', email);
        
        const userName = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, ' ');
        const userFaculty = 'Faculty of Computing';
        
        // Insert new user
        const [result] = await dbPromise.query(
          'INSERT INTO users (name, email, password, role, faculty) VALUES (?, ?, ?, ?, ?)',
          [userName, email, password, role, userFaculty]
        );

        // Get the created user
        const [newUsers] = await dbPromise.query(
          'SELECT id, name, email, role, faculty FROM users WHERE id = ?',
          [result.insertId]
        );
        
        user = newUsers[0];
        isNewUser = true;
        console.log('✅ New', role, 'account created:', user.email);
        
      } else {
        return res.status(401).json({
          success: false,
          message: 'Account not found. Please check your email or register first.'
        });
      }
      
    } else {
      // User exists - use existing user
      user = users[0];
      
      // Validate that the existing user has the selected role
      if (user.role !== role) {
        return res.status(401).json({
          success: false,
          message: `This account is registered as ${user.role.replace('_', ' ')}, but you selected ${role.replace('_', ' ')}. Please select the correct role.`
        });
      }
      
      console.log('✅ Existing user found:', user.email, 'Role:', user.role);
    }

    const token = generateToken(user.id, user.role);

    // Return user without password
    const userResponse = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      faculty: user.faculty
    };

    console.log('✅ Login successful for:', user.email, 'Role:', user.role);

    res.json({
      success: true,
      token,
      user: userResponse,
      isNewUser: isNewUser
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed: ' + error.message
    });
  }
});

// Registration endpoint - STUDENTS ONLY
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, faculty } = req.body;

    console.log('📝 Student registration attempt:', { name, email, faculty });

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required'
      });
    }

    // Check if user already exists
    const [existingUsers] = await dbPromise.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Insert new user - STUDENTS ONLY through registration
    const [result] = await dbPromise.query(
      'INSERT INTO users (name, email, password, role, faculty) VALUES (?, ?, ?, "student", ?)',
      [name, email, password, faculty || 'Faculty of Computing']
    );

    // Generate token
    const token = generateToken(result.insertId, 'student');

    // Get the created user (without password)
    const [users] = await dbPromise.query(
      'SELECT id, name, email, role, faculty FROM users WHERE id = ?',
      [result.insertId]
    );

    console.log('✅ Student registered successfully:', users[0].email);

    res.status(201).json({
      success: true,
      message: 'Student registration successful!',
      token,
      user: users[0]
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed: ' + error.message
    });
  }
});

// Get all users (for lecturers, etc.)
app.get('/api/users', async (req, res) => {
  try {
    const { role } = req.query;
    let query = 'SELECT id, name, email, role, faculty FROM users WHERE is_active = TRUE';
    const params = [];
    
    if (role) {
      query += ' AND role = ?';
      params.push(role);
    }
    
    const [users] = await dbPromise.query(query, params);
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get faculties
app.get('/api/faculties', async (req, res) => {
  try {
    const [faculties] = await dbPromise.query('SELECT * FROM faculties ORDER BY faculty_name');
    res.json({ success: true, faculties });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get classes with lecturer names
app.get('/api/classes', async (req, res) => {
  try {
    const [classes] = await dbPromise.query(`
      SELECT c.*, f.faculty_name, cr.course_name, cr.course_code, u.name as lecturer_name
      FROM classes c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      LEFT JOIN courses cr ON c.course_id = cr.id
      LEFT JOIN users u ON c.lecturer_id = u.id
      ORDER BY c.class_name
    `);
    res.json({ success: true, classes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get courses - SIMPLIFIED
app.get('/api/courses', async (req, res) => {
  try {
    const [courses] = await dbPromise.query(`
      SELECT c.*, f.faculty_name
      FROM courses c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      ORDER BY c.course_code
    `);
    res.json({ success: true, courses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create new class
app.post('/api/classes', async (req, res) => {
  try {
    const {
      class_code,
      class_name,
      faculty_id,
      program_name,
      academic_year,
      semester,
      total_registered_students,
      course_id,
      lecturer_id
    } = req.body;

    console.log('🏫 Creating new class:', { class_code, class_name });

    // Validate required fields
    const requiredFields = ['class_code', 'class_name', 'faculty_id', 'program_name', 'academic_year', 'semester', 'total_registered_students'];
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Insert new class
    const [result] = await dbPromise.query(`
      INSERT INTO classes (
        class_code, class_name, faculty_id, program_name, academic_year,
        semester, total_registered_students, course_id, lecturer_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      class_code, class_name, faculty_id, program_name, academic_year,
      semester, total_registered_students, course_id || null, lecturer_id || null
    ]);

    console.log('✅ Class created successfully, ID:', result.insertId);

    // Get the created class with joined data
    const [classes] = await dbPromise.query(`
      SELECT c.*, f.faculty_name, cr.course_name, cr.course_code, u.name as lecturer_name
      FROM classes c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      LEFT JOIN courses cr ON c.course_id = cr.id
      LEFT JOIN users u ON c.lecturer_id = u.id
      WHERE c.id = ?
    `, [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Class created successfully!',
      class: classes[0]
    });

  } catch (error) {
    console.error('❌ Class creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create class: ' + error.message
    });
  }
});

// Create new course - SIMPLIFIED VERSION
app.post('/api/courses', async (req, res) => {
  try {
    // First, let's check what columns actually exist
    const [columns] = await dbPromise.query('DESCRIBE courses');
    const existingColumns = columns.map(col => col.Field);
    console.log('📋 Existing courses columns:', existingColumns);

    const {
      course_code,
      course_name,
      course_description,
      credits,
      semester,
      program_name,
      faculty_id
    } = req.body;

    console.log('📚 Creating new course:', { course_code, course_name });

    // Validate required fields
    const requiredFields = ['course_code', 'course_name', 'faculty_id'];
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Build dynamic query based on existing columns
    let queryColumns = ['course_code', 'course_name', 'faculty_id'];
    let queryValues = [course_code, course_name, faculty_id];
    let placeholders = ['?', '?', '?'];

    // Add optional fields if they exist in the table
    if (existingColumns.includes('course_description')) {
      queryColumns.push('course_description');
      queryValues.push(course_description || '');
      placeholders.push('?');
    }

    if (existingColumns.includes('credits')) {
      queryColumns.push('credits');
      queryValues.push(credits || null);
      placeholders.push('?');
    }

    if (existingColumns.includes('semester')) {
      queryColumns.push('semester');
      queryValues.push(semester || null);
      placeholders.push('?');
    }

    if (existingColumns.includes('program_name')) {
      queryColumns.push('program_name');
      queryValues.push(program_name || 'General Program');
      placeholders.push('?');
    }

    console.log('📝 Using columns:', queryColumns);
    console.log('📝 Using values:', queryValues);

    // Insert new course with dynamic columns
    const query = `
      INSERT INTO courses (${queryColumns.join(', ')})
      VALUES (${placeholders.join(', ')})
    `;

    const [result] = await dbPromise.query(query, queryValues);

    console.log('✅ Course created successfully, ID:', result.insertId);

    // Get the created course with joined data
    const [courses] = await dbPromise.query(`
      SELECT c.*, f.faculty_name
      FROM courses c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      WHERE c.id = ?
    `, [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Course created successfully!',
      course: courses[0]
    });

  } catch (error) {
    console.error('❌ Course creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create course: ' + error.message
    });
  }
});

// Assign lecturer to class
app.put('/api/classes/:id/assign-lecturer', async (req, res) => {
  try {
    const classId = req.params.id;
    const { lecturer_id } = req.body;

    console.log('👨‍🏫 Assigning lecturer to class:', { classId, lecturer_id });

    if (!lecturer_id) {
      return res.status(400).json({
        success: false,
        message: 'Lecturer ID is required'
      });
    }

    // Update class with lecturer
    const [result] = await dbPromise.query(
      'UPDATE classes SET lecturer_id = ? WHERE id = ?',
      [lecturer_id, classId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    console.log('✅ Lecturer assigned successfully');

    // Get updated class data
    const [classes] = await dbPromise.query(`
      SELECT c.*, f.faculty_name, u.name as lecturer_name
      FROM classes c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      LEFT JOIN users u ON c.lecturer_id = u.id
      WHERE c.id = ?
    `, [classId]);

    res.json({
      success: true,
      message: 'Lecturer assigned successfully!',
      class: classes[0]
    });

  } catch (error) {
    console.error('❌ Lecturer assignment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign lecturer: ' + error.message
    });
  }
});

// Get class details
app.get('/api/classes/:id', async (req, res) => {
  try {
    const classId = req.params.id;
    
    const [classes] = await dbPromise.query(`
      SELECT c.*, f.faculty_name, cr.course_name, cr.course_code, u.name as lecturer_name
      FROM classes c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      LEFT JOIN courses cr ON c.course_id = cr.id
      LEFT JOIN users u ON c.lecturer_id = u.id
      WHERE c.id = ?
    `, [classId]);

    if (classes.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    res.json({
      success: true,
      class: classes[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get course details
app.get('/api/courses/:id', async (req, res) => {
  try {
    const courseId = req.params.id;
    
    const [courses] = await dbPromise.query(`
      SELECT c.*, f.faculty_name
      FROM courses c
      LEFT JOIN faculties f ON c.faculty_id = f.id
      WHERE c.id = ?
    `, [courseId]);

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
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get reports with ratings
app.get('/api/reports', async (req, res) => {
  try {
    const [reports] = await dbPromise.query(`
      SELECT r.*, f.faculty_name, c.class_name, cr.course_name, cr.course_code, u.name as lecturer_name
      FROM reports r
      JOIN faculties f ON r.faculty_id = f.id
      JOIN classes c ON r.class_id = c.id
      JOIN courses cr ON r.course_id = cr.id
      JOIN users u ON r.lecturer_id = u.id
      ORDER BY r.created_at DESC
      LIMIT 20
    `);

    // Get ratings for each report
    for (let report of reports) {
      const [ratings] = await dbPromise.query(`
        SELECT r.rating, r.comment, r.aspect, u.name as rated_by_name
        FROM ratings r
        JOIN users u ON r.rated_by = u.id
        WHERE r.report_id = ?
      `, [report.id]);
      
      report.ratings = ratings;
      report.average_rating = ratings.length > 0 
        ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
        : 0;
      report.total_ratings = ratings.length;
    }

    res.json({
      success: true,
      reports: reports
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Submit new report
app.post('/api/reports', async (req, res) => {
  try {
    const {
      faculty_id,
      class_id,
      course_id,
      lecturer_id,
      week_of_reporting,
      date_of_lecture,
      actual_students_present,
      total_registered_students,
      venue,
      scheduled_lecture_time,
      topic_taught,
      learning_outcomes,
      lecturer_recommendations
    } = req.body;

    console.log('📄 REPORT SUBMISSION ATTEMPT:', {
      lecturer_id,
      course_id,
      class_id,
      week_of_reporting
    });

    // Validate required fields
    const requiredFields = [
      'faculty_id', 'class_id', 'course_id', 'lecturer_id', 
      'week_of_reporting', 'date_of_lecture', 'actual_students_present',
      'total_registered_students', 'venue', 'scheduled_lecture_time',
      'topic_taught', 'learning_outcomes'
    ];

    const missingFields = requiredFields.filter(field => !req.body[field]);
    if (missingFields.length > 0) {
      console.log('❌ Report submission failed: Missing fields', missingFields);
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // Insert report
    const [result] = await dbPromise.query(`
      INSERT INTO reports (
        faculty_id, class_id, course_id, lecturer_id, week_of_reporting,
        date_of_lecture, actual_students_present, total_registered_students,
        venue, scheduled_lecture_time, topic_taught, learning_outcomes,
        lecturer_recommendations, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')
    `, [
      faculty_id, class_id, course_id, lecturer_id, week_of_reporting,
      date_of_lecture, actual_students_present, total_registered_students,
      venue, scheduled_lecture_time, topic_taught, learning_outcomes,
      lecturer_recommendations || ''
    ]);

    console.log('✅ REPORT INSERTED, ID:', result.insertId);

    // Verify insertion and get complete report data
    const [reports] = await dbPromise.query(`
      SELECT r.*, f.faculty_name, c.class_name, cr.course_name, cr.course_code, u.name as lecturer_name
      FROM reports r
      JOIN faculties f ON r.faculty_id = f.id
      JOIN classes c ON r.class_id = c.id
      JOIN courses cr ON r.course_id = cr.id
      JOIN users u ON r.lecturer_id = u.id
      WHERE r.id = ?
    `, [result.insertId]);

    if (reports.length === 0) {
      console.log('❌ CRITICAL: Report insertion verification failed');
      return res.status(500).json({
        success: false,
        message: 'Report submission failed - please try again'
      });
    }

    const newReport = reports[0];
    console.log('✅ REPORT CREATED SUCCESSFULLY:', {
      id: newReport.id,
      course: newReport.course_name,
      class: newReport.class_name,
      lecturer: newReport.lecturer_name
    });

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully!',
      report: newReport
    });

  } catch (error) {
    console.error('❌ REPORT SUBMISSION ERROR:', error);
    res.status(500).json({
      success: false,
      message: 'Report submission failed: ' + error.message
    });
  }
});

// Submit rating
app.post('/api/reports/:id/rate', async (req, res) => {
  try {
    const reportId = req.params.id;
    const { student_id, rating, comment, aspect = 'overall' } = req.body;

    // Validate input
    if (!student_id || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Valid student ID and rating (1-5) are required'
      });
    }

    // Check if student already rated this report
    const [existingRatings] = await dbPromise.query(
      'SELECT id FROM ratings WHERE report_id = ? AND rated_by = ?',
      [reportId, student_id]
    );

    if (existingRatings.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'You have already rated this lecture'
      });
    }

    // Check if report exists
    const [reports] = await dbPromise.query('SELECT id FROM reports WHERE id = ?', [reportId]);
    if (reports.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Insert the rating
    const [result] = await dbPromise.query(
      'INSERT INTO ratings (report_id, rated_by, rating, comment, aspect) VALUES (?, ?, ?, ?, ?)',
      [reportId, student_id, rating, comment, aspect]
    );

    res.status(201).json({
      success: true,
      message: 'Rating submitted successfully!',
      rating_id: result.insertId
    });

  } catch (error) {
    console.error('Rating submission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit rating: ' + error.message
    });
  }
});

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to LUCT Reporting System API',
    version: '1.0',
    features: [
      '🔓 Any password accepted for login',
      '🎓 Students must register first',
      '👨‍🏫 Lecturers/PRL/PL auto-created on login',
      '📊 Full reporting system',
      '⭐ Rating system',
      '🏫 Class and Course management'
    ],
    endpoints: [
      'GET  /api/health',
      'GET  /api/test-db',
      'POST /api/auth/login',
      'POST /api/auth/register (students only)',
      'GET  /api/users?role=lecturer',
      'GET  /api/faculties',
      'GET  /api/classes',
      'POST /api/classes',
      'PUT  /api/classes/:id/assign-lecturer',
      'GET  /api/courses',
      'POST /api/courses',
      'GET  /api/reports',
      'POST /api/reports',
      'POST /api/reports/:id/rate'
    ]
  });
});

// ============ START SERVER ============

const PORT = 5000;

app.listen(PORT, () => {
  console.log('🎉 Server started successfully!');
  console.log(`📍 Express running on: http://localhost:${PORT}`);
  console.log('\n🔓 LOGIN BEHAVIOR:');
  console.log('   ✅ Students: Must register first');
  console.log('   ✅ Lecturers/PRL/PL: Auto-created with any email');
  console.log('   ✅ Any password accepted for all roles');
  console.log('\n📋 Available endpoints:');
  console.log(`   POST http://localhost:${PORT}/api/auth/login`);
  console.log(`   POST http://localhost:${PORT}/api/auth/register (students only)`);
  console.log(`   GET  http://localhost:${PORT}/api/classes`);
  console.log(`   POST http://localhost:${PORT}/api/classes`);
  console.log(`   GET  http://localhost:${PORT}/api/courses`);
  console.log(`   POST http://localhost:${PORT}/api/courses`);
});

// Handle errors
app.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.log(`❌ Port ${PORT} is already in use!`);
    console.log('💡 Solution: npx kill-port 5000');
  }
});