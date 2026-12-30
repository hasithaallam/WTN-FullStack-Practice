export type Role = 'ADMIN' | 'FACULTY' | 'STUDENT';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  profileId?: number | null;
  active: boolean;
  createdAt?: string;
}

export interface Student {
  id: number;
  userId?: number | null;
  rollNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  departmentId?: number;
  departmentName?: string;
  program: string;
  currentSemester: number;
  batchYear: number;
  guardianName?: string;
  guardianPhone?: string;
  status: string;
  createdAt?: string;
}

export interface Faculty {
  id: number;
  userId?: number | null;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  designation: string;
  qualification?: string;
  specialization?: string;
  departmentId?: number;
  departmentName?: string;
  officeRoom?: string;
  status: string;
}

export interface FacultyAssignment {
  id: number;
  facultyId: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  semesterId?: number;
  section: string;
}

export interface Department {
  id: number;
  code: string;
  name: string;
  description?: string;
  headOfDepartment?: string;
  active: boolean;
}

export interface Semester {
  id: number;
  name: string;
  semesterNumber: number;
  academicYear: string;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  description?: string;
  credits: number;
  department: Department;
  semester: Semester;
  facultyId?: number;
  facultyName?: string;
  maxCapacity: number;
  internalMaxMarks: number;
  externalMaxMarks: number;
  active: boolean;
}

export interface Enrollment {
  id: number;
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  course: Course;
  semester: Semester;
  status: string;
  enrolledAt: string;
}

export interface AttendanceRecord {
  id: number;
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  courseId: number;
  courseCode?: string;
  courseTitle?: string;
  attendanceDate: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE';
  remarks?: string;
}

export interface AttendanceStats {
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  courseId?: number;
  courseCode?: string;
  courseTitle?: string;
  totalClasses: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  percentage: number;
  belowThreshold: boolean;
}

export interface Examination {
  id: number;
  name: string;
  examType: string;
  courseId: number;
  courseCode?: string;
  courseTitle?: string;
  semesterId: number;
  semesterName?: string;
  examDate?: string;
  internalMaxMarks: number;
  externalMaxMarks: number;
  passPercentage: number;
  published: boolean;
}

export interface MarksEntry {
  id: number;
  examination: Examination;
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  courseId: number;
  courseCode?: string;
  courseTitle?: string;
  departmentName?: string;
  semesterId: number;
  internalMarks: number;
  externalMarks: number;
  internalMax: number;
  externalMax: number;
  totalMarks: number;
  maxTotalMarks: number;
  percentage: number;
  grade: string;
  gradePoint: number;
  passStatus: 'PASS' | 'FAIL';
  published: boolean;
  remarks?: string;
}

export interface SemesterResult {
  id: number;
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  semesterId: number;
  semesterName?: string;
  totalCourses: number;
  passedCourses: number;
  failedCourses: number;
  sgpa: number;
  overallPercentage: number;
  resultStatus: string;
  published: boolean;
}

export interface RiskAssessment {
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskScore: number;
  modelType: string;
  averageAttendance: number;
  averagePercentage: number;
  failedCourses: number;
  reasons: string[];
  recommendedAction: string;
}

export interface AcademicIntervention {
  id: number;
  studentId: number;
  studentRollNumber?: string;
  studentName?: string;
  courseId?: number;
  courseTitle?: string;
  facultyId: number;
  facultyName?: string;
  riskLevel: string;
  reasonSummary: string;
  actionPlan: string;
  followUpNotes?: string;
  baselineAttendance?: number;
  baselinePercentage?: number;
  currentAttendance?: number;
  currentPercentage?: number;
  status: string;
  targetDate?: string;
  createdAt?: string;
}

export interface NotificationItem {
  id: number;
  recipientUserId?: number;
  recipientRole?: string;
  title: string;
  message: string;
  category: string;
  targetRoute?: string;
  read: boolean;
  sourceEventTopic?: string;
  createdAt: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  audienceRole: string;
  priority: string;
  createdByName?: string;
  createdAt: string;
}

export interface Faq {
  id: number;
  category: string;
  question: string;
  answer: string;
}

export interface SupportTicket {
  id: number;
  userId: number;
  userName?: string;
  userRole?: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  resolutionNotes?: string;
  createdAt: string;
}
