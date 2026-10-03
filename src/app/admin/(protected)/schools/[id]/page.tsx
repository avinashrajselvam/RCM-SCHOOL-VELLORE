'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface SchoolDetail {
  id: string
  name: string
  udiseCode: string | null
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
  teachers: Array<{
    id: string
    isCurrent: boolean
    teacher: {
      id: string
      name: string
      designation: string | null
      phone: string
    }
  }>
  _count: { students: number; schoolDocuments: number }
}

export default function SchoolDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [school, setSchool] = useState<SchoolDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    udiseCode: '',
    address: '',
    pincode: '',
    phone: '',
    email: '',
    attendanceRadius: 100,
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!params.id) return
    fetch(`/api/admin/schools/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.school) {
          setSchool(d.school)
          setFormData({
            name: d.school.name || '',
            udiseCode: d.school.udiseCode || '',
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
        const data = await res.json()
        setSchool((prev) => (prev ? { ...prev, ...data.school } : prev))
        setIsEditing(false)
      } else {
        alert('Failed to update school')
      }
    } catch {
      alert('An error occurred while saving')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to deactivate this school?')) return
    try {
      const res = await fetch(`/api/admin/schools/${params.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        router.push('/admin/schools')
      }
    } catch {
      alert('Failed to deactivate school')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading school details...</div>
  }

  if (!school) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">School not found.</p>
        <Link href="/admin/schools" className="text-teal-600 hover:underline text-sm mt-2 inline-block">
          ← Back to Schools
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={school.block ? `/admin/blocks/${school.block.id}` : '/admin/schools'} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="w-12 h-12 rounded-xl bg-teal-700 flex items-center justify-center text-white font-bold text-xl shadow-sm">
            🏫
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-800">{school.name}</h1>
              <span className={`badge ${school.isActive ? 'badge-green' : 'badge-red'}`}>
                {school.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-slate-500 text-sm">
              Block {school.block?.name} • UDISE: {school.udiseCode || 'Not provided'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-all"
          >
            {isEditing ? 'Cancel Edit' : 'Edit School'}
          </button>
          <button
            onClick={handleDelete}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-all"
          >
            Deactivate
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="stat-card rounded-xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">👨‍🏫</span>
            <div>
              <p className="text-2xl font-bold text-slate-800">{school.teachers.length}</p>
              <p className="text-slate-500 text-sm">Active Teachers</p>
            </div>
          </div>
        </div>

        <div className="stat-card rounded-xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎓</span>
            <div>
              <p className="text-2xl font-bold text-slate-800">{school._count.students}</p>
              <p className="text-slate-500 text-sm">Enrolled Students</p>
            </div>
          </div>
        </div>

        <div className="stat-card rounded-xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📁</span>
            <div>
              <p className="text-2xl font-bold text-slate-800">{school._count.schoolDocuments}</p>
              <p className="text-slate-500 text-sm">School Documents</p>
            </div>
          </div>
        </div>

        <div className="stat-card rounded-xl">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📍</span>
            <div>
              <p className="text-2xl font-bold text-slate-800">{school.attendanceRadius}m</p>
              <p className="text-slate-500 text-sm">Geo Attendance Radius</p>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Form or Information Grid */}
      {isEditing ? (
        <div className="card-clean rounded-2xl p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Edit School Information</h2>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">School Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">UDISE Code</label>
                <input
                  type="text"
                  value={formData.udiseCode}
                  onChange={(e) => setFormData({ ...formData, udiseCode: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Pincode</label>
                <input
                  type="text"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">Attendance Radius (Meters)</label>
                <input
                  type="number"
                  min={10}
                  max={500}
                  value={formData.attendanceRadius}
                  onChange={(e) => setFormData({ ...formData, attendanceRadius: parseInt(e.target.value) || 100 })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary !w-auto px-6 py-2 text-sm rounded-lg"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* School Details */}
          <div className="card-clean rounded-2xl p-6 lg:col-span-1 space-y-4">
            <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">School Information</h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-400 font-medium">Headmaster</p>
                <p className="text-slate-800 font-medium">
                  {school.headmaster ? school.headmaster.name : <span className="text-slate-400 italic">Not Assigned</span>}
                </p>
                {school.headmaster?.phone && <p className="text-xs text-slate-500">{school.headmaster.phone}</p>}
                {school.headmaster?.user.email && <p className="text-xs text-slate-500">{school.headmaster.user.email}</p>}
              </div>

              <div>
                <p className="text-xs text-slate-400 font-medium">Phone</p>
                <p className="text-slate-800">{school.phone || '—'}</p>
              </div>

              <div>
                <p className="text-xs text-slate-400 font-medium">Email</p>
                <p className="text-slate-800">{school.email || '—'}</p>
              </div>

              <div>
                <p className="text-xs text-slate-400 font-medium">Address</p>
                <p className="text-slate-800">{school.address ? `${school.address}, ${school.pincode || ''}` : '—'}</p>
              </div>

              <div>
                <p className="text-xs text-slate-400 font-medium">GPS Coordinates</p>
                <p className="text-slate-800">
                  {school.latitude && school.longitude
                    ? `${school.latitude.toFixed(4)}, ${school.longitude.toFixed(4)}`
                    : 'Not calibrated'}
                </p>
              </div>
            </div>
          </div>

          {/* Assigned Teachers */}
          <div className="card-clean rounded-2xl p-6 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-800">Assigned Teachers ({school.teachers.length})</h2>
              <Link href={`/admin/teachers/new?schoolId=${school.id}`} className="text-xs text-teal-600 font-semibold hover:underline">
                + Assign Teacher
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Teacher Name</th>
                    <th>Designation</th>
                    <th>Phone</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {school.teachers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-6 text-slate-400 text-sm">
                        No teachers currently assigned to this school.
                      </td>
                    </tr>
                  ) : (
                    school.teachers.map((item) => (
                      <tr key={item.id}>
                        <td className="font-medium text-slate-800">{item.teacher.name}</td>
                        <td className="text-slate-500">{item.teacher.designation || '—'}</td>
                        <td className="text-slate-500">{item.teacher.phone}</td>
                        <td>
                          <Link href={`/admin/teachers/${item.teacher.id}`} className="text-teal-600 hover:text-teal-700 text-sm font-medium">
                            Profile
                          </Link>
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
    </div>
  )
}
