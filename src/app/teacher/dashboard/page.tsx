'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface TeacherDoc {
  id: string
  title: string
  category: string
  fileUrl: string
  fileSize?: number | null
  isVerified?: boolean
  createdAt: string
}

interface SchoolFaculty {
  id: string
  name: string
  employeeId: string
  designation: string | null
  photoUrl?: string | null
}

interface UserData {
  id: string
  email: string
  role: string
  teacher?: {
    id: string
    name: string
    employeeId: string
    designation: string | null
    qualification: string | null
    subjectSpecialization: string | null
    phone: string
    photoUrl?: string | null
    gender?: string | null
    dateOfBirth?: string | null
    dateOfJoining?: string | null
    dateOfRetirement?: string | null
    address?: string | null
    aadharNumber?: string | null
    assignments: Array<{
      school: {
        id: string
        name: string
        udiseCode?: string | null
        address?: string | null
        phone?: string | null
        email?: string | null
        latitude: number | null
        longitude: number | null
        attendanceRadius: number
        block: { id?: string; name: string }
        teachers?: Array<{ teacher: SchoolFaculty }>
        headmaster?: {
          id: string
          name: string
          phone?: string | null
          qualification?: string | null
        } | null
      }
    }>
    documents?: TeacherDoc[]
  }
}

interface AttendanceRecord {
  id: string
  date: string
  checkInTime: string
  checkOutTime?: string | null
  status: string
  distance?: number | null
  isWithinRadius?: boolean | null
  notes?: string | null
}

type TabKey = 'OVERVIEW' | 'ATTENDANCE' | 'BIODATA' | 'DOCUMENTS' | 'SCHOOL'

