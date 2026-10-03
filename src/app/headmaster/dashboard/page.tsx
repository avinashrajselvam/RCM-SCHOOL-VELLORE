'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface StaffMember {
  teacherId: string
  name: string
  employeeId: string
  designation: string
  qualification: string
  phone: string
  subject: string
  documentCount: number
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

export default function HeadmasterDashboard() {
  const router = useRouter()
  const [data, setData] = useState<HMData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'attendance' | 'teachers' | 'students' | 'school'>('attendance')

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

  // Modals
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null)
  const [modalStatus, setModalStatus] = useState<'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE'>('PRESENT')
  const [modalNotes, setModalNotes] = useState('')
  const [saving, setSaving] = useState(false)

  // Student Biodata & New Student Modals
  const [viewBiodata, setViewBiodata] = useState<StudentData | null>(null)
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [studentForm, setStudentForm] = useState({
    name: '',
    admissionNo: '',
    class: '10',
    section: 'A',
    rollNo: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    dateOfBirth: '',
    motherTongue: 'Tamil',
    religion: 'Christian',
    community: 'BC',
    aadharNumber: '',
    emis: '',
    academicYear: '2024-2025',
    admissionDate: '',
    fatherName: '',
    motherName: '',
    parentPhone: '',
    parentOccupation: '',
    address: '',
    pincode: '',
  })
  const [savingStudent, setSavingStudent] = useState(false)
  const [studentError, setStudentError] = useState('')

  const fetchDashboard = () => {
    fetch('/api/headmaster/dashboard')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          router.push('/headmaster/login')
        } else {
          setData(d)
          setLoading(false)
        }
      })
      .catch(() => router.push('/headmaster/login'))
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

  useEffect(() => {
    fetchDashboard()
  }, [router])

  useEffect(() => {
    if (activeTab === 'students') {
      fetchStudents()
    }
  }, [activeTab, selectedClass])

  useEffect(() => {
    if (activeTab === 'students') {
      const t = setTimeout(() => fetchStudents(), 400)
      return () => clearTimeout(t)
    }
  }, [studentSearch])

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const handleUpdateAttendance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStaff) return
    setSaving(true)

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
        alert('Failed to update attendance')
      }
    } catch {
      alert('Error updating attendance')
    } finally {
      setSaving(false)
    }
  }

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingStudent(true)
    setStudentError('')

    try {
      const res = await fetch('/api/headmaster/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentForm),
      })
      const data = await res.json()
      if (res.ok && data.student) {
        setShowAddStudent(false)
        setStudentForm({
          name: '',
          admissionNo: '',
          class: '10',
          section: 'A',
          rollNo: '',
          gender: 'MALE',
          dateOfBirth: '',
          motherTongue: 'Tamil',
          religion: 'Christian',
          community: 'BC',
          aadharNumber: '',
          emis: '',
          academicYear: '2024-2025',
          admissionDate: '',
          fatherName: '',
          motherName: '',
          parentPhone: '',
          parentOccupation: '',
          address: '',
          pincode: '',
        })
        fetchStudents()
        fetchDashboard()
      } else {
        setStudentError(data.error || 'Failed to create student')
      }
    } catch {
      setStudentError('An unexpected error occurred')
    } finally {
      setSavingStudent(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 text-slate-500">
        <div className="flex items-center gap-3">
          <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading Headmaster Portal...
        </div>
      </div>
    )
  }

  if (!data) return null

  const { headmaster, school, stats, staffList } = data
  const attendanceRate = stats.totalTeachers > 0
    ? Math.round(((stats.presentToday + stats.lateToday) / stats.totalTeachers) * 100)
    : 0

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-sm">
            {headmaster.name.charAt(0)}
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-sm sm:text-base">{headmaster.name}</h1>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate max-w-[200px] sm:max-w-none">
              Headmaster • {school.name} (Block {school.blockName})
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
        >
          Sign Out
        </button>
      </header>

      <main className="w-full max-w-7xl 2xl:max-w-[1600px] mx-auto p-3.5 sm:p-6 space-y-6">
        {/* School Overview Hero Banner */}
        <div className="rounded-2xl p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-800 text-white shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold bg-white/20 text-white px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Block {school.blockName}
                </span>
                <span className="text-xs font-mono text-blue-200">
                  UDISE: {school.udiseCode || '33240100101'}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold mt-2 text-white">{school.name}</h2>
              <p className="text-blue-100 text-sm mt-1">
                {school.address ? `${school.address}, ` : ''}Vellore District • GPS Attendance Radius: {school.attendanceRadius}m
              </p>
            </div>

            <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xs p-3.5 rounded-xl border border-white/10 text-right">
              <div>
                <p className="text-xs text-blue-200 uppercase font-semibold">Today's Staff Presence</p>
                <p className="text-2xl font-extrabold text-white">{attendanceRate}%</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xl font-bold">
                ✓
              </div>
            </div>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="card-clean rounded-2xl p-5 border-l-4 border-l-blue-600">
            <p className="text-xs text-slate-500 font-semibold uppercase">Total Teachers</p>
            <p className="text-3xl font-bold text-slate-800 mt-1">{stats.totalTeachers}</p>
            <p className="text-xs text-slate-400 mt-1">Assigned staff</p>
          </div>

          <div className="card-clean rounded-2xl p-5 border-l-4 border-l-emerald-600">
            <p className="text-xs text-emerald-700 font-semibold uppercase">Present Today</p>
            <p className="text-3xl font-bold text-emerald-700 mt-1">{stats.presentToday + stats.lateToday}</p>
            <p className="text-xs text-slate-400 mt-1">{stats.lateToday} late</p>
          </div>

          <div className="card-clean rounded-2xl p-5 border-l-4 border-l-red-500">
            <p className="text-xs text-red-700 font-semibold uppercase">Absent / Leave</p>
            <p className="text-3xl font-bold text-red-700 mt-1">{stats.absentToday + stats.leaveToday}</p>
            <p className="text-xs text-slate-400 mt-1">{stats.notMarkedToday} not marked</p>
          </div>

          <div className="card-clean rounded-2xl p-5 border-l-4 border-l-purple-600">
            <p className="text-xs text-purple-700 font-semibold uppercase">Total Students</p>
            <p className="text-3xl font-bold text-purple-700 mt-1">{stats.totalStudents}</p>
            <p className="text-xs text-slate-400 mt-1">Enrolled strength</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActiveTab('attendance')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'attendance'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            📍 Today's Staff Attendance ({staffList.length})
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'students'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            🎓 Students & Biodata ({stats.totalStudents})
          </button>
          <button
            onClick={() => setActiveTab('teachers')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'teachers'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            👨‍🏫 Staff Directory ({staffList.length})
          </button>
          <button
            onClick={() => setActiveTab('school')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
              activeTab === 'school'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            🏫 School Details
          </button>
        </div>

        {/* TAB 1: Staff Attendance */}
        {activeTab === 'attendance' && (
          <div className="card-clean rounded-2xl overflow-hidden shadow-xs">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-base">Live Staff Attendance Sheet</h3>
                <p className="text-xs text-slate-500">Date: {new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}</p>
              </div>
              <button
                onClick={fetchDashboard}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                🔄 Refresh Logs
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
                    <th>HM Action</th>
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
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                              {staff.name.charAt(0)}
                            </div>
                            <div>
                              <span className="font-semibold text-slate-800 block">{staff.name}</span>
                              <span className="text-xs text-slate-400 font-mono">{staff.employeeId}</span>
                            </div>
                          </div>
                        </td>

                        <td className="text-slate-600 text-sm">{staff.designation}</td>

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

                        <td className="text-slate-700 text-sm font-mono">{staff.checkInTime || '—'}</td>
                        <td className="text-slate-700 text-sm font-mono">{staff.checkOutTime || '—'}</td>

                        <td>
                          {staff.isWithinRadius === true ? (
                            <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                              ✅ Inside ({staff.distance ? `${Math.round(staff.distance)}m` : 'Verified'})
                            </span>
                          ) : staff.isWithinRadius === false ? (
                            <span className="text-xs text-red-600 font-semibold flex items-center gap-1">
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
                            className="px-3 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-all"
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

        {/* TAB 2: Students & Biodata Dashboard */}
        {activeTab === 'students' && (
          <div className="space-y-4">
            {/* Student Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="card-clean rounded-xl p-4">
                <p className="text-xs text-slate-400 uppercase font-semibold">Total Students</p>
                <p className="text-2xl font-bold text-slate-800 mt-1">{studentStats.total}</p>
              </div>

              <div className="card-clean rounded-xl p-4 border-blue-100 bg-blue-50/30">
                <p className="text-xs text-blue-700 uppercase font-semibold">Boys</p>
                <p className="text-2xl font-bold text-blue-800 mt-1">{studentStats.maleCount}</p>
              </div>

              <div className="card-clean rounded-xl p-4 border-pink-100 bg-pink-50/30">
                <p className="text-xs text-pink-700 uppercase font-semibold">Girls</p>
                <p className="text-2xl font-bold text-pink-800 mt-1">{studentStats.femaleCount}</p>
              </div>

              <div className="card-clean rounded-xl p-4 border-purple-100 bg-purple-50/30">
                <p className="text-xs text-purple-700 uppercase font-semibold">Classes Active</p>
                <p className="text-2xl font-bold text-purple-800 mt-1">{studentStats.classCounts.length}</p>
              </div>
            </div>

            {/* Actions & Filters */}
            <div className="card-clean rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-1 gap-2 flex-wrap">
                <input
                  type="text"
                  placeholder="Search student, admission no, EMIS, parent..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="input-field max-w-xs"
                />

                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="input-field max-w-[140px] bg-white text-sm"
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
                className="btn-primary !w-auto px-4 py-2 text-sm rounded-lg whitespace-nowrap"
              >
                + Enroll New Student
              </button>
            </div>

            {/* Students Table */}
            <div className="card-clean rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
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
                        <td colSpan={8} className="text-center py-12 text-slate-400">Loading student biodata records...</td>
                      </tr>
                    ) : students.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-12 text-slate-400">
                          No student records found matching this criteria.
                        </td>
                      </tr>
                    ) : (
                      students.map((st) => (
                        <tr key={st.id}>
                          <td className="font-mono text-xs text-slate-600 font-semibold">{st.admissionNo}</td>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                st.gender === 'FEMALE' ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-800'
                              }`}>
                                {st.name.charAt(0)}
                              </div>
                              <span className="font-bold text-slate-800">{st.name}</span>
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
                          <td className="text-slate-700 font-medium text-sm">{st.fatherName || st.motherName || '—'}</td>
                          <td className="font-mono text-xs text-slate-600">{st.parentPhone || '—'}</td>
                          <td>
                            <button
                              onClick={() => setViewBiodata(st)}
                              className="px-3 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-all"
                            >
                              View Biodata
                            </button>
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

        {/* TAB 3: Staff Directory */}
        {activeTab === 'teachers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {staffList.map((t) => (
              <div key={t.teacherId} className="card-clean rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold text-lg flex items-center justify-center shadow-sm">
                      {t.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-base">{t.name}</h4>
                      <p className="text-xs text-slate-500 font-mono">ID: {t.employeeId}</p>
                    </div>
                  </div>
                  <span className="badge badge-blue">{t.documentCount} Docs</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-400 block">Designation</span>
                    <span className="font-semibold text-slate-700">{t.designation}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Qualification</span>
                    <span className="font-semibold text-slate-700">{t.qualification}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Subject</span>
                    <span className="font-semibold text-slate-700">{t.subject}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Contact Phone</span>
                    <span className="font-semibold text-slate-700">{t.phone}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: School Information */}
        {activeTab === 'school' && (
          <div className="card-clean rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-800 text-base border-b border-slate-100 pb-3">Institution Profile</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase">School Name</p>
                <p className="font-bold text-slate-800 mt-0.5">{school.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase">UDISE Code</p>
                <p className="font-mono text-slate-700 mt-0.5">{school.udiseCode || '33240100101'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase">Administrative Block</p>
                <p className="font-semibold text-slate-700 mt-0.5">Block {school.blockName} (Vellore District)</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase">Geofence Radius</p>
                <p className="font-semibold text-slate-700 mt-0.5">{school.attendanceRadius} Meters</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase">GPS Coordinates</p>
                <p className="font-mono text-slate-700 mt-0.5">
                  {school.latitude && school.longitude
                    ? `${school.latitude.toFixed(4)}, ${school.longitude.toFixed(4)}`
                    : '12.9165° N, 79.1325° E'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase">Headmaster In-Charge</p>
                <p className="font-semibold text-slate-700 mt-0.5">{headmaster.name} ({headmaster.email})</p>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Student Biodata Sheet */}
        {viewBiodata && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-sm ${
                    viewBiodata.gender === 'FEMALE' ? 'bg-pink-600' : 'bg-blue-700'
                  }`}>
                    {viewBiodata.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold text-slate-800">{viewBiodata.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Admission No: <span className="font-mono font-bold text-slate-700">{viewBiodata.admissionNo}</span> • EMIS: {viewBiodata.emis || '—'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setViewBiodata(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Biodata Sections */}
              <div className="space-y-4 text-sm">
                {/* Academic Profile */}
                <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3">
                  <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider">🎓 Academic Information</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="text-xs text-slate-400 block">Class & Section</span>
                      <span className="font-bold text-slate-800">Class {viewBiodata.class} - {viewBiodata.section || 'A'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Roll Number</span>
                      <span className="font-mono font-bold text-slate-800">{viewBiodata.rollNo || '—'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Academic Year</span>
                      <span className="font-bold text-slate-800">{viewBiodata.academicYear}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Admission Date</span>
                      <span className="font-bold text-slate-800">
                        {viewBiodata.admissionDate ? new Date(viewBiodata.admissionDate).toLocaleDateString('en-IN') : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Personal Information */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">👤 Personal Details</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <span className="text-xs text-slate-400 block">Date of Birth</span>
                      <span className="font-bold text-slate-800">
                        {viewBiodata.dateOfBirth ? new Date(viewBiodata.dateOfBirth).toLocaleDateString('en-IN') : '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Gender</span>
                      <span className="font-bold text-slate-800 capitalize">{viewBiodata.gender.toLowerCase()}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Mother Tongue</span>
                      <span className="font-bold text-slate-800">{viewBiodata.motherTongue || 'Tamil'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Religion</span>
                      <span className="font-bold text-slate-800">{viewBiodata.religion || '—'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Community / Caste</span>
                      <span className="font-bold text-slate-800">{viewBiodata.community || '—'} {viewBiodata.caste ? `(${viewBiodata.caste})` : ''}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Aadhaar Number</span>
                      <span className="font-mono font-bold text-slate-800">{viewBiodata.aadharNumber || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Parent & Contact Information */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">👨‍👩‍👧 Parent / Guardian Details</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <span className="text-xs text-slate-400 block">Father's Name</span>
                      <span className="font-bold text-slate-800">{viewBiodata.fatherName || '—'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Mother's Name</span>
                      <span className="font-bold text-slate-800">{viewBiodata.motherName || '—'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Parent Contact Phone</span>
                      <span className="font-mono font-bold text-blue-700">{viewBiodata.parentPhone || '—'}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-400 block">Parent Occupation</span>
                      <span className="font-bold text-slate-800">{viewBiodata.parentOccupation || '—'}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-xs text-slate-400 block">Residential Address</span>
                      <span className="font-bold text-slate-800">
                        {viewBiodata.address ? `${viewBiodata.address}, ${viewBiodata.pincode || ''}` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
                >
                  🖨️ Print Biodata
                </button>
                <button
                  onClick={() => setViewBiodata(null)}
                  className="btn-primary !w-auto px-5 py-2 text-xs font-semibold rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Enroll New Student */}
        {showAddStudent && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Enroll New Student</h3>
                  <p className="text-xs text-slate-500">Add student biodata record for {school.name}</p>
                </div>
                <button onClick={() => setShowAddStudent(false)} className="text-slate-400 hover:text-slate-600 text-lg">
                  ✕
                </button>
              </div>

              {studentError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {studentError}
                </div>
              )}

              <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Student Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar S"
                      value={studentForm.name}
                      onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Admission Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ADM-2024-050"
                      value={studentForm.admissionNo}
                      onChange={(e) => setStudentForm({ ...studentForm, admissionNo: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Class *</label>
                    <select
                      value={studentForm.class}
                      onChange={(e) => setStudentForm({ ...studentForm, class: e.target.value })}
                      className="input-field bg-white"
                    >
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((cl) => (
                        <option key={cl} value={cl}>Class {cl}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Section & Roll No</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Sec (A)"
                        value={studentForm.section}
                        onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value.toUpperCase() })}
                        className="input-field max-w-[80px]"
                      />
                      <input
                        type="text"
                        placeholder="Roll No"
                        value={studentForm.rollNo}
                        onChange={(e) => setStudentForm({ ...studentForm, rollNo: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Gender *</label>
                    <select
                      value={studentForm.gender}
                      onChange={(e: any) => setStudentForm({ ...studentForm, gender: e.target.value })}
                      className="input-field bg-white"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={studentForm.dateOfBirth}
                      onChange={(e) => setStudentForm({ ...studentForm, dateOfBirth: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">EMIS Number</label>
                    <input
                      type="text"
                      placeholder="14-digit EMIS ID"
                      value={studentForm.emis}
                      onChange={(e) => setStudentForm({ ...studentForm, emis: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Aadhaar Number</label>
                    <input
                      type="text"
                      placeholder="xxxx xxxx xxxx"
                      value={studentForm.aadharNumber}
                      onChange={(e) => setStudentForm({ ...studentForm, aadharNumber: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Father's Name</label>
                    <input
                      type="text"
                      placeholder="Father's full name"
                      value={studentForm.fatherName}
                      onChange={(e) => setStudentForm({ ...studentForm, fatherName: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Parent Phone *</label>
                    <input
                      type="text"
                      placeholder="10-digit phone number"
                      value={studentForm.parentPhone}
                      onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                      className="input-field"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Residential Address</label>
                    <input
                      type="text"
                      placeholder="House number, Street, Locality"
                      value={studentForm.address}
                      onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddStudent(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingStudent}
                    className="btn-primary !w-auto px-6 py-2 rounded-lg"
                  >
                    {savingStudent ? 'Enrolling...' : 'Enroll Student'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: HM Update Staff Attendance */}
        {selectedStaff && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-800">Record Teacher Attendance</h3>
                  <p className="text-xs text-slate-500">{selectedStaff.name} ({selectedStaff.employeeId})</p>
                </div>
                <button onClick={() => setSelectedStaff(null)} className="text-slate-400 hover:text-slate-600 text-lg">
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdateAttendance} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Status *</label>
                  <select
                    value={modalStatus}
                    onChange={(e: any) => setModalStatus(e.target.value)}
                    className="input-field bg-white"
                  >
                    <option value="PRESENT">Present</option>
                    <option value="ABSENT">Absent</option>
                    <option value="LATE">Late</option>
                    <option value="HALF_DAY">Half Day</option>
                    <option value="LEAVE">On Leave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Remarks / Reason</label>
                  <textarea
                    rows={3}
                    placeholder="e.g. On-duty at cluster training, Medical leave verified, etc."
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSelectedStaff(null)}
                    className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary !w-auto px-5 py-2 text-sm rounded-lg"
                  >
                    {saving ? 'Saving...' : 'Save Attendance'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
