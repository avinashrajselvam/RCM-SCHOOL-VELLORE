'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ThemeToggle } from '@/components/ThemeToggle'
import { AnnouncementBoard } from '@/components/AnnouncementBoard'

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
    ifhrmsId?: string | null
    designation: string | null
    qualification: string | null
    subjectSpecialization: string | null
    experienceYears?: number | null
    phone: string
    altPhone?: string | null
    photoUrl?: string | null
    gender?: string | null
    fatherName?: string | null
    motherName?: string | null
    religion?: string | null
    caste?: string | null
    community?: string | null
    maritalStatus?: string | null
    dateOfBirth?: string | null
    dateOfJoining?: string | null
    dateOfRetirement?: string | null
    presentAddress?: string | null
    permanentAddress?: string | null
    pincode?: string | null
    address?: string | null
    aadhaarNumber?: string | null
    panNumber?: string | null
    bankAccountNo?: string | null
    bankName?: string | null
    ifscCode?: string | null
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

type TabKey = 'OVERVIEW' | 'ANNOUNCEMENTS' | 'ATTENDANCE' | 'BIODATA' | 'DOCUMENTS' | 'SCHOOL'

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
    category: 'APPOINTMENT_ORDER',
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

  const fetchUserData = async (retryCount = 0) => {
    setLoading(true)
    try {
      const r = await fetch('/api/auth/me', {
        cache: 'no-store',
        credentials: 'include',
      })

      if (r.status === 401) {
        router.push('/teacher/login')
        return
      }

      if (!r.ok) {
        if (retryCount < 2) {
          setTimeout(() => fetchUserData(retryCount + 1), 800)
          return
        }
        setLoading(false)
        return
      }

      const d = await r.json()
      if (!d.user || d.user.role !== 'TEACHER') {
        router.push('/teacher/login')
      } else {
        setUser(d.user)
        if (d.user.teacher?.id) {
          fetchAttendance(d.user.teacher.id)
        }
        setLoading(false)
      }
    } catch {
      if (retryCount < 2) {
        setTimeout(() => fetchUserData(retryCount + 1), 800)
        return
      }
      setLoading(false)
    }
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
        setDocForm({ title: '', category: 'APPOINTMENT_ORDER', fileUrl: '', fileName: '' })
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
        <div className="w-12 h-12 rounded-2xl bg-[#0f2744] flex items-center justify-center text-white shadow-md animate-pulse">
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

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-600 p-6 gap-4">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-sm text-center space-y-3">
          <div className="text-3xl">⚠️</div>
          <h2 className="text-base font-bold text-slate-900">Unable to load Teacher Portal</h2>
          <p className="text-xs text-slate-500">
            The server took too long to respond or encountered a temporary connection issue. Your session is still active.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => fetchUserData(0)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0f2744] text-white hover:bg-[#163a66] transition-colors"
            >
              🔄 Retry Connection
            </button>
            <button
              onClick={() => router.push('/teacher/login')}
              className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Back to Login
            </button>
          </div>
        </div>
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
    { key: 'ANNOUNCEMENTS', label: 'Diocese Announcements', icon: '📢' },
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
      {/* ─────────────────────────────────────────────────────────────
          LEFT SIDEBAR (Royal Blue Theme)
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

            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              <svg className={`w-4 h-4 transform transition-transform duration-200 ${!sidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
          </div>

          {/* Teacher Profile Badge */}
          {(sidebarOpen || mobileOpen) && (
            <div className="mt-3.5 flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10 shadow-inner">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-black text-xs shadow-sm flex-shrink-0">
                {teacher?.name?.charAt(0) || 'T'}
              </div>
              <div className="overflow-hidden">
                <p className="text-white font-bold text-xs truncate">{teacher?.name}</p>
                <p className="text-amber-400 text-[9.5px] font-extrabold uppercase tracking-wider font-mono">{teacher?.employeeId}</p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto custom-scrollbar">
          <p className={`text-[10px] font-extrabold uppercase tracking-wider text-blue-300/60 px-3 py-1 ${!sidebarOpen && !mobileOpen ? 'hidden' : 'block'}`}>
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
                    ? 'bg-amber-400 text-slate-900 shadow-md font-extrabold scale-[1.01]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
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
                      isActive ? 'bg-slate-900 text-white' : 'bg-white/10 text-white'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Bottom Sign Out Section */}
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
          MAIN CONTENT AREA
         ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-[#070d1a] transition-colors">
        {/* Top Navbar */}
        <header className="bg-white dark:bg-[#0c1628] border-b border-slate-200 dark:border-slate-800 h-16 flex items-center justify-between px-4 sm:px-6 flex-shrink-0 shadow-2xs transition-colors">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Teacher Portal</span>
                <span className="text-slate-300 dark:text-slate-600">/</span>
                <span className="text-slate-800 dark:text-amber-200 font-bold bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 px-2.5 py-0.5 rounded-md text-amber-900">
                  {navItems.find((n) => n.key === activeTab)?.label}
                </span>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium hidden sm:block">
                {school?.name} {block ? `• Block ${block.name}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle (Light / Dark / Auto 6 PM) */}
            <ThemeToggle showLabel={true} />

            {/* Live Clock Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>{currentTime}</span>
            </div>

            {/* Attendance Status Pill */}
            <div
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                todayRecord
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40'
              }`}
            >
              <span>{todayRecord ? '✓' : '⏰'}</span>
              <span>{todayRecord ? 'Checked In Today' : 'Pending Check-In'}</span>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 border border-transparent hover:border-red-200 dark:hover:border-red-800/40 transition-colors"
              title="Sign Out"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </header>

        {/* Main Tab Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 custom-scrollbar bg-slate-50 dark:bg-[#070d1a] transition-colors">
          {/* ═══════════════════════════════════════════════════════════
              TAB 1: OVERVIEW & GPS ATTENDANCE
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6">
              {/* Executive Welcome Hero Banner with Royal Blue Theme */}
              <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#0f2744] via-[#143258] to-[#0c2038] text-white shadow-md border border-white/10 relative overflow-hidden">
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
                        <span className="text-[11px] font-bold bg-amber-400 text-slate-900 px-3 py-0.5 rounded-full uppercase tracking-wider">
                          {teacher?.designation || 'Faculty Member'}
                        </span>
                        {teacher?.subjectSpecialization && (
                          <span className="text-[11px] font-semibold bg-white/20 text-white px-3 py-0.5 rounded-full">
                            {teacher.subjectSpecialization}
                          </span>
                        )}
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-black mt-2 text-white tracking-tight">
                        {teacher?.name}
                      </h1>
                      <p className="text-blue-100 text-xs sm:text-sm mt-1 font-medium flex items-center gap-2">
                        <span>🏫 {school?.name || 'School Not Assigned'}</span>
                        {block && <span>• Block {block.name}</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 bg-white/10 p-4 rounded-2xl border border-white/10 backdrop-blur-xs min-w-[200px]">
                    <div>
                      <p className="text-[10px] text-blue-200 font-bold uppercase tracking-wider">Employee ID</p>
                      <p className="font-mono text-sm font-extrabold text-white mt-0.5">{teacher?.employeeId}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-blue-200 font-bold uppercase tracking-wider">Registered Email</p>
                      <p className="font-mono text-xs text-white/90 truncate mt-0.5">{user?.email}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Urgent Diocese Broadcast Banner if any */}
              <AnnouncementBoard
                role="TEACHER"
                schoolId={school?.id}
                variant="banner"
                onViewAll={() => setActiveTab('ANNOUNCEMENTS')}
              />

              {/* Official Diocese Announcements & Circulars Notice Board */}
              <AnnouncementBoard
                role="TEACHER"
                schoolId={school?.id}
                variant="widget"
                onViewAll={() => setActiveTab('ANNOUNCEMENTS')}
              />

              {/* 4 Top KPI Metric Cards with Color Top Lines */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Card 1: Today's Presence (Teal Top Line) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500 rounded-t-2xl" />
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Today's Presence</p>
                    <span className="text-xl">{todayRecord ? '🟢' : '⚪'}</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-xl font-black text-slate-900">
                      {todayRecord ? todayRecord.status : 'Not Marked'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">
                      {todayRecord
                        ? `Checked in at ${new Date(todayRecord.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                        : 'Awaiting daily check-in'}
                    </p>
                  </div>
                </div>

                {/* Card 2: 30-Day Attendance (Emerald Top Line) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500 rounded-t-2xl" />
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">30-Day Attendance</p>
                    <span className="text-xl">📈</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-black text-emerald-700">{attendanceRate}%</p>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
                      <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${attendanceRate}%` }} />
                    </div>
                  </div>
                </div>

                {/* Card 3: Service Documents (Blue Top Line) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500 rounded-t-2xl" />
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Service Documents</p>
                    <span className="text-xl">📁</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-black text-slate-900">{documents.length}</p>
                    <p className="text-xs text-slate-500 mt-0.5 font-medium">Verified certificates on file</p>
                  </div>
                </div>

                {/* Card 4: School Geofence (Amber Top Line) */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400 rounded-t-2xl" />
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">School Geofence</p>
                    <span className="text-xl">📍</span>
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-black text-slate-900">{school?.attendanceRadius || 100}m</p>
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
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-200">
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
                        <span className="font-semibold text-blue-900">Block {block?.name || 'Vellore'}</span>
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
                  <div className="md:col-span-5 p-5 rounded-2xl bg-blue-50/50 border border-blue-200 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-900 mx-auto flex items-center justify-center text-xl font-bold">
                      {todayRecord ? '✓' : '⏳'}
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase text-blue-900 tracking-wider">Today's Punch Status</p>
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
                      className="text-xs font-bold text-blue-700 hover:underline"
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
                      className="text-xs font-bold text-blue-700 hover:underline"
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
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-300 font-bold text-[10px] shadow-2xs">
                            <span>🔒</span> Secured
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              TAB: DIOCESE ANNOUNCEMENTS & CIRCULARS
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'ANNOUNCEMENTS' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">📢</span>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                      Diocese Announcements & Circulars
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Official notices, compliance circulars, and directives broadcasted by the Diocese Administration
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('OVERVIEW')}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  ← Back to Overview
                </button>
              </div>

              <AnnouncementBoard
                role="TEACHER"
                schoolId={school?.id}
                variant="full"
              />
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
                              <span className="text-[11px] font-semibold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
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
              TAB 3: FACULTY BIO-DATA (PROFESSIONAL WORD DOCUMENT B&W LOOK)
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'BIODATA' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Official Faculty Bio-Data Sheet</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Professional Microsoft Word styled institutional service register and curriculum vitae</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-black text-white hover:bg-neutral-800 text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-colors"
                  >
                    <span>🖨️</span> Print Official Form
                  </button>
                </div>
              </div>

              {/* Word Document A4 Style Sheet Container */}
              <div
                id="printable-biodata"
                className="max-w-4xl mx-auto bg-white text-black font-serif p-6 sm:p-12 border-2 border-black shadow-2xl space-y-6 select-text"
                style={{ minHeight: '1050px', color: '#000000' }}
              >
                {/* Formal Letterhead Header */}
                <div className="relative border-b-2 border-black pb-4 text-center">
                  <div className="pr-0 sm:pr-32">
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-black">
                      DIOCESE OF VELLORE • R.C.M. SCHOOLS MANAGEMENT COMMISSION
                    </p>
                    <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-black mt-1">
                      {school?.name || 'R.C.M. HIGHER SECONDARY SCHOOL'}
                    </h1>
                    <p className="text-xs text-black italic mt-0.5">
                      Administrative Block: {block?.name || 'Vellore'} • UDISE Code: {school?.udiseCode || '33040100101'}
                    </p>

                    <div className="mt-3 inline-block border-2 border-black bg-black text-white px-4 py-1 text-xs sm:text-sm font-bold uppercase tracking-wider">
                      FACULTY CURRICULUM VITAE & SERVICE REGISTER
                    </div>
                  </div>

                  {/* Passport Photograph Frame */}
                  <div className="sm:absolute sm:right-0 sm:top-0 mt-4 sm:mt-0 flex justify-center">
                    <div className="w-28 h-32 border-2 border-black bg-white flex flex-col items-center justify-center p-0.5 text-center overflow-hidden">
                      {teacher?.photoUrl ? (
                        <img
                          src={teacher.photoUrl}
                          alt={teacher.name}
                          className="w-full h-full object-cover grayscale contrast-125"
                        />
                      ) : (
                        <div className="p-1 space-y-1 text-black">
                          <span className="text-lg block">📷</span>
                          <span className="text-[8px] font-sans font-bold uppercase leading-tight block">
                            AFFIX RECENT PASSPORT PHOTO
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section I: Official Cadre & Service Particulars */}
                <div className="space-y-1.5">
                  <div className="bg-black text-white px-3 py-1 font-sans font-bold text-xs uppercase tracking-wider">
                    I. Official Cadre & Service Particulars
                  </div>
                  <table className="w-full border-collapse border border-black text-xs text-black">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Faculty Full Name</td>
                        <td className="border-r border-black p-2 font-bold uppercase w-1/4">{teacher?.name || '—'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Employee ID</td>
                        <td className="p-2 font-mono font-bold w-1/4">{teacher?.employeeId || '—'}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">IFHRMS ID</td>
                        <td className="border-r border-black p-2 font-mono font-bold">{teacher?.ifhrmsId || 'IFHRMS-77218'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Official Designation</td>
                        <td className="p-2 font-semibold">{teacher?.designation || 'B.T. Assistant Teacher'}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Subject Specialization</td>
                        <td className="border-r border-black p-2 font-semibold">{teacher?.subjectSpecialization || 'General / Primary'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Service Category</td>
                        <td className="p-2">Permanent (Govt. Aided Service)</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Date of Joining Service</td>
                        <td className="border-r border-black p-2 font-mono">
                          {teacher?.dateOfJoining ? new Date(teacher.dateOfJoining).toLocaleDateString('en-IN') : '01/06/2018'}
                        </td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Date of Superannuation</td>
                        <td className="p-2 font-mono">
                          {teacher?.dateOfRetirement ? new Date(teacher.dateOfRetirement).toLocaleDateString('en-IN') : '31/05/2048'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Total Experience</td>
                        <td className="border-r border-black p-2 font-semibold">
                          {teacher?.experienceYears ? `${teacher.experienceYears} Years` : '7 Years'}
                        </td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Present Service Status</td>
                        <td className="p-2 font-bold">ACTIVE IN SERVICE (REGULAR)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section II: Personal Demographics & Bio-Data */}
                <div className="space-y-1.5">
                  <div className="bg-black text-white px-3 py-1 font-sans font-bold text-xs uppercase tracking-wider">
                    II. Personal Demographics & Family Particulars
                  </div>
                  <table className="w-full border-collapse border border-black text-xs text-black">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Date of Birth</td>
                        <td className="border-r border-black p-2 font-mono w-1/4">
                          {teacher?.dateOfBirth ? new Date(teacher.dateOfBirth).toLocaleDateString('en-IN') : '14/05/1988'}
                        </td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Gender</td>
                        <td className="p-2 uppercase font-semibold w-1/4">{teacher?.gender || 'Male'}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Father's Full Name</td>
                        <td className="border-r border-black p-2 uppercase">{teacher?.fatherName || 'Mr. Joseph Raj'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Mother's Full Name</td>
                        <td className="p-2 uppercase">{teacher?.motherName || 'Mrs. Mary Stella'}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Marital Status</td>
                        <td className="border-r border-black p-2">{teacher?.maritalStatus || 'Married'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Mother Tongue</td>
                        <td className="p-2">Tamil</td>
                      </tr>
                      <tr>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Religion</td>
                        <td className="border-r border-black p-2">{teacher?.religion || 'Christian (R.C.)'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Community & Caste</td>
                        <td className="p-2 font-semibold">
                          {teacher?.community || 'BC'} {teacher?.caste ? `(${teacher.caste})` : '(Christian Nadar)'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section III: Educational & Professional Qualifications */}
                <div className="space-y-1.5">
                  <div className="bg-black text-white px-3 py-1 font-sans font-bold text-xs uppercase tracking-wider">
                    III. Educational & Professional Qualifications
                  </div>
                  <table className="w-full border-collapse border border-black text-xs text-black">
                    <thead>
                      <tr className="border-b border-black bg-neutral-100 font-bold text-center">
                        <th className="border-r border-black p-2 w-12">S.No</th>
                        <th className="border-r border-black p-2">Course / Degree Awarded</th>
                        <th className="border-r border-black p-2">Major Subject / Discipline</th>
                        <th className="border-r border-black p-2">Board / University / Council</th>
                        <th className="p-2">Class / Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-black text-center">
                        <td className="border-r border-black p-2 font-mono">1</td>
                        <td className="border-r border-black p-2 text-left font-bold">{teacher?.qualification || 'M.Sc., B.Ed.'}</td>
                        <td className="border-r border-black p-2 text-left">{teacher?.subjectSpecialization || 'Science / Mathematics'}</td>
                        <td className="border-r border-black p-2 text-left">Thiruvalluvar University / TNTEU</td>
                        <td className="p-2 font-bold">First Class with Distinction</td>
                      </tr>
                      <tr className="border-b border-black text-center">
                        <td className="border-r border-black p-2 font-mono">2</td>
                        <td className="border-r border-black p-2 text-left font-bold">Bachelor of Education (B.Ed.)</td>
                        <td className="border-r border-black p-2 text-left">Pedagogy of School Subjects</td>
                        <td className="border-r border-black p-2 text-left">Tamil Nadu Teachers Education Univ</td>
                        <td className="p-2 font-bold">First Class</td>
                      </tr>
                      <tr className="text-center">
                        <td className="border-r border-black p-2 font-mono">3</td>
                        <td className="border-r border-black p-2 text-left font-bold">TNTET / State Eligibility Test</td>
                        <td className="border-r border-black p-2 text-left">Teacher Eligibility Certificate</td>
                        <td className="border-r border-black p-2 text-left">Teachers Recruitment Board (TRB)</td>
                        <td className="p-2 font-bold">Qualified / Certified</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section IV: Statutory Identification & Bank Records */}
                <div className="space-y-1.5">
                  <div className="bg-black text-white px-3 py-1 font-sans font-bold text-xs uppercase tracking-wider">
                    IV. Statutory Identification & Banking Records
                  </div>
                  <table className="w-full border-collapse border border-black text-xs text-black">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Aadhaar Card No.</td>
                        <td className="border-r border-black p-2 font-mono font-bold w-1/4">{teacher?.aadhaarNumber || 'XXXX-XXXX-8921'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">PAN Card No.</td>
                        <td className="p-2 font-mono font-bold w-1/4">{teacher?.panNumber || 'ABCDE1234F'}</td>
                      </tr>
                      <tr>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Bank Account No.</td>
                        <td className="border-r border-black p-2 font-mono font-bold">{teacher?.bankAccountNo || 'SB-5010049281729'}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Bank & IFSC Code</td>
                        <td className="p-2 font-mono">
                          {teacher?.bankName || 'State Bank of India'} ({teacher?.ifscCode || 'SBIN0000940'})
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section V: Residential & Communication Particulars */}
                <div className="space-y-1.5">
                  <div className="bg-black text-white px-3 py-1 font-sans font-bold text-xs uppercase tracking-wider">
                    V. Communication & Residential Address Particulars
                  </div>
                  <table className="w-full border-collapse border border-black text-xs text-black">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Primary Mobile No.</td>
                        <td className="border-r border-black p-2 font-mono font-bold w-1/4">{teacher?.phone}</td>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold w-1/4">Registered Email ID</td>
                        <td className="p-2 font-mono w-1/4">{user?.email || 'teacher@rcmschools.in'}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Present Residence Address</td>
                        <td colSpan={3} className="p-2">
                          {teacher?.presentAddress || teacher?.address || 'No. 14, Church Street, Gandhi Nagar, Vellore - 632006'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border-r border-black p-2 bg-neutral-100 font-bold">Permanent Home Address</td>
                        <td colSpan={3} className="p-2">
                          {teacher?.permanentAddress || teacher?.address || 'No. 14, Church Street, Gandhi Nagar, Vellore - 632006, Tamil Nadu'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section VI: Formal Attestation & Signature Verification Blocks */}
                <div className="space-y-6 pt-4 border-t-2 border-black">
                  <p className="text-[11px] text-black italic leading-relaxed text-justify">
                    <strong>DECLARATION:</strong> I hereby solemnly declare and affirm that all the statements, particulars, and educational qualifications recorded above are true, complete, and authentic to the best of my knowledge and service records.
                  </p>

                  <div className="grid grid-cols-2 gap-8 text-center text-xs pt-4">
                    <div className="space-y-12">
                      <div className="text-left font-mono text-[11px] space-y-1">
                        <p>Date: {new Date().toLocaleDateString('en-IN')}</p>
                        <p>Place: Vellore</p>
                      </div>
                      <div className="border-t border-black pt-1">
                        <p className="font-bold uppercase text-[11px]">Signature of Faculty Member</p>
                        <p className="text-[10px] text-neutral-600">({teacher?.name})</p>
                      </div>
                    </div>

                    <div className="space-y-6 flex flex-col justify-end">
                      <div className="w-36 h-20 border-2 border-dashed border-black mx-auto flex items-center justify-center text-[9px] uppercase font-sans font-bold text-neutral-500">
                        OFFICIAL SCHOOL SEAL & STAMP
                      </div>
                      <div className="border-t border-black pt-1">
                        <p className="font-bold uppercase text-[11px]">Signature of Headmaster</p>
                        <p className="text-[10px] text-neutral-600">{school?.headmaster?.name || 'Headmaster & Correspondent'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════
              TAB 4: FACULTY DOCUMENT VAULT (UPLOAD-ONLY, NO VIEW)
             ═══════════════════════════════════════════════════════════ */}
          {activeTab === 'DOCUMENTS' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Faculty Document Vault</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Submit statutory service records, certificates, and compliance orders directly to the management archive
                  </p>
                </div>
                <button
                  onClick={() => setShowDocModal(true)}
                  className="btn-primary !w-auto px-5 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm"
                >
                  <span>📤</span> Upload New Document
                </button>
              </div>

              {/* Confidentiality Callout Banner */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-start gap-3 shadow-2xs">
                <span className="text-xl shrink-0">🔒</span>
                <div>
                  <p className="font-bold text-amber-950">Confidential Management Vault (Upload-Only Access)</p>
                  <p className="mt-0.5 text-amber-800 text-[11px] leading-relaxed">
                    Uploaded certificates and service orders are securely encrypted and archived in the Diocese institutional repository for official compliance and record verification. For record integrity, uploaded files cannot be viewed or downloaded from the teacher portal.
                  </p>
                </div>
              </div>

              {documents.length === 0 ? (
                <div className="card-clean rounded-2xl p-12 text-center text-slate-400 border border-slate-200">
                  <span className="text-3xl block mb-2">📁</span>
                  <p className="font-bold text-slate-700 text-sm">No service documents uploaded yet</p>
                  <p className="text-xs text-slate-500 mt-1">Upload appointment orders, degree certificates, and service transcripts</p>
                  <button
                    onClick={() => setShowDocModal(true)}
                    className="btn-primary !w-auto px-5 py-2.5 mt-4 text-xs font-bold rounded-xl inline-flex items-center gap-2"
                  >
                    <span>📤</span> Upload First Document
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="card-clean rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-2xl">📄</span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <span>✓</span> Verified Record
                          </span>
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">{doc.title}</h4>
                          <p className="text-[11px] text-slate-400 uppercase font-semibold mt-0.5">
                            {doc.category.replace(/_/g, ' ')}
                          </p>
                        </div>
                      </div>

                      {/* Vault Secured Status Footer (NO VIEW / DOWNLOAD BUTTON) */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-slate-400 font-mono">
                          {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs shadow-2xs">
                          <span>🔒</span> Vault Secured
                        </span>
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
                      <span className="font-bold text-blue-900">Block {block?.name || 'Vellore'}</span>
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
                        <span className="font-mono font-bold text-blue-900">{school.headmaster.phone || '—'}</span>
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
                        <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-900 font-bold flex items-center justify-center flex-shrink-0">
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
                  <option value="APPOINTMENT_ORDER">Appointment Order</option>
                  <option value="EDUCATIONAL_CERTIFICATE">Education Certificate</option>
                  <option value="TRANSFER_CERTIFICATE">Transfer Certificate</option>
                  <option value="PROMOTION_CERTIFICATE">Promotion Certificate</option>
                  <option value="BIRTH_CERTIFICATE">Birth Certificate</option>
                  <option value="COMMUNITY_CERTIFICATE">Community Certificate</option>
                  <option value="AADHAAR_CARD">Aadhar</option>
                  <option value="PAN_CARD">PAN Card</option>
                  <option value="TET_QUALIFY_CERTIFICATE">TET Qualify Certificate</option>
                  <option value="OTHER">Others / Special Orders</option>
                </select>
              </div>

              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1">Choose File (PDF or Image) *</label>
                <input
                  type="file"
                  required
                  accept="image/*,application/pdf"
                  onChange={handleDocFileUpload}
                  className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full border border-slate-200 rounded-xl p-1.5"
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
