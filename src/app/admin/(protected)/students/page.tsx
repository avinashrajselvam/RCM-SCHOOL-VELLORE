'use client'

import { useEffect, useState } from 'react'

interface StudentItem {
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
  school: {
    id: string
    name: string
    block: { id?: string; name: string }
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

  // Biodata Modal & Structured Print
  const [viewBiodata, setViewBiodata] = useState<StudentItem | null>(null)

  // Enroll Student Modal State
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [studentForm, setStudentForm] = useState({
    schoolId: '',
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
    parentPhone: '',
    parentOccupation: '',
    address: '',
    pincode: '',
    photoUrl: '',
  })
  const [savingStudent, setSavingStudent] = useState(false)
  const [studentError, setStudentError] = useState('')

  // Edit Student Modal State
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null)
  const [editForm, setEditForm] = useState({ ...studentForm })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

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
    const fullName = `${studentForm.firstName} ${studentForm.lastName}`.trim() || studentForm.name
    if (!fullName) {
      setStudentError('Please provide student name.')
      return
    }

    setSavingStudent(true)
    setStudentError('')

    try {
      const payload = {
        ...studentForm,
        name: fullName,
      }

      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (res.ok && data.student) {
        setShowAddStudent(false)
        setStudentForm({
          schoolId: '',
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
          parentPhone: '',
          parentOccupation: '',
          address: '',
          pincode: '',
          photoUrl: '',
        })
        fetchStudents(page)
      } else {
        setStudentError(data.error || 'Failed to enroll student')
      }
    } catch {
      setStudentError('An unexpected error occurred')
    } finally {
      setSavingStudent(false)
    }
  }

  const openEditModal = (s: StudentItem) => {
    setEditingStudent(s)
    const nameParts = s.name.split(' ')
    const firstName = nameParts[0] || ''
    const lastName = nameParts.slice(1).join(' ') || ''

    setEditForm({
      schoolId: s.school.id,
      firstName,
      lastName,
      name: s.name,
      admissionNo: s.admissionNo,
      class: s.class,
      section: s.section || 'A',
      rollNo: s.rollNo || '',
      gender: s.gender,
      dateOfBirth: s.dateOfBirth ? s.dateOfBirth.split('T')[0] : '',
      admissionDate: s.admissionDate ? s.admissionDate.split('T')[0] : '',
      motherTongue: s.motherTongue || 'Tamil',
      religion: s.religion || 'Christian',
      community: s.community || 'BC',
      caste: s.caste || '',
      aadharNumber: s.aadharNumber || '',
      emis: s.emis || '',
      academicYear: s.academicYear || '2024-2025',
      fatherName: s.fatherName || '',
      motherName: s.motherName || '',
      parentPhone: s.parentPhone || '',
      parentOccupation: s.parentOccupation || '',
      address: s.address || '',
      pincode: s.pincode || '',
      photoUrl: s.photoUrl || '',
    })
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return
    setSavingEdit(true)
    setEditError('')

    const fullName = `${editForm.firstName} ${editForm.lastName}`.trim() || editForm.name

    try {
      const res = await fetch(`/api/admin/students/${editingStudent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editForm,
          name: fullName,
        }),
      })

      if (res.ok) {
        setEditingStudent(null)
        fetchStudents(page)
      } else {
        const data = await res.json()
        setEditError(data.error || 'Failed to update student')
      }
    } catch {
      setEditError('An unexpected error occurred')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteStudent = async (student: StudentItem) => {
    if (!confirm(`Are you sure you want to delete student "${student.name}" (${student.admissionNo})?`)) return
    try {
      const res = await fetch(`/api/admin/students/${student.id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchStudents(page)
      } else {
        alert('Failed to delete student')
      }
    } catch {
      alert('Error deleting student')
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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Students Directory & Biodata</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">District-wide student records, enrollment particulars and printable bio-data</p>
        </div>

        <button
          onClick={() => setShowAddStudent(true)}
          className="btn-primary !w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shadow-sm"
        >
          + Enroll New Student
        </button>
      </div>

      {/* District Overall Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-clean rounded-2xl p-4 shadow-2xs border border-slate-200">
          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Total Strength</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.totalStrength}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-blue-200 bg-blue-50/40 shadow-2xs">
          <p className="text-[10px] text-blue-800 uppercase font-bold tracking-wider">Boys Strength</p>
          <p className="text-2xl font-extrabold text-blue-800 mt-1">{stats.maleCount}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-pink-200 bg-pink-50/40 shadow-2xs">
          <p className="text-[10px] text-pink-800 uppercase font-bold tracking-wider">Girls Strength</p>
          <p className="text-2xl font-extrabold text-pink-800 mt-1">{stats.femaleCount}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border-purple-200 bg-purple-50/40 shadow-2xs">
          <p className="text-[10px] text-purple-800 uppercase font-bold tracking-wider">Active Classes</p>
          <p className="text-2xl font-extrabold text-purple-800 mt-1">{stats.classCounts.length || 12}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between border border-slate-200 shadow-2xs">
        <div className="flex flex-1 flex-wrap gap-2.5">
          <input
            type="text"
            placeholder="Search student, admission, Aadhaar..."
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
            className="input-field max-w-[150px] bg-white text-xs font-semibold"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>Block {b.name}</option>
            ))}
          </select>

          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="input-field max-w-xs bg-white text-xs font-semibold"
          >
            <option value="">All Schools</option>
            {filteredSchools.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="input-field max-w-[130px] bg-white text-xs font-semibold"
          >
            <option value="">All Classes</option>
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((cl) => (
              <option key={cl} value={cl}>Class {cl}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Admission No</th>
                <th>Student Profile</th>
                <th>Class & Sec</th>
                <th>School & Block</th>
                <th>Parents (Father / Mother)</th>
                <th>Aadhaar No</th>
                <th>Phone</th>
                <th className="text-right pr-4">Actions</th>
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
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="font-mono text-xs text-slate-700 font-bold">{s.admissionNo}</td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-2xs overflow-hidden flex-shrink-0 ${
                          s.gender === 'FEMALE' ? 'bg-pink-100 text-pink-800' : 'bg-teal-100 text-teal-800'
                        }`}>
                          {s.photoUrl ? (
                            <img src={s.photoUrl} alt={s.name} className="w-full h-full object-cover" />
                          ) : (
                            s.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block text-xs sm:text-sm">{s.name}</span>
                          <span className="text-[10px] text-slate-400 font-medium capitalize">{s.gender.toLowerCase()} • {s.religion || 'Christian'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple">Class {s.class} {s.section || ''}</span>
                    </td>
                    <td>
                      <p className="text-slate-900 font-medium text-xs">{s.school.name}</p>
                      <p className="text-[10px] text-slate-400 font-semibold">Block {s.school.block.name}</p>
                    </td>
                    <td>
                      <div>
                        <p className="text-slate-900 font-semibold text-xs">F: {s.fatherName || '—'}</p>
                        <p className="text-slate-500 text-[11px]">M: {s.motherName || '—'}</p>
                      </div>
                    </td>
                    <td className="font-mono text-xs text-slate-700">{s.aadharNumber || '—'}</td>
                    <td className="font-mono text-xs text-slate-700">{s.parentPhone || '—'}</td>
                    <td className="text-right pr-4">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setViewBiodata(s)}
                          className="px-2.5 py-1 text-xs font-bold rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-colors"
                          title="View & Print Structured Bio-Data"
                        >
                          📄 Bio-Data
                        </button>
                        <button
                          onClick={() => openEditModal(s)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
                          title="Edit Student"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(s)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete Student"
                        >
                          🗑️
                        </button>
                      </div>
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
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40 hover:bg-white"
            >
              Previous
            </button>
            <span className="text-xs font-semibold text-slate-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => {
                if (page < totalPages) {
                  setPage(page + 1)
                  fetchStudents(page + 1)
                }
              }}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40 hover:bg-white"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          STRUCTURED PRINTABLE BIO-DATA MODAL & PRINT SHEET (Requirement 8)
         ───────────────────────────────────────────────────────────── */}
      {viewBiodata && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
            {/* Modal Controls (Hidden in Print) */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xl">🎓</span>
                <h3 className="text-lg font-bold text-slate-900">Student Official Bio-Data Sheet</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white shadow-sm hover:bg-teal-800 flex items-center gap-1.5"
                >
                  🖨️ Print Bio-Data
                </button>
                <button
                  onClick={() => setViewBiodata(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Official Structured Bio-Data Certificate Document (Print Target) */}
            <div id="printable-biodata" className="bg-white p-6 rounded-2xl border-2 border-slate-800 text-slate-900 space-y-5">
              {/* Header Banner */}
              <div className="text-center border-b-2 border-slate-800 pb-4 relative">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">R.C.M. SCHOOLS MANAGEMENT SYSTEM • VELLORE DISTRICT</p>
                <h2 className="text-xl sm:text-2xl font-black uppercase text-slate-900 tracking-tight mt-0.5">
                  {viewBiodata.school.name}
                </h2>
                <p className="text-xs font-semibold text-slate-700 mt-0.5">
                  Administrative Block {viewBiodata.school.block.name} • Academic Year {viewBiodata.academicYear}
                </p>
                <div className="inline-block mt-2 bg-slate-900 text-white text-xs font-extrabold uppercase tracking-widest px-4 py-1 rounded-sm">
                  OFFICIAL STUDENT BIO-DATA & ADMISSION RECORD
                </div>

                {/* Passport Photo Box on Top Right */}
                <div className="sm:absolute sm:right-0 sm:top-0 mt-3 sm:mt-0 flex justify-center">
                  <div className="w-24 h-28 border-2 border-dashed border-slate-700 bg-slate-50 rounded flex flex-col items-center justify-center text-center p-1 overflow-hidden shadow-2xs">
                    {viewBiodata.photoUrl ? (
                      <img src={viewBiodata.photoUrl} alt={viewBiodata.name} className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <span className="text-2xl mb-1">📸</span>
                        <span className="text-[9px] font-bold uppercase text-slate-500 leading-tight">Student Passport Photo</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* 1. General & Admission Profile */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider bg-slate-100 px-3 py-1 border-l-4 border-slate-800">
                  Section 1: Admission & Academic Profile
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Admission Number</span>
                    <span className="font-mono font-black text-slate-900 text-sm">{viewBiodata.admissionNo}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">EMIS Number</span>
                    <span className="font-mono font-bold text-slate-900">{viewBiodata.emis || '—'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Class & Section</span>
                    <span className="font-bold text-slate-900">Class {viewBiodata.class} - Section {viewBiodata.section || 'A'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Roll Number</span>
                    <span className="font-mono font-bold text-slate-900">{viewBiodata.rollNo || '—'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded sm:col-span-2">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Admission Date</span>
                    <span className="font-bold text-slate-900">
                      {viewBiodata.admissionDate ? new Date(viewBiodata.admissionDate).toLocaleDateString('en-IN') : '—'}
                    </span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded sm:col-span-2">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Enrolled Institution</span>
                    <span className="font-bold text-slate-900">{viewBiodata.school.name}</span>
                  </div>
                </div>
              </div>

              {/* 2. Personal Bio-Data */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider bg-slate-100 px-3 py-1 border-l-4 border-slate-800">
                  Section 2: Personal Identification & Demographics
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="border border-slate-200 p-2 rounded sm:col-span-2">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Student Full Name</span>
                    <span className="font-extrabold text-slate-900 text-sm">{viewBiodata.name}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Date of Birth</span>
                    <span className="font-bold text-slate-900">
                      {viewBiodata.dateOfBirth ? new Date(viewBiodata.dateOfBirth).toLocaleDateString('en-IN') : '—'}
                    </span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Gender</span>
                    <span className="font-bold text-slate-900 uppercase">{viewBiodata.gender}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Mother Tongue</span>
                    <span className="font-bold text-slate-900">{viewBiodata.motherTongue || 'Tamil'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Religion</span>
                    <span className="font-bold text-slate-900">{viewBiodata.religion || 'Christian'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Community & Caste</span>
                    <span className="font-bold text-slate-900">{viewBiodata.community || 'BC'} {viewBiodata.caste ? `(${viewBiodata.caste})` : ''}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded sm:col-span-2">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Aadhaar Number</span>
                    <span className="font-mono font-black text-slate-900">{viewBiodata.aadharNumber || '—'}</span>
                  </div>
                </div>
              </div>

              {/* 3. Parent / Guardian & Residential Information */}
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase tracking-wider bg-slate-100 px-3 py-1 border-l-4 border-slate-800">
                  Section 3: Parent Particulars & Residential Address
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Father's Full Name</span>
                    <span className="font-bold text-slate-900">{viewBiodata.fatherName || '—'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Mother's Full Name</span>
                    <span className="font-bold text-slate-900">{viewBiodata.motherName || '—'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Contact Mobile Number</span>
                    <span className="font-mono font-bold text-slate-900">{viewBiodata.parentPhone || '—'}</span>
                  </div>
                  <div className="border border-slate-200 p-2 rounded sm:col-span-3">
                    <span className="text-[10px] text-slate-500 uppercase font-bold block">Residential Address</span>
                    <span className="font-semibold text-slate-900">
                      {viewBiodata.address ? `${viewBiodata.address} ${viewBiodata.pincode ? `- ${viewBiodata.pincode}` : ''}` : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Attached Official Certificates & Documents */}
              <div className="space-y-2 pt-2">
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider border-b border-slate-200 pb-1 flex items-center justify-between">
                  <span>Attached Documents & Certificates</span>
                  <span className="text-[11px] text-emerald-700 font-semibold lowercase bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    lifetime validity archive
                  </span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                    <span className="text-base block">📄</span>
                    <p className="font-bold text-slate-800 text-[11px]">Birth Certificate</p>
                    <span className="badge badge-green text-[9px]">Verified On File</span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                    <span className="text-base block">📜</span>
                    <p className="font-bold text-slate-800 text-[11px]">Transfer Cert (TC)</p>
                    <span className="badge badge-green text-[9px]">Verified On File</span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                    <span className="text-base block">🪪</span>
                    <p className="font-bold text-slate-800 text-[11px]">Aadhaar Card</p>
                    <span className="badge badge-green text-[9px]">Verified Copy</span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1">
                    <span className="text-base block">📑</span>
                    <p className="font-bold text-slate-800 text-[11px]">Community Cert</p>
                    <span className="badge badge-green text-[9px]">Attached</span>
                  </div>
                </div>
              </div>

              {/* 4. Verification Signatures */}
              <div className="pt-6 border-t-2 border-slate-800 grid grid-cols-3 gap-4 text-center text-xs">
                <div className="space-y-8">
                  <div className="border-b border-slate-400 h-10"></div>
                  <p className="font-bold uppercase text-[10px] text-slate-700">Signature of Student</p>
                </div>
                <div className="space-y-8">
                  <div className="border-b border-slate-400 h-10"></div>
                  <p className="font-bold uppercase text-[10px] text-slate-700">Signature of Parent / Guardian</p>
                </div>
                <div className="space-y-8">
                  <div className="border-b border-slate-400 h-10"></div>
                  <p className="font-bold uppercase text-[10px] text-slate-700">Headmaster Signature & School Seal</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: ENROLL NEW STUDENT (Requirement 8)
         ───────────────────────────────────────────────────────────── */}
      {showAddStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Enroll New Student</h3>
                <p className="text-xs text-slate-500">Register new pupil bio-data and admission credentials</p>
              </div>
              <button onClick={() => setShowAddStudent(false)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {studentError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {studentError}
              </div>
            )}

            <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
              {/* Institution Selection */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Select School *</label>
                <select
                  required
                  value={studentForm.schoolId}
                  onChange={(e) => setStudentForm({ ...studentForm, schoolId: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="">Choose Institution</option>
                  {schools.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name} (Block {sc.block.name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Student Name & Photo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh"
                    value={studentForm.firstName}
                    onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Last Name / Initial</label>
                  <input
                    type="text"
                    placeholder="e.g. Kumar S"
                    value={studentForm.lastName}
                    onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Upload Photo (File)</label>
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-10 rounded-lg border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                      {studentForm.photoUrl ? (
                        <img src={studentForm.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm">📸</span>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <input
                        type="file"
                        accept="image/*"
                        id="student-photo-upload"
                        onChange={(e) => handleImageFile(e, (url) => setStudentForm({ ...studentForm, photoUrl: url }))}
                        className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer w-full"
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
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Mother's Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Mother's full name"
                    value={studentForm.motherName}
                    onChange={(e) => setStudentForm({ ...studentForm, motherName: e.target.value })}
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
                    required
                    placeholder="10-digit mobile"
                    value={studentForm.parentPhone}
                    onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Academic & Admission Particulars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Admission No *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ADM-2024-101"
                    value={studentForm.admissionNo}
                    onChange={(e) => setStudentForm({ ...studentForm, admissionNo: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Admission Date *</label>
                  <input
                    type="date"
                    required
                    value={studentForm.admissionDate}
                    onChange={(e) => setStudentForm({ ...studentForm, admissionDate: e.target.value })}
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
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Section & Roll</label>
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

              {/* Personal Details (Aadhaar, Caste, Community, Religion) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Aadhaar Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="12-digit Aadhaar"
                    value={studentForm.aadharNumber}
                    onChange={(e) => setStudentForm({ ...studentForm, aadharNumber: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Religion</label>
                  <input
                    type="text"
                    placeholder="e.g. Christian"
                    value={studentForm.religion}
                    onChange={(e) => setStudentForm({ ...studentForm, religion: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Community</label>
                  <select
                    value={studentForm.community}
                    onChange={(e) => setStudentForm({ ...studentForm, community: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="OC">OC</option>
                    <option value="BC">BC</option>
                    <option value="MBC">MBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Caste</label>
                  <input
                    type="text"
                    placeholder="e.g. Nadar / Vanniyar"
                    value={studentForm.caste}
                    onChange={(e) => setStudentForm({ ...studentForm, caste: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
              </div>

              {/* Address */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Residential Address</label>
                <input
                  type="text"
                  placeholder="Street name, Village / Town, District, Pincode"
                  value={studentForm.address}
                  onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingStudent ? 'Enrolling...' : 'Enroll Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: EDIT STUDENT (Requirement 8)
         ───────────────────────────────────────────────────────────── */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit Student Record</h3>
                <p className="text-xs text-slate-500">{editingStudent.name} ({editingStudent.admissionNo})</p>
              </div>
              <button onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.firstName}
                    onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Last Name</label>
                  <input
                    type="text"
                    value={editForm.lastName}
                    onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Student Photo (Upload File)</label>
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-10 rounded-lg border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                      {editForm.photoUrl ? (
                        <img src={editForm.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm">📸</span>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <input
                        type="file"
                        accept="image/*"
                        id="edit-student-photo-upload"
                        onChange={(e) => handleImageFile(e, (url) => setEditForm({ ...editForm, photoUrl: url }))}
                        className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer w-full"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Mother's Name</label>
                  <input
                    type="text"
                    value={editForm.motherName}
                    onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={editForm.fatherName}
                    onChange={(e) => setEditForm({ ...editForm, fatherName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Parent Phone</label>
                  <input
                    type="text"
                    value={editForm.parentPhone}
                    onChange={(e) => setEditForm({ ...editForm, parentPhone: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Class</label>
                  <select
                    value={editForm.class}
                    onChange={(e) => setEditForm({ ...editForm, class: e.target.value })}
                    className="input-field bg-white"
                  >
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((cl) => (
                      <option key={cl} value={cl}>Class {cl}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Section & Roll</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editForm.section}
                      onChange={(e) => setEditForm({ ...editForm, section: e.target.value.toUpperCase() })}
                      className="input-field max-w-[60px]"
                    />
                    <input
                      type="text"
                      value={editForm.rollNo}
                      onChange={(e) => setEditForm({ ...editForm, rollNo: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Admission Date</label>
                  <input
                    type="date"
                    value={editForm.admissionDate}
                    onChange={(e) => setEditForm({ ...editForm, admissionDate: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Gender</label>
                  <select
                    value={editForm.gender}
                    onChange={(e: any) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Aadhaar Number</label>
                  <input
                    type="text"
                    value={editForm.aadharNumber}
                    onChange={(e) => setEditForm({ ...editForm, aadharNumber: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Religion</label>
                  <input
                    type="text"
                    value={editForm.religion}
                    onChange={(e) => setEditForm({ ...editForm, religion: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Community</label>
                  <select
                    value={editForm.community}
                    onChange={(e) => setEditForm({ ...editForm, community: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="OC">OC</option>
                    <option value="BC">BC</option>
                    <option value="MBC">MBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Caste</label>
                  <input
                    type="text"
                    value={editForm.caste}
                    onChange={(e) => setEditForm({ ...editForm, caste: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Residential Address</label>
                <input
                  type="text"
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingEdit ? 'Saving...' : 'Update Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