export default function TeacherDashboard() {
  const router = useRouter()
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabKey>('OVERVIEW')

  // Sidebar controls
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Live Clock
  const [currentTime, setCurrentTime] = useState<string>('')

  // GPS Attendance State
  const [marking, setMarking] = useState(false)
  const [attendanceMsg, setAttendanceMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null)
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  // Document Upload State
  const [showDocModal, setShowDocModal] = useState(false)
  const [docForm, setDocForm] = useState({
    title: '',
    category: 'EDUCATIONAL_CERTIFICATE',
    fileUrl: '',
    fileName: '',
  })
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [docMsg, setDocMsg] = useState('')

  // Live Clock Effect
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      setCurrentTime(
        now.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      )
    }
    updateTime()
    const timer = setInterval(updateTime, 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchUserData = () => {
    setLoading(true)
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || d.user.role !== 'TEACHER') {
          router.push('/teacher/login')
        } else {
          setUser(d.user)
          if (d.user.teacher?.id) {
            fetchAttendance(d.user.teacher.id)
          }
          setLoading(false)
        }
      })
      .catch(() => {
        router.push('/teacher/login')
      })
  }

  useEffect(() => {
    fetchUserData()
  }, [])

  const fetchAttendance = (teacherId: string) => {
    // 1. Fetch Today's Attendance
    fetch(`/api/attendance/mark?teacherId=${teacherId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.records && d.records.length > 0) {
          setTodayRecord(d.records[0])
        } else {
          setTodayRecord(null)
        }
      })
      .catch(() => {})

    // 2. Fetch Attendance History (last 30 days)
    setHistoryLoading(true)
    fetch(`/api/attendance/mark?teacherId=${teacherId}&all=true&limit=30`)
      .then((r) => r.json())
      .then((d) => {
        if (d.records) {
          setAttendanceHistory(d.records)
        }
      })
      .catch(() => {})
      .finally(() => setHistoryLoading(false))
  }

  const handleMarkGPSAttendance = () => {
    if (!navigator.geolocation) {
      setAttendanceMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' })
      return
    }

    const currentSchool = user?.teacher?.assignments[0]?.school
    if (!currentSchool) {
      setAttendanceMsg({ type: 'error', text: 'No active school institution assigned.' })
      return
    }

    setMarking(true)
    setAttendanceMsg(null)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await fetch('/api/attendance/mark', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              teacherId: user!.teacher!.id,
              schoolId: currentSchool.id,
              latitude,
              longitude,
            }),
          })
          const data = await res.json()
          if (res.ok) {
            setAttendanceMsg({
              type: data.isWithinRadius === false ? 'error' : 'success',
              text: data.message,
            })
            fetchAttendance(user!.teacher!.id)
          } else {
            setAttendanceMsg({ type: 'error', text: data.error || 'Failed to record attendance.' })
          }
        } catch {
          setAttendanceMsg({ type: 'error', text: 'Network communication error while recording GPS attendance.' })
        } finally {
          setMarking(false)
        }
      },
      (err) => {
        setMarking(false)
        setAttendanceMsg({
          type: 'error',
          text: `GPS signal unavailable (${err.message}). Please allow location access in your browser.`,
        })
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    )
  }

  const handleDocFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocForm((prev) => ({
          ...prev,
          fileUrl: reader.result as string,
          fileName: file.name,
          title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
        }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!docForm.fileUrl || !docForm.title) {
      setDocMsg('Please provide a document title and select a file.')
      return
    }

    setUploadingDoc(true)
    setDocMsg('')

    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: docForm.title,
          type: 'TEACHER',
          category: docForm.category,
          entityId: user!.teacher!.id,
          fileUrl: docForm.fileUrl,
          fileName: docForm.fileName,
          isLifetime: true,
        }),
      })

      if (res.ok) {
        setShowDocModal(false)
        setDocForm({ title: '', category: 'EDUCATIONAL_CERTIFICATE', fileUrl: '', fileName: '' })
        fetchUserData()
      } else {
        const data = await res.json()
        setDocMsg(data.error || 'Failed to upload document')
      }
    } catch {
      setDocMsg('Network error while uploading document')
    } finally {
      setUploadingDoc(false)
    }
  }

  const handleLogout = async () => {
    if (!confirm('Are you sure you want to sign out of the Teacher Portal?')) return
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-500 font-medium text-sm gap-3">
        <div className="w-12 h-12 rounded-2xl bg-teal-700 flex items-center justify-center text-white shadow-md animate-pulse">
          <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
        <p className="font-bold text-slate-700">Loading Teacher Portal...</p>
        <p className="text-xs text-slate-400">Verifying credentials and synchronizing records</p>
      </div>
    )
  }

  const teacher = user?.teacher
  const school = teacher?.assignments[0]?.school
  const block = school?.block
  const documents = teacher?.documents || []
  const colleagues = (school?.teachers || []).map((t) => t.teacher).filter((t) => t.id !== teacher?.id)

  const presentDays = attendanceHistory.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length
  const attendanceRate = attendanceHistory.length > 0 ? Math.round((presentDays / attendanceHistory.length) * 100) : 100

  const navItems: Array<{ key: TabKey; label: string; icon: string; count?: number }> = [
    { key: 'OVERVIEW', label: 'Dashboard Overview', icon: '📊' },
    { key: 'ATTENDANCE', label: 'GPS Attendance Logs', icon: '📍', count: attendanceHistory.length },
    { key: 'BIODATA', label: 'Faculty Bio-Data & Profile', icon: '👔' },
    { key: 'DOCUMENTS', label: 'Document Vault', icon: '📁', count: documents.length },
    { key: 'SCHOOL', label: 'School & Colleagues', icon: '🏫', count: colleagues.length },
  ]

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* ─────────────────────────────────────────────────────────────
          LEFT SIDEBAR (Admin/HM Darker slate-100 Contrast Theme)
         ───────────────────────────────────────────────────────────── */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ease-in-out bg-slate-100 border-r border-slate-200
          ${mobileOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full lg:translate-x-0'}
          ${sidebarOpen ? 'lg:w-64' : 'lg:w-20'}
        `}
        style={{ boxShadow: '2px 0 12px rgba(0,0,0,0.04)' }}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 min-h-[64px]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-800 to-teal-600 flex items-center justify-center flex-shrink-0 shadow-sm text-white font-black text-base">
              🎓
            </div>
            {(sidebarOpen || mobileOpen) && (
              <div className="overflow-hidden transition-all duration-200">
                <p className="text-slate-900 font-extrabold text-sm tracking-tight leading-tight">RCM Schools</p>
                <p className="text-teal-700 text-[11px] font-bold tracking-wide uppercase">Teacher Portal</p>
              </div>
            )}
          </div>

          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarOpen ? 'M11 19l-7-7 7-7m8 14l-7-7 7-7' : 'M13 5l7 7-7 7M5 5l7 7-7 7'} />
            </svg>
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto custom-scrollbar">
          <p className={`text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-3 py-1 ${!sidebarOpen && !mobileOpen ? 'hidden' : 'block'}`}>
            Teacher Navigation
          </p>

          {navItems.map((item) => {
            const isActive = activeTab === item.key
            return (
              <button
                key={item.key}
                onClick={() => {
                  setActiveTab(item.key)
                  setMobileOpen(false)
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left
                  ${isActive
                    ? 'bg-teal-700 text-white shadow-sm font-extrabold'
                    : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900'
                  }
                `}
                title={!sidebarOpen ? item.label : undefined}
              >
                <span className="text-base flex-shrink-0">{item.icon}</span>
                {(sidebarOpen || mobileOpen) && (
                  <span className="flex-1 truncate">{item.label}</span>
                )}
                {(sidebarOpen || mobileOpen) && item.count !== undefined && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Bottom Faculty Card in Sidebar */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-white border border-slate-200 shadow-2xs">
            <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-2xs overflow-hidden">
              {teacher?.photoUrl ? (
                <img src={teacher.photoUrl} alt={teacher.name} className="w-full h-full object-cover" />
              ) : (
                teacher?.name.charAt(0) || 'T'
              )}
            </div>
            {(sidebarOpen || mobileOpen) && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{teacher?.name}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate">{teacher?.employeeId}</p>
              </div>
            )}
          </div>

          {(sidebarOpen || mobileOpen) && (
            <button
              onClick={handleLogout}
              className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl border border-transparent hover:border-red-200 transition-colors"
            >
              <span>🚪</span> Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          MAIN CONTENT AREA
         ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-4 sm:px-6 flex-shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span>Teacher Portal</span>
                <span>/</span>
                <span className="text-teal-800 font-bold">{navItems.find((n) => n.key === activeTab)?.label}</span>
              </div>
              <p className="text-xs text-slate-400 font-medium hidden sm:block">
                {school?.name} {block ? `• Block ${block.name}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Clock Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{currentTime}</span>
            </div>

            {/* Attendance Status Pill */}
            <div
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                todayRecord
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <span>{todayRecord ? '✓' : '⏰'}</span>
              <span>{todayRecord ? 'Checked In Today' : 'Pending Check-In'}</span>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
              title="Sign Out"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </header>

        {/* Main Tab Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 custom-scrollbar">
          {/* ═══════════════════════════════════════════════════════════
              TAB 1: OVERVIEW & GPS ATTENDANCE
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6">
              {/* Executive Welcome Hero Banner */}
              <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-teal-800 via-teal-700 to-teal-900 text-white shadow-md border border-teal-900/20 relative overflow-hidden">
                <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />

                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/10 border-2 border-white/20 flex items-center justify-center text-2xl font-black shadow-lg overflow-hidden flex-shrink-0">
                      {teacher?.photoUrl ? (
                        <img src={teacher.photoUrl} alt={teacher.name} className="w-full h-full object-cover" />
                      ) : (
                        teacher?.name.charAt(0) || 'T'
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold bg-white/20 text-teal-100 px-3 py-0.5 rounded-full uppercase tracking-wider border border-white/10">
                          {teacher?.designation || 'Faculty Member'}
                        </span>
                        {teacher?.subjectSpecialization && (
                          <span className="text-[11px] font-semibold bg-emerald-500/20 text-emerald-100 px-3 py-0.5 rounded-full">
                            {teacher.subjectSpecialization}
                          </span>
                        )}
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-black mt-2 text-white tracking-tight">
                        {teacher?.name}
                      </h1>
                      <p className="text-teal-100 text-xs sm:text-sm mt-1 font-medium flex items-center gap-2">
                        <span>🏫 {school?.name || 'School Not Assigned'}</span>
                        {block && <span>• Block {block.name}</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 bg-white/10 p-4 rounded-2xl border border-white/10 backdrop-blur-xs min-w-[200px]">
                    <div>
                      <p className="text-[10px] text-teal-200 font-bold uppercase tracking-wider">Employee ID</p>
                      <p className="font-mono text-sm font-extrabold text-white mt-0.5">{teacher?.employeeId}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-teal-200 font-bold uppercase tracking-wider">Registered Email</p>
                      <p className="font-mono text-xs text-white/90 truncate mt-0.5">{user?.email}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Top KPI Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card-clean rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Today's Presence</p>
                    <span className="text-xl">{todayRecord ? '🟢' : '⚪'}</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-xl font-extrabold text-slate-900">
                      {todayRecord ? todayRecord.status : 'Not Marked'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      {todayRecord
                        ? `Checked in at ${new Date(todayRecord.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                        : 'Awaiting daily check-in'}
                    </p>
                  </div>
                </div>

                <div className="card-clean rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">30-Day Attendance</p>
                    <span className="text-xl">📈</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-extrabold text-teal-800">{attendanceRate}%</p>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div className="bg-teal-700 h-full rounded-full" style={{ width: `${attendanceRate}%` }} />
                    </div>
                  </div>
                </div>

                <div className="card-clean rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Service Documents</p>
                    <span className="text-xl">📁</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-extrabold text-slate-900">{documents.length}</p>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">Verified certificates on file</p>
                  </div>
                </div>

                <div className="card-clean rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">School Geofence</p>
                    <span className="text-xl">📍</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-extrabold text-slate-900">{school?.attendanceRadius || 100}m</p>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">Designated GPS radius</p>
                  </div>
                </div>
              </div>

              {/* Interactive GPS Attendance Check-In Panel */}
              <div className="card-clean rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                      <span>📍</span> GPS Attendance Check-In Station
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Verify your daily biometric presence using satellite GPS geo-fencing
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">Perimeter:</span>
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200">
                      {school?.attendanceRadius || 100} meters radius
                    </span>
                  </div>
                </div>

                {attendanceMsg && (
                  <div
                    className={`p-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-3 shadow-2xs ${
                      attendanceMsg.type === 'success'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    <span className="text-lg">{attendanceMsg.type === 'success' ? '✅' : '⚠️'}</span>
                    <span>{attendanceMsg.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-7 space-y-4">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-600">Assigned Destination:</span>
                        <span className="font-bold text-slate-900">{school?.name}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-600">Administrative Block:</span>
                        <span className="font-semibold text-teal-800">Block {block?.name || 'Vellore'}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-600">School Coordinates:</span>
                        <span className="font-mono text-slate-700">
                          {school?.latitude && school?.longitude
                            ? `${school.latitude.toFixed(4)}° N, ${school.longitude.toFixed(4)}° E`
                            : 'Coordinates Configured'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <button
                        onClick={handleMarkGPSAttendance}
                        disabled={marking}
                        className="btn-primary !w-auto px-8 py-3.5 rounded-2xl font-black text-sm shadow-md flex items-center justify-center gap-2.5 active:scale-[0.98]"
                      >
                        {marking ? (
                          <>
                            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Acquiring Satellite GPS...
                          </>
                        ) : todayRecord ? (
                          <>
                            <span>🔄</span> Update GPS Check-In
                          </>
                        ) : (
                          <>
                            <span>📍</span> Mark GPS Attendance Now
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => setActiveTab('ATTENDANCE')}
                        className="px-4 py-3 rounded-2xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors text-center"
                      >
                        View Full Attendance Log →
                      </button>
                    </div>
                  </div>

                  {/* Today's Verification Status Box */}
                  <div className="md:col-span-5 p-5 rounded-2xl bg-teal-50/50 border border-teal-200 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-800 mx-auto flex items-center justify-center text-xl font-bold">
                      {todayRecord ? '✓' : '⏳'}
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase text-teal-900 tracking-wider">Today's Punch Status</p>
                      <p className="text-xl font-black text-slate-900 mt-0.5">
                        {todayRecord ? 'Attendance Recorded' : 'Not Marked Yet'}
                      </p>
                      {todayRecord && (
                        <p className="text-xs font-semibold text-emerald-800 mt-1">
                          Timestamp: {new Date(todayRecord.checkInTime).toLocaleTimeString('en-IN')}
                          {todayRecord.distance !== undefined && todayRecord.distance !== null && (
                            <span className="block text-[11px] text-slate-500 font-mono mt-0.5">
                              Distance from school: {Math.round(todayRecord.distance)} meters
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions & Recent Documents Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Recent Attendance Snapshot */}
                <div className="card-clean rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                      <span>📅</span> Recent Check-In Logs
                    </h3>
                    <button
                      onClick={() => setActiveTab('ATTENDANCE')}
                      className="text-xs font-bold text-teal-700 hover:underline"
                    >
                      View All →
                    </button>
                  </div>

                  {attendanceHistory.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      No recent attendance logs found.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {attendanceHistory.slice(0, 4).map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-800 block">
                              {new Date(att.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Checked in: {new Date(att.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            att.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {att.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* My Service Documents Snapshot */}
                <div className="card-clean rounded-3xl p-6 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                      <span>📁</span> Service Documents on File
                    </h3>
                    <button
                      onClick={() => setActiveTab('DOCUMENTS')}
                      className="text-xs font-bold text-teal-700 hover:underline"
                    >
                      Manage Vault →
                    </button>
                  </div>

                  {documents.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      No documents uploaded yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {documents.slice(0, 4).map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <span className="text-base">📄</span>
                            <div className="truncate">
                              <span className="font-bold text-slate-800 block truncate">{doc.title}</span>
                              <span className="text-[10px] text-slate-500 uppercase">{doc.category.replace('_', ' ')}</span>
                            </div>
                          </div>
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px] hover:bg-teal-100"
                          >
                            View
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              TAB 2: ATTENDANCE HISTORY & GPS LOGS
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'ATTENDANCE' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">GPS Attendance History</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Comprehensive daily check-in logs and geo-verification timestamps</p>
                </div>
                <button
                  onClick={() => fetchAttendance(user!.teacher!.id)}
                  className="btn-primary !w-auto px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2"
                >
                  <span>🔄</span> Refresh Logs
                </button>
              </div>

              {/* Attendance Table */}
              <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date & Day</th>
                        <th>Check-In Time</th>
                        <th>Check-Out Time</th>
                        <th>Location & Distance</th>
                        <th>Status</th>
                        <th>Verification Mode</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyLoading ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-slate-400 text-xs">
                            Loading attendance history records...
                          </td>
                        </tr>
                      ) : attendanceHistory.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-12 text-slate-400 text-xs">
                            No attendance records recorded yet.
                          </td>
                        </tr>
                      ) : (
                        attendanceHistory.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="font-bold text-slate-900 text-xs">
                              {new Date(rec.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                            </td>
                            <td className="font-mono text-xs font-semibold text-slate-700">
                              {new Date(rec.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </td>
                            <td className="font-mono text-xs text-slate-500">
                              {rec.checkOutTime
                                ? new Date(rec.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                                : '—'}
                            </td>
                            <td className="text-xs text-slate-600">
                              {rec.distance !== undefined && rec.distance !== null ? (
                                <span className="font-mono">{Math.round(rec.distance)}m from school</span>
                              ) : (
                                <span className="text-slate-400">Within Perimeter</span>
                              )}
                            </td>
                            <td>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  rec.status === 'PRESENT'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {rec.status}
                              </span>
                            </td>
                            <td>
                              <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                                🛰️ High-Precision GPS
                              </span>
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

          {/* ═══════════════════════════════════════════════════════════
              TAB 3: FACULTY BIO-DATA & OFFICIAL PROFILE
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'BIODATA' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Official Faculty Bio-Data Sheet</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Service particulars, educational qualifications and institutional credentials</p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="btn-primary !w-auto px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2"
                >
                  <span>🖨️</span> Print Bio-Data Sheet
                </button>
              </div>

              {/* Printable Official Structured Document Card */}
              <div id="printable-biodata" className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-slate-800 text-slate-900 space-y-6 shadow-md">
                {/* Header Banner */}
                <div className="text-center border-b-2 border-slate-800 pb-4 relative">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
                    R.C.M. SCHOOLS MANAGEMENT SYSTEM • VELLORE DIOCESE
                  </p>
                  <h2 className="text-xl sm:text-2xl font-black uppercase text-slate-900 tracking-tight mt-0.5">
                    {school?.name || 'RCM School Institution'}
                  </h2>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">
                    Administrative Block {block?.name || 'Vellore'} • Official Faculty Service Record
                  </p>
                  <div className="inline-block mt-2 bg-slate-900 text-white text-xs font-extrabold uppercase tracking-widest px-4 py-1 rounded-sm">
                    TEACHING FACULTY BIO-DATA PARTICULARS
                  </div>

                  {/* Passport Photo Box */}
                  <div className="sm:absolute sm:right-0 sm:top-0 mt-3 sm:mt-0 flex justify-center">
                    <div className="w-24 h-28 border-2 border-dashed border-slate-700 bg-slate-50 rounded flex flex-col items-center justify-center text-center p-1 overflow-hidden shadow-2xs">
                      {teacher?.photoUrl ? (
                        <img src={teacher.photoUrl} alt={teacher.name} className="w-full h-full object-cover" />
                      ) : (
                        <>
                          <span className="text-2xl mb-1">📸</span>
                          <span className="text-[9px] font-bold uppercase text-slate-500 leading-tight">Passport Photo</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 1: Service Particulars */}
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider bg-slate-100 px-3 py-1 border-l-4 border-slate-800">
                    Section 1: Service & Institutional Particulars
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Employee ID</span>
                      <span className="font-mono font-black text-slate-900 text-sm">{teacher?.employeeId}</span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Full Name</span>
                      <span className="font-bold text-slate-900">{teacher?.name}</span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Designation</span>
                      <span className="font-bold text-slate-900">{teacher?.designation || 'Teacher'}</span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Subject Specialization</span>
                      <span className="font-bold text-slate-900">{teacher?.subjectSpecialization || 'General'}</span>
                    </div>
                  </div>
                </div>

                {/* Section 2: Educational & Personal Particulars */}
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider bg-slate-100 px-3 py-1 border-l-4 border-slate-800">
                    Section 2: Educational & Personal Particulars
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Highest Qualification</span>
                      <span className="font-bold text-slate-900">{teacher?.qualification || 'Graduate'}</span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Gender</span>
                      <span className="font-bold text-slate-900">{teacher?.gender || '—'}</span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Date of Birth</span>
                      <span className="font-bold text-slate-900">
                        {teacher?.dateOfBirth ? new Date(teacher.dateOfBirth).toLocaleDateString('en-IN') : '—'}
                      </span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Contact Mobile</span>
                      <span className="font-mono font-bold text-slate-900">{teacher?.phone}</span>
                    </div>
                  </div>
                </div>

                {/* Section 3: Identity & Address */}
                <div className="space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider bg-slate-100 px-3 py-1 border-l-4 border-slate-800">
                    Section 3: Identity & Residential Particulars
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="border border-slate-200 p-2 rounded">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Aadhaar Number</span>
                      <span className="font-mono font-bold text-slate-900">{teacher?.aadharNumber || '—'}</span>
                    </div>
                    <div className="border border-slate-200 p-2 rounded sm:col-span-2">
                      <span className="text-[10px] text-slate-500 uppercase font-bold block">Residential Address</span>
                      <span className="font-semibold text-slate-900">{teacher?.address || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Signatures */}
                <div className="pt-6 border-t-2 border-slate-800 grid grid-cols-2 gap-8 text-center text-xs">
                  <div className="space-y-8">
                    <div className="border-b border-slate-400 h-10" />
                    <p className="font-bold uppercase text-[10px] text-slate-700">Signature of Teacher</p>
                  </div>
                  <div className="space-y-8">
                    <div className="border-b border-slate-400 h-10" />
                    <p className="font-bold uppercase text-[10px] text-slate-700">Headmaster Signature & School Seal</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              TAB 4: DIGITAL DOCUMENT VAULT
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'DOCUMENTS' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Faculty Document Vault</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Certificates, educational transcripts, and service orders</p>
                </div>
                <button
                  onClick={() => setShowDocModal(true)}
                  className="btn-primary !w-auto px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2"
                >
                  <span>📤</span> Upload New Document
                </button>
              </div>

              {documents.length === 0 ? (
                <div className="card-clean rounded-2xl p-12 text-center text-slate-400 border border-slate-200">
                  <span className="text-3xl block mb-2">📁</span>
                  <p className="font-bold text-slate-700 text-sm">No service documents uploaded yet</p>
                  <p className="text-xs text-slate-500 mt-1">Upload appointment orders, degree certificates, and service transcripts</p>
                  <button
                    onClick={() => setShowDocModal(true)}
                    className="btn-primary !w-auto px-4 py-2 mt-4 text-xs font-bold rounded-xl inline-flex items-center gap-2"
                  >
                    <span>📤</span> Upload First Document
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="card-clean rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-2xl">📄</span>
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                            Verified Copy
                          </span>
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">{doc.title}</h4>
                          <p className="text-[11px] text-slate-400 uppercase font-semibold mt-0.5">
                            {doc.category.replace('_', ' ')}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-slate-400">
                          {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                        </span>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 rounded-lg bg-teal-700 text-white font-bold text-xs hover:bg-teal-800 transition-colors inline-flex items-center gap-1"
                        >
                          <span>⬇️</span> Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              TAB 5: SCHOOL & STAFF INFORMATION
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'SCHOOL' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Institutional Information & Colleagues</h2>
                <p className="text-xs text-slate-500 mt-0.5">School profile, headmaster contact particulars and teaching faculty roster</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* School Details Card */}
                <div className="md:col-span-6 card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <span className="text-2xl">🏫</span>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">{school?.name}</h3>
                      <p className="text-xs text-slate-500">UDISE: {school?.udiseCode || 'Not Set'}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Administrative Block</span>
                      <span className="font-bold text-teal-800">Block {block?.name || 'Vellore'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">Address</span>
                      <span className="font-semibold text-slate-800">{school?.address || 'Vellore District'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500 font-medium">School Contact Phone</span>
                      <span className="font-mono font-bold text-slate-800">{school?.phone || '—'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500 font-medium">Designated GPS Radius</span>
                      <span className="font-bold text-slate-900">{school?.attendanceRadius || 100}m</span>
                    </div>
                  </div>
                </div>

                {/* Headmaster Card */}
                <div className="md:col-span-6 card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                    <span className="text-2xl">👔</span>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">Headmaster Leadership</h3>
                      <p className="text-xs text-slate-500">School Executive In-Charge</p>
                    </div>
                  </div>

                  {school?.headmaster ? (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Headmaster Name</span>
                        <span className="font-bold text-slate-900">{school.headmaster.name}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500 font-medium">Qualifications</span>
                        <span className="font-bold text-slate-800">{school.headmaster.qualification || 'M.Ed.'}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500 font-medium">Official Contact</span>
                        <span className="font-mono font-bold text-teal-800">{school.headmaster.phone || '—'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 text-center text-slate-400 text-xs">
                      No Headmaster profile actively assigned.
                    </div>
                  )}
                </div>
              </div>

              {/* Fellow Teaching Staff Roster */}
              <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                    <span>👥</span> School Faculty Colleagues ({colleagues.length})
                  </h3>
                </div>

                {colleagues.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    No other teaching faculty records found in this institution.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {colleagues.map((colleague) => (
                      <div
                        key={colleague.id}
                        className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 font-bold flex items-center justify-center flex-shrink-0">
                          {colleague.photoUrl ? (
                            <img src={colleague.photoUrl} alt={colleague.name} className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            colleague.name.charAt(0)
                          )}
                        </div>
                        <div className="truncate">
                          <p className="font-bold text-slate-900 truncate">{colleague.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{colleague.designation || 'Faculty'}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{colleague.employeeId}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: UPLOAD TEACHER DOCUMENT
         ───────────────────────────────────────────────────────────── */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Upload Service Document</h3>
              <button
                onClick={() => setShowDocModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {docMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                {docMsg}
              </div>
            )}

            <form onSubmit={handleUploadDocument} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. M.Sc Degree Certificate"
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Category *</label>
                <select
                  value={docForm.category}
                  onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}
                  className="input-field bg-white font-semibold"
                >
                  <option value="EDUCATIONAL_CERTIFICATE">Educational Certificate</option>
                  <option value="APPOINTMENT_ORDER">Appointment Order</option>
                  <option value="TRANSFER_ORDER">Transfer Order</option>
                  <option value="EXPERIENCE_CERTIFICATE">Experience Certificate</option>
                  <option value="AADHAAR_CARD">Aadhaar Card Copy</option>
                  <option value="OTHER">Other Service Record</option>
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Choose File (PDF or Image) *</label>
                <input
                  type="file"
                  required
                  accept="image/*,application/pdf"
                  onChange={handleDocFileUpload}
                  className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer w-full border border-slate-200 rounded-xl p-1.5"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDocModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingDoc}
                  className="btn-primary !w-auto px-5 py-2 rounded-xl font-bold"
                >
                  {uploadingDoc ? 'Uploading...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
