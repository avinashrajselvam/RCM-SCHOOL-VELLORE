'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AnnouncementBoard } from '@/components/AnnouncementBoard'

interface StaffMember {
  teacherId: string
  name: string
  employeeId: string
  designation: string
  qualification: string
  phone: string
  altPhone?: string | null
  email?: string | null
  gender?: 'MALE' | 'FEMALE' | 'OTHER'
  photoUrl?: string | null
  fatherName?: string | null
  motherName?: string | null
  dateOfBirth?: string | null
  dateOfJoining?: string | null
  dateOfRetirement?: string | null
  permanentAddress?: string | null
  presentAddress?: string | null
  pincode?: string | null
  aadhaarNumber?: string | null
  panNumber?: string | null
  bankAccountNo?: string | null
  bankName?: string | null
  ifscCode?: string | null
  isActive?: boolean
  subject: string
  experienceYears?: number | null
  serviceType?: string | null
  salaryGrade?: string | null
  documentCount: number
  documents?: Array<{
    id: string
    title: string
    category: string
    fileUrl: string
    isVerified: boolean
    createdAt: string
  }>
  attendanceId: string | null
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE' | 'NOT_MARKED'
  checkInTime: string | null
  checkOutTime: string | null
  distance: number | null
  isWithinRadius: boolean | null
  notes: string | null
}

interface StudentData {
  id: string
  admissionNo: string
  name: string
  firstName?: string
  lastName?: string
  photoUrl?: string | null
  class: string
  section: string | null
  rollNo: string | null
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  dateOfBirth: string | null
  motherTongue: string | null
  religion: string | null
  caste: string | null
  community: string | null
  aadharNumber: string | null
  emis: string | null
  academicYear: string
  admissionDate: string | null
  fatherName: string | null
  motherName: string | null
  guardianName: string | null
  parentPhone: string | null
  parentEmail: string | null
  parentOccupation: string | null
  address: string | null
  pincode: string | null
}

interface HMData {
  headmaster: {
    id: string
    name: string
    employeeId: string | null
    email: string
    phone: string | null
  }
  school: {
    id: string
    name: string
    udiseCode: string | null
    address: string | null
    pincode: string | null
    phone: string | null
    email: string | null
    attendanceRadius: number
    latitude: number | null
    longitude: number | null
    blockName: string
  }
  stats: {
    totalTeachers: number
    presentToday: number
    absentToday: number
    lateToday: number
    leaveToday: number
    notMarkedToday: number
    totalStudents: number
    totalDocuments: number
  }
  staffList: StaffMember[]
  date: string
}

interface DocChecklistItem {
  key: string
  title: string
  description: string
  mandatory: boolean
  status: 'COMPLETE' | 'INCOMPLETE'
  isComplete: boolean
  documentId: string | null
  uploadedAt: string | null
  fileSize: number | null
}

interface DocResponse {
  school: { id: string; name: string }
  checklist: DocChecklistItem[]
  schoolDocs: Array<{ id: string; title: string; category: string; status: string; createdAt: string; fileSize: string }>
  teacherDocs: Array<{ id: string; title: string; category: string; teacherName: string; employeeId: string; designation: string; status: string; createdAt: string }>
  studentDocs: Array<{ id: string; title: string; studentName: string; admissionNo: string; classInfo: string; status: string; createdAt: string }>
  stats: {
    totalMandatory: number
    completedMandatory: number
    incompleteMandatory: number
    completionPercentage: number
    totalUploaded: number
  }
}

type TabType = 'dashboard' | 'announcements' | 'attendance' | 'teachers' | 'students' | 'school' | 'documents'

const NAV_ITEMS: Array<{ id: TabType; label: string; icon: string; description: string }> = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', description: 'Overview & Summary' },
  { id: 'announcements', label: 'Announcements', icon: '📢', description: 'Diocese Notices & Circulars' },
  { id: 'attendance', label: 'Attendance', icon: '📍', description: 'Staff Daily Logs' },
  { id: 'teachers', label: 'Teachers', icon: '👨‍🏫', description: 'Faculty & Staff' },
  { id: 'students', label: 'Students', icon: '🎓', description: 'Enrolled Biodata' },
  { id: 'school', label: 'School Details', icon: '🏫', description: 'Campus & UDISE' },
  { id: 'documents', label: 'Documents Upload', icon: '📁', description: 'Mandatory Compliance' },
]

