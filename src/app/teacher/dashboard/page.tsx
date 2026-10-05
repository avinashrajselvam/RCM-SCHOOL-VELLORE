'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface UserData {
  id: string
  email: string
  role: string
  teacher?: {
    id: string
    name: string
    employeeId: string
    designation: string
    phone: string
    assignments: Array<{
      school: {
        id: string
        name: string
        latitude: number | null
        longitude: number | null
        attendanceRadius: number
      }
    }>
  }
}

export default function TeacherDashboard() {
  const router = useRouter()
  const [user, setUser] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)
  const [marking, setMarking] = useState(false)
  const [attendanceMsg, setAttendanceMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [recentAttendances, setRecentAttendances] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || d.user.role !== 'TEACHER') {
          router.push('/teacher/login')
        } else {
          setUser(d.user)
          if (d.user.teacher?.id) {
            fetchRecentAttendance(d.user.teacher.id)
          }
          setLoading(false)
        }
      })
      .catch(() => {
        router.push('/teacher/login')
      })
  }, [router])

  const fetchRecentAttendance = (teacherId: string) => {
    fetch(`/api/attendance/mark?teacherId=${teacherId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.records) setRecentAttendances(d.records)
      })
      .catch(() => {})
  }

  const handleMarkGPSAttendance = () => {
    if (!navigator.geolocation) {
      setAttendanceMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' })
      return
    }

    const currentSchool = user?.teacher?.assignments[0]?.school
    if (!currentSchool) {
      setAttendanceMsg({ type: 'error', text: 'No active school assignment found.' })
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
            fetchRecentAttendance(user!.teacher!.id)
          } else {
            setAttendanceMsg({ type: 'error', text: data.error || 'Failed to record attendance.' })
          }
        } catch {
          setAttendanceMsg({ type: 'error', text: 'Network error while recording attendance.' })
        } finally {
          setMarking(false)
        }
      },
      (err) => {
        setMarking(false)
        setAttendanceMsg({
          type: 'error',
          text: `GPS access failed (${err.message}). Please allow location access in your browser.`,
        })
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    )
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 text-slate-500 font-medium text-sm">
        <div className="flex items-center gap-2.5">
          <svg className="animate-spin h-5 w-5 text-teal-700" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading teacher dashboard...
        </div>
      </div>
    )
  }

  const teacher = user?.teacher
  const school = teacher?.assignments[0]?.school

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-xl bg-gradient-to-tr from-teal-700 to-teal-500 text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-sm">
            {teacher?.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight">{teacher?.name}</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 uppercase">
                Faculty
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-mono mt-0.5">Emp ID: {teacher?.employeeId}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
        >
          Sign Out
        </button>
      </header>

      <main className="w-full max-w-5xl 2xl:max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Banner Card with School Info (Admin Theme: Teal to Emerald Gradient) */}
        <div className="rounded-2xl p-6 bg-gradient-to-r from-teal-800 via-teal-700 to-teal-900 text-white shadow-md border border-teal-900/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold bg-white/15 text-teal-100 px-3 py-1 rounded-full uppercase tracking-wider border border-white/10">
                Assigned Institution
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-2.5 text-white tracking-tight">
                {school?.name || 'School Not Assigned'}
              </h2>
              <p className="text-teal-100 text-sm mt-1 font-medium">{teacher?.designation || 'Teacher'}</p>
            </div>

            <div className="md:text-right bg-white/10 p-3.5 rounded-xl border border-white/10">
              <p className="text-xs text-teal-200 font-semibold uppercase tracking-wider text-[10px]">Registered Account</p>
              <p className="font-mono text-xs sm:text-sm text-white font-medium mt-0.5">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* GPS Attendance Action Card */}
        <div className="card-clean rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">GPS Attendance Check-In</h3>
              <p className="text-xs text-slate-500">Record your daily presence using high-accuracy location tracking</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-xl text-teal-700 shadow-2xs">
              📍
            </div>
          </div>

          {attendanceMsg && (
            <div
              className={`p-4 rounded-xl text-sm font-semibold flex items-center gap-2 ${
                attendanceMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              <span>{attendanceMsg.type === 'success' ? '✓' : '⚠️'}</span>
              <span>{attendanceMsg.text}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
            <button
              onClick={handleMarkGPSAttendance}
              disabled={marking}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2.5 active:scale-[0.98]"
            >
              {marking ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Acquiring GPS Signal...
                </>
              ) : (
                <>
                  <span>📍</span> Check-In with GPS Location
                </>
              )}
            </button>

            <p className="text-xs text-slate-500 font-medium">
              * Must be within <span className="font-bold text-slate-700">{school?.attendanceRadius || 100}m</span> radius of {school?.name || 'your assigned school'}.
            </p>
          </div>
        </div>

        {/* Recent Attendance Log */}
        <div className="card-clean rounded-2xl p-6 bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">My Today's Status</h3>
            <span className="text-xs text-teal-700 font-semibold">Real-Time Sync</span>
          </div>

          {recentAttendances.length === 0 ? (
            <div className="py-8 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
              <p className="text-sm text-slate-400 font-medium">No attendance record marked for today yet.</p>
              <p className="text-xs text-slate-400 mt-1">Click the button above to record your attendance.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentAttendances.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-teal-50/30 border border-teal-100 hover:border-teal-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {att.status}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      Checked in at {new Date(att.checkInTime).toLocaleTimeString('en-IN')}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-mono font-medium">
                    {att.distance ? `${Math.round(att.distance)}m away` : 'GPS Verified'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
