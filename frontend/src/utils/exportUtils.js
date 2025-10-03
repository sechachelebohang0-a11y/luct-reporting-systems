import * as XLSX from 'xlsx';

export const exportToExcel = (data, filename, headers) => {
  const ws = XLSX.utils.json_to_sheet(data, { header: headers });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Reports');
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const generateReportData = (reports) => {
  return reports.map(report => ({
    'Report ID': report.id,
    'Week': report.week_of_reporting,
    'Date': new Date(report.date_of_lecture).toLocaleDateString(),
    'Faculty': report.faculty_name,
    'Class': report.class_name,
    'Course Code': report.course_code,
    'Course Name': report.course_name,
    'Lecturer': report.lecturer_name,
    'Students Present': report.actual_students_present,
    'Total Students': report.total_registered_students,
    'Attendance Rate': `${Math.round((report.actual_students_present / report.total_registered_students) * 100)}%`,
    'Venue': report.venue,
    'Scheduled Time': report.scheduled_lecture_time,
    'Topic': report.topic_taught,
    'Learning Outcomes': report.learning_outcomes,
    'Recommendations': report.lecturer_recommendations || 'N/A',
    'Status': report.status,
    'Created Date': new Date(report.created_at).toLocaleDateString()
  }));
};
export const generateMonitoringData = (reports, userRole) => {
  return reports.map(report => {
    const baseData = {
      'Report ID': report.id,
      'Date': new Date(report.date_of_lecture).toLocaleDateString(),
      'Class': report.class_name,
      'Course': `${report.course_code} - ${report.course_name}`,
      'Lecturer': report.lecturer_name,
      'Students Present': report.actual_students_present,
      'Total Students': report.total_registered_students,
      'Attendance Rate': `${Math.round((report.actual_students_present / report.total_registered_students) * 100)}%`,
      'Topic': report.topic_taught,
      'Status': report.status,
      'Rating': report.average_rating > 0 ? `${report.average_rating}/5` : 'No ratings'
    };

    if (userRole === 'principal_lecturer' || userRole === 'program_leader') {
      baseData['Faculty'] = report.faculty_name;
    }

    return baseData;
  });
};

export const generateCourseData = (courses) => {
  return courses.map(course => ({
    'Course ID': course.id,
    'Course Code': course.course_code,
    'Course Name': course.course_name,
    'Credits': course.credits || 'N/A',
    'Semester': course.semester || 'N/A',
    'Program': course.program_name || 'N/A',
    'Faculty': course.faculty_name || 'N/A',
    'Program Leader': course.program_leader_name || 'N/A',
    'Description': course.course_description || 'N/A'
  }));
};

export const generateClassData = (classes) => {
  return classes.map(cls => ({
    'Class ID': cls.id,
    'Class Code': cls.class_code,
    'Class Name': cls.class_name,
    'Faculty': cls.faculty_name,
    'Program': cls.program_name,
    'Academic Year': cls.academic_year,
    'Semester': cls.semester,
    'Total Students': cls.total_registered_students,
    'Course': cls.course_name,
    'Lecturer': cls.lecturer_name
  }));
  
};
