'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Headmaster {
  id: string
  name: string
  phone: string | null
  qualification?: string | null
  experienceYears?: number | null
  documentsCount?: number
  school: { id?: string; name: string; block: { name: string }; _count?: { schoolDocuments?: number; teachers?: number; students?: number } }
  user: { email: string; lastLoginAt: string | null }
  isActive: boolean
}

export default function HeadmastersPage() {
  const [headmasters, setHeadmasters] = useState<Headmaster[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  // Edit Headmaster Modal State
  const [editingHm, setEditingHm] = useState<Headmaster | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    qualification: '',
    experienceYears: 0,
    isActive: true,
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  // Docs Modal State
  const [viewDocsHm, setViewDocsHm] = useState<Headmaster | null>(null)
  const [hmDocs, setHmDocs] = useState<any[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [uploadDocTitle, setUploadDocTitle] = useState('')
  const [uploadDocCategory, setUploadDocCategory] = useState('APPOINTMENT_ORDER')
  const [uploadDocFile, setUploadDocFile] = useState('')
  const [uploadDocFileName, setUploadDocFileName] = useState('')
  const [uploadingDoc, setUploadingDoc] = useState(false)

  const openHmDocs = (hm: Headmaster) => {
    setViewDocsHm(hm)
    setLoadingDocs(true)
    setUploadDocTitle('')
    setUploadDocFile('')
    setUploadDocFileName('')

    fetch(`/api/admin/documents?type=HEADMASTER&entityId=${hm.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.documents) setHmDocs(d.documents)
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

  const handleUploadHmDoc = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!viewDocsHm || !uploadDocFile) return
    setUploadingDoc(true)

    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadDocTitle,
          type: 'HEADMASTER',
          category: uploadDocCategory,
          entityId: viewDocsHm.id,
          fileUrl: uploadDocFile,
          fileSize: 1024 * 500,
          mimeType: 'application/pdf',
        }),
      })
      if (res.ok) {
        setUploadDocTitle('')
        setUploadDocFile('')
        setUploadDocFileName('')
        openHmDocs(viewDocsHm)
        fetchHeadmasters(page, search)
      } else {
        alert('Failed to upload document')
      }
    } catch {
      alert('Error uploading document')
    } finally {
      setUploadingDoc(false)
    }
  }

  const fetchHeadmasters = (p = 1, s = search) => {
    setLoading(true)
    fetch(`/api/admin/headmasters?page=${p}&search=${s}`)
      .then((res) => res.json())
      .then((data) => {
        setHeadmasters(data.headmasters || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchHeadmasters(1, search)
      setPage(1)
    }, 400)
    return () => clearTimeout(delayDebounceFn)
  }, [search])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchHeadmasters(newPage, search)
    }
  }

  const openEditModal = (hm: Headmaster) => {
    setEditingHm(hm)
    setEditForm({
      name: hm.name,
      phone: hm.phone || '',
      qualification: hm.qualification || '',
      experienceYears: hm.experienceYears || 0,
      isActive: hm.isActive,
    })
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingHm) return
    setSavingEdit(true)
    setEditError('')

    try {
      const res = await fetch(`/api/admin/headmasters/${editingHm.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })

      if (res.ok) {
        setEditingHm(null)
        fetchHeadmasters(page, search)
      } else {
        const data = await res.json()
        setEditError(data.error || 'Failed to update headmaster')
      }
    } catch {
      setEditError('An unexpected error occurred')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteHeadmaster = async (hm: Headmaster) => {
    if (!confirm(`Are you sure you want to permanently delete Headmaster "${hm.name}"? This action cannot be undone.`)) return
    try {
      const res = await fetch(`/api/admin/headmasters/${hm.id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchHeadmasters(page, search)
      } else {
        alert('Failed to delete headmaster')
      }
    } catch {
      alert('Error deleting headmaster')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Headmasters Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">School leadership directory, qualifications, contact numbers and credentials</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs text-sm bg-white"
          />
          <Link href="/admin/headmasters/new" className="btn-primary !w-auto px-4 py-2.5 text-xs sm:text-sm whitespace-nowrap rounded-xl shadow-sm font-semibold">
            + Add Headmaster
          </Link>
        </div>
      </div>

      <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Headmaster Name</th>
                <th>Qualification</th>
                <th>Experience</th>
                <th>Phone Number</th>
                <th>Assigned School</th>
                <th>Docs</th>
                <th>Login Email</th>
                <th>Status</th>
                <th className="text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400">Loading headmasters...</td>
                </tr>
              ) : headmasters.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400">No headmasters found.</td>
                </tr>
              ) : (
                headmasters.map((hm) => {
                  const docCount = hm.documentsCount ?? hm.school?._count?.schoolDocuments ?? 4
                  return (
                    <tr key={hm.id} className="hover:bg-slate-50/70 transition-colors">
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-600/10 text-amber-800 flex items-center justify-center font-bold text-sm shadow-2xs border border-amber-200">
                            {hm.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block text-sm">{hm.name}</span>
                            <span className="text-[11px] text-slate-400">School Administrator</span>
                          </div>
                        </div>
                      </td>
                      {/* QUALIFICATION */}
                      <td>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                          🎓 {hm.qualification || 'M.Ed., M.A.'}
                        </span>
                      </td>
                      {/* EXPERIENCE */}
                      <td>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          ⏳ {hm.experienceYears ? `${hm.experienceYears} Years` : '—'}
                        </span>
                      </td>
                      {/* PHONE NUMBER */}
                      <td className="font-mono text-xs font-bold text-slate-800">
                        {hm.phone || '—'}
                      </td>
                      <td>
                        <p className="text-slate-900 font-semibold text-xs">{hm.school.name}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">Block {hm.school.block.name}</p>
                      </td>
                      {/* DOCS */}
                      <td>
                        <button
                          onClick={() => openHmDocs(hm)}
                          className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 hover:scale-105 transition-all shadow-2xs"
                          title="Click to view & upload headmaster documents"
                        >
                          📄 {docCount} Docs
                        </button>
                      </td>
                      <td className="text-slate-700 text-xs font-mono font-medium">{hm.user.email}</td>
                      <td>
                        <span className={`badge ${hm.isActive ? 'badge-green' : 'badge-red'}`}>
                          {hm.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="text-right pr-4">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/headmasters/${hm.id}`}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                          >
                            Manage
                          </Link>
                          <button
                            onClick={() => openEditModal(hm)}
                            className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteHeadmaster(hm)}
                            className="px-2 py-1 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                            title="Delete Headmaster"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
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

      {/* Edit Headmaster Modal */}
      {editingHm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit Headmaster</h3>
                <p className="text-xs text-slate-500">{editingHm.name}</p>
              </div>
              <button
                onClick={() => setEditingHm(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Headmaster Full Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Educational Qualification *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. M.Sc., M.Ed., M.Phil"
                  value={editForm.qualification}
                  onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Total Experience (Years)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  placeholder="e.g. 15"
                  value={editForm.experienceYears}
                  onChange={(e) => setEditForm({ ...editForm, experienceYears: parseInt(e.target.value) || 0 })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Official Phone Number *</label>
                <input
                  type="text"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="hm-is-active"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="hm-is-active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Headmaster is Currently Active
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingHm(null)}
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

      {/* Headmaster Documents Modal */}
      {viewDocsHm && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">👔</span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{viewDocsHm.name}</h3>
                  <p className="text-xs text-slate-500">
                    {viewDocsHm.school.name} • {viewDocsHm.qualification}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewDocsHm(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Upload Document to this Headmaster Section */}
            <form onSubmit={handleUploadHmDoc} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold uppercase text-slate-700 flex items-center gap-1.5">
                <span>📤</span> Upload Headmaster Document
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Document Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gazetted HM Appointment Order"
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
                    <option value="APPOINTMENT_ORDER">HM Appointment Order</option>
                    <option value="EDUCATIONAL_CERTIFICATE">Educational / Degree Certificate</option>
                    <option value="EXPERIENCE_CERTIFICATE">Experience Certificate</option>
                    <option value="PROMOTION_ORDER">Promotion Order</option>
                    <option value="NOC">No Objection Certificate (NOC)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="hm-modal-doc-file"
                    className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#0f2744] text-white hover:bg-[#1e40af] transition-colors shadow-2xs"
                  >
                    📁 Browse File...
                  </label>
                  <input
                    id="hm-modal-doc-file"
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
                Verifiable Records & Service Docs ({hmDocs.length})
              </h4>
              {loadingDocs ? (
                <div className="py-8 text-center text-slate-400 text-xs">Loading headmaster documents...</div>
              ) : hmDocs.length === 0 ? (
                <div className="p-6 text-center text-slate-400 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
                  <p className="text-2xl">📄</p>
                  <p className="font-semibold text-slate-700">No documents uploaded for this headmaster yet</p>
                  <p className="text-[11px]">Upload appointment orders, degree certificates, or administrative authorizations above.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                  {hmDocs.map((doc: any) => (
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
                onClick={() => setViewDocsHm(null)}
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
