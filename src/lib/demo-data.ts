// Mock data for demo/preview mode (no DB connected)

export const DEMO_BLOCKS = [
  { id: 'block-a', name: 'A', description: 'Block A - Vellore District', isActive: true, _count: { schools: 4 }, createdAt: new Date().toISOString() },
  { id: 'block-b', name: 'B', description: 'Block B - Vellore District', isActive: true, _count: { schools: 3 }, createdAt: new Date().toISOString() },
  { id: 'block-c', name: 'C', description: 'Block C - Vellore District', isActive: true, _count: { schools: 5 }, createdAt: new Date().toISOString() },
  { id: 'block-d', name: 'D', description: 'Block D - Vellore District', isActive: true, _count: { schools: 2 }, createdAt: new Date().toISOString() },
  { id: 'block-e', name: 'E', description: 'Block E - Vellore District', isActive: true, _count: { schools: 6 }, createdAt: new Date().toISOString() },
  { id: 'block-f', name: 'F', description: 'Block F - Vellore District', isActive: false, _count: { schools: 1 }, createdAt: new Date().toISOString() },
  { id: 'block-g', name: 'G', description: 'Block G - Vellore District', isActive: true, _count: { schools: 4 }, createdAt: new Date().toISOString() },
  { id: 'block-h', name: 'H', description: 'Block H - Vellore District', isActive: true, _count: { schools: 3 }, createdAt: new Date().toISOString() },
  { id: 'block-i', name: 'I', description: 'Block I - Vellore District', isActive: true, _count: { schools: 2 }, createdAt: new Date().toISOString() },
  { id: 'block-j', name: 'J', description: 'Block J - Vellore District', isActive: true, _count: { schools: 5 }, createdAt: new Date().toISOString() },
  { id: 'block-k', name: 'K', description: 'Block K - Vellore District', isActive: true, _count: { schools: 3 }, createdAt: new Date().toISOString() },
]

export const DEMO_SCHOOLS = [
  { id: 'school-1', name: 'RCM Higher Secondary School, Vellore', udiseCode: '33240100101', block: { id: 'block-a', name: 'A' }, headmaster: { name: 'Mr. Rajan Kumar' }, _count: { teachers: 18, students: 320, schoolDocuments: 6 }, isActive: true },
  { id: 'school-2', name: 'RCM Middle School, Katpadi', udiseCode: '33240100102', block: { id: 'block-a', name: 'A' }, headmaster: { name: 'Mrs. Lakshmi Devi' }, _count: { teachers: 12, students: 210, schoolDocuments: 4 }, isActive: true },
  { id: 'school-3', name: 'RCM Primary School, Anaicut', udiseCode: '33240100103', block: { id: 'block-b', name: 'B' }, headmaster: null, _count: { teachers: 8, students: 145, schoolDocuments: 2 }, isActive: true },
  { id: 'school-4', name: 'RCM Elementary School, Gudiyatham', udiseCode: '33240100104', block: { id: 'block-b', name: 'B' }, headmaster: { name: 'Mr. Suresh Babu' }, _count: { teachers: 10, students: 178, schoolDocuments: 5 }, isActive: true },
  { id: 'school-5', name: 'RCM High School, Ambur', udiseCode: '33240100105', block: { id: 'block-c', name: 'C' }, headmaster: { name: 'Mrs. Priya Shankar' }, _count: { teachers: 15, students: 290, schoolDocuments: 8 }, isActive: true },
]

export const DEMO_TEACHERS = [
  { id: 'teacher-1', name: 'Mr. Arjun Krishnamurthy', employeeId: 'EMP001', phone: '9876543210', designation: 'PG Teacher', gender: 'MALE', photoUrl: '', assignments: [{ school: { name: 'RCM Higher Secondary School, Vellore', block: { name: 'A' } } }], _count: { documents: 5, attendances: 22 }, isActive: true },
  { id: 'teacher-2', name: 'Mrs. Kavitha Subramanian', employeeId: 'EMP002', phone: '9876543211', designation: 'BT Teacher', gender: 'FEMALE', photoUrl: '', assignments: [{ school: { name: 'RCM Middle School, Katpadi', block: { name: 'A' } } }], _count: { documents: 3, attendances: 20 }, isActive: true },
  { id: 'teacher-3', name: 'Mr. Senthil Kumar', employeeId: 'EMP003', phone: '9876543212', designation: 'PG Teacher', gender: 'MALE', photoUrl: '', assignments: [{ school: { name: 'RCM Primary School, Anaicut', block: { name: 'B' } } }], _count: { documents: 7, attendances: 18 }, isActive: true },
  { id: 'teacher-4', name: 'Mrs. Meenakshi Raman', employeeId: 'EMP004', phone: '9876543213', designation: 'Graduate Teacher', gender: 'FEMALE', photoUrl: '', assignments: [{ school: { name: 'RCM Elementary School, Gudiyatham', block: { name: 'B' } } }], _count: { documents: 2, attendances: 21 }, isActive: true },
  { id: 'teacher-5', name: 'Mr. Vijayakumar Pillai', employeeId: 'EMP005', phone: '9876543214', designation: 'BT Teacher', gender: 'MALE', photoUrl: '', assignments: [{ school: { name: 'RCM High School, Ambur', block: { name: 'C' } } }], _count: { documents: 4, attendances: 19 }, isActive: true },
  { id: 'teacher-6', name: 'Mrs. Sangeetha Devi', employeeId: 'EMP006', phone: '9876543215', designation: 'PG Teacher', gender: 'FEMALE', photoUrl: '', assignments: [], _count: { documents: 1, attendances: 0 }, isActive: false },
]

