'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface AttendanceRecord {
  teacherId: string
  teacherName: string
  employeeId: string
  designation: string
  phone: string
  photoUrl?: string | null
  schoolId: string
  schoolName: string
  blockId?: string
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

interface BlockStat {
  blockId: string
  blockName: string
  description?: string | null
  schoolCount: number
  totalStaff: number
  present: number
  absent: number
  late: number
  halfDay: number
  leave: number
  notMarked: number
  attendanceRate: number
}

interface SchoolStat {
  schoolId: string
  schoolName: string
  udiseCode?: string | null
  blockId: string
  blockName: string
  totalStaff: number
  present: number
  absent: number
  late: number
  halfDay: number
  leave: number
  notMarked: number
  gpsVerified: number
  attendanceRate: number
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

export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [viewMode, setViewMode] = useState<'blockwise' | 'schoolwise' | 'stafflogs'>('blockwise')
  
  const [selectedBlock, setSelectedBlock] = useState('')
  const [selectedSchool, setSelectedSchool] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [search, setSearch] = useState('')

  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [blockStats, setBlockStats] = useState<BlockStat[]>([])
  const [schoolStats, setSchoolStats] = useState<SchoolStat[]>([])
  const [blocks, setBlocks] = useState<Array<{ id: string; name: string }>>([])
  const [schools, setSchools] = useState<Array<{ id: string; name: string; block?: { name: string } }>>([])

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
    if (selectedBlock) params.set('blockId', selectedBlock)
    if (selectedSchool) params.set('schoolId', selectedSchool)
    if (selectedStatus) params.set('status', selectedStatus)
    if (search) params.set('search', search)

