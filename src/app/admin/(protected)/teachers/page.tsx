'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Teacher {
  id: string
  name: string
  employeeId: string
  ifhrmsId?: string | null
  phone: string
  photoUrl?: string | null
  gender?: string
  qualification?: string | null
  designation: string | null
  serviceType?: string | null
  assignments: { school: { id?: string; name: string; block: { name: string } } }[]
  _count: { documents: number; attendances: number }
  isActive: boolean
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [blocks, setBlocks] = useState<Array<{ id: string; name: string }>>([])
  const [schools, setSchools] = useState<Array<{ id: string; name: string; block: { id?: string; name: string } }>>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedBlockId, setSelectedBlockId] = useState('')
  const [selectedSchoolId, setSelectedSchoolId] = useState('')
  const [selectedServiceType, setSelectedServiceType] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Edit Teacher Modal State
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    designation: '',
    qualification: '',
    serviceType: 'Permanent',
    photoUrl: '',
    gender: 'MALE',
    isActive: true,
  })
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

  const fetchTeachers = (p = 1, s = search, bId = selectedBlockId, scId = selectedSchoolId, st = selectedServiceType) => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('page', String(p))
    if (s) params.set('search', s)
    if (bId) params.set('blockId', bId)
    if (scId) params.set('schoolId', scId)
    if (st) params.set('serviceType', st)

    fetch(`/api/admin/teachers?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setTeachers(data.teachers || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})

    fetch('/api/admin/schools?limit=100')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) setSchools(d.schools)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchTeachers(1, search, selectedBlockId, selectedSchoolId, selectedServiceType)
      setPage(1)
    }, 400)
    return () => clearTimeout(delayDebounceFn)
  }, [search, selectedBlockId, selectedSchoolId, selectedServiceType])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchTeachers(newPage, search, selectedBlockId, selectedSchoolId, selectedServiceType)
    }
  }

  const openEditModal = (teacher: Teacher) => {
    setEditingTeacher(teacher)
    setEditForm({
      name: teacher.name,
      phone: teacher.phone,
      designation: teacher.designation || '',
      qualification: teacher.qualification || '',
      serviceType: teacher.serviceType || 'Permanent',
      photoUrl: teacher.photoUrl || '',
      gender: teacher.gender || 'MALE',
      isActive: teacher.isActive,
    })
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTeacher) return
    setSavingEdit(true)
    setEditError('')

    try {
      const res = await fetch(`/api/admin/teachers/${editingTeacher.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })

      if (res.ok) {
        setEditingTeacher(null)
        fetchTeachers(page, search)
      } else {
        const data = await res.json()
        setEditError(data.error || 'Failed to update teacher')
      }
    } catch {
      setEditError('An unexpected error occurred')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteTeacher = async (teacher: Teacher) => {
    if (!confirm(`Are you sure you want to permanently delete teacher "${teacher.name}"? This action cannot be undone.`)) return
    try {
      const res = await fetch(`/api/admin/teachers/${teacher.id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchTeachers(page, search)
      } else {
        alert('Failed to delete teacher')
      }
    } catch {
      alert('Error deleting teacher')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Teachers Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Faculty profiles, bio-data records, documents and assignments</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedBlockId}
            onChange={(e) => {
              setSelectedBlockId(e.target.value)
              setSelectedSchoolId('')
            }}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                Block {b.name}
              </option>
            ))}
          </select>

          <select
            value={selectedSchoolId}
            onChange={(e) => setSelectedSchoolId(e.target.value)}
            className="input-field !w-auto max-w-[200px] text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Schools</option>
            {schools
              .filter((sc) => !selectedBlockId || sc.block?.id === selectedBlockId)
              .map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
          </select>

          <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
            type="text"
            placeholder="Search name, ID, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs text-sm bg-white"
          />
          <Link href="/admin/teachers/new" className="btn-primary !w-auto px-4 py-2.5 text-xs sm:text-sm whitespace-nowrap rounded-xl shadow-sm font-semibold">
            + Add Teacher
          </Link>
        </div>
      </div>

      <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Profile & Teacher</th>
                <th>Employee ID</th>
                <th>Block</th>
                <th>Current School</th>
                <th>Phone</th>
                <th>Qualification</th>
                <th>Service Type</th>
                <th>Docs</th>
                <th>Status</th>
                <th className="text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-slate-400">Loading teachers...</td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-slate-400">No teachers found.</td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id} className="hover:bg-slate-50/70 transition-colors">
                    <td>
                      <div className="flex items-center gap-3">
                        {/* Profile Photo */}
                        <div className="w-10 h-10 rounded-full bg-blue-100 border border-blue-200 text-blue-900 flex items-center justify-center font-bold text-sm overflow-hidden flex-shrink-0 shadow-2xs">
                          {teacher.photoUrl ? (
                            <img src={teacher.photoUrl} alt={teacher.name} className="w-full h-full object-cover" />
                          ) : (
                            teacher.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block text-sm">{teacher.name}</span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {teacher.serviceType ? (teacher.serviceType.toLowerCase().includes('staff') ? teacher.serviceType : `${teacher.serviceType} Staff`) : 'Permanent Staff'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-600 font-mono text-xs font-semibold">
                      <div>{teacher.employeeId}</div>
                      {teacher.ifhrmsId && (
                        <div className="text-[10px] text-blue-700 font-mono font-medium">IFHRMS: {teacher.ifhrmsId}</div>
                      )}
                    </td>
                    <td>
                      {teacher.assignments[0] ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
                          Block {teacher.assignments[0].school.block.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-xs">—</span>
                      )}
                    </td>
                    <td>
                      {teacher.assignments[0] ? (
                        <p className="text-slate-900 font-semibold text-xs">{teacher.assignments[0].school.name}</p>
                      ) : (
                        <span className="text-slate-400 italic text-xs">Unassigned</span>
                      )}
                    </td>
                    <td className="text-slate-700 text-xs font-mono">{teacher.phone}</td>
                    <td className="text-slate-700 text-xs font-medium">{teacher.qualification || '—'}</td>
                    <td>
                      {(() => {
                        const st = teacher.serviceType || 'Permanent'
                        const isConsolidated = st.toLowerCase().includes('consolidated')
                        const isPermanent = st.toLowerCase().includes('permanent')
                        return (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${
                              isConsolidated
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : isPermanent
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {isConsolidated ? 'Consolidated' : isPermanent ? 'Permanent' : st}
                          </span>
                        )
                      })()}
                    </td>
                    <td>
                      <span className="badge badge-blue">{teacher._count.documents} files</span>
                    </td>
                    <td>
                      <span className={`badge ${teacher.isActive ? 'badge-green' : 'badge-red'}`}>
                        {teacher.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right pr-4">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/teachers/${teacher.id}`}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          Bio-Data
                        </Link>
                        <button
                          onClick={() => openEditModal(teacher)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteTeacher(teacher)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete Teacher"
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
              onClick={() => handlePageChange(page - 1)} 
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40 hover:bg-white transition-colors"
            >
              Previous
            </button>
            <span className="text-xs font-semibold text-slate-500">Page {page} of {totalPages}</span>
            <button 
              onClick={() => handlePageChange(page + 1)} 
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40 hover:bg-white transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Edit Teacher Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit Teacher Details</h3>
                <p className="text-xs text-slate-500">{editingTeacher.name} ({editingTeacher.employeeId})</p>
              </div>
              <button
                onClick={() => setEditingTeacher(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Full Name *</label>
                <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Phone Number *</label>
                  <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
                    type="text"
                    required
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Gender</label>
                  <select
                    value={editForm.gender}
                    onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Service Type</label>
                  <select
                    value={editForm.serviceType}
                    onChange={(e) => setEditForm({ ...editForm, serviceType: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Consolidated">Consolidated</option>
                    <option value="Temporary">Temporary</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Qualification</label>
                  <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
                    type="text"
                    value={editForm.qualification}
                    onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                    className="input-field"
                    placeholder="e.g. M.Sc., B.Ed."
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Designation</label>
                  <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
                    type="text"
                    value={editForm.designation}
                    onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                    className="input-field"
                    placeholder="e.g. PG Teacher / BT Assistant"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Teacher Photo (Upload File)</label>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                    {editForm.photoUrl ? (
                      <img src={editForm.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-base">📸</span>
                    )}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
                      type="file"
                      accept="image/*"
                      id="edit-teacher-photo-upload"
                      onChange={(e) => handleImageFile(e, (url) => setEditForm({ ...editForm, photoUrl: url }))}
                      className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
                    />
                    {editForm.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setEditForm({ ...editForm, photoUrl: '' })}
                        className="text-[10px] text-red-600 font-semibold hover:underline block mt-0.5"
                      >
                        ✕ Remove Photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            className="input-field !w-auto text-xs sm:text-sm bg-white font-semibold text-slate-700"
          >
            <option value="">All Service Types</option>
            <option value="Permanent">Permanent</option>
            <option value="Consolidated">Consolidated</option>
          </select>

          <input
                  type="checkbox"
                  id="teacher-is-active"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="teacher-is-active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Teacher is Active in Service
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingEdit ? 'Saving...' : 'Update Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