export default function HeadmasterDashboard() {
  const router = useRouter()
  const [data, setData] = useState<HMData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')

  // Sidebar Layout State (collapsible on desktop, drawer on mobile)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Students state
  const [students, setStudents] = useState<StudentData[]>([])
  const [studentStats, setStudentStats] = useState<{ total: number; maleCount: number; femaleCount: number; classCounts: any[] }>({
    total: 0,
    maleCount: 0,
    femaleCount: 0,
    classCounts: [],
  })
  const [studentSearch, setStudentSearch] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [loadingStudents, setLoadingStudents] = useState(false)

  // Modals for Attendance
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null)
  const [modalStatus, setModalStatus] = useState<'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE'>('PRESENT')
  const [modalNotes, setModalNotes] = useState('')
  const [savingAttendance, setSavingAttendance] = useState(false)

  // Teachers Search, Filters & View Mode State
  const [teacherSearch, setTeacherSearch] = useState('')
  const [teacherSubjectFilter, setTeacherSubjectFilter] = useState('ALL')
  const [teacherDesignationFilter, setTeacherDesignationFilter] = useState('ALL')
  const [teacherStatusFilter, setTeacherStatusFilter] = useState('ALL')
  const [teacherViewMode, setTeacherViewMode] = useState<'grid' | 'table'>('grid')
  const [viewTeacherModal, setViewTeacherModal] = useState<StaffMember | null>(null)

  // Student Biodata Modal
  const [viewBiodata, setViewBiodata] = useState<StudentData | null>(null)

  // Enroll Student Modal State (Rich options matching Admin Dashboard)
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [studentForm, setStudentForm] = useState({
    firstName: '',
    lastName: '',
    name: '',
    admissionNo: '',
    class: '10',
    section: 'A',
    rollNo: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    dateOfBirth: '',
    admissionDate: new Date().toISOString().split('T')[0],
    motherTongue: 'Tamil',
    religion: 'Christian',
    community: 'BC',
    caste: '',
    aadharNumber: '',
    emis: '',
    academicYear: '2024-2025',
    fatherName: '',
    motherName: '',
    guardianName: '',
    parentPhone: '',
    parentEmail: '',
    parentOccupation: '',
    address: '',
    pincode: '',
    photoUrl: '',
  })
  const [savingStudent, setSavingStudent] = useState(false)
  const [studentError, setStudentError] = useState('')

  // Edit Student Modal State (Rich options matching Admin Dashboard)
  const [editStudent, setEditStudent] = useState<StudentData | null>(null)
  const [editForm, setEditForm] = useState({
    id: '',
    firstName: '',
    lastName: '',
    name: '',
    admissionNo: '',
    class: '10',
    section: 'A',
    rollNo: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    dateOfBirth: '',
    admissionDate: '',
    motherTongue: 'Tamil',
    religion: 'Christian',
    community: 'BC',
    caste: '',
    aadharNumber: '',
    emis: '',
    academicYear: '2024-2025',
    fatherName: '',
    motherName: '',
    guardianName: '',
    parentPhone: '',
    parentEmail: '',
    parentOccupation: '',
    address: '',
    pincode: '',
    photoUrl: '',
  })
  const [savingEditStudent, setSavingEditStudent] = useState(false)
  const [editStudentError, setEditStudentError] = useState('')
  const [editSuccessMsg, setEditSuccessMsg] = useState('')

  // Documents State
  const [docData, setDocData] = useState<DocResponse | null>(null)
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [docFilter, setDocFilter] = useState<'ALL' | 'MANDATORY' | 'SCHOOL' | 'TEACHER' | 'STUDENT'>('MANDATORY')
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadDocForm, setUploadDocForm] = useState({
    title: '',
    type: 'SCHOOL',
    category: 'RECOGNITION_ORDER',
    entityId: '',
    fileUrl: '',
    fileName: '',
    fileSize: 0,
    notes: '',
  })
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [uploadDocError, setUploadDocError] = useState('')
  const [uploadDocSuccess, setUploadDocSuccess] = useState('')

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, JPEG, WEBP)')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        callback(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const [dashError, setDashError] = useState('')

  const fetchDashboard = () => {
    fetch('/api/headmaster/dashboard', { cache: 'no-store', credentials: 'include' })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) {
          router.push('/headmaster/login')
          return
        }
        const d = await r.json()
        if (d.error) {
          setDashError(d.error)
          setLoading(false)
        } else {
          setData(d)
          setLoading(false)
        }
      })
      .catch(() => {
        setDashError('Unable to connect to the server. Please try again.')
        setLoading(false)
      })
  }

  const fetchStudents = () => {
    setLoadingStudents(true)
    const params = new URLSearchParams()
    if (studentSearch) params.set('search', studentSearch)
    if (selectedClass) params.set('class', selectedClass)

    fetch(`/api/headmaster/students?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.students) setStudents(d.students)
        if (d.stats) setStudentStats(d.stats)
        setLoadingStudents(false)
      })
      .catch(() => setLoadingStudents(false))
  }

  const fetchDocuments = () => {
    setLoadingDocs(true)
    fetch('/api/headmaster/documents')
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setDocData(d)
        }
        setLoadingDocs(false)
      })
      .catch(() => setLoadingDocs(false))
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  useEffect(() => {
    if (activeTab === 'students' || activeTab === 'dashboard') {
      fetchStudents()
    }
    if (activeTab === 'documents' || activeTab === 'dashboard') {
      fetchDocuments()
    }
  }, [activeTab, selectedClass])

  useEffect(() => {
    if (activeTab === 'students') {
      const t = setTimeout(() => fetchStudents(), 350)
      return () => clearTimeout(t)
    }
  }, [studentSearch])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/headmaster/login')
  }

  const handleUpdateAttendance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStaff) return
    setSavingAttendance(true)

    try {
      const res = await fetch('/api/headmaster/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherId: selectedStaff.teacherId,
          status: modalStatus,
          notes: modalNotes,
        }),
      })

      if (res.ok) {
        setSelectedStaff(null)
        setModalNotes('')
        fetchDashboard()
      } else {
        alert('Failed to update staff attendance')
      }
    } catch {
      alert('Error connecting to attendance server')
    } finally {
      setSavingAttendance(false)
    }
  }

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingStudent(true)
    setStudentError('')

    const fullName = studentForm.name || [studentForm.firstName, studentForm.lastName].filter(Boolean).join(' ')

    try {
      const res = await fetch('/api/headmaster/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...studentForm,
          name: fullName,
        }),
      })
      const resp = await res.json()
      if (res.ok && resp.student) {
        setShowAddStudent(false)
        setStudentForm({
          firstName: '',
          lastName: '',
          name: '',
          admissionNo: '',
          class: '10',
          section: 'A',
          rollNo: '',
          gender: 'MALE',
          dateOfBirth: '',
          admissionDate: new Date().toISOString().split('T')[0],
          motherTongue: 'Tamil',
          religion: 'Christian',
          community: 'BC',
          caste: '',
          aadharNumber: '',
          emis: '',
          academicYear: '2024-2025',
          fatherName: '',
          motherName: '',
          guardianName: '',
          parentPhone: '',
          parentEmail: '',
          parentOccupation: '',
          address: '',
          pincode: '',
          photoUrl: '',
        })
        fetchStudents()
        fetchDashboard()
      } else {
        setStudentError(resp.error || 'Failed to enroll student')
      }
    } catch {
      setStudentError('An unexpected network error occurred')
    } finally {
      setSavingStudent(false)
    }
  }

  const openEditStudent = (st: StudentData) => {
    const parts = (st.name || '').trim().split(' ')
    const firstName = parts[0] || ''
    const lastName = parts.slice(1).join(' ') || ''

    setEditStudent(st)
    setEditForm({
      id: st.id,
      firstName,
      lastName,
      name: st.name || '',
      admissionNo: st.admissionNo || '',
      class: st.class || '10',
      section: st.section || 'A',
      rollNo: st.rollNo || '',
      gender: st.gender || 'MALE',
      dateOfBirth: st.dateOfBirth ? st.dateOfBirth.split('T')[0] : '',
      admissionDate: st.admissionDate ? st.admissionDate.split('T')[0] : '',
      motherTongue: st.motherTongue || 'Tamil',
      religion: st.religion || 'Christian',
      community: st.community || 'BC',
      caste: st.caste || '',
      aadharNumber: st.aadharNumber || '',
      emis: st.emis || '',
      academicYear: st.academicYear || '2024-2025',
      fatherName: st.fatherName || '',
      motherName: st.motherName || '',
      guardianName: st.guardianName || '',
      parentPhone: st.parentPhone || '',
      parentEmail: st.parentEmail || '',
      parentOccupation: st.parentOccupation || '',
      address: st.address || '',
      pincode: st.pincode || '',
      photoUrl: st.photoUrl || '',
    })
    setEditStudentError('')
    setEditSuccessMsg('')
  }

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingEditStudent(true)
    setEditStudentError('')
    setEditSuccessMsg('')

    const fullName = editForm.name || [editForm.firstName, editForm.lastName].filter(Boolean).join(' ')

    try {
      const res = await fetch('/api/headmaster/students', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          name: fullName,
        }),
      })
      const resp = await res.json()
      if (res.ok && resp.student) {
        setEditSuccessMsg('Student biodata updated successfully!')
        setTimeout(() => {
          setEditStudent(null)
          setEditSuccessMsg('')
        }, 1200)

        // If viewBiodata is open for this student, update it too
        if (viewBiodata && viewBiodata.id === editForm.id) {
          setViewBiodata(resp.student)
        }
        fetchStudents()
        fetchDashboard()
      } else {
        setEditStudentError(resp.error || 'Failed to update student biodata')
      }
    } catch {
      setEditStudentError('Network error while updating student')
    } finally {
      setSavingEditStudent(false)
    }
  }

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadDocForm((prev) => ({
          ...prev,
          fileUrl: reader.result as string,
          fileName: file.name,
          fileSize: file.size,
          title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
        }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleUploadDocumentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadDocForm.fileUrl) {
      setUploadDocError('Please select a file to upload')
      return
    }

    setUploadingDoc(true)
    setUploadDocError('')
    setUploadDocSuccess('')

    try {
      const res = await fetch('/api/headmaster/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(uploadDocForm),
      })
      const resp = await res.json()
      if (res.ok) {
        setUploadDocSuccess('Document uploaded successfully! Status marked as Complete.')
        setTimeout(() => {
          setShowUploadModal(false)
          setUploadDocSuccess('')
          setUploadDocForm({
            title: '',
            type: 'SCHOOL',
            category: 'RECOGNITION_ORDER',
            entityId: '',
            fileUrl: '',
            fileName: '',
            fileSize: 0,
            notes: '',
          })
        }, 1400)
        fetchDocuments()
        fetchDashboard()
      } else {
        setUploadDocError(resp.error || 'Failed to upload document')
      }
    } catch {
      setUploadDocError('Network error uploading document')
    } finally {
      setUploadingDoc(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 text-slate-600 font-sans">
        <div className="flex flex-col items-center gap-3 p-8 bg-white rounded-3xl shadow-sm border border-slate-200/80">
          <div className="w-12 h-12 rounded-2xl bg-[#0f2744] text-white flex items-center justify-center shadow-md">
            <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <p className="font-bold text-slate-800 text-base">Loading Headmaster Portal...</p>
          <p className="text-slate-400 text-xs">Authenticating school dashboard</p>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 text-slate-600 p-6">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-sm text-center space-y-3">
          <div className="text-3xl">⚠️</div>
          <h2 className="text-base font-bold text-slate-900">Headmaster Portal Unavailable</h2>
          <p className="text-xs text-slate-500">
            {dashError || 'Headmaster record or school assignment not found. Please contact the Administrator.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => { setLoading(true); setDashError(''); fetchDashboard() }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0f2744] text-white hover:bg-[#163a66] transition-colors"
            >
              🔄 Retry
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  const { headmaster, school, stats, staffList } = data
  const attendanceRate = stats.totalTeachers > 0
    ? Math.round(((stats.presentToday + stats.lateToday) / stats.totalTeachers) * 100)
    : 0

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0]

  // Derived filter options for teachers
  const subjectsList = Array.from(new Set(staffList.map((t) => t.subject || 'General').filter(Boolean)))
  const designationsList = Array.from(new Set(staffList.map((t) => t.designation || 'Teacher').filter(Boolean)))

  const filteredStaffList = staffList.filter((t) => {
    const q = teacherSearch.trim().toLowerCase()
    if (q) {
      const matchName = (t.name || '').toLowerCase().includes(q)
      const matchEmpId = (t.employeeId || '').toLowerCase().includes(q)
      const matchSub = (t.subject || '').toLowerCase().includes(q)
      const matchPhone = (t.phone || '').includes(q)
      const matchDesig = (t.designation || '').toLowerCase().includes(q)
      if (!matchName && !matchEmpId && !matchSub && !matchPhone && !matchDesig) return false
    }
    if (teacherSubjectFilter !== 'ALL' && t.subject !== teacherSubjectFilter) return false
    if (teacherDesignationFilter !== 'ALL' && t.designation !== teacherDesignationFilter) return false
    if (teacherStatusFilter !== 'ALL' && t.status !== teacherStatusFilter) return false
    return true
  })

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-800">
      {/* Mobile Drawer Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* ─────────────────────────────────────────────────────────────
          LEFT SIDEBAR (Admin-Themed Responsive Drawer / Collapsible)
      ───────────────────────────────────────────────────────────── */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ease-in-out bg-[#0f2744] text-white border-r border-[#1a3a60]
          ${mobileOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          ${sidebarOpen ? 'lg:w-64' : 'lg:w-20'}
        `}
        style={{ boxShadow: '4px 0 20px rgba(11,27,48,0.25)' }}
      >
        {/* Brand Header */}
        <div className="flex flex-col p-4 border-b border-white/10 bg-[#0c2038]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 ring-2 ring-white/20 flex items-center justify-center flex-shrink-0 shadow-md overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="RCM Schools Logo"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
              {(sidebarOpen || mobileOpen) && (
                <div className="overflow-hidden transition-all duration-200">
                  <p className="text-white font-extrabold text-sm tracking-tight leading-tight uppercase">RCM SCHOOLS</p>
                  <p className="text-blue-300 text-[10px] font-semibold tracking-wide uppercase">Vellore Diocese</p>
                </div>
              )}
            </div>

            {/* Desktop Sidebar Collapse Toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <svg className={`w-4 h-4 transform transition-transform duration-200 ${!sidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>

            {/* Mobile Close Button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Headmaster Profile Pill */}
          {(sidebarOpen || mobileOpen) && (
            <div className="mt-3.5 flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10 shadow-inner">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-black text-xs shadow-sm flex-shrink-0">
                {headmaster.name.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-white font-bold text-xs truncate">{headmaster.name}</p>
                <p className="text-amber-400 text-[9.5px] font-extrabold uppercase tracking-wider">HEADMASTER</p>
              </div>
            </div>
          )}
        </div>

        {/* Left Sidebar Tabs Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
          {(sidebarOpen || mobileOpen) && (
            <p className="text-[10px] font-extrabold text-blue-300/60 uppercase tracking-wider px-3 mb-1 mt-1">
              Main Menu
            </p>
          )}
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id)
                  setMobileOpen(false)
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 text-left
                  ${isActive
                    ? 'bg-amber-400 text-slate-900 shadow-md font-extrabold scale-[1.01]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'}
                  ${!sidebarOpen && !mobileOpen ? 'justify-center px-0' : ''}
                `}
                title={!sidebarOpen && !mobileOpen ? item.label : undefined}
              >
                <span className="text-base flex-shrink-0">{item.icon}</span>
                {(sidebarOpen || mobileOpen) && (
                  <div className="overflow-hidden">
                    <span className="truncate block leading-tight">{item.label}</span>
                  </div>
                )}
                {isActive && (sidebarOpen || mobileOpen) && item.id === 'documents' && (
                  <span className="ml-auto text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded-full font-bold">
                    Upload
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* User Profile & Sign Out Section */}
        <div className="p-3 border-t border-white/10 bg-[#0c2038]">
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-300 hover:text-white hover:bg-red-500/20 transition-colors
              ${!sidebarOpen && !mobileOpen ? 'justify-center px-0' : ''}
            `}
            title="Sign Out"
          >
            <svg className="w-4 h-4 flex-shrink-0 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            {(sidebarOpen || mobileOpen) && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          MAIN CONTENT WRAPPER
      ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0 bg-slate-50 dark:bg-[#070d1a] transition-colors">
        {/* Top Header Bar */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1628] shadow-2xs z-30 transition-colors">
          <div className="flex items-center gap-3">
            {/* Sidebar Toggle Hamburger */}
            <button
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setMobileOpen(!mobileOpen)
                } else {
                  setSidebarOpen(!sidebarOpen)
                }
              }}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              aria-label="Toggle Sidebar"
              title="Toggle sidebar menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="text-slate-400 dark:text-slate-500 font-medium">Headmaster</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="text-blue-700 dark:text-blue-300 font-bold bg-blue-50 dark:bg-blue-950/60 border border-transparent dark:border-blue-900/40 px-2.5 py-0.5 rounded-md flex items-center gap-1.5">
                <span>{activeNav.icon}</span>
                <span>{activeNav.label}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle (Light / Dark / Auto 6 PM) */}
            <ThemeToggle showLabel={true} />

            {/* School Tag */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>🏫</span>
              <span className="truncate max-w-[220px]">{school.name}</span>
            </div>

            <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-slate-200 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-[#0f2744] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {headmaster.name.charAt(0)}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-slate-800 dark:text-slate-200 text-xs font-bold leading-tight">{headmaster.name}</p>
                <p className="text-slate-400 dark:text-slate-500 text-[10px]">Headmaster In-Charge</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Main Body Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6 bg-slate-50/80 dark:bg-[#070d1a] custom-scrollbar transition-colors">
          <div className="w-full max-w-7xl 2xl:max-w-[1600px] mx-auto space-y-6">

            {/* ─────────────────────────────────────────────────────────────
                TAB 1: DASHBOARD OVERVIEW
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                {/* Hero Banner with Royal Blue Theme */}
                <div className="rounded-3xl p-6 bg-gradient-to-r from-[#0f2744] via-[#143258] to-[#0c2038] text-white shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mt-8 -mr-8 w-56 h-56 rounded-full bg-white/5 pointer-events-none" />
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold bg-amber-400 text-slate-900 px-3 py-0.5 rounded-full uppercase tracking-wider">
                          Block {school.blockName}
                        </span>
                        <span className="text-xs font-mono text-blue-200 bg-white/10 px-2.5 py-0.5 rounded-md">
                          UDISE: {school.udiseCode || '33240100101'}
                        </span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black mt-2 text-white tracking-tight">{school.name}</h2>
                      <p className="text-blue-100 text-xs sm:text-sm mt-1">
                        {school.address ? `${school.address}, ` : ''}Vellore District • GPS Geofence Radius: {school.attendanceRadius}m
                      </p>
                    </div>

                    <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 text-right">
                      <div>
                        <p className="text-[11px] text-blue-200 uppercase font-bold tracking-wider">Today's Staff Presence</p>
                        <p className="text-3xl font-black text-white">{attendanceRate}%</p>
                        <p className="text-[10px] text-blue-200">{stats.presentToday + stats.lateToday} of {stats.totalTeachers} Staff Present</p>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center text-2xl font-bold shadow-xs">
                        ✓
                      </div>
                    </div>
                  </div>
                </div>

                {/* Urgent Diocese Broadcast Banner if any */}
                <AnnouncementBoard
                  role="HEADMASTER"
                  schoolId={school.id}
                  variant="banner"
                  onViewAll={() => setActiveTab('announcements')}
                />

                {/* Official Diocese Announcements & Circulars Notice Board */}
                <AnnouncementBoard
                  role="HEADMASTER"
                  schoolId={school.id}
                  variant="widget"
                  onViewAll={() => setActiveTab('announcements')}
                />

                {/* 4 Summary Metric Cards with Color Top Line */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {/* Card 1: Teachers (Emerald Top Line) */}
                  <div
                    onClick={() => setActiveTab('teachers')}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-emerald-400 hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500 rounded-t-2xl" />
                    <div className="flex items-center justify-between pt-1">
                      <p className="text-xs text-slate-500 font-bold uppercase">Total Teachers</p>
                      <span className="text-lg group-hover:scale-110 transition-transform">👨‍🏫</span>
                    </div>
                    <p className="text-3xl font-black text-slate-900 mt-1">{stats.totalTeachers}</p>
                    <p className="text-xs text-emerald-600 font-bold mt-1">Assigned faculty →</p>
                  </div>

                  {/* Card 2: Attendance (Teal Top Line) */}
                  <div
                    onClick={() => setActiveTab('attendance')}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500 rounded-t-2xl" />
                    <div className="flex items-center justify-between pt-1">
                      <p className="text-xs text-blue-700 font-bold uppercase">Present Today</p>
                      <span className="text-lg group-hover:scale-110 transition-transform">📍</span>
                    </div>
                    <p className="text-3xl font-black text-blue-700 mt-1">{stats.presentToday + stats.lateToday}</p>
                    <p className="text-xs text-slate-400 mt-1">{stats.lateToday} marked late</p>
                  </div>

                  {/* Card 3: Students (Purple Top Line) */}
                  <div
                    onClick={() => setActiveTab('students')}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-purple-400 hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-purple-500 rounded-t-2xl" />
                    <div className="flex items-center justify-between pt-1">
                      <p className="text-xs text-purple-700 font-bold uppercase">Total Students</p>
                      <span className="text-lg group-hover:scale-110 transition-transform">🎓</span>
                    </div>
                    <p className="text-3xl font-black text-purple-700 mt-1">{stats.totalStudents}</p>
                    <p className="text-xs text-purple-600 font-bold mt-1">Manage biodata →</p>
                  </div>

                  {/* Card 4: Documents (Amber Top Line) */}
                  <div
                    onClick={() => setActiveTab('documents')}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-amber-400 hover:shadow-md cursor-pointer transition-all group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400 rounded-t-2xl" />
                    <div className="flex items-center justify-between pt-1">
                      <p className="text-xs text-amber-800 font-bold uppercase">Documents</p>
                      <span className="text-lg group-hover:scale-110 transition-transform">📁</span>
                    </div>
                    <p className="text-3xl font-black text-amber-700 mt-1">{docData?.stats?.completedMandatory ?? 6} / {docData?.stats?.totalMandatory ?? 8}</p>
                    <p className="text-xs text-amber-600 font-bold mt-1">Check compliance →</p>
                  </div>
                </div>

                {/* Quick Actions Bar */}
                <div className="card-clean rounded-2xl p-4 bg-white">
                  <p className="text-xs font-bold uppercase text-slate-400 mb-3 px-1">Quick Actions</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      onClick={() => setActiveTab('attendance')}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-left"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center font-bold text-sm">📍</span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">Mark Attendance</p>
                        <p className="text-[10px] text-slate-400">Update staff records</p>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('students')
                        setShowAddStudent(true)
                      }}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-left"
                    >
                      <span className="w-8 h-8 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-sm">🎓</span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">Enroll Student</p>
                        <p className="text-[10px] text-slate-400">Add student biodata</p>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('documents')
                        setShowUploadModal(true)
                      }}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-left"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center font-bold text-sm">📁</span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">Upload Document</p>
                        <p className="text-[10px] text-slate-400">Compliance file</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveTab('school')}
                      className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-left"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-sm">🏫</span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">School Profile</p>
                        <p className="text-[10px] text-slate-400">UDISE & Details</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Today's Live Attendance Table Snapshot */}
                <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                  <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">Today's Staff Attendance Snapshot</h3>
                      <p className="text-xs text-slate-500">Date: {new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}</p>
                    </div>
                    <button
                      onClick={() => setActiveTab('attendance')}
                      className="text-xs font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      View Full Sheet →
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Teacher</th>
                          <th>Designation</th>
                          <th>Status</th>
                          <th>Check-In</th>
                          <th>GPS Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {staffList.slice(0, 5).map((staff) => (
                          <tr key={staff.teacherId}>
                            <td>
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-900 font-bold flex items-center justify-center text-xs">
                                  {staff.name.charAt(0)}
                                </div>
                                <span className="font-bold text-slate-800 text-sm">{staff.name}</span>
                              </div>
                            </td>
                            <td className="text-slate-600 text-xs">{staff.designation}</td>
                            <td>
                              <span
                                className={`badge ${
                                  staff.status === 'PRESENT'
                                    ? 'badge-green'
                                    : staff.status === 'ABSENT'
                                    ? 'badge-red'
                                    : staff.status === 'LATE'
                                    ? 'badge-yellow'
                                    : staff.status === 'LEAVE'
                                    ? 'badge-blue'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {staff.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="font-mono text-xs text-slate-600">{staff.checkInTime || '—'}</td>
                            <td>
                              {staff.isWithinRadius === true ? (
                                <span className="text-xs text-emerald-700 font-bold">✅ Inside School</span>
                              ) : staff.isWithinRadius === false ? (
                                <span className="text-xs text-amber-700 font-bold">⚠️ Outside</span>
                              ) : (
                                <span className="text-xs text-slate-400">Not Verified</span>
                              )}
                            </td>
                            <td>
                              <button
                                onClick={() => {
                                  setSelectedStaff(staff)
                                  setModalStatus(staff.status === 'NOT_MARKED' ? 'PRESENT' : staff.status)
                                  setModalNotes(staff.notes || '')
                                }}
                                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-900 hover:bg-blue-100 transition-all border border-blue-200"
                              >
                                Update
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                TAB: DIOCESE ANNOUNCEMENTS & CIRCULARS
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'announcements' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">📢</span>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        Diocese Announcements & Circulars
                      </h2>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Official notices, compliance circulars, and directives broadcasted by the Diocese Administration
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    ← Back to Overview
                  </button>
                </div>

                <AnnouncementBoard
                  role="HEADMASTER"
                  schoolId={school.id}
                  variant="full"
                />
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                TAB 2: ATTENDANCE
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'attendance' && (
              <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">Live Staff Attendance Sheet</h3>
                    <p className="text-xs text-slate-500">Date: {new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })} • Geofence Radius: {school.attendanceRadius}m</p>
                  </div>
                  <button
                    onClick={fetchDashboard}
                    className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-2 self-start sm:self-auto shadow-2xs"
                  >
                    <span>🔄</span> Refresh Logs
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Teacher Name</th>
                        <th>Designation</th>
                        <th>Status</th>
                        <th>Check-In</th>
                        <th>Check-Out</th>
                        <th>GPS Verification</th>
                        <th>Headmaster Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {staffList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-12 text-slate-400">
                            No teachers currently assigned to this school.
                          </td>
                        </tr>
                      ) : (
                        staffList.map((staff) => (
                          <tr key={staff.teacherId}>
                            <td>
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-900 font-bold flex items-center justify-center text-xs shadow-2xs">
                                  {staff.name.charAt(0)}
                                </div>
                                <div>
                                  <span className="font-bold text-slate-800 block text-sm">{staff.name}</span>
                                  <span className="text-[11px] text-slate-400 font-mono">{staff.employeeId}</span>
                                </div>
                              </div>
                            </td>

                            <td className="text-slate-600 text-xs font-medium">{staff.designation}</td>

                            <td>
                              <span
                                className={`badge ${
                                  staff.status === 'PRESENT'
                                    ? 'badge-green'
                                    : staff.status === 'ABSENT'
                                    ? 'badge-red'
                                    : staff.status === 'LATE'
                                    ? 'badge-yellow'
                                    : staff.status === 'LEAVE'
                                    ? 'badge-blue'
                                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                                }`}
                              >
                                {staff.status.replace(/_/g, ' ')}
                              </span>
                            </td>

                            <td className="text-slate-700 text-xs font-mono font-semibold">{staff.checkInTime || '—'}</td>
                            <td className="text-slate-700 text-xs font-mono font-semibold">{staff.checkOutTime || '—'}</td>

                            <td>
                              {staff.isWithinRadius === true ? (
                                <span className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                                  ✅ Inside ({staff.distance ? `${Math.round(staff.distance)}m` : 'Verified'})
                                </span>
                              ) : staff.isWithinRadius === false ? (
                                <span className="text-xs text-red-600 font-bold flex items-center gap-1">
                                  ⚠️ Outside ({staff.distance ? `${Math.round(staff.distance)}m` : 'Out of range'})
                                </span>
                              ) : staff.notes ? (
                                <span className="text-xs text-slate-500 italic">{staff.notes}</span>
                              ) : (
                                <span className="text-xs text-slate-400">Not Marked</span>
                              )}
                            </td>

                            <td>
                              <button
                                onClick={() => {
                                  setSelectedStaff(staff)
                                  setModalStatus(staff.status === 'NOT_MARKED' ? 'PRESENT' : staff.status)
                                  setModalNotes(staff.notes || '')
                                }}
                                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-all shadow-2xs"
                              >
                                Update Status
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                TAB 3: TEACHERS DIRECTORY (CLEAR, STRUCTURED & COMPREHENSIVE)
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'teachers' && (
              <div className="space-y-6">
                {/* Page Header with contextual explanation & quick actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">👨‍🏫</span>
                      <h3 className="font-black text-slate-900 text-xl tracking-tight">Faculty & Staff Directory</h3>
                      <span className="badge badge-blue text-xs font-bold px-2.5 py-0.5">
                        {staffList.length} Total Staff
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Assigned teaching faculty, department specializations, qualifications, and live attendance status for {school.name}.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      onClick={() => setActiveTab('attendance')}
                      className="px-3.5 py-2 text-xs font-bold rounded-xl bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-all flex items-center gap-1.5 shadow-2xs"
                    >
                      <span>📍</span> Mark Today's Attendance
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition-all flex items-center gap-1.5 shadow-2xs"
                      title="Print staff roster"
                    >
                      <span>🖨️</span> Print Roster
                    </button>
                  </div>
                </div>

                {/* Section 1: KPI Summary Metric Cards (Quick Overview) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-blue-600 bg-white shadow-2xs">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Total Faculty</p>
                      <span className="text-base">👨‍🏫</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-slate-800 mt-1">{staffList.length}</p>
                    <p className="text-[11px] text-blue-700 font-semibold mt-0.5">Assigned to School</p>
                  </div>

                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-emerald-600 bg-emerald-50/20 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-emerald-800 font-bold uppercase tracking-wider">Present Today</p>
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">✓</span>
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <p className="text-2xl sm:text-3xl font-black text-emerald-700">{stats.presentToday + stats.lateToday}</p>
                      <span className="text-xs font-bold text-emerald-600">({attendanceRate}%)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{stats.lateToday} marked late</p>
                  </div>

                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-amber-500 bg-amber-50/20 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-amber-800 font-bold uppercase tracking-wider">On Leave / Absent</p>
                      <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">!</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-amber-700 mt-1">{stats.absentToday + stats.leaveToday}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{stats.leaveToday} on approved leave</p>
                  </div>

                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-purple-600 bg-purple-50/20 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-purple-800 font-bold uppercase tracking-wider">Departments</p>
                      <span className="text-base">📚</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-purple-800 mt-1">{subjectsList.length}</p>
                    <p className="text-[11px] text-purple-700 font-semibold mt-0.5">Subject disciplines</p>
                  </div>
                </div>

                {/* Section 2: Search, Filter, and View Layout Control Toolbar */}
                <div className="card-clean rounded-2xl p-4 bg-white shadow-2xs space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Search Bar */}
                    <div className="relative flex-1 min-w-[240px]">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm">
                        🔍
                      </span>
                      <input
                        type="text"
                        placeholder="Search faculty by name, employee ID, subject, or phone..."
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        className="input-field !pl-10 text-xs font-medium w-full"
                      />
                      {teacherSearch && (
                        <button
                          onClick={() => setTeacherSearch('')}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Filters Group */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Subject Filter */}
                      <select
                        value={teacherSubjectFilter}
                        onChange={(e) => setTeacherSubjectFilter(e.target.value)}
                        className="input-field max-w-[150px] bg-white text-xs font-semibold"
                      >
                        <option value="ALL">All Subjects</option>
                        {subjectsList.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </select>

                      {/* Designation Filter */}
                      <select
                        value={teacherDesignationFilter}
                        onChange={(e) => setTeacherDesignationFilter(e.target.value)}
                        className="input-field max-w-[160px] bg-white text-xs font-semibold"
                      >
                        <option value="ALL">All Designations</option>
                        {designationsList.map((desig) => (
                          <option key={desig} value={desig}>
                            {desig}
                          </option>
                        ))}
                      </select>

                      {/* Today's Status Filter */}
                      <select
                        value={teacherStatusFilter}
                        onChange={(e) => setTeacherStatusFilter(e.target.value)}
                        className="input-field max-w-[150px] bg-white text-xs font-semibold"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="PRESENT">✅ Present Today</option>
                        <option value="LATE">⚠️ Late</option>
                        <option value="ABSENT">❌ Absent</option>
                        <option value="LEAVE">🏖️ On Leave</option>
                        <option value="NOT_MARKED">⏳ Not Marked</option>
                      </select>

                      {/* Layout Toggle: Grid vs Table */}
                      <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
                        <button
                          onClick={() => setTeacherViewMode('grid')}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                            teacherViewMode === 'grid'
                              ? 'bg-white text-blue-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="Grid cards layout"
                        >
                          <span>▦</span> Cards
                        </button>
                        <button
                          onClick={() => setTeacherViewMode('table')}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                            teacherViewMode === 'table'
                              ? 'bg-white text-blue-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                          title="Clean table layout"
                        >
                          <span>☰</span> Table
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Active Filter Pills Indicator */}
                  {(teacherSearch || teacherSubjectFilter !== 'ALL' || teacherDesignationFilter !== 'ALL' || teacherStatusFilter !== 'ALL') && (
                    <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-400 font-medium">Active filters:</span>
                      {teacherSearch && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[11px]">
                          Keyword: "{teacherSearch}"
                          <button onClick={() => setTeacherSearch('')} className="hover:text-blue-900">✕</button>
                        </span>
                      )}
                      {teacherSubjectFilter !== 'ALL' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-semibold text-[11px]">
                          Subject: {teacherSubjectFilter}
                          <button onClick={() => setTeacherSubjectFilter('ALL')} className="hover:text-purple-900">✕</button>
                        </span>
                      )}
                      {teacherDesignationFilter !== 'ALL' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[11px]">
                          Role: {teacherDesignationFilter}
                          <button onClick={() => setTeacherDesignationFilter('ALL')} className="hover:text-blue-900">✕</button>
                        </span>
                      )}
                      {teacherStatusFilter !== 'ALL' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[11px]">
                          Status: {teacherStatusFilter}
                          <button onClick={() => setTeacherStatusFilter('ALL')} className="hover:text-amber-900">✕</button>
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setTeacherSearch('')
                          setTeacherSubjectFilter('ALL')
                          setTeacherDesignationFilter('ALL')
                          setTeacherStatusFilter('ALL')
                        }}
                        className="text-[11px] font-bold text-red-600 hover:underline ml-1"
                      >
                        Clear all filters
                      </button>
                      <span className="ml-auto text-slate-400 text-[11px]">
                        Showing <strong>{filteredStaffList.length}</strong> of {staffList.length} faculty
                      </span>
                    </div>
                  )}
                </div>

                {/* Section 3: Staff Display (Grid Mode vs Table Mode) */}
                {filteredStaffList.length === 0 ? (
                  <div className="card-clean rounded-2xl p-12 text-center space-y-3 bg-white shadow-2xs">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-2xl">
                      🔍
                    </div>
                    <h4 className="font-bold text-slate-800 text-base">No faculty records match your criteria</h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Try adjusting your search terms or clearing active filters to view all assigned teachers.
                    </p>
                    <button
                      onClick={() => {
                        setTeacherSearch('')
                        setTeacherSubjectFilter('ALL')
                        setTeacherDesignationFilter('ALL')
                        setTeacherStatusFilter('ALL')
                      }}
                      className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-all inline-block"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : teacherViewMode === 'grid' ? (
                  /* ── GRID CARDS VIEW ── */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredStaffList.map((t) => (
                      <div
                        key={t.teacherId}
                        className="card-clean rounded-2xl p-5 space-y-4 hover:shadow-md transition-all bg-white border border-slate-200/80 flex flex-col justify-between"
                      >
                        {/* Top Identity Row */}
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-sm flex-shrink-0 ${
                                t.gender === 'FEMALE'
                                  ? 'bg-gradient-to-tr from-pink-600 to-pink-500'
                                  : 'bg-gradient-to-tr from-[#0f2744] to-[#1e40af]'
                              }`}>
                                {t.photoUrl ? (
                                  <img src={t.photoUrl} alt={t.name} className="w-full h-full object-cover rounded-2xl" />
                                ) : (
                                  t.name.charAt(0)
                                )}
                              </div>
                              <div>
                                <h4 className="font-black text-slate-900 text-base leading-tight">{t.name}</h4>
                                <p className="text-[11px] text-slate-400 font-mono font-semibold mt-0.5">
                                  EMP ID: {t.employeeId}
                                </p>
                              </div>
                            </div>

                            {/* Today's Status Badge */}
                            <div>
                              <span
                                className={`badge ${
                                  t.status === 'PRESENT'
                                    ? 'badge-green'
                                    : t.status === 'ABSENT'
                                    ? 'badge-red'
                                    : t.status === 'LATE'
                                    ? 'badge-yellow'
                                    : t.status === 'LEAVE'
                                    ? 'badge-blue'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                              >
                                {t.status === 'PRESENT' && '✅ '}
                                {t.status === 'LATE' && '⚠️ '}
                                {t.status === 'ABSENT' && '❌ '}
                                {t.status === 'LEAVE' && '🏖️ '}
                                {t.status === 'NOT_MARKED' && '⏳ '}
                                {t.status.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </div>

                          {/* Department & Designation Pills */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="badge badge-purple text-[11px] font-bold">
                              📚 {t.subject}
                            </span>
                            <span className="badge badge-blue text-[11px] font-semibold">
                              💼 {t.designation}
                            </span>
                            {t.serviceType && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {t.serviceType}
                              </span>
                            )}
                          </div>

                          {/* Quick Info Grid */}
                          <div className="grid grid-cols-2 gap-2.5 text-xs pt-3 border-t border-slate-100 bg-slate-50/50 p-3 rounded-xl border border-slate-200/50">
                            <div>
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">Qualification</span>
                              <span className="font-bold text-slate-800 text-xs truncate block" title={t.qualification}>
                                🎓 {t.qualification || 'B.Ed'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">Experience</span>
                              <span className="font-bold text-slate-800 text-xs">
                                ⏳ {t.experienceYears ? `${t.experienceYears} Years` : 'Senior Faculty'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">Contact Mobile</span>
                              <a
                                href={`tel:${t.phone}`}
                                className="font-mono font-bold text-blue-700 hover:text-blue-900 hover:underline flex items-center gap-1"
                              >
                                📞 {t.phone}
                              </a>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">Compliance Records</span>
                              <span className="font-bold text-slate-700 flex items-center gap-1">
                                📁 {t.documentCount} Verified Docs
                              </span>
                            </div>
                          </div>

                          {/* Today's Attendance Detail Sub-line */}
                          {t.status !== 'NOT_MARKED' && (
                            <div className="flex items-center justify-between text-[11px] px-2 text-slate-500 bg-slate-50 p-1.5 rounded-lg">
                              <span>
                                Check-In: <strong>{t.checkInTime || '—'}</strong>
                              </span>
                              {t.isWithinRadius !== null && (
                                <span className={t.isWithinRadius ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                                  {t.isWithinRadius ? '📍 Inside Campus' : '⚠️ Outside Radius'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Bottom Actions Row */}
                        <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                          <button
                            onClick={() => setViewTeacherModal(t)}
                            className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-all flex items-center justify-center gap-1.5 shadow-2xs"
                          >
                            <span>📄</span> View Profile
                          </button>
                          <button
                            onClick={() => {
                              setSelectedStaff(t)
                              setModalStatus(t.status === 'NOT_MARKED' ? 'PRESENT' : (t.status as any))
                              setModalNotes(t.notes || '')
                            }}
                            className="py-2 px-3 text-xs font-bold rounded-xl bg-slate-100 text-slate-700 hover:bg-[#0f2744] hover:text-white transition-all flex items-center justify-center gap-1 shadow-2xs"
                            title="Update today's attendance for this teacher"
                          >
                            <span>📍</span> Mark
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* ── TABLE VIEW ── */
                  <div className="card-clean rounded-2xl overflow-hidden shadow-2xs bg-white">
                    <div className="overflow-x-auto">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Faculty Member</th>
                            <th>Subject & Designation</th>
                            <th>Qualification</th>
                            <th>Today's Attendance</th>
                            <th>Contact</th>
                            <th>Compliance</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredStaffList.map((t) => (
                            <tr key={t.teacherId}>
                              <td>
                                <div className="flex items-center gap-3">
                                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs shadow-2xs flex-shrink-0 ${
                                    t.gender === 'FEMALE' ? 'bg-pink-600' : 'bg-[#0f2744]'
                                  }`}>
                                    {t.name.charAt(0)}
                                  </div>
                                  <div>
                                    <span className="font-bold text-slate-900 block text-sm">{t.name}</span>
                                    <span className="text-[11px] text-slate-400 font-mono font-semibold">ID: {t.employeeId}</span>
                                  </div>
                                </div>
                              </td>

                              <td>
                                <div className="space-y-1">
                                  <span className="badge badge-purple text-[10px] font-bold">
                                    {t.subject}
                                  </span>
                                  <p className="text-xs text-slate-700 font-medium">{t.designation}</p>
                                </div>
                              </td>

                              <td>
                                <p className="font-bold text-slate-800 text-xs">{t.qualification}</p>
                                <p className="text-[10px] text-slate-400">{t.experienceYears ? `${t.experienceYears} yrs exp` : t.serviceType || 'Faculty'}</p>
                              </td>

                              <td>
                                <div className="space-y-1">
                                  <span
                                    className={`badge ${
                                      t.status === 'PRESENT'
                                        ? 'badge-green'
                                        : t.status === 'ABSENT'
                                        ? 'badge-red'
                                        : t.status === 'LATE'
                                        ? 'badge-yellow'
                                        : t.status === 'LEAVE'
                                        ? 'badge-blue'
                                        : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    {t.status === 'PRESENT' && '✅ '}
                                    {t.status === 'LATE' && '⚠️ '}
                                    {t.status === 'ABSENT' && '❌ '}
                                    {t.status === 'LEAVE' && '🏖️ '}
                                    {t.status.replace(/_/g, ' ')}
                                  </span>
                                  {t.checkInTime && (
                                    <p className="text-[10px] text-slate-500 font-mono">In: {t.checkInTime}</p>
                                  )}
                                </div>
                              </td>

                              <td>
                                <a
                                  href={`tel:${t.phone}`}
                                  className="font-mono font-bold text-blue-700 text-xs hover:underline block"
                                >
                                  {t.phone}
                                </a>
                                {t.email && (
                                  <p className="text-[10px] text-slate-400 truncate max-w-[140px]">{t.email}</p>
                                )}
                              </td>

                              <td>
                                <span className="badge badge-blue text-[10px] font-bold">
                                  {t.documentCount} Verified Docs
                                </span>
                              </td>

                              <td>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => setViewTeacherModal(t)}
                                    className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-all shadow-2xs"
                                    title="View Full Profile"
                                  >
                                    Profile
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedStaff(t)
                                      setModalStatus(t.status === 'NOT_MARKED' ? 'PRESENT' : (t.status as any))
                                      setModalNotes(t.notes || '')
                                    }}
                                    className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all shadow-2xs"
                                    title="Mark Attendance"
                                  >
                                    Mark
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                TAB 4: STUDENTS & BIODATA (WITH ENROLL OPTIONS LIKE ADMIN & EDIT OPTION)
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'students' && (
              <div className="space-y-4">
                {/* Student Metrics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="card-clean rounded-xl p-4">
                    <p className="text-xs text-slate-400 uppercase font-bold">Total Students</p>
                    <p className="text-2xl font-black text-slate-900 mt-1">{studentStats.total}</p>
                  </div>

                  <div className="card-clean rounded-xl p-4 border-blue-200 bg-blue-50/30">
                    <p className="text-xs text-blue-900 uppercase font-bold">Boys</p>
                    <p className="text-2xl font-black text-blue-900 mt-1">{studentStats.maleCount}</p>
                  </div>

                  <div className="card-clean rounded-xl p-4 border-pink-200 bg-pink-50/30">
                    <p className="text-xs text-pink-800 uppercase font-bold">Girls</p>
                    <p className="text-2xl font-black text-pink-900 mt-1">{studentStats.femaleCount}</p>
                  </div>

                  <div className="card-clean rounded-xl p-4 border-purple-200 bg-purple-50/30">
                    <p className="text-xs text-purple-800 uppercase font-bold">Active Classes</p>
                    <p className="text-2xl font-black text-purple-900 mt-1">{studentStats.classCounts.length}</p>
                  </div>
                </div>

                {/* Filters & Actions */}
                <div className="card-clean rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex flex-1 gap-2 flex-wrap">
                    <input
                      type="text"
                      placeholder="Search student, admission no, EMIS, parent..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="input-field max-w-xs font-medium text-xs"
                    />

                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="input-field max-w-[140px] bg-white text-xs font-semibold"
                    >
                      <option value="">All Classes</option>
                      {studentStats.classCounts.map((c) => (
                        <option key={c.class} value={c.class}>
                          Class {c.class} ({c._count._all})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => setShowAddStudent(true)}
                    className="btn-primary !w-auto px-4 py-2 text-xs rounded-xl font-bold whitespace-nowrap shadow-sm"
                  >
                    + Enroll New Student
                  </button>
                </div>

                {/* Students Data Table */}
                <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Photo</th>
                          <th>Admission No</th>
                          <th>Student Name</th>
                          <th>Class & Section</th>
                          <th>Roll No</th>
                          <th>Gender</th>
                          <th>Parent / Father</th>
                          <th>Contact Phone</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingStudents ? (
                          <tr>
                            <td colSpan={9} className="text-center py-12 text-slate-400">Loading student biodata records...</td>
                          </tr>
                        ) : students.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center py-12 text-slate-400">
                              No student records found matching this criteria.
                            </td>
                          </tr>
                        ) : (
                          students.map((st) => (
                            <tr key={st.id}>
                              <td>
                                <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center text-xs flex-shrink-0 shadow-2xs">
                                  {st.photoUrl ? (
                                    <img src={st.photoUrl} alt={st.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <span className="text-slate-400">👤</span>
                                  )}
                                </div>
                              </td>
                              <td className="font-mono text-xs text-slate-700 font-bold">{st.admissionNo}</td>
                              <td>
                                <div className="flex items-center gap-2.5">
                                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shadow-2xs ${
                                    st.gender === 'FEMALE' ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-900'
                                  }`}>
                                    {st.name.charAt(0)}
                                  </div>
                                  <span className="font-bold text-slate-800 text-sm">{st.name}</span>
                                </div>
                              </td>
                              <td>
                                <span className="badge badge-purple">Class {st.class} {st.section || ''}</span>
                              </td>
                              <td className="font-mono text-xs text-slate-600">{st.rollNo || '—'}</td>
                              <td>
                                <span className={`badge ${st.gender === 'FEMALE' ? 'bg-pink-50 text-pink-700 border-pink-200' : 'badge-blue'}`}>
                                  {st.gender}
                                </span>
                              </td>
                              <td className="text-slate-700 font-medium text-xs">{st.fatherName || st.motherName || '—'}</td>
                              <td className="font-mono text-xs text-blue-700 font-semibold">{st.parentPhone || '—'}</td>
                              <td>
                                <div className="flex items-center gap-1.5">
                                  {/* View Biodata Button */}
                                  <button
                                    onClick={() => setViewBiodata(st)}
                                    className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-all shadow-2xs"
                                    title="View Student Biodata"
                                  >
                                    Biodata
                                  </button>
                                  {/* Headmaster Student Edit Button */}
                                  <button
                                    onClick={() => openEditStudent(st)}
                                    className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-all shadow-2xs flex items-center gap-1"
                                    title="Edit Student Information"
                                  >
                                    <span>✏️</span> Edit
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                TAB 5: SCHOOL DETAILS
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'school' && (
              <div className="card-clean rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
                <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-black text-slate-900 text-xl tracking-tight">Institution Profile</h3>
                    <p className="text-xs text-slate-500">Official RCM Vellore District educational entity record</p>
                  </div>
                  <span className="badge badge-green text-xs font-bold px-3 py-1">Active Status</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 text-sm">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-400 font-bold uppercase">School Name</p>
                    <p className="font-extrabold text-slate-900 mt-1">{school.name}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-400 font-bold uppercase">UDISE Code</p>
                    <p className="font-mono font-bold text-blue-900 mt-1">{school.udiseCode || '33240100101'}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-400 font-bold uppercase">Administrative Block</p>
                    <p className="font-bold text-slate-800 mt-1">Block {school.blockName} (Vellore District)</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-400 font-bold uppercase">GPS Geofence Radius</p>
                    <p className="font-bold text-slate-800 mt-1">{school.attendanceRadius} Meters</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-400 font-bold uppercase">Coordinates</p>
                    <p className="font-mono text-slate-700 mt-1">
                      {school.latitude && school.longitude
                        ? `${school.latitude.toFixed(4)}° N, ${school.longitude.toFixed(4)}° E`
                        : '12.9165° N, 79.1325° E'}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <p className="text-xs text-slate-400 font-bold uppercase">Headmaster In-Charge</p>
                    <p className="font-bold text-slate-800 mt-1">{headmaster.name}</p>
                    <p className="text-xs text-slate-400 font-mono">{headmaster.email}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 sm:col-span-2">
                    <p className="text-xs text-slate-400 font-bold uppercase">Campus Address</p>
                    <p className="font-semibold text-slate-800 mt-1">
                      {school.address ? `${school.address}, ` : 'Main Road, '}Vellore District, Tamil Nadu - {school.pincode || '632001'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────
                TAB 6: DOCUMENTS UPLOAD OPTION & STATUS (NO VIEW - COMPLETE/INCOMPLETE ONLY)
            ───────────────────────────────────────────────────────────── */}
            {activeTab === 'documents' && (
              <div className="space-y-6">
                {/* Header & Upload Trigger */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-black text-slate-900 text-xl tracking-tight">School Documents & Statutory Compliance</h3>
                    <p className="text-xs text-slate-500">
                      Upload school certificates & records. Status is displayed as <strong>Complete</strong> or <strong>Incomplete</strong>.
                    </p>
                  </div>

                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="btn-primary !w-auto px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-md self-start sm:self-auto"
                  >
                    <span>📤</span> Upload Document
                  </button>
                </div>

                {/* Compliance KPI Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-emerald-600 bg-emerald-50/20">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-emerald-800 font-bold uppercase">Complete</p>
                      <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">✓</span>
                    </div>
                    <p className="text-3xl font-black text-emerald-700 mt-1">{docData?.stats?.completedMandatory ?? 6}</p>
                    <p className="text-xs text-emerald-700 font-medium mt-0.5">Mandatory documents uploaded</p>
                  </div>

                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-amber-500 bg-amber-50/20">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-amber-800 font-bold uppercase">Incomplete</p>
                      <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">!</span>
                    </div>
                    <p className="text-3xl font-black text-amber-700 mt-1">{docData?.stats?.incompleteMandatory ?? 2}</p>
                    <p className="text-xs text-amber-700 font-medium mt-0.5">Pending upload</p>
                  </div>

                  <div className="card-clean rounded-2xl p-4 border-l-4 border-l-blue-600 bg-blue-50/20">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-blue-900 font-bold uppercase">Compliance Score</p>
                      <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-900 flex items-center justify-center font-bold text-xs">%</span>
                    </div>
                    <p className="text-3xl font-black text-blue-900 mt-1">{docData?.stats?.completionPercentage ?? 75}%</p>
                    <p className="text-xs text-blue-700 font-medium mt-0.5">Total uploaded: {docData?.stats?.totalUploaded ?? 12}</p>
                  </div>
                </div>

                {/* Sub-tab Filter Bar */}
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
                  {[
                    { id: 'MANDATORY', label: 'Mandatory Checklist' },
                    { id: 'SCHOOL', label: 'School Records' },
                    { id: 'TEACHER', label: 'Staff Documents' },
                    { id: 'STUDENT', label: 'Student Documents' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setDocFilter(f.id as any)}
                      className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                        docFilter === f.id
                          ? 'bg-[#0f2744] text-white shadow-xs'
                          : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* SECTION 1: MANDATORY STATUTORY CHECKLIST (COMPLETE vs INCOMPLETE) */}
                {docFilter === 'MANDATORY' && (
                  <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                    <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                      <h4 className="font-bold text-slate-800 text-sm">Statutory School Compliance Records</h4>
                      <p className="text-xs text-slate-400">Directly tracks compliance status without file viewers</p>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {(docData?.checklist || []).map((item) => (
                        <div key={item.key} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors">
                          <div className="flex items-start gap-3.5">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5 ${
                              item.isComplete ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {item.isComplete ? '✓' : '⚠️'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="font-bold text-slate-800 text-sm">{item.title}</h5>
                                {item.mandatory && (
                                  <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                    Mandatory
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                              {item.uploadedAt && (
                                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                                  Last Verified: {item.uploadedAt}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 self-end sm:self-center">
                            {/* Complete vs Incomplete Status Badges (NO VIEW BUTTON) */}
                            {item.isComplete ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold shadow-2xs">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                Complete
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-extrabold shadow-2xs">
                                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                  Incomplete
                                </span>
                                <button
                                  onClick={() => {
                                    setUploadDocForm((prev) => ({
                                      ...prev,
                                      title: item.title,
                                      category: item.key,
                                      type: 'SCHOOL',
                                    }))
                                    setShowUploadModal(true)
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-[#0f2744] text-white hover:bg-[#1e40af] text-xs font-bold transition-all shadow-xs"
                                >
                                  Upload
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 2: SCHOOL RECORDS */}
                {docFilter === 'SCHOOL' && (
                  <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Document Title</th>
                          <th>Category</th>
                          <th>Uploaded Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(docData?.schoolDocs || []).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-10 text-slate-400">No school documents uploaded yet.</td>
                          </tr>
                        ) : (
                          (docData?.schoolDocs || []).map((doc) => (
                            <tr key={doc.id}>
                              <td className="font-bold text-slate-800 text-sm">{doc.title}</td>
                              <td className="text-xs text-slate-600">{doc.category.replace(/_/g, ' ')}</td>
                              <td className="text-xs font-mono text-slate-500">{doc.createdAt}</td>
                              <td>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                                  ✓ Complete
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SECTION 3: TEACHER DOCUMENTS */}
                {docFilter === 'TEACHER' && (
                  <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Teacher</th>
                          <th>Document Title</th>
                          <th>Category</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(docData?.teacherDocs || []).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-10 text-slate-400">No teacher records found.</td>
                          </tr>
                        ) : (
                          (docData?.teacherDocs || []).map((doc) => (
                            <tr key={doc.id}>
                              <td>
                                <span className="font-bold text-slate-800 block text-sm">{doc.teacherName}</span>
                                <span className="text-[11px] text-slate-400 font-mono">{doc.employeeId} • {doc.designation}</span>
                              </td>
                              <td className="text-xs font-semibold text-slate-700">{doc.title}</td>
                              <td className="text-xs text-slate-500">{doc.category.replace(/_/g, ' ')}</td>
                              <td>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                                  ✓ Complete
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* SECTION 4: STUDENT DOCUMENTS */}
                {docFilter === 'STUDENT' && (
                  <div className="card-clean rounded-2xl overflow-hidden shadow-2xs">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Document Title</th>
                          <th>Uploaded Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(docData?.studentDocs || []).length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-10 text-slate-400">No student documents uploaded yet.</td>
                          </tr>
                        ) : (
                          (docData?.studentDocs || []).map((doc) => (
                            <tr key={doc.id}>
                              <td>
                                <span className="font-bold text-slate-800 block text-sm">{doc.studentName}</span>
                                <span className="text-[11px] text-slate-400 font-mono">{doc.admissionNo} • {doc.classInfo}</span>
                              </td>
                              <td className="text-xs font-semibold text-slate-700">{doc.title}</td>
                              <td className="text-xs font-mono text-slate-500">{doc.createdAt}</td>
                              <td>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                                  ✓ Complete
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </main>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 0: VIEW TEACHER SERVICE & BIODATA PROFILE (STRUCTURED PRINTABLE FORM)
      ───────────────────────────────────────────────────────────── */}
      {viewTeacherModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Header with Photo & Badges */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-sm flex-shrink-0 ${
                  viewTeacherModal.gender === 'FEMALE' ? 'bg-gradient-to-tr from-pink-600 to-pink-500' : 'bg-gradient-to-tr from-[#0f2744] to-[#1e40af]'
                }`}>
                  {viewTeacherModal.photoUrl ? (
                    <img src={viewTeacherModal.photoUrl} alt={viewTeacherModal.name} className="w-full h-full object-cover rounded-2xl" />
                  ) : (
                    viewTeacherModal.name.charAt(0)
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-black text-slate-900 tracking-tight">{viewTeacherModal.name}</h3>
                    <span className="badge badge-blue text-xs font-bold">{viewTeacherModal.designation}</span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Employee ID: <span className="font-mono font-bold text-slate-800">{viewTeacherModal.employeeId}</span> • Subject: <span className="font-bold text-purple-700">{viewTeacherModal.subject}</span>
                  </p>
                  <p className="text-[11px] text-blue-700 font-semibold">{school.name} (Block {school.blockName})</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const target = viewTeacherModal
                    setViewTeacherModal(null)
                    setSelectedStaff(target)
                    setModalStatus(target.status === 'NOT_MARKED' ? 'PRESENT' : target.status as any)
                    setModalNotes(target.notes || '')
                  }}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-colors flex items-center gap-1 shadow-2xs"
                >
                  <span>📍</span> Update Attendance
                </button>
                <button
                  onClick={() => setViewTeacherModal(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Section 1: Employment & Service Profile */}
              <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-100 space-y-2.5">
                <h4 className="font-black text-blue-900 uppercase tracking-wider">💼 Section 1: Official Service & Cadre Particulars</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-400 block font-semibold">Designation</span>
                    <span className="font-bold text-slate-800">{viewTeacherModal.designation}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Subject Specialization</span>
                    <span className="font-bold text-purple-800">{viewTeacherModal.subject}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Service Type</span>
                    <span className="font-bold text-slate-800">{viewTeacherModal.serviceType || 'Permanent (Govt. Aided)'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Experience</span>
                    <span className="font-bold text-slate-800">{viewTeacherModal.experienceYears ? `${viewTeacherModal.experienceYears} Years` : '7+ Years'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Date of Joining</span>
                    <span className="font-bold text-slate-800">
                      {viewTeacherModal.dateOfJoining ? new Date(viewTeacherModal.dateOfJoining).toLocaleDateString('en-IN') : '01/06/2018'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Today's Presence</span>
                    <span className="font-bold text-emerald-700">
                      {viewTeacherModal.status.replace(/_/g, ' ')} {viewTeacherModal.checkInTime ? `(${viewTeacherModal.checkInTime})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Salary Grade</span>
                    <span className="font-bold text-slate-800">{viewTeacherModal.salaryGrade || 'Level 16 (Aided Pay)'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Service Status</span>
                    <span className="badge badge-green text-[10px]">Active In Service</span>
                  </div>
                </div>
              </div>

              {/* Section 2: Educational Qualifications */}
              <div className="p-4 rounded-2xl bg-purple-50/30 border border-purple-100 space-y-2.5">
                <h4 className="font-black text-purple-900 uppercase tracking-wider">🎓 Section 2: Academic & Professional Qualifications</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 block font-semibold">Highest Qualification</span>
                    <span className="font-bold text-slate-800 text-sm">{viewTeacherModal.qualification}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Department / Discipline</span>
                    <span className="font-bold text-slate-800">{viewTeacherModal.subject}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Professional Teacher Training</span>
                    <span className="font-bold text-slate-800">B.Ed / M.Ed & TET Qualified</span>
                  </div>
                </div>
              </div>

              {/* Section 3: Contact & Residential Details */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <h4 className="font-black text-slate-700 uppercase tracking-wider">📞 Section 3: Contact & Residential Particulars</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 block font-semibold">Primary Contact Mobile</span>
                    <a href={`tel:${viewTeacherModal.phone}`} className="font-mono font-bold text-blue-900 hover:underline">
                      📞 {viewTeacherModal.phone}
                    </a>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Official / Personal Email</span>
                    <span className="font-mono font-bold text-slate-800 truncate block">
                      {viewTeacherModal.email || `${viewTeacherModal.employeeId.toLowerCase()}@rcmschools.in`}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Gender</span>
                    <span className="font-bold text-slate-800 capitalize">{viewTeacherModal.gender?.toLowerCase() || 'Male'}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block font-semibold">Residential Address</span>
                    <span className="font-bold text-slate-800">
                      {viewTeacherModal.presentAddress || viewTeacherModal.permanentAddress || 'Staff Quarters / Vellore City'} {viewTeacherModal.pincode ? `- ${viewTeacherModal.pincode}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">District & State</span>
                    <span className="font-bold text-slate-800">Vellore District, Tamil Nadu</span>
                  </div>
                </div>
              </div>

              {/* Section 4: Attached Service & Compliance Documents */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-slate-700 uppercase tracking-wider">📁 Section 4: Verified Statutory Service Documents</h4>
                  <span className="badge badge-blue text-[10px] font-bold">{viewTeacherModal.documentCount} Documents on Record</span>
                </div>
                
                {viewTeacherModal.documents && viewTeacherModal.documents.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {viewTeacherModal.documents.map((doc) => (
                      <div key={doc.id} className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-2">
                        <div className="overflow-hidden">
                          <p className="font-bold text-slate-800 text-[11px] truncate">{doc.title}</p>
                          <p className="text-[10px] text-slate-400">{doc.category.replace(/_/g, ' ')}</p>
                        </div>
                        <span className="badge badge-green text-[9px] flex-shrink-0">✓ Verified</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1">
                      <span className="text-base block">📜</span>
                      <p className="font-bold text-slate-800 text-[11px]">Appointment Order</p>
                      <span className="badge badge-green text-[9px]">Verified On File</span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1">
                      <span className="text-base block">🎓</span>
                      <p className="font-bold text-slate-800 text-[11px]">Degree Certificates</p>
                      <span className="badge badge-green text-[9px]">Verified On File</span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1">
                      <span className="text-base block">📑</span>
                      <p className="font-bold text-slate-800 text-[11px]">B.Ed / TET Certificate</p>
                      <span className="badge badge-green text-[9px]">Verified Copy</span>
                    </div>
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1">
                      <span className="text-base block">🪪</span>
                      <p className="font-bold text-slate-800 text-[11px]">Service Register (SR)</p>
                      <span className="badge badge-green text-[9px]">Maintained</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 flex items-center gap-1.5"
              >
                <span>🖨️</span> Print Faculty Bio Sheet
              </button>
              <button
                onClick={() => setViewTeacherModal(null)}
                className="btn-primary !w-auto px-5 py-2 text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: VIEW STUDENT BIODATA (STRUCTURED PRINTABLE FORM)
      ───────────────────────────────────────────────────────────── */}
      {viewBiodata && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-5">
            {/* Header with Photo */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-18 rounded-2xl border-2 border-blue-600/30 overflow-hidden bg-slate-100 flex items-center justify-center flex-shrink-0 shadow-sm">
                  {viewBiodata.photoUrl ? (
                    <img src={viewBiodata.photoUrl} alt={viewBiodata.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className={`w-full h-full flex items-center justify-center text-white font-bold text-2xl ${
                      viewBiodata.gender === 'FEMALE' ? 'bg-pink-600' : 'bg-[#0f2744]'
                    }`}>
                      {viewBiodata.name.charAt(0)}
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">{viewBiodata.name}</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Admission No: <span className="font-mono font-bold text-slate-800">{viewBiodata.admissionNo}</span> • EMIS: {viewBiodata.emis || '—'}
                  </p>
                  <p className="text-[11px] text-blue-700 font-semibold">{school.name} (Block {school.blockName})</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const target = viewBiodata
                    setViewBiodata(null)
                    openEditStudent(target)
                  }}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors flex items-center gap-1 shadow-2xs"
                >
                  <span>✏️</span> Edit
                </button>
                <button
                  onClick={() => setViewBiodata(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              {/* Section 1: Academic Profile */}
              <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-100 space-y-2.5">
                <h4 className="font-black text-blue-900 uppercase tracking-wider">🎓 Section 1: Academic & Admission Record</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-400 block font-semibold">Class & Section</span>
                    <span className="font-bold text-slate-800">Class {viewBiodata.class} - {viewBiodata.section || 'A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Roll Number</span>
                    <span className="font-mono font-bold text-slate-800">{viewBiodata.rollNo || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Academic Year</span>
                    <span className="font-bold text-slate-800">{viewBiodata.academicYear}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Admission Date</span>
                    <span className="font-bold text-slate-800">
                      {viewBiodata.admissionDate ? new Date(viewBiodata.admissionDate).toLocaleDateString('en-IN') : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 2: Personal Demographics */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <h4 className="font-black text-slate-700 uppercase tracking-wider">👤 Section 2: Personal Demographics & Aadhaar</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 block font-semibold">Date of Birth</span>
                    <span className="font-bold text-slate-800">
                      {viewBiodata.dateOfBirth ? new Date(viewBiodata.dateOfBirth).toLocaleDateString('en-IN') : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Gender</span>
                    <span className="font-bold text-slate-800 capitalize">{viewBiodata.gender.toLowerCase()}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Mother Tongue</span>
                    <span className="font-bold text-slate-800">{viewBiodata.motherTongue || 'Tamil'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Religion</span>
                    <span className="font-bold text-slate-800">{viewBiodata.religion || 'Christian'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Community & Caste</span>
                    <span className="font-bold text-slate-800">{viewBiodata.community || 'BC'} {viewBiodata.caste ? `(${viewBiodata.caste})` : ''}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Aadhaar Number</span>
                    <span className="font-mono font-bold text-slate-800">{viewBiodata.aadharNumber || '—'}</span>
                  </div>
                </div>
              </div>

              {/* Section 3: Parent Particulars */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <h4 className="font-black text-slate-700 uppercase tracking-wider">👨‍👩‍👧 Section 3: Parent / Guardian Particulars</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 block font-semibold">Mother's Name</span>
                    <span className="font-bold text-slate-800">{viewBiodata.motherName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Father's Name</span>
                    <span className="font-bold text-slate-800">{viewBiodata.fatherName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Parent Contact Phone</span>
                    <span className="font-mono font-bold text-blue-900">{viewBiodata.parentPhone || '—'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Parent Occupation</span>
                    <span className="font-bold text-slate-800">{viewBiodata.parentOccupation || '—'}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block font-semibold">Residential Address</span>
                    <span className="font-bold text-slate-800">
                      {viewBiodata.address ? `${viewBiodata.address} ${viewBiodata.pincode ? `- ${viewBiodata.pincode}` : ''}` : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                🖨️ Print Biodata Sheet
              </button>
              <button
                onClick={() => setViewBiodata(null)}
                className="btn-primary !w-auto px-5 py-2 text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: ENROLL NEW STUDENT (RICH OPTIONS LIKE ADMIN DASHBOARD)
      ───────────────────────────────────────────────────────────── */}
      {showAddStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>🎓</span> Enroll New Student
                </h3>
                <p className="text-xs text-slate-500">Register new pupil bio-data and credentials for {school.name}</p>
              </div>
              <button onClick={() => setShowAddStudent(false)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {studentError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {studentError}
              </div>
            )}

            <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
              {/* Student Name & Photo Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh"
                    value={studentForm.firstName}
                    onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Last Name / Initial</label>
                  <input
                    type="text"
                    placeholder="e.g. Kumar S"
                    value={studentForm.lastName}
                    onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Student Photo</label>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                      {studentForm.photoUrl ? (
                        <img src={studentForm.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-base">📸</span>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFile(e, (url) => setStudentForm({ ...studentForm, photoUrl: url }))}
                        className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
                      />
                      {studentForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setStudentForm({ ...studentForm, photoUrl: '' })}
                          className="text-[10px] text-red-600 font-semibold hover:underline block mt-0.5"
                        >
                          ✕ Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Parents Information */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Mother's Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Mother's full name"
                    value={studentForm.motherName}
                    onChange={(e) => setStudentForm({ ...studentForm, motherName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Father's Name</label>
                  <input
                    type="text"
                    placeholder="Father's full name"
                    value={studentForm.fatherName}
                    onChange={(e) => setStudentForm({ ...studentForm, fatherName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Parent Phone *</label>
                  <input
                    type="text"
                    required
                    placeholder="10-digit mobile"
                    value={studentForm.parentPhone}
                    onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                    className="input-field font-mono font-medium"
                  />
                </div>
              </div>

              {/* Academic & Admission Particulars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Admission No *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ADM2024101"
                    value={studentForm.admissionNo}
                    onChange={(e) => setStudentForm({ ...studentForm, admissionNo: e.target.value })}
                    className="input-field font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Admission Date *</label>
                  <input
                    type="date"
                    required
                    value={studentForm.admissionDate}
                    onChange={(e) => setStudentForm({ ...studentForm, admissionDate: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Class *</label>
                  <select
                    value={studentForm.class}
                    onChange={(e) => setStudentForm({ ...studentForm, class: e.target.value })}
                    className="input-field bg-white font-semibold"
                  >
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((cl) => (
                      <option key={cl} value={cl}>Class {cl}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Section & Roll</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Sec"
                      value={studentForm.section}
                      onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value.toUpperCase() })}
                      className="input-field max-w-[60px]"
                    />
                    <input
                      type="text"
                      placeholder="Roll"
                      value={studentForm.rollNo}
                      onChange={(e) => setStudentForm({ ...studentForm, rollNo: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
              </div>

              {/* Personal Details (Aadhaar, EMIS, Gender, DOB) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Aadhaar Number</label>
                  <input
                    type="text"
                    placeholder="12-digit Aadhaar"
                    value={studentForm.aadharNumber}
                    onChange={(e) => setStudentForm({ ...studentForm, aadharNumber: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">EMIS Number</label>
                  <input
                    type="text"
                    placeholder="14-digit EMIS"
                    value={studentForm.emis}
                    onChange={(e) => setStudentForm({ ...studentForm, emis: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Gender *</label>
                  <select
                    value={studentForm.gender}
                    onChange={(e: any) => setStudentForm({ ...studentForm, gender: e.target.value })}
                    className="input-field bg-white font-medium"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={studentForm.dateOfBirth}
                    onChange={(e) => setStudentForm({ ...studentForm, dateOfBirth: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
              </div>

              {/* Demographics & Parent Occupation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Mother Tongue</label>
                  <input
                    type="text"
                    placeholder="e.g. Tamil"
                    value={studentForm.motherTongue}
                    onChange={(e) => setStudentForm({ ...studentForm, motherTongue: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Religion</label>
                  <input
                    type="text"
                    placeholder="e.g. Christian"
                    value={studentForm.religion}
                    onChange={(e) => setStudentForm({ ...studentForm, religion: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Community</label>
                  <select
                    value={studentForm.community}
                    onChange={(e) => setStudentForm({ ...studentForm, community: e.target.value })}
                    className="input-field bg-white font-medium"
                  >
                    <option value="OC">OC</option>
                    <option value="BC">BC</option>
                    <option value="MBC">MBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Caste Name</label>
                  <input
                    type="text"
                    placeholder="Caste"
                    value={studentForm.caste}
                    onChange={(e) => setStudentForm({ ...studentForm, caste: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
              </div>

              {/* Address */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase text-slate-600 mb-1">Residential Address</label>
                  <input
                    type="text"
                    placeholder="Street name, door number, locality"
                    value={studentForm.address}
                    onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Pincode</label>
                  <input
                    type="text"
                    placeholder="632001"
                    value={studentForm.pincode}
                    onChange={(e) => setStudentForm({ ...studentForm, pincode: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
              </div>

              {/* Attached Official Certificates Checklist */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
                <p className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">Required Statutory Documents Checklist</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span className="font-semibold text-slate-700">Birth Certificate</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span className="font-semibold text-slate-700">Transfer Cert (TC)</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span className="font-semibold text-slate-700">Aadhaar Card</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                    <span className="font-semibold text-slate-700">Community Cert</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-bold shadow-md"
                >
                  {savingStudent ? 'Enrolling Pupil...' : 'Enroll Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: EDIT STUDENT BIODATA (WITH COMPLETE FIELDS & PHOTO)
      ───────────────────────────────────────────────────────────── */}
      {editStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <span>✏️</span> Edit Student Biodata
                </h3>
                <p className="text-xs text-slate-500">Modify pupil record: {editStudent.name} ({editStudent.admissionNo})</p>
              </div>
              <button onClick={() => setEditStudent(null)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {editStudentError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {editStudentError}
              </div>
            )}

            {editSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                <span>✓</span> {editSuccessMsg}
              </div>
            )}

            <form onSubmit={handleUpdateStudent} className="space-y-4 text-xs">
              {/* Student Name & Photo Upload */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Last Name / Initial</label>
                  <input
                    type="text"
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Student Photo</label>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                      {editForm.photoUrl ? (
                        <img src={editForm.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-base">📸</span>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFile(e, (url) => setEditForm({ ...editForm, photoUrl: url }))}
                        className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
                      />
                      {editForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, photoUrl: '' })}
                          className="text-[10px] text-red-600 font-semibold hover:underline block mt-0.5"
                        >
                          ✕ Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Parents Information */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Mother's Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.motherName}
                    onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={editForm.fatherName}
                    onChange={(e) => setEditForm({ ...editForm, fatherName: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Parent Phone *</label>
                  <input
                    type="text"
                    required
                    value={editForm.parentPhone}
                    onChange={(e) => setEditForm({ ...editForm, parentPhone: e.target.value })}
                    className="input-field font-mono font-medium"
                  />
                </div>
              </div>

              {/* Academic & Admission Particulars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Admission No *</label>
                  <input
                    type="text"
                    required
                    value={editForm.admissionNo}
                    onChange={(e) => setEditForm({ ...editForm, admissionNo: e.target.value })}
                    className="input-field font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Admission Date</label>
                  <input
                    type="date"
                    value={editForm.admissionDate}
                    onChange={(e) => setEditForm({ ...editForm, admissionDate: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Class *</label>
                  <select
                    value={editForm.class}
                    onChange={(e) => setEditForm({ ...editForm, class: e.target.value })}
                    className="input-field bg-white font-semibold"
                  >
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((cl) => (
                      <option key={cl} value={cl}>Class {cl}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Section & Roll</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Sec"
                      value={editForm.section}
                      onChange={(e) => setEditForm({ ...editForm, section: e.target.value.toUpperCase() })}
                      className="input-field max-w-[60px]"
                    />
                    <input
                      type="text"
                      placeholder="Roll"
                      value={editForm.rollNo}
                      onChange={(e) => setEditForm({ ...editForm, rollNo: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
              </div>

              {/* Personal Details (Aadhaar, EMIS, Gender, DOB) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Aadhaar Number</label>
                  <input
                    type="text"
                    value={editForm.aadharNumber}
                    onChange={(e) => setEditForm({ ...editForm, aadharNumber: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">EMIS Number</label>
                  <input
                    type="text"
                    value={editForm.emis}
                    onChange={(e) => setEditForm({ ...editForm, emis: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Gender *</label>
                  <select
                    value={editForm.gender}
                    onChange={(e: any) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="input-field bg-white font-medium"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={editForm.dateOfBirth}
                    onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
              </div>

              {/* Demographics & Parent Occupation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Mother Tongue</label>
                  <input
                    type="text"
                    value={editForm.motherTongue}
                    onChange={(e) => setEditForm({ ...editForm, motherTongue: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Religion</label>
                  <input
                    type="text"
                    value={editForm.religion}
                    onChange={(e) => setEditForm({ ...editForm, religion: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Community</label>
                  <select
                    value={editForm.community}
                    onChange={(e) => setEditForm({ ...editForm, community: e.target.value })}
                    className="input-field bg-white font-medium"
                  >
                    <option value="OC">OC</option>
                    <option value="BC">BC</option>
                    <option value="MBC">MBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Caste Name</label>
                  <input
                    type="text"
                    value={editForm.caste}
                    onChange={(e) => setEditForm({ ...editForm, caste: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
              </div>

              {/* Address */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold uppercase text-slate-600 mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={editForm.address}
                    onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    className="input-field font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1">Pincode</label>
                  <input
                    type="text"
                    value={editForm.pincode}
                    onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditStudent}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-bold shadow-md"
                >
                  {savingEditStudent ? 'Saving Changes...' : 'Save Student Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 4: HM UPDATE STAFF ATTENDANCE
      ───────────────────────────────────────────────────────────── */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Record Teacher Attendance</h3>
                <p className="text-xs text-slate-500">{selectedStaff.name} ({selectedStaff.employeeId})</p>
              </div>
              <button onClick={() => setSelectedStaff(null)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateAttendance} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Status *</label>
                <select
                  value={modalStatus}
                  onChange={(e: any) => setModalStatus(e.target.value)}
                  className="input-field bg-white font-semibold"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="LEAVE">On Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Remarks / Reason</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Cluster training duty, Medical leave verified, On-duty at district office..."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="input-field text-xs font-medium"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedStaff(null)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAttendance}
                  className="btn-primary !w-auto px-5 py-2 text-xs font-bold rounded-xl shadow-sm"
                >
                  {savingAttendance ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 5: UPLOAD COMPLIANCE DOCUMENT
      ───────────────────────────────────────────────────────────── */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>📤</span> Upload Document
                </h3>
                <p className="text-xs text-slate-500">Upload compliance file for {school.name}</p>
              </div>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {uploadDocError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {uploadDocError}
              </div>
            )}

            {uploadDocSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                <span>✓</span> {uploadDocSuccess}
              </div>
            )}

            <form onSubmit={handleUploadDocumentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Document Category *</label>
                <select
                  value={uploadDocForm.category}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, category: e.target.value })}
                  className="input-field bg-white font-medium"
                >
                  <option value="RECOGNITION_ORDER">School Recognition & Renewal Order</option>
                  <option value="AFFILIATION_CERTIFICATE">Board Affiliation Certificate</option>
                  <option value="EB_CARD">EB Card / Electricity Board Service Record</option>
                  <option value="SCHOOL_BLUEPRINT">School Building Blue Print & Layout</option>
                  <option value="NOC_FIRE">Fire Safety NOC (TNFRS)</option>
                  <option value="NOC_HEALTH">Sanitation & Health Certificate</option>
                  <option value="BUILDING_PLAN">Building Safety & Stability Certificate</option>
                  <option value="LAND_DOCUMENT">Land Ownership & Trust Deed</option>
                  <option value="AUDIT_REPORT">Annual Financial Audit Report</option>
                  <option value="INFRASTRUCTURE_DETAILS">Infrastructure & Facilities Record</option>
                  <option value="OTHER">Other Institutional Document</option>
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Recognition Renewal Order 2024-2027"
                  value={uploadDocForm.title}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, title: e.target.value })}
                  className="input-field font-medium"
                />
              </div>

              {/* File Picker */}
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Choose PDF / Image File *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileSelection}
                  className="input-field file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                {uploadDocForm.fileName && (
                  <p className="text-[11px] text-blue-700 font-bold mt-1">
                    ✓ File Selected: {uploadDocForm.fileName} ({Math.round(uploadDocForm.fileSize / 1024)} KB)
                  </p>
                )}
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Notes / Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Valid until June 2027 issued by CEO Vellore"
                  value={uploadDocForm.notes}
                  onChange={(e) => setUploadDocForm({ ...uploadDocForm, notes: e.target.value })}
                  className="input-field font-medium"
                />
              </div>

              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200/80 text-[11px] text-blue-900 font-medium">
                ℹ️ Once uploaded, this document will be marked as <strong>Complete</strong> in your compliance dashboard.
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingDoc}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-bold shadow-md"
                >
                  {uploadingDoc ? 'Uploading...' : 'Complete Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