    fetch(`/api/admin/attendance?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.records) setRecords(d.records)
        if (d.stats) setStats(d.stats)
        if (d.blockStats) setBlockStats(d.blockStats)
        if (d.schoolStats) setSchoolStats(d.schoolStats)
        if (d.blocks) setBlocks(d.blocks)
        if (d.schools) setSchools(d.schools)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchAttendance()
  }, [selectedDate, selectedBlock, selectedSchool, selectedStatus])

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

  const overallPercentage = stats.totalStaff > 0
    ? Math.round(((stats.present + stats.late + stats.halfDay * 0.5) / stats.totalStaff) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Top Header & Date Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Attendance Monitoring & Analytics</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Real-time GPS tracking, Block-wise, School-wise and staff level breakdown</p>
        </div>

        <div className="flex items-center gap-2.5">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input-field max-w-[170px] bg-white text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs"
          />
          <button
            onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
            className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 transition-colors shadow-2xs"
          >
            Today
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="card-clean rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Teaching Staff</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.totalStaff}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-emerald-200 bg-emerald-50/40 shadow-2xs">
          <p className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider">Present Today</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.present}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-red-200 bg-red-50/40 shadow-2xs">
          <p className="text-[10px] text-red-800 font-bold uppercase tracking-wider">Absent Today</p>
          <p className="text-2xl font-extrabold text-red-700 mt-1">{stats.absent}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-amber-200 bg-amber-50/40 shadow-2xs">
          <p className="text-[10px] text-amber-800 font-bold uppercase tracking-wider">Late / Half Day</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{stats.late + stats.halfDay}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-blue-200 bg-blue-50/40 shadow-2xs">
          <p className="text-[10px] text-blue-800 font-bold uppercase tracking-wider">On Leave</p>
          <p className="text-2xl font-extrabold text-blue-700 mt-1">{stats.leave}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-teal-200 bg-teal-50/50 shadow-2xs">
          <p className="text-[10px] text-teal-800 font-bold uppercase tracking-wider">Overall Rate %</p>
          <p className="text-2xl font-extrabold text-teal-700 mt-1">{overallPercentage}%</p>
        </div>
      </div>

      {/* Navigation View Switcher Tabs (Block-wise, School-wise, Staff Logs) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setViewMode('blockwise')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            viewMode === 'blockwise'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>🗺️</span>
          <span>Block-Wise Attendance ({blockStats.length} Blocks)</span>
        </button>

        <button
          onClick={() => setViewMode('schoolwise')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            viewMode === 'schoolwise'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>🏫</span>
          <span>School-Wise Attendance ({schoolStats.length} Schools)</span>
        </button>

        <button
          onClick={() => setViewMode('stafflogs')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
            viewMode === 'stafflogs'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>📋</span>
          <span>Live Staff Logs ({records.length})</span>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          1. BLOCK-WISE ATTENDANCE VIEW
         ───────────────────────────────────────────────────────────── */}
      {viewMode === 'blockwise' && (
        <div className="space-y-4">
          <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">District Block Attendance Summary</h2>
                <p className="text-xs text-slate-500">Date: {new Date(selectedDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Block</th>
                    <th>Schools</th>
                    <th>Staff Strength</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late / Leave</th>
                    <th>Not Marked</th>
                    <th>Attendance %</th>
                    <th className="text-right pr-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">Loading block-wise attendance...</td>
                    </tr>
                  ) : blockStats.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">No block data available.</td>
                    </tr>
                  ) : (
                    blockStats.map((bs) => (
                      <tr key={bs.blockId} className="hover:bg-slate-50/70 transition-colors">
                        <td>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white font-bold text-xs flex items-center justify-center">
                              {bs.blockName}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 block text-sm">Block {bs.blockName}</span>
                              <span className="text-[11px] text-slate-400">{bs.description || 'Vellore District'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="font-medium text-slate-700">{bs.schoolCount} schools</td>
                        <td className="font-bold text-slate-900">{bs.totalStaff}</td>
                        <td>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {bs.present}
                          </span>
                        </td>
                        <td>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                            {bs.absent}
                          </span>
                        </td>
                        <td className="text-slate-600 text-xs">{bs.late + bs.leave}</td>
                        <td className="text-slate-400 text-xs">{bs.notMarked}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-slate-200 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  bs.attendanceRate >= 85 ? 'bg-emerald-500' : bs.attendanceRate >= 70 ? 'bg-amber-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(100, bs.attendanceRate)}%` }}
                              />
                            </div>
                            <span className="font-bold text-xs text-slate-800">{bs.attendanceRate}%</span>
                          </div>
                        </td>
                        <td className="text-right pr-4">
                          <button
                            onClick={() => {
                              setSelectedBlock(bs.blockId)
                              setViewMode('schoolwise')
                            }}
                            className="px-3 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-colors"
                          >
                            View Schools →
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

      {/* ─────────────────────────────────────────────────────────────
          2. SCHOOL-WISE ATTENDANCE VIEW
         ───────────────────────────────────────────────────────────── */}
      {viewMode === 'schoolwise' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <select
                value={selectedBlock}
                onChange={(e) => setSelectedBlock(e.target.value)}
                className="input-field max-w-[170px] text-xs font-semibold bg-white"
              >
                <option value="">All Blocks</option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>Block {b.name}</option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500">Showing {schoolStats.length} institutions</p>
          </div>

          <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>School</th>
                    <th>Block</th>
                    <th>UDISE Code</th>
                    <th>Total Staff</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late / Leave</th>
                    <th>GPS Geofenced</th>
                    <th>Attendance %</th>
                    <th className="text-right pr-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-400">Loading school-wise attendance...</td>
                    </tr>
                  ) : schoolStats.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-400">No schools matching criteria.</td>
                    </tr>
                  ) : (
                    schoolStats
                      .filter((s) => !selectedBlock || s.blockId === selectedBlock || s.blockName === selectedBlock)
                      .map((sc) => (
                        <tr key={sc.schoolId} className="hover:bg-slate-50/70 transition-colors">
                          <td>
                            <span className="font-bold text-slate-900 block text-sm">{sc.schoolName}</span>
                          </td>
                          <td>
                            <span className="badge badge-purple">Block {sc.blockName}</span>
                          </td>
                          <td className="text-slate-500 font-mono text-xs">{sc.udiseCode || '—'}</td>
                          <td className="font-bold text-slate-800">{sc.totalStaff}</td>
                          <td>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {sc.present}
                            </span>
                          </td>
                          <td>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                              {sc.absent}
                            </span>
                          </td>
                          <td className="text-slate-600 text-xs">{sc.late + sc.leave}</td>
                          <td>
                            <span className="text-xs font-semibold text-emerald-700">
                              ✅ {sc.gpsVerified} Verified
                            </span>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="w-16 bg-slate-200 rounded-full h-2 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    sc.attendanceRate >= 85 ? 'bg-emerald-500' : sc.attendanceRate >= 70 ? 'bg-amber-500' : 'bg-red-500'
                                  }`}
                                  style={{ width: `${Math.min(100, sc.attendanceRate)}%` }}
                                />
                              </div>
                              <span className="font-bold text-xs text-slate-800">{sc.attendanceRate}%</span>
                            </div>
                          </td>
                          <td className="text-right pr-4">
                            <button
                              onClick={() => {
                                setSelectedSchool(sc.schoolId)
                                setViewMode('stafflogs')
                              }}
                              className="px-3 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-colors"
                            >
                              View Staff Logs →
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

      {/* ─────────────────────────────────────────────────────────────
          3. LIVE STAFF LOGS VIEW
         ───────────────────────────────────────────────────────────── */}
      {viewMode === 'stafflogs' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between border border-slate-200 shadow-2xs">
            <div className="flex flex-1 flex-wrap gap-2.5">
              <input
                type="text"
                placeholder="Search teacher, emp ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field max-w-xs text-xs sm:text-sm bg-white"
              />

              <select
                value={selectedBlock}
                onChange={(e) => {
                  setSelectedBlock(e.target.value)
                  setSelectedSchool('')
                }}
                className="input-field max-w-[150px] text-xs font-semibold bg-white"
              >
                <option value="">All Blocks</option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>Block {b.name}</option>
                ))}
              </select>

              <select
                value={selectedSchool}
                onChange={(e) => setSelectedSchool(e.target.value)}
                className="input-field max-w-xs text-xs font-semibold bg-white"
              >
                <option value="">All Schools</option>
                {schools
                  .filter((s: any) => !selectedBlock || s.blockId === selectedBlock || (s.block && s.block.name === selectedBlock))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.block ? `(${s.block.name})` : ''}
                    </option>
                  ))}
              </select>
            </div>

            {/* Status Pills */}
            <div className="flex flex-wrap gap-1">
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
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    selectedStatus === st.key
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Attendance Table */}
          <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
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
                    <th className="text-right pr-4">Actions</th>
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
                      <tr key={r.teacherId} className="hover:bg-slate-50/70 transition-colors">
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-xs overflow-hidden">
                              {r.photoUrl ? (
                                <img src={r.photoUrl} alt={r.teacherName} className="w-full h-full object-cover" />
                              ) : (
                                r.teacherName.charAt(0)
                              )}
                            </div>
                            <div>
                              <Link href={`/admin/teachers/${r.teacherId}`} className="font-bold text-slate-900 hover:text-teal-700 block text-xs sm:text-sm">
                                {r.teacherName}
                              </Link>
                              <span className="text-[11px] text-slate-500 font-mono">{r.employeeId} • {r.designation}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <p className="text-slate-900 font-medium text-xs">{r.schoolName}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">Block {r.blockName}</p>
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

                        <td className="text-slate-700 text-xs font-mono">{r.checkInTime || '—'}</td>
                        <td className="text-slate-700 text-xs font-mono">{r.checkOutTime || '—'}</td>

                        <td>
                          {r.isWithinRadius === true ? (
                            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                              <span>✅ Inside ({r.distance ? `${Math.round(r.distance)}m` : 'Verified'})</span>
                            </div>
                          ) : r.isWithinRadius === false ? (
                            <div className="flex items-center gap-1.5 text-xs text-red-600 font-semibold">
                              <span>⚠️ Outside ({r.distance ? `${Math.round(r.distance)}m` : 'Out of range'})</span>
                            </div>
                          ) : r.notes ? (
                            <span className="text-xs text-slate-500 italic truncate max-w-[150px] block">{r.notes}</span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="text-right pr-4">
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
        </div>
      )}

      {/* Manual Status Override Modal */}
      {activeTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Update Attendance Record</h3>
                <p className="text-xs text-slate-500">{activeTeacher.teacherName} ({activeTeacher.employeeId})</p>
              </div>
              <button
                onClick={() => setActiveTeacher(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualMark} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  disabled
                  value={selectedDate}
                  className="input-field bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Attendance Status</label>
                <select
                  value={modalStatus}
                  onChange={(e: any) => setModalStatus(e.target.value)}
                  className="input-field bg-white"
                >
                  <option value="PRESENT">Present (On-Duty / School)</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late Check-in</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="LEAVE">Official Leave / Medical</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Admin Notes / Remarks</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Approved leave by DEO office, On official exam duty, etc."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTeacher(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary !w-auto px-5 py-2 text-xs font-semibold rounded-xl"
                >
                  {submitting ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
