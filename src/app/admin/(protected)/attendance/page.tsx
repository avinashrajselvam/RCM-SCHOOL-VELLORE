'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface AttendanceRecord {
  teacherId: string
  teacherName: string
  employeeId: string
  designation: string
  phone: string
  schoolId: string
  schoolName: string
  blockName: string
  attendanceId: string | null
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE' | 'NOT_MARKED'
  checkInTime: string | null
  checkOutTime: string | null
  distance: number | null
  isWithinRadius: boolean | null
  latitude: number | null
  longitude: number | null
  notes: string | null
}

interface AttendanceStats {
  totalStaff: number
  present: number
  absent: number
  late: number
  halfDay: number
  leave: number
  notMarked: number
  gpsVerified: number
}

interface SchoolOption {
  id: string
  name: string
  block: { name: string }
}

export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [selectedSchool, setSelectedSchool] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [search, setSearch] = useState('')
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [stats, setStats] = useState<AttendanceStats>({
    totalStaff: 0,
    present: 0,
    absent: 0,
    late: 0,
    halfDay: 0,
    leave: 0,
    notMarked: 0,
    gpsVerified: 0,
  })
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [loading, setLoading] = useState(true)

  // Quick manual mark modal
  const [activeTeacher, setActiveTeacher] = useState<AttendanceRecord | null>(null)
  const [modalStatus, setModalStatus] = useState<'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE'>('PRESENT')
  const [modalNotes, setModalNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchAttendance = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (selectedDate) params.set('date', selectedDate)
    if (selectedSchool) params.set('schoolId', selectedSchool)
    if (selectedStatus) params.set('status', selectedStatus)
    if (search) params.set('search', search)

    fetch(`/api/admin/attendance?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.records) setRecords(d.records)
        if (d.stats) setStats(d.stats)
        if (d.schools) setSchools(d.schools)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchAttendance()
  }, [selectedDate, selectedSchool, selectedStatus])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAttendance()
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const handleManualMark = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTeacher) return
    setSubmitting(true)

    try {
      const res = await fetch('/api/admin/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherId: activeTeacher.teacherId,
          schoolId: activeTeacher.schoolId,
          date: selectedDate,
          status: modalStatus,
          notes: modalNotes,
        }),
      })

      if (res.ok) {
        setActiveTeacher(null)
        setModalNotes('')
        fetchAttendance()
      } else {
        alert('Failed to update attendance')
      }
    } catch {
      alert('Error saving attendance')
    } finally {
      setSubmitting(false)
    }
  }

  const attendancePercentage = stats.totalStaff > 0
    ? Math.round(((stats.present + stats.late + stats.halfDay * 0.5) / stats.totalStaff) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Attendance Monitoring</h1>
          <p className="text-slate-500 text-sm mt-1">Live GPS-based tracking and daily staff logs</p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input-field max-w-[170px] bg-white text-sm"
          />
          <button
            onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
          >
            Today
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="stat-card rounded-xl !p-4">
          <p className="text-xs text-slate-500 font-medium uppercase">Total Staff</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.totalStaff}</p>
        </div>

        <div className="stat-card rounded-xl !p-4 border-emerald-100 bg-emerald-50/30">
          <p className="text-xs text-emerald-700 font-medium uppercase">Present</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.present}</p>
        </div>

        <div className="stat-card rounded-xl !p-4 border-red-100 bg-red-50/30">
          <p className="text-xs text-red-700 font-medium uppercase">Absent</p>
          <p className="text-2xl font-bold text-red-700 mt-1">{stats.absent}</p>
        </div>

        <div className="stat-card rounded-xl !p-4 border-amber-100 bg-amber-50/30">
          <p className="text-xs text-amber-700 font-medium uppercase">Late / Half Day</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{stats.late + stats.halfDay}</p>
        </div>

        <div className="stat-card rounded-xl !p-4 border-blue-100 bg-blue-50/30">
          <p className="text-xs text-blue-700 font-medium uppercase">On Leave</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{stats.leave}</p>
        </div>

        <div className="stat-card rounded-xl !p-4 border-purple-100 bg-purple-50/30">
          <p className="text-xs text-purple-700 font-medium uppercase">Attendance %</p>
          <p className="text-2xl font-bold text-purple-700 mt-1">{attendancePercentage}%</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex flex-1 flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search teacher or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />

          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="input-field max-w-xs bg-white text-sm"
          >
            <option value="">All Schools</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.block.name})
              </option>
            ))}
          </select>
        </div>

        {/* Status Pill Filters */}
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: '', label: 'All' },
            { key: 'PRESENT', label: 'Present' },
            { key: 'ABSENT', label: 'Absent' },
            { key: 'LATE', label: 'Late' },
            { key: 'HALF_DAY', label: 'Half Day' },
            { key: 'LEAVE', label: 'Leave' },
            { key: 'NOT_MARKED', label: 'Not Marked' },
          ].map((st) => (
            <button
              key={st.key}
              onClick={() => setSelectedStatus(st.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedStatus === st.key
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Attendance Table */}
      <div className="card-clean rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>School & Block</th>
                <th>Status</th>
                <th>Check-In</th>
                <th>Check-Out</th>
                <th>GPS Geofence</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    Loading attendance records...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    No teacher records found for this criteria.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.teacherId}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-teal-700/10 text-teal-800 font-bold flex items-center justify-center text-xs">
                          {r.teacherName.charAt(0)}
                        </div>
                        <div>
                          <Link href={`/admin/teachers/${r.teacherId}`} className="font-semibold text-slate-800 hover:text-teal-700 block">
                            {r.teacherName}
                          </Link>
                          <span className="text-xs text-slate-500 font-mono">{r.employeeId}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <p className="text-slate-800 font-medium text-sm">{r.schoolName}</p>
                      <p className="text-xs text-slate-400">Block {r.blockName}</p>
                    </td>

                    <td>
                      <span
                        className={`badge ${
                          r.status === 'PRESENT'
                            ? 'badge-green'
                            : r.status === 'ABSENT'
                            ? 'badge-red'
                            : r.status === 'LATE'
                            ? 'badge-yellow'
                            : r.status === 'LEAVE'
                            ? 'badge-blue'
                            : r.status === 'HALF_DAY'
                            ? 'badge-purple'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                      >
                        {r.status.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="text-slate-700 text-sm font-mono">{r.checkInTime || '—'}</td>
                    <td className="text-slate-700 text-sm font-mono">{r.checkOutTime || '—'}</td>

                    <td>
                      {r.isWithinRadius === true ? (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                          <span>✅ Inside ({r.distance ? `${Math.round(r.distance)}m` : 'Verified'})</span>
                        </div>
                      ) : r.isWithinRadius === false ? (
                        <div className="flex items-center gap-1.5 text-xs text-red-600 font-medium">
                          <span>⚠️ Outside ({r.distance ? `${Math.round(r.distance)}m` : 'Out of range'})</span>
                        </div>
                      ) : r.notes ? (
                        <span className="text-xs text-slate-500 italic truncate max-w-[150px] block">{r.notes}</span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>

                    <td>
                      <button
                        onClick={() => {
                          setActiveTeacher(r)
                          setModalStatus(r.status === 'NOT_MARKED' ? 'PRESENT' : r.status)
                          setModalNotes(r.notes || '')
                        }}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-all"
                      >
                        Mark / Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Status Override Modal */}
      {activeTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Update Attendance</h3>
                <p className="text-xs text-slate-500">{activeTeacher.teacherName} ({activeTeacher.employeeId})</p>
              </div>
              <button
                onClick={() => setActiveTeacher(null)}
                className="text-slate-400 hover:text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualMark} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  disabled
                  value={selectedDate}
                  className="input-field bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Status</label>
                <select
                  value={modalStatus}
                  onChange={(e: any) => setModalStatus(e.target.value)}
                  className="input-field bg-white"
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="LEAVE">Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Admin Notes / Reason</label>
                <textarea
                  rows={3}
                  placeholder="e.g. On-duty at district office, Medical leave approved, etc."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTeacher(null)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary !w-auto px-5 py-2 text-sm rounded-lg"
                >
                  {submitting ? 'Updating...' : 'Save Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