export const DEMO_STUDENTS = [
  { id: 'student-1', name: 'Aakash Raj', admissionNo: 'ADM2024001', class: '10', section: 'A', gender: 'MALE', fatherName: 'Rajendran M', motherName: 'Kavitha R', admissionDate: '2024-06-12', aadharNumber: '7845 1290 3341', caste: 'Vanniyar', community: 'MBC', religion: 'Christian', school: { name: 'RCM Higher Secondary School, Vellore', block: { name: 'A' } }, isActive: true },
  { id: 'student-2', name: 'Priya Lakshmi', admissionNo: 'ADM2024002', class: '10', section: 'B', gender: 'FEMALE', fatherName: 'Lakshmipathy S', motherName: 'Saraswathi L', admissionDate: '2024-06-14', aadharNumber: '6621 8840 9102', caste: 'Mudaliar', community: 'BC', religion: 'Christian', school: { name: 'RCM Higher Secondary School, Vellore', block: { name: 'A' } }, isActive: true },
  { id: 'student-3', name: 'Karthik Suresh', admissionNo: 'ADM2024003', class: '9', section: 'A', gender: 'MALE', fatherName: 'Suresh Kumar', motherName: 'Anandhi S', admissionDate: '2024-06-15', aadharNumber: '9901 3342 1109', caste: 'Nadar', community: 'BC', religion: 'Christian', school: { name: 'RCM Middle School, Katpadi', block: { name: 'A' } }, isActive: true },
  { id: 'student-4', name: 'Divya Meenakshi', admissionNo: 'ADM2024004', class: '8', section: 'A', gender: 'FEMALE', fatherName: 'Meenakshi Sundaram', motherName: 'Revathi M', admissionDate: '2024-06-18', aadharNumber: '4456 7789 2231', caste: 'Adi Dravidar', community: 'SC', religion: 'Christian', school: { name: 'RCM Primary School, Anaicut', block: { name: 'B' } }, isActive: true },
  { id: 'student-5', name: 'Rahul Krishnan', admissionNo: 'ADM2024005', class: '7', section: 'B', gender: 'MALE', fatherName: 'Krishnan P', motherName: 'Devi K', admissionDate: '2024-06-20', aadharNumber: '8821 4410 7732', caste: 'Chettiar', community: 'BC', religion: 'Christian', school: { name: 'RCM Elementary School, Gudiyatham', block: { name: 'B' } }, isActive: true },
  { id: 'student-6', name: 'Anitha Pandian', admissionNo: 'ADM2024006', class: '6', section: 'A', gender: 'FEMALE', fatherName: 'Pandian S', motherName: 'Mallika P', admissionDate: '2024-06-22', aadharNumber: '5512 6678 9901', caste: 'Pillai', community: 'BC', religion: 'Christian', school: { name: 'RCM High School, Ambur', block: { name: 'C' } }, isActive: true },
]

export const DEMO_HEADMASTERS = [
  { id: 'hm-1', name: 'Mr. Rajan Kumar', phone: '9800001111', qualification: 'M.Sc., M.Ed.', documentsCount: 5, school: { name: 'RCM Higher Secondary School, Vellore', block: { name: 'A' } }, user: { email: 'rajan@rcmschools.in', lastLoginAt: new Date().toISOString() }, isActive: true },
  { id: 'hm-2', name: 'Mrs. Lakshmi Devi', phone: '9800002222', qualification: 'M.A., M.Ed., M.Phil', documentsCount: 4, school: { name: 'RCM Middle School, Katpadi', block: { name: 'A' } }, user: { email: 'lakshmi@rcmschools.in', lastLoginAt: new Date().toISOString() }, isActive: true },
  { id: 'hm-3', name: 'Mr. Suresh Babu', phone: '9800003333', qualification: 'M.Sc., B.Ed.', documentsCount: 3, school: { name: 'RCM Elementary School, Gudiyatham', block: { name: 'B' } }, user: { email: 'suresh@rcmschools.in', lastLoginAt: null }, isActive: true },
]

export const DEMO_AUDIT_LOGS = [
  { id: 'log-1', action: 'LOGIN', description: 'User admin@rcmschools.in logged in', createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString() },
  { id: 'log-2', action: 'CREATE', description: 'Created school "RCM High School, Ambur"', createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString() },
  { id: 'log-3', action: 'UPDATE', description: 'Updated teacher "Mr. Arjun Krishnamurthy"', createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
  { id: 'log-4', action: 'CREATE', description: 'Enrolled student "Aakash Raj" (ADM2024001)', createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() },
  { id: 'log-5', action: 'UPLOAD', description: 'Uploaded document for teacher "Mrs. Kavitha Subramanian"', createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString() },
]

export const DEMO_DASHBOARD = {
  totalBlocks: 11,
  totalSchools: 42,
  totalTeachers: 186,
  totalStudents: 3240,
  presentToday: 161,
  absentToday: 12,
  documentsExpiringSoon: 7,
  recentAuditLogs: DEMO_AUDIT_LOGS,
  blockSummary: DEMO_BLOCKS.map(b => ({
    id: b.id,
    name: b.name,
    schoolCount: b._count.schools,
    teacherCount: Math.floor(Math.random() * 20) + 10,
    studentCount: Math.floor(Math.random() * 300) + 100,
  })),
}

export function isDemoMode(request: Request): boolean {
  const url = new URL(request.url)
  // Demo mode when localhost and no real DB
  const dbUrl = process.env.DATABASE_URL || ''
  return dbUrl.includes('localhost') || dbUrl === '' || process.env.SKIP_AUTH === 'true'
}
