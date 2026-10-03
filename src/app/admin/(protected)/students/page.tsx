'use client'

import { useEffect, useState } from 'react'

interface StudentItem {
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
  school: {
    id: string
    name: string
    block: { id: string; name: string }
  }
}

interface SchoolOption {
  id: string
  name: string
  blockId: string
  block: { name: string }
}

interface BlockOption {
  id: string
  name: string
}

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentItem[]>([])
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [blocks, setBlocks] = useState<BlockOption[]>([])
  const [stats, setStats] = useState<{
    totalStrength: number
    maleCount: number
    femaleCount: number
    classCounts: any[]
  }>({
    totalStrength: 0,
    maleCount: 0,
    femaleCount: 0,
    classCounts: [],
  })

  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedBlock, setSelectedBlock] = useState('')
  const [selectedSchool, setSelectedSchool] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Biodata and Add Student Modal
  const [viewBiodata, setViewBiodata] = useState<StudentItem | null>(null)
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [studentForm, setStudentForm] = useState({
    schoolId: '',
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

  const fetchStudents = (p = 1) => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('page', p.toString())
    if (search) params.set('search', search)
    if (selectedBlock) params.set('blockId', selectedBlock)
    if (selectedSchool) params.set('schoolId', selectedSchool)
    if (selectedClass) params.set('class', selectedClass)

    fetch(`/api/admin/students?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.students) setStudents(d.students)
        if (d.totalPages) setTotalPages(d.totalPages)
        if (d.schools) setSchools(d.schools)
        if (d.blocks) setBlocks(d.blocks)
        if (d.stats) setStats(d.stats)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchStudents(1)
  }, [selectedBlock, selectedSchool, selectedClass])

  useEffect(() => {
    const t = setTimeout(() => {
      fetchStudents(1)
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!studentForm.schoolId) {
      setStudentError('Please select a school.')
      return
    }
    setSavingStudent(true)
    setStudentError('')

    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentForm),
      })
      const data = await res.json()
      if (res.ok && data.student) {
        setShowAddStudent(false)
        setStudentForm({
          schoolId: '',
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
        fetchStudents(page)
      } else {
        setStudentError(data.error || 'Failed to create student record')
      }
    } catch {
      setStudentError('An unexpected error occurred')
    } finally {
      setSavingStudent(false)
    }
  }

  const filteredSchools = selectedBlock
    ? schools.filter((s) => s.blockId === selectedBlock)
    : schools

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Students Directory & Biodata</h1>
          <p className="text-slate-500 text-sm mt-1">District-wide student records across all institutions</p>
        </div>

        <button
          onClick={() => setShowAddStudent(true)}
          className="btn-primary !w-auto px-4 py-2 text-sm rounded-lg whitespace-nowrap"
        >
          + Enroll New Student
        </button>
      </div>

      {/* District Overall Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-clean rounded-xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Total Students</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{stats.totalStrength}</p>
        </div>

        <div className="card-clean rounded-xl p-4 border-blue-100 bg-blue-50/30">
          <p className="text-xs text-blue-700 uppercase font-semibold">Boys Strength</p>
          <p className="text-2xl font-bold text-blue-800 mt-1">{stats.maleCount}</p>
        </div>

        <div className="card-clean rounded-xl p-4 border-pink-100 bg-pink-50/30">
          <p className="text-xs text-pink-700 uppercase font-semibold">Girls Strength</p>
          <p className="text-2xl font-bold text-pink-800 mt-1">{stats.femaleCount}</p>
        </div>

        <div className="card-clean rounded-xl p-4 border-purple-100 bg-purple-50/30">
          <p className="text-xs text-purple-700 uppercase font-semibold">Active Classes</p>
          <p className="text-2xl font-bold text-purple-800 mt-1">{stats.classCounts.length}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-1 flex-wrap gap-2.5">
          <input
            type="text"
            placeholder="Search student, admission, EMIS..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />

          <select
            value={selectedBlock}
            onChange={(e) => {
              setSelectedBlock(e.target.value)
              setSelectedSchool('')
            }}
            className="input-field max-w-[150px] bg-white text-sm"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>Block {b.name}</option>
            ))}
          </select>

          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="input-field max-w-xs bg-white text-sm"
          >
            <option value="">All Schools</option>
            {filteredSchools.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="input-field max-w-[130px] bg-white text-sm"
          >
            <option value="">All Classes</option>
            {stats.classCounts.map((c) => (
              <option key={c.class} value={c.class}>Class {c.class}</option>
            ))}
          </select>
        </div>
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
                <th>School</th>
                <th>Gender</th>
                <th>Father / Parent</th>
                <th>Contact Phone</th>
                <th>Biodata</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">Loading student records...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">No students found matching this criteria.</td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id}>
                    <td className="font-mono text-xs text-slate-600 font-semibold">{s.admissionNo}</td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          s.gender === 'FEMALE' ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {s.name.charAt(0)}
                        </div>
                        <span className="font-bold text-slate-800">{s.name}</span>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple">Class {s.class} {s.section || ''}</span>
                    </td>
                    <td>
                      <p className="text-slate-800 font-medium text-xs">{s.school.name}</p>
                      <p className="text-[10px] text-slate-400">Block {s.school.block.name}</p>
                    </td>
                    <td>
                      <span className={`badge ${s.gender === 'FEMALE' ? 'bg-pink-50 text-pink-700 border-pink-200' : 'badge-blue'}`}>
                        {s.gender}
                      </span>
                    </td>
                    <td className="text-slate-700 text-sm font-medium">{s.fatherName || s.motherName || '—'}</td>
                    <td className="font-mono text-xs text-slate-600">{s.parentPhone || '—'}</td>
                    <td>
                      <button
                        onClick={() => setViewBiodata(s)}
                        className="px-3 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-all"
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

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
            <button
              onClick={() => {
                if (page > 1) {
                  setPage(page - 1)
                  fetchStudents(page - 1)
                }
              }}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => {
                if (page < totalPages) {
                  setPage(page + 1)
                  fetchStudents(page + 1)
                }
              }}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Modal: Student Biodata Sheet */}
      {viewBiodata && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-sm ${
                  viewBiodata.gender === 'FEMALE' ? 'bg-pink-600' : 'bg-teal-700'
                }`}>
                  {viewBiodata.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-slate-800">{viewBiodata.name}</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Admission No: <span className="font-mono font-bold text-slate-700">{viewBiodata.admissionNo}</span> • School: {viewBiodata.school.name}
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

            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-100 space-y-3">
                <h4 className="text-xs font-bold text-teal-900 uppercase tracking-wider">🎓 Academic Information</h4>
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
                    <span className="text-xs text-slate-400 block">School Block</span>
                    <span className="font-bold text-slate-800">Block {viewBiodata.school.block.name}</span>
                  </div>
                </div>
              </div>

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
                    <span className="text-xs text-slate-400 block">Community / Religion</span>
                    <span className="font-bold text-slate-800">{viewBiodata.community || '—'} / {viewBiodata.religion || '—'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">EMIS Number</span>
                    <span className="font-mono font-bold text-slate-800">{viewBiodata.emis || '—'}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block">Aadhaar Number</span>
                    <span className="font-mono font-bold text-slate-800">{viewBiodata.aadharNumber || '—'}</span>
                  </div>
                </div>
              </div>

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
                    <span className="text-xs text-slate-400 block">Parent Phone</span>
                    <span className="font-mono font-bold text-teal-700">{viewBiodata.parentPhone || '—'}</span>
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
                <p className="text-xs text-slate-500">Register student biodata record</p>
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
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Select School *</label>
                  <select
                    required
                    value={studentForm.schoolId}
                    onChange={(e) => setStudentForm({ ...studentForm, schoolId: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="">Select Institution</option>
                    {schools.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name} ({sc.block.name})
                      </option>
                    ))}
                  </select>
                </div>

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
    </div>
  )
}
