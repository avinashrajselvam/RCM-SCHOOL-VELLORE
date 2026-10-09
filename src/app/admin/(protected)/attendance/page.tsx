'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface AttendanceRecord {
  teacherId: string
  teacherName: string
  employeeId: string
  ifhrmsId?: string | null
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
  
  // Drill-down hierarchy states
  const [selectedBlock, setSelectedBlock] = useState('') // Empty = Level 1 (All Blocks)
  const [selectedSchool, setSelectedSchool] = useState('') // Empty = Level 2 (Schools in selected block)
  
  // Filtering states
  const [selectedStatus, setSelectedStatus] = useState('')
  const [search, setSearch] = useState('')
  const [schoolSearch, setSchoolSearch] = useState('')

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

  // Active Block & School Objects
  const currentBlockStat = blockStats.find(
    (b) => b.blockId === selectedBlock || b.blockName.toLowerCase() === selectedBlock.toLowerCase()
  )
  const currentBlockName = currentBlockStat?.blockName || blocks.find((b) => b.id === selectedBlock)?.name || selectedBlock

  const currentSchoolStat = schoolStats.find((s) => s.schoolId === selectedSchool)
  const currentSchoolName = currentSchoolStat?.schoolName || schools.find((s) => s.id === selectedSchool)?.name || 'Institution Attendance'

  // Filtered Schools in the selected block
  const blockSchools = schoolStats.filter((s) => {
    const inBlock = !selectedBlock || s.blockId === selectedBlock || s.blockName.toLowerCase() === selectedBlock.toLowerCase() || ('block-' + s.blockName.toLowerCase()) === selectedBlock.toLowerCase()
    if (!inBlock) return false
    if (!schoolSearch) return true
    const q = schoolSearch.toLowerCase()
    return s.schoolName.toLowerCase().includes(q) || (s.udiseCode && s.udiseCode.includes(q))
  })

  // Filtered Staff in the selected school
  const schoolStaffRecords = records.filter((r) => {
    if (selectedSchool && r.schoolId !== selectedSchool) return false
    if (selectedStatus && r.status !== selectedStatus) return false
    if (search) {
      const q = search.toLowerCase()
      return (
        r.teacherName.toLowerCase().includes(q) ||
        r.employeeId.toLowerCase().includes(q) ||
        (r.ifhrmsId && r.ifhrmsId.toLowerCase().includes(q)) ||
        r.designation.toLowerCase().includes(q)
      )
    }
    return true
  })

  // Overall attendance rate
  const overallPercentage = stats.totalStaff > 0
    ? Math.round(((stats.present + stats.late + stats.halfDay * 0.5) / stats.totalStaff) * 100)
    : 0

  return (
    <div className="space-y-6">
      {/* Top Header & Date Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Attendance Monitoring & Analytics</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            {selectedSchool
              ? `Staff attendance breakdown for ${currentSchoolName}`
              : selectedBlock
              ? `Schools directory and attendance in Block ${currentBlockName}`
              : 'District block-level attendance overview — click a block to view its schools'}
          </p>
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

      {/* Breadcrumb Navigation Hierarchy Bar */}
      <div className="card-clean rounded-2xl p-3.5 px-4 flex flex-wrap items-center justify-between gap-3 border border-slate-200 shadow-2xs bg-white">
        <nav className="flex items-center gap-2 text-xs font-semibold flex-wrap">
          <button
            onClick={() => {
              setSelectedBlock('')
              setSelectedSchool('')
              setSearch('')
              setSelectedStatus('')
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
              !selectedBlock
                ? 'bg-blue-50 text-blue-900 font-bold border border-blue-200'
                : 'text-slate-600 hover:text-blue-700 hover:bg-slate-100'
            }`}
          >
            <span>🗺️</span>
            <span>All Blocks</span>
          </button>

          {selectedBlock && (
            <>
              <span className="text-slate-300">›</span>
              <button
                onClick={() => {
                  setSelectedSchool('')
                  setSearch('')
                  setSelectedStatus('')
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
                  !selectedSchool
                    ? 'bg-blue-50 text-blue-900 font-bold border border-blue-200'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-slate-100'
                }`}
              >
                <span>📦</span>
                <span>Block {currentBlockName}</span>
              </button>
            </>
          )}

          {selectedSchool && (
            <>
              <span className="text-slate-300">›</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0f2744] text-white font-bold shadow-2xs">
                <span>🏫</span>
                <span className="truncate max-w-xs">{currentSchoolName}</span>
              </span>
            </>
          )}
        </nav>

        {/* Back Buttons */}
        <div className="flex items-center gap-2">
          {selectedSchool ? (
            <button
              onClick={() => {
                setSelectedSchool('')
                setSearch('')
                setSelectedStatus('')
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs"
            >
              <span>←</span>
              <span>Back to Block {currentBlockName} Schools</span>
            </button>
          ) : selectedBlock ? (
            <button
              onClick={() => {
                setSelectedBlock('')
                setSelectedSchool('')
                setSearch('')
                setSelectedStatus('')
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors shadow-2xs"
            >
              <span>←</span>
              <span>Back to All Blocks</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          LEVEL 1: DISTRICT BLOCKS SUMMARY VIEW (When no block selected)
         ───────────────────────────────────────────────────────────── */}
      {!selectedBlock && (
        <div className="space-y-6">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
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

            <div className="card-clean rounded-2xl p-4 border-blue-200 bg-blue-50/50 shadow-2xs">
              <p className="text-[10px] text-blue-900 font-bold uppercase tracking-wider">Overall Rate %</p>
              <p className="text-2xl font-extrabold text-blue-700 mt-1">{overallPercentage}%</p>
            </div>
          </div>

          {/* Blocks Table */}
          <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">District Administrative Blocks</h2>
                <p className="text-xs text-slate-500">
                  Select a block to inspect its institutions and live staff attendance
                </p>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-100 text-blue-900 self-start sm:self-auto">
                {blockStats.length} Total Blocks
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Block</th>
                    <th>Institutions</th>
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
                      <tr
                        key={bs.blockId}
                        onClick={() => {
                          setSelectedBlock(bs.blockId)
                          setSelectedSchool('')
                        }}
                        className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[#0f2744] text-white font-bold text-sm flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                              {bs.blockName}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 group-hover:text-blue-900 transition-colors block text-sm">
                                Block {bs.blockName}
                              </span>
                              <span className="text-[11px] text-slate-400">{bs.description || 'Vellore District'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="font-semibold text-slate-700">{bs.schoolCount} schools</td>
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
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedBlock(bs.blockId)
                              setSelectedSchool('')
                            }}
                            className="px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white transition-all shadow-2xs group-hover:bg-[#0f2744] group-hover:text-white"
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
          LEVEL 2: SCHOOLS IN SELECTED BLOCK (When block chosen, no school chosen)
         ───────────────────────────────────────────────────────────── */}
      {selectedBlock && !selectedSchool && (
        <div className="space-y-6">
          {/* Block Overview Card */}
          <div className="card-clean rounded-2xl p-5 border border-blue-200 bg-gradient-to-r from-blue-50/70 via-white to-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0f2744] text-white font-black text-xl flex items-center justify-center shadow-xs">
                {currentBlockName}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900">Block {currentBlockName} Schools Directory</h2>
                  <span className="badge badge-purple">Block {currentBlockName}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing {blockSchools.length} {blockSchools.length === 1 ? 'school' : 'schools'} • Click any school to view detailed faculty attendance
                </p>
              </div>
            </div>

            {currentBlockStat && (
              <div className="flex items-center gap-4 text-xs font-semibold">
                <div className="text-center px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-400 uppercase block">Total Staff</span>
                  <span className="font-bold text-slate-800 text-sm">{currentBlockStat.totalStaff}</span>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-2xs">
                  <span className="text-[10px] text-emerald-700 uppercase block">Present</span>
                  <span className="font-bold text-sm">{currentBlockStat.present}</span>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-800 shadow-2xs">
                  <span className="text-[10px] text-red-700 uppercase block">Absent</span>
                  <span className="font-bold text-sm">{currentBlockStat.absent}</span>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 shadow-2xs">
                  <span className="text-[10px] text-blue-700 uppercase block">Rate</span>
                  <span className="font-bold text-sm">{currentBlockStat.attendanceRate}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Search bar for schools in this block */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <input
              type="text"
              placeholder={`Search schools in Block ${currentBlockName}...`}
              value={schoolSearch}
              onChange={(e) => setSchoolSearch(e.target.value)}
              className="input-field max-w-sm text-xs sm:text-sm bg-white shadow-2xs"
            />
            <p className="text-xs text-slate-500">
              Found {blockSchools.length} {blockSchools.length === 1 ? 'institution' : 'institutions'}
            </p>
          </div>

          {/* Schools Table */}
          <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>School Name</th>
                    <th>UDISE Code</th>
                    <th>Faculty Count</th>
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
                      <td colSpan={9} className="text-center py-12 text-slate-400">Loading schools attendance...</td>
                    </tr>
                  ) : blockSchools.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        No schools found in Block {currentBlockName}.
                      </td>
                    </tr>
                  ) : (
                    blockSchools.map((sc) => (
                      <tr
                        key={sc.schoolId}
                        onClick={() => setSelectedSchool(sc.schoolId)}
                        className="hover:bg-blue-50/40 transition-colors cursor-pointer group"
                      >
                        <td>
                          <div className="flex items-center gap-2.5">
                            <span className="text-lg">🏫</span>
                            <div>
                              <span className="font-bold text-slate-900 group-hover:text-blue-900 transition-colors block text-sm">
                                {sc.schoolName}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">Block {sc.blockName}</span>
                            </div>
                          </div>
                        </td>
                        <td className="text-slate-500 font-mono text-xs font-semibold">{sc.udiseCode || '—'}</td>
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
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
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
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedSchool(sc.schoolId)
                            }}
                            className="px-3 py-1.5 text-xs font-bold rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white transition-all shadow-2xs group-hover:bg-[#0f2744] group-hover:text-white"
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
          LEVEL 3: SCHOOL STAFF ATTENDANCE DETAILS VIEW (When school is chosen)
         ───────────────────────────────────────────────────────────── */}
      {selectedSchool && (
        <div className="space-y-6">
          {/* School Details Banner */}
          <div className="card-clean rounded-2xl p-5 border border-blue-200 bg-gradient-to-r from-blue-50/60 via-white to-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#0f2744] text-white font-bold text-2xl flex items-center justify-center shadow-xs">
                🏫
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-slate-900">{currentSchoolName}</h2>
                  <span className="badge badge-purple">Block {currentBlockName}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  UDISE: <span className="font-mono font-semibold text-slate-700">{currentSchoolStat?.udiseCode || '—'}</span> • Date: {new Date(selectedDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>

            {currentSchoolStat && (
              <div className="flex items-center gap-3 text-xs font-semibold flex-wrap">
                <div className="text-center px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
                  <span className="text-[10px] text-slate-400 uppercase block">Staff Strength</span>
                  <span className="font-bold text-slate-800 text-sm">{currentSchoolStat.totalStaff}</span>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-2xs">
                  <span className="text-[10px] text-emerald-700 uppercase block">Present</span>
                  <span className="font-bold text-sm">{currentSchoolStat.present}</span>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-800 shadow-2xs">
                  <span className="text-[10px] text-red-700 uppercase block">Absent</span>
                  <span className="font-bold text-sm">{currentSchoolStat.absent}</span>
                </div>
                <div className="text-center px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 shadow-2xs">
                  <span className="text-[10px] text-blue-700 uppercase block">GPS Verified</span>
                  <span className="font-bold text-sm">{currentSchoolStat.gpsVerified}</span>
                </div>
              </div>
            )}
          </div>

          {/* Search & Filter Bar */}
          <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between border border-slate-200 shadow-2xs bg-white">
            <div className="flex-1 max-w-sm">
              <input
                type="text"
                placeholder="Search faculty name, emp ID, designation..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-field text-xs sm:text-sm bg-white"
              />
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap gap-1">
              {[
                { key: '', label: 'All Staff' },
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedStatus === st.key
                      ? 'bg-[#0f2744] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Staff Attendance Table */}
          <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Teacher Faculty</th>
                    <th>Attendance Status</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>GPS Geofencing</th>
                    <th>Admin Notes</th>
                    <th className="text-right pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        Loading faculty attendance records...
                      </td>
                    </tr>
                  ) : schoolStaffRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        No faculty attendance logs found for this criteria.
                      </td>
                    </tr>
                  ) : (
                    schoolStaffRecords.map((r) => (
                      <tr key={r.teacherId} className="hover:bg-slate-50/70 transition-colors">
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-900 font-bold flex items-center justify-center text-xs overflow-hidden shadow-2xs border border-blue-200">
                              {r.photoUrl ? (
                                <img src={r.photoUrl} alt={r.teacherName} className="w-full h-full object-cover" />
                              ) : (
                                r.teacherName.charAt(0)
                              )}
                            </div>
                            <div>
                              <Link
                                href={`/admin/teachers/${r.teacherId}`}
                                className="font-bold text-slate-900 hover:text-blue-700 block text-xs sm:text-sm"
                              >
                                {r.teacherName}
                              </Link>
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono">
                                <span>{r.employeeId}</span>
                                {r.ifhrmsId && (
                                  <>
                                    <span>•</span>
                                    <span className="text-blue-700 font-semibold">{r.ifhrmsId}</span>
                                  </>
                                )}
                                <span>•</span>
                                <span className="text-slate-600 font-sans">{r.designation}</span>
                              </div>
                            </div>
                          </div>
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

                        <td className="text-slate-700 text-xs font-mono font-medium">{r.checkInTime || '—'}</td>
                        <td className="text-slate-700 text-xs font-mono font-medium">{r.checkOutTime || '—'}</td>

                        <td>
                          {r.isWithinRadius === true ? (
                            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                              <span>✅ Inside</span>
                              <span className="font-mono text-[11px] font-normal">({r.distance ? `${Math.round(r.distance)}m` : 'Verified'})</span>
                            </div>
                          ) : r.isWithinRadius === false ? (
                            <div className="inline-flex items-center gap-1.5 text-xs text-red-600 font-bold bg-red-50 border border-red-200 px-2 py-0.5 rounded-lg">
                              <span>⚠️ Outside</span>
                              <span className="font-mono text-[11px] font-normal">({r.distance ? `${Math.round(r.distance)}m` : 'Out of range'})</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Not Geofenced</span>
                          )}
                        </td>

                        <td>
                          {r.notes ? (
                            <span className="text-xs text-slate-600 italic truncate max-w-[150px] block" title={r.notes}>
                              {r.notes}
                            </span>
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
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-all shadow-2xs"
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
