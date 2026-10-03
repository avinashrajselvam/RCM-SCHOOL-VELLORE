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
    return <div className="flex items-center justify-center min-h-screen text-slate-500">Loading teacher dashboard...</div>
  }

  const teacher = user?.teacher
  const school = teacher?.assignments[0]?.school

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 sm:w-10 h-9 sm:h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-sm">
            {teacher?.name.charAt(0)}
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-sm sm:text-base">{teacher?.name}</h1>
            <p className="text-[11px] sm:text-xs text-slate-500 font-mono">ID: {teacher?.employeeId}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
        >
          Sign Out
        </button>
      </header>

      <main className="w-full max-w-5xl 2xl:max-w-6xl mx-auto p-3.5 sm:p-6 space-y-6">
        {/* Banner Card with School Info */}
        <div className="rounded-2xl p-6 bg-gradient-to-r from-violet-700 via-indigo-700 to-indigo-800 text-white shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold bg-white/20 text-white px-2.5 py-1 rounded-full uppercase tracking-wider">
                Assigned Institution
              </span>
              <h2 className="text-2xl font-bold mt-2 text-white">{school?.name || 'School Not Assigned'}</h2>
              <p className="text-violet-100 text-sm mt-1">{teacher?.designation || 'Teacher'}</p>
            </div>

            <div className="text-right">
              <p className="text-xs text-violet-200">Registered Email</p>
              <p className="font-mono text-sm text-white">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* GPS Attendance Action Card */}
        <div className="card-clean rounded-2xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-lg font-bold text-slate-800">GPS Attendance Check-In</h3>
              <p className="text-xs text-slate-500">Record your daily presence using your current GPS location</p>
            </div>
            <span className="text-2xl">📍</span>
          </div>

          {attendanceMsg && (
            <div
              className={`p-4 rounded-xl text-sm font-medium ${
                attendanceMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {attendanceMsg.text}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
            <button
              onClick={handleMarkGPSAttendance}
              disabled={marking}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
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
                '📍 Check-In with GPS Location'
              )}
            </button>

            <p className="text-xs text-slate-500">
              * Must be within {school?.attendanceRadius || 100}m radius of {school?.name}.
            </p>
          </div>
        </div>

        {/* Recent Attendance Log */}
        <div className="card-clean rounded-2xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">My Today's Status</h3>
          {recentAttendances.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">No attendance record marked for today yet.</p>
          ) : (
            <div className="space-y-2">
              {recentAttendances.map((att) => (
                <div key={att.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                  <div className="flex items-center gap-3">
                    <span className="badge badge-green">{att.status}</span>
                    <span className="text-sm font-semibold text-slate-800">
                      Checked in at {new Date(att.checkInTime).toLocaleTimeString('en-IN')}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-mono">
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
