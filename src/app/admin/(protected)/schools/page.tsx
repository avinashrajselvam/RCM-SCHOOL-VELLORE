'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface School {
  id: string
  name: string
  udiseCode: string | null
  correspondentName?: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  blockId?: string
  block: { id?: string; name: string }
  headmaster: { id?: string; name: string; phone?: string | null } | null
  _count: { teachers: number; students: number; schoolDocuments?: number }
  isActive: boolean
}

export default function SchoolsPage() {
  const [schools, setSchools] = useState<School[]>([])
  const [blocks, setBlocks] = useState<Array<{ id: string; name: string }>>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedBlock, setSelectedBlock] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Edit Modal State
  const [editingSchool, setEditingSchool] = useState<School | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    udiseCode: '',
    correspondentName: '',
    phone: '',
    email: '',
    address: '',
    isActive: true,
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  // Docs Modal State
  const [viewDocsSchool, setViewDocsSchool] = useState<School | null>(null)
  const [schoolDocs, setSchoolDocs] = useState<any[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [uploadDocTitle, setUploadDocTitle] = useState('')
  const [uploadDocCategory, setUploadDocCategory] = useState('RECOGNITION_ORDER')
  const [uploadDocFile, setUploadDocFile] = useState('')
  const [uploadDocFileName, setUploadDocFileName] = useState('')
  const [uploadingDoc, setUploadingDoc] = useState(false)

  const fetchSchools = (p = 1, s = search, b = selectedBlock) => {
    setLoading(true)
    const params = new URLSearchParams()
    params.set('page', p.toString())
    if (s) params.set('search', s)
    if (b) params.set('blockId', b)

    fetch(`/api/admin/schools?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        setSchools(data.schools || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  // Fetch blocks for filters
  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchSchools(1, search, selectedBlock)
      setPage(1)
    }, 400)
    return () => clearTimeout(delayDebounceFn)
  }, [search, selectedBlock])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchSchools(newPage, search, selectedBlock)
    }
  }

  const openEditModal = (school: School) => {
    setEditingSchool(school)
    setEditForm({
      name: school.name,
      udiseCode: school.udiseCode || '',
      correspondentName: school.correspondentName || '',
      phone: school.phone || '',
      email: school.email || '',
      address: school.address || '',
      isActive: school.isActive,
    })
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSchool) return
    setSavingEdit(true)
    setEditError('')

    try {
      const res = await fetch(`/api/admin/schools/${editingSchool.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })

      if (res.ok) {
        setEditingSchool(null)
        fetchSchools(page, search, selectedBlock)
      } else {
        const data = await res.json()
        setEditError(data.error || 'Failed to update school details')
      }
    } catch {
      setEditError('An unexpected network error occurred')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteSchool = async (school: School) => {
    if (!confirm(`Are you sure you want to permanently delete "${school.name}"? This will remove all associated teachers assignments, students, and documents.`)) return
    try {
      const res = await fetch(`/api/admin/schools/${school.id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchSchools(page, search, selectedBlock)
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete school')
      }
    } catch {
      alert('Error deleting school')
    }
  }

  const openSchoolDocs = (school: School) => {
    setViewDocsSchool(school)
    setLoadingDocs(true)
    setUploadDocTitle('')
    setUploadDocFile('')
    setUploadDocFileName('')

    fetch(`/api/admin/documents?type=SCHOOL&schoolId=${school.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.documents) setSchoolDocs(d.documents)
        setLoadingDocs(false)
      })
      .catch(() => setLoadingDocs(false))
  }

  const handleDocFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadDocFile(reader.result)
        setUploadDocFileName(file.name)
        if (!uploadDocTitle) setUploadDocTitle(file.name.replace(/\.[^/.]+$/, ''))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleUploadSchoolDoc = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!viewDocsSchool || !uploadDocFile) return
    setUploadingDoc(true)

    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadDocTitle,
          type: 'SCHOOL',
          category: uploadDocCategory,
          entityId: viewDocsSchool.id,
          fileUrl: uploadDocFile,
          fileSize: 1024 * 600,
          mimeType: 'application/pdf',
        }),
      })
      if (res.ok) {
        setUploadDocTitle('')
        setUploadDocFile('')
        setUploadDocFileName('')
        openSchoolDocs(viewDocsSchool)
        fetchSchools(page, search, selectedBlock)
      } else {
        alert('Failed to upload school document')
      }
    } catch {
      alert('Error uploading document')
    } finally {
      setUploadingDoc(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Schools Directory</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Manage all registered institutions across administrative blocks</p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            type="text"
            placeholder="Search school or UDISE..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs text-sm bg-white"
          />
          <select
            value={selectedBlock}
            onChange={(e) => setSelectedBlock(e.target.value)}
            className="input-field max-w-[140px] text-sm bg-white"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>Block {b.name}</option>
            ))}
          </select>
          <Link href="/admin/schools/new" className="btn-primary !w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap rounded-xl shadow-sm">
            + New School
          </Link>
        </div>
      </div>

      {/* Schools Table */}
      <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>School Name</th>
                <th>UDISE Code</th>
                <th>Block</th>
                <th>Correspondent</th>
                <th>Headmaster</th>
                <th>Teachers</th>
                <th>Students</th>
                <th>Docs</th>
                <th>Status</th>
                <th className="text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-slate-400">Loading schools...</td>
                </tr>
              ) : schools.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-slate-400">No schools found matching your search.</td>
                </tr>
              ) : (
                schools.map((school) => (
                  <tr key={school.id} className="hover:bg-slate-50/70 transition-colors">
                    <td>
                      <div>
                        <span className="font-bold text-slate-900 block text-sm">{school.name}</span>
                        {school.address && <span className="text-[11px] text-slate-400 block truncate max-w-xs">{school.address}</span>}
                      </div>
                    </td>
                    <td className="text-slate-600 font-mono text-xs">{school.udiseCode || '—'}</td>
                    <td><span className="badge badge-purple">Block {school.block.name}</span></td>
                    <td className="text-slate-800 font-medium text-xs">
                      {school.correspondentName ? (
                        <span className="text-blue-900 font-semibold">{school.correspondentName}</span>
                      ) : (
                        <span className="text-slate-400 italic">Not Assigned</span>
                      )}
                    </td>
                    <td className="text-slate-700 font-medium text-xs">
                      {school.headmaster?.name || <span className="text-slate-400 italic">Not Assigned</span>}
                    </td>
                    <td className="text-slate-800 font-semibold text-xs">{school._count.teachers}</td>
                    <td className="text-slate-800 font-semibold text-xs">{school._count.students}</td>
                    {/* DOC COLUMN BETWEEN STUDENT AND STATUS */}
                    <td>
                      <button
                        onClick={() => openSchoolDocs(school)}
                        className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 hover:scale-105 transition-all shadow-2xs"
                        title="Click to view & upload school documents"
                      >
                        📄 {school._count.schoolDocuments ?? 0} Docs
                      </button>
                    </td>
                    <td>
                      <span className={`badge ${school.isActive ? 'badge-green' : 'badge-red'}`}>
                        {school.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="text-right pr-4">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/schools/${school.id}`}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => openEditModal(school)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteSchool(school)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete School"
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

      {/* Edit School Modal */}
      {editingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit School</h3>
                <p className="text-xs text-slate-500">{editingSchool.name}</p>
              </div>
              <button
                onClick={() => setEditingSchool(null)}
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
                <label className="block font-semibold uppercase text-slate-600 mb-1">School Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Correspondent Name</label>
                <input
                  type="text"
                  placeholder="e.g. Rev. Fr. Correspondent"
                  value={editForm.correspondentName}
                  onChange={(e) => setEditForm({ ...editForm, correspondentName: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">UDISE Code</label>
                  <input
                    type="text"
                    value={editForm.udiseCode}
                    onChange={(e) => setEditForm({ ...editForm, udiseCode: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Official Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Address</label>
                <textarea
                  rows={2}
                  value={editForm.address}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSchool(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingEdit ? 'Saving Changes...' : 'Save School'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* School Documents Modal */}
      {viewDocsSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🏫</span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{viewDocsSchool.name}</h3>
                  <p className="text-xs text-slate-500">Official Institutional Documents & Compliance Records</p>
                </div>
              </div>
              <button
                onClick={() => setViewDocsSchool(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Upload Document to this School Section */}
            <form onSubmit={handleUploadSchoolDoc} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-1.5">
                <span>📤</span> Upload New School Document
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Fire Safety Certificate 2024"
                    value={uploadDocTitle}
                    onChange={(e) => setUploadDocTitle(e.target.value)}
                    className="input-field bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={uploadDocCategory}
                    onChange={(e) => setUploadDocCategory(e.target.value)}
                    className="input-field bg-white"
                  >
                    <option value="RECOGNITION_ORDER">Recognition Order</option>
                    <option value="NOC_FIRE">Fire Safety NOC</option>
                    <option value="NOC_HEALTH">Health & Sanitation NOC</option>
                    <option value="LAND_DOCUMENT">Land & Campus Document</option>
                    <option value="AFFILIATION_CERTIFICATE">Affiliation Certificate</option>
                    <option value="AUDIT_REPORT">Annual Audit Report</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="school-modal-doc-file"
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#0f2744] text-white hover:bg-[#1e40af] transition-colors shadow-2xs"
                  >
                    📁 Browse File...
                  </label>
                  <input
                    id="school-modal-doc-file"
                    type="file"
                    accept=".pdf,image/*,.doc,.docx"
                    className="hidden"
                    onChange={handleDocFileUpload}
                  />
                  {uploadDocFileName && (
                    <span className="text-xs text-slate-700 font-medium truncate max-w-[200px]">
                      {uploadDocFileName}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={uploadingDoc || !uploadDocFile}
                  className="btn-primary !w-auto px-4 py-1.5 text-xs font-bold rounded-lg disabled:opacity-50"
                >
                  {uploadingDoc ? 'Saving...' : '+ Upload Document'}
                </button>
              </div>
            </form>

            {/* List of Documents */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase text-slate-600 tracking-wider">
                Uploaded Records ({schoolDocs.length})
              </h4>
              {loadingDocs ? (
                <div className="py-8 text-center text-slate-400 text-xs">Loading school documents...</div>
              ) : schoolDocs.length === 0 ? (
                <div className="p-6 text-center text-slate-400 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <p className="text-2xl">📄</p>
                  <p className="font-semibold text-slate-700">No documents uploaded for this school yet</p>
                  <p className="text-[11px]">Upload recognition orders, safety certificates, or land records above.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                  {schoolDocs.map((doc: any) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xl">📄</span>
                        <div>
                          <p className="text-xs font-bold text-slate-800">{doc.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="badge badge-purple text-[10px]">{doc.category.replace(/_/g, ' ')}</span>
                            <span className="text-[11px] text-slate-400">
                              {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                            </span>
                            <span className="text-[11px] text-emerald-700 font-semibold">✓ Lifetime Valid</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={doc.title}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          Download / View
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewDocsSchool(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
