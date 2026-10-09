'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface TeacherItem {
  id: string
  isCurrent: boolean
  teacher: {
    id: string
    name: string
    employeeId: string
    designation: string | null
    subjectSpecialization: string | null
    phone: string
    gender?: string
    user?: { email: string }
  }
}

interface StudentItem {
  id: string
  admissionNo: string
  name: string
  class: string
  section: string | null
  rollNo: string | null
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  emis: string | null
  parentPhone: string | null
  fatherName: string | null
  motherName: string | null
  aadharNumber: string | null
  isActive: boolean
}

interface SchoolDetail {
  id: string
  name: string
  udiseCode: string | null
  correspondentName?: string | null
  address: string | null
  pincode: string | null
  phone: string | null
  email: string | null
  latitude: number | null
  longitude: number | null
  attendanceRadius: number
  isActive: boolean
  createdAt: string
  block: { id: string; name: string }
  headmaster: {
    id: string
    name: string
    phone: string | null
    employeeId: string | null
    user: { email: string }
  } | null
  teachers: TeacherItem[]
  students: StudentItem[]
  _count: { students: number; schoolDocuments: number; teachers: number }
}

export default function SchoolDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [school, setSchool] = useState<SchoolDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'teachers' | 'students'>('overview')

  // Search & Filter States
  const [teacherSearch, setTeacherSearch] = useState('')
  const [studentSearch, setStudentSearch] = useState('')
  const [selectedClass, setSelectedClass] = useState('')

  // Edit School State
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    udiseCode: '',
    correspondentName: '',
    address: '',
    pincode: '',
    phone: '',
    email: '',
    attendanceRadius: 100,
  })
  const [saving, setSaving] = useState(false)

  const fetchSchool = () => {
    if (!params.id) return
    fetch(`/api/admin/schools/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.school) {
          setSchool(d.school)
          setFormData({
            name: d.school.name || '',
            udiseCode: d.school.udiseCode || '',
            correspondentName: d.school.correspondentName || '',
            address: d.school.address || '',
            pincode: d.school.pincode || '',
            phone: d.school.phone || '',
            email: d.school.email || '',
            attendanceRadius: d.school.attendanceRadius || 100,
          })
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchSchool()
  }, [params.id])

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/schools/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        setIsEditing(false)
        fetchSchool()
      } else {
        alert('Failed to update school')
      }
    } catch {
      alert('An error occurred while saving')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSchool = async () => {
    if (!school) return
    if (!confirm(`Are you sure you want to permanently delete "${school.name}"? This action cannot be undone.`)) return
    try {
      const res = await fetch(`/api/admin/schools/${params.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        if (school.block?.id) {
          router.push(`/admin/blocks/${school.block.id}`)
        } else {
          router.push('/admin/schools')
        }
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete school')
      }
    } catch {
      alert('Failed to delete school')
    }
  }

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`Are you sure you want to permanently delete student "${studentName}"?`)) return
    try {
      const res = await fetch(`/api/admin/students/${studentId}`, { method: 'DELETE' })
      if (res.ok) {
        fetchSchool()
      } else {
        alert('Failed to delete student')
      }
    } catch {
      alert('Error deleting student')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading school details, staff and students...</div>
  }

  if (!school) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">School not found.</p>
        <Link href="/admin/schools" className="text-blue-600 hover:underline text-sm mt-2 inline-block font-semibold">
          ← Back to Schools
        </Link>
      </div>
    )
  }

  // Filtered lists
  const filteredTeachers = (school.teachers || []).filter((item) => {
    const t = item.teacher
    const q = teacherSearch.toLowerCase()
    return (
      t.name.toLowerCase().includes(q) ||
      (t.employeeId && t.employeeId.toLowerCase().includes(q)) ||
      (t.designation && t.designation.toLowerCase().includes(q)) ||
      (t.subjectSpecialization && t.subjectSpecialization.toLowerCase().includes(q)) ||
      t.phone.includes(q)
    )
  })

  const filteredStudents = (school.students || []).filter((s) => {
    const q = studentSearch.toLowerCase()
    const matchClass = selectedClass ? s.class === selectedClass : true
    const matchQuery =
      s.name.toLowerCase().includes(q) ||
      s.admissionNo.toLowerCase().includes(q) ||
      (s.emis && s.emis.toLowerCase().includes(q)) ||
      (s.parentPhone && s.parentPhone.includes(q)) ||
      (s.fatherName && s.fatherName.toLowerCase().includes(q))
    return matchClass && matchQuery
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href={school.block ? `/admin/blocks/${school.block.id}` : '/admin/schools'}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Back to Block"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="w-12 h-12 rounded-2xl bg-[#0f2744] flex items-center justify-center text-white font-bold text-2xl shadow-sm">
            🏫
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{school.name}</h1>
            </div>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Block {school.block?.name} • UDISE: <span className="font-mono font-medium">{school.udiseCode || 'Not provided'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 transition-all"
          >
            {isEditing ? 'Cancel Edit' : '✏️ Edit School'}
          </button>
          <button
            onClick={handleDeleteSchool}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-all"
          >
            Delete School
          </button>
        </div>
      </div>

      {/* DASHBOARD STAT BOXES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Box 1: Teachers */}
        <div
          onClick={() => setActiveTab('teachers')}
          className={`relative overflow-hidden bg-white rounded-2xl p-5 border transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between ${
            activeTab === 'teachers'
              ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20'
              : 'border-slate-200 hover:border-indigo-300'
          }`}
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-500 rounded-t-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Assigned Teachers</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">{school.teachers.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-2xl text-indigo-700 shadow-2xs">
              👨‍🏫
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Teaching Staff</span>
            <span className="text-indigo-700 font-bold">
              {activeTab === 'teachers' ? 'Viewing tab ✓' : 'View roster →'}
            </span>
          </div>
        </div>

        {/* Box 2: Students */}
        <div
          onClick={() => setActiveTab('students')}
          className={`relative overflow-hidden bg-white rounded-2xl p-5 border transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between ${
            activeTab === 'students'
              ? 'border-purple-500 bg-purple-50/40 ring-2 ring-purple-500/20'
              : 'border-slate-200 hover:border-purple-300'
          }`}
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-purple-500 rounded-t-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Enrolled Students</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
                {school.students?.length ?? school._count?.students ?? 0}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-2xl text-purple-700 shadow-2xs">
              🎓
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Classes 1–12</span>
            <span className="text-purple-700 font-bold">
              {activeTab === 'students' ? 'Viewing tab ✓' : 'View roster →'}
            </span>
          </div>
        </div>

        {/* Box 3: Documents */}
        <div className="relative overflow-hidden bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-amber-400 hover:shadow-md transition-all flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-500 rounded-t-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">School Documents</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
                {school._count?.schoolDocuments ?? 0}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl text-amber-700 shadow-2xs">
              📁
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Digital Records</span>
            <span className="text-amber-700 font-bold">Secure Vault</span>
          </div>
        </div>

        {/* Box 4: GPS Radius */}
        <div className="relative overflow-hidden bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500 rounded-t-2xl" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">GPS Attendance</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">{school.attendanceRadius}m</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-2xl text-emerald-700 shadow-2xs">
              📍
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              {school.latitude && school.longitude ? '✓ GPS Active' : 'Not Set'}
            </span>
            <span className="text-emerald-700 font-bold">Geo-Fenced</span>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      {isEditing && (
        <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">Edit School Particulars</h2>
          <form onSubmit={handleUpdate} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">School Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field font-medium"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">Correspondent Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rev. Fr. Correspondent"
                  value={formData.correspondentName}
                  onChange={(e) => setFormData({ ...formData, correspondentName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">UDISE Code</label>
                <input
                  type="text"
                  value={formData.udiseCode}
                  onChange={(e) => setFormData({ ...formData, udiseCode: e.target.value })}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">Phone Number</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">Pincode</label>
                <input
                  type="text"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1 uppercase text-[10px]">Attendance Radius (Meters)</label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={formData.attendanceRadius}
                  onChange={(e) => setFormData({ ...formData, attendanceRadius: parseInt(e.target.value) || 100 })}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary !w-auto px-5 py-2 text-xs font-semibold rounded-xl"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'overview'
              ? 'bg-[#0f2744] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          📋 Overview & Headmaster
        </button>
        <button
          onClick={() => setActiveTab('teachers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'teachers'
              ? 'bg-[#0f2744] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          👨‍🏫 Teachers List ({school.teachers.length})
        </button>
        <button
          onClick={() => setActiveTab('students')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'students'
              ? 'bg-[#0f2744] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          🎓 Students List ({school.students?.length || 0})
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* School Details */}
          <div className="card-clean rounded-2xl p-6 lg:col-span-1 space-y-4 border border-slate-200 shadow-2xs">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">School Particulars</h2>
            <div className="space-y-3.5 text-xs">
              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Administrative Block</p>
                <p className="text-slate-900 font-bold text-sm">Block {school.block?.name}</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">School Correspondent</p>
                <p className="text-blue-900 font-bold text-sm">{school.correspondentName || '—'}</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Official Phone</p>
                <p className="text-slate-800 font-medium">{school.phone || '—'}</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Official Email</p>
                <p className="text-slate-800 font-mono">{school.email || '—'}</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">Postal Address</p>
                <p className="text-slate-800 leading-relaxed">{school.address ? `${school.address}, PIN: ${school.pincode || '—'}` : '—'}</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 font-semibold uppercase">GPS Attendance Coordinates</p>
                <p className="text-slate-800 font-mono">
                  {school.latitude && school.longitude
                    ? `${school.latitude.toFixed(5)}, ${school.longitude.toFixed(5)} (${school.attendanceRadius}m radius)`
                    : 'Coordinates not calibrated'}
                </p>
              </div>
            </div>
          </div>

          {/* Headmaster Card & Quick Staff Summary */}
          <div className="card-clean rounded-2xl p-6 lg:col-span-2 space-y-6 border border-slate-200 shadow-2xs">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <h2 className="text-base font-bold text-slate-900">Headmaster in Charge</h2>
                <Link href="/admin/headmasters" className="text-xs font-bold text-blue-700 hover:underline">
                  Manage Headmasters →
                </Link>
              </div>

              {school.headmaster ? (
                <div className="flex items-start gap-4 p-4 rounded-xl bg-amber-50/50 border border-amber-200/70">
                  <div className="w-12 h-12 rounded-xl bg-amber-600 text-white flex items-center justify-center text-xl font-bold flex-shrink-0 shadow-sm">
                    {school.headmaster.name.charAt(0)}
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-slate-900 text-sm">{school.headmaster.name}</h3>
                    {school.headmaster.employeeId && (
                      <p className="text-xs text-slate-500 font-mono">ID: {school.headmaster.employeeId}</p>
                    )}
                    {school.headmaster.phone && (
                      <p className="text-xs text-slate-700 font-medium">📞 {school.headmaster.phone}</p>
                    )}
                    {school.headmaster.user?.email && (
                      <p className="text-xs text-slate-500 font-mono">✉️ {school.headmaster.user.email}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center">
                  <p className="text-slate-500 text-xs font-medium">No Headmaster currently assigned to this school.</p>
                  <Link
                    href={`/admin/headmasters/new?schoolId=${school.id}`}
                    className="inline-block mt-2 text-xs font-bold text-blue-700 hover:underline"
                  >
                    + Assign Headmaster
                  </Link>
                </div>
              )}
            </div>

            {/* Quick Preview of Teachers & Students */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div
                onClick={() => setActiveTab('teachers')}
                className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-100 hover:border-indigo-300 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-indigo-900 text-xs uppercase">Assigned Teachers</span>
                  <span className="text-base">👨‍🏫</span>
                </div>
                <p className="text-2xl font-black text-indigo-900">{school.teachers.length}</p>
                <p className="text-[11px] text-indigo-700 mt-1 font-semibold">Click to view full teachers roster →</p>
              </div>

              <div
                onClick={() => setActiveTab('students')}
                className="p-4 rounded-xl bg-purple-50/40 border border-purple-100 hover:border-purple-300 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-purple-900 text-xs uppercase">Enrolled Students</span>
                  <span className="text-base">🎓</span>
                </div>
                <p className="text-2xl font-black text-purple-900">{school.students?.length || 0}</p>
                <p className="text-[11px] text-purple-700 mt-1 font-semibold">Click to view all enrolled students →</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEACHERS LIST */}
      {activeTab === 'teachers' && (
        <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Assigned Teachers at {school.name} ({school.teachers.length})
              </h2>
              <p className="text-xs text-slate-500">Teachers currently deployed and taking GPS attendance at this school</p>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search teacher by name / ID..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                className="input-field text-xs py-1.5 px-3 !w-60"
              />
              <Link
                href={`/admin/teachers/new?schoolId=${school.id}`}
                className="btn-primary !w-auto px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                + Assign New Teacher
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Teacher Name & ID</th>
                  <th>Designation</th>
                  <th>Subject</th>
                  <th>Phone & Email</th>
                  <th className="text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-slate-400 text-xs">
                      {teacherSearch ? 'No teachers match your search query.' : 'No teachers currently assigned to this school.'}
                    </td>
                  </tr>
                ) : (
                  filteredTeachers.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center text-xs font-bold flex-shrink-0">
                            {item.teacher.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block text-xs sm:text-sm">{item.teacher.name}</span>
                            <span className="font-mono text-[10px] text-slate-400">ID: {item.teacher.employeeId}</span>
                          </div>
                        </div>
                      </td>
                      <td className="text-slate-700 text-xs font-medium">{item.teacher.designation || 'Teacher'}</td>
                      <td className="text-slate-600 text-xs">{item.teacher.subjectSpecialization || 'General'}</td>
                      <td>
                        <p className="text-slate-800 font-mono text-xs">{item.teacher.phone}</p>
                        {item.teacher.user?.email && (
                          <p className="text-[11px] text-slate-400 font-mono">{item.teacher.user.email}</p>
                        )}
                      </td>
                      <td className="text-right pr-4">
                        <Link
                          href={`/admin/teachers/${item.teacher.id}`}
                          className="px-3 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors inline-block"
                        >
                          View Profile →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STUDENTS LIST */}
      {activeTab === 'students' && (
        <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Enrolled Students at {school.name} ({school.students?.length || 0})
              </h2>
              <p className="text-xs text-slate-500">Class rosters, student particulars and contact details</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="input-field text-xs py-1.5 px-3 !w-32"
              >
                <option value="">All Classes</option>
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>

              <input
                type="text"
                placeholder="Search by name / admission no..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="input-field text-xs py-1.5 px-3 !w-56"
              />

              <Link
                href={`/admin/students/new?schoolId=${school.id}`}
                className="btn-primary !w-auto px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                + Enroll Student
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Admission No</th>
                  <th>Student Name</th>
                  <th>Class & Section</th>
                  <th>Roll No</th>
                  <th>Parent Contact</th>
                  <th>EMIS No</th>
                  <th className="text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400 text-xs">
                      {studentSearch || selectedClass
                        ? 'No students found matching your filters.'
                        : 'No students currently enrolled in this school.'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="font-mono text-xs text-slate-700 font-bold">{s.admissionNo}</td>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                              s.gender === 'FEMALE' ? 'bg-pink-100 text-pink-800' : 'bg-blue-100 text-blue-900'
                            }`}
                          >
                            {s.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block text-xs">{s.name}</span>
                            <span className="text-[10px] text-slate-400 capitalize">{s.gender.toLowerCase()}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-purple">Class {s.class} {s.section || ''}</span>
                      </td>
                      <td className="font-mono text-xs text-slate-600">{s.rollNo || '—'}</td>
                      <td>
                        {s.parentPhone ? (
                          <div>
                            <p className="font-mono text-xs text-slate-800">{s.parentPhone}</p>
                            {s.fatherName && <p className="text-[10px] text-slate-400">{s.fatherName}</p>}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="font-mono text-xs text-slate-500">{s.emis || '—'}</td>
                      <td className="text-right pr-4">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/students`}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                          >
                            View Bio-Data
                          </Link>
                          <button
                            onClick={() => handleDeleteStudent(s.id, s.name)}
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
        </div>
      )}
    </div>
  )
}
