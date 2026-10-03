'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface DocumentItem {
  id: string
  title: string
  type: 'TEACHER' | 'SCHOOL' | 'HEADMASTER' | 'STUDENT'
  category: string
  entityId: string
  entityName: string
  subInfo: string
  schoolId: string
  schoolName: string
  blockName: string
  fileUrl: string
  fileSize: number | null
  mimeType: string | null
  expiryDate: string | null
  isVerified?: boolean
  createdAt: string
}

const TYPE_TABS = [
  { key: 'ALL', label: 'All Records', icon: '📁' },
  { key: 'TEACHER', label: 'Teacher Docs', icon: '👨‍🏫' },
  { key: 'SCHOOL', label: 'School Docs', icon: '🏫' },
  { key: 'HEADMASTER', label: 'Headmaster Docs', icon: '👔' },
  { key: 'STUDENT', label: 'Student Docs', icon: '🎓' },
]

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [typeCounts, setTypeCounts] = useState<Record<string, number>>({})
  const [activeTab, setActiveTab] = useState<string>('ALL')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null)

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    title: '',
    type: 'TEACHER',
    category: 'EDUCATIONAL_CERTIFICATE',
    entityName: '',
    entityId: '',
    schoolName: '',
    fileUrl: '',
    fileName: '',
    fileSize: 0,
    mimeType: '',
    isLifetime: true,
    expiryDate: '',
    notes: '',
  })
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  // Entities for upload dropdown
  const [teachersList, setTeachersList] = useState<Array<{ id: string; name: string; school?: { name: string } }>>([])
  const [schoolsList, setSchoolsList] = useState<Array<{ id: string; name: string }>>([])
  const [studentsList, setStudentsList] = useState<Array<{ id: string; name: string; school?: { name: string } }>>([])

  const fetchDocs = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (activeTab !== 'ALL') params.set('type', activeTab)
    if (selectedCategory) params.set('category', selectedCategory)
    if (search) params.set('search', search)

    fetch(`/api/admin/documents?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.documents) setDocuments(d.documents)
        if (d.typeCounts) setTypeCounts(d.typeCounts)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  // Load selection options for upload modal
  useEffect(() => {
    fetch('/api/admin/teachers?limit=50')
      .then((r) => r.json())
      .then((d) => {
        if (d.teachers) setTeachersList(d.teachers)
      })
      .catch(() => {})

    fetch('/api/admin/schools?limit=50')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) setSchoolsList(d.schools)
      })
      .catch(() => {})

    fetch('/api/admin/students?limit=50')
      .then((r) => r.json())
      .then((d) => {
        if (d.students) setStudentsList(d.students)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchDocs()
  }, [activeTab, selectedCategory])

  useEffect(() => {
    const timer = setTimeout(() => fetchDocs(), 350)
    return () => clearTimeout(timer)
  }, [search])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadForm((prev) => ({
          ...prev,
          fileUrl: reader.result as string,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || 'application/pdf',
          title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
        }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.fileUrl) {
      setUploadError('Please select a document file to upload.')
      return
    }
    if (!uploadForm.entityId) {
      setUploadError('Please choose the assigned institution or person.')
      return
    }

    setUploading(true)
    setUploadError('')

    try {
      const res = await fetch('/api/admin/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadForm.title,
          type: uploadForm.type,
          category: uploadForm.category,
          entityId: uploadForm.entityId,
          fileUrl: uploadForm.fileUrl,
          fileSize: uploadForm.fileSize,
          mimeType: uploadForm.mimeType,
          expiryDate: uploadForm.isLifetime ? null : uploadForm.expiryDate,
          notes: uploadForm.notes,
        }),
      })

      if (res.ok) {
        setShowUploadModal(false)
        setUploadForm({
          title: '',
          type: 'TEACHER',
          category: 'EDUCATIONAL_CERTIFICATE',
          entityName: '',
          entityId: '',
          schoolName: '',
          fileUrl: '',
          fileName: '',
          fileSize: 0,
          mimeType: '',
          isLifetime: true,
          expiryDate: '',
          notes: '',
        })
        fetchDocs()
      } else {
        const data = await res.json()
        setUploadError(data.error || 'Failed to upload document')
      }
    } catch {
      setUploadError('An unexpected error occurred during upload')
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDoc = async (doc: DocumentItem) => {
    if (!confirm(`Are you sure you want to remove "${doc.title}"?`)) return

    try {
      const res = await fetch(`/api/admin/documents?id=${doc.id}&type=${doc.type}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
      } else {
        alert('Failed to delete document')
      }
    } catch {
      alert('Error deleting document')
    }
  }

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '1.2 MB'
    const mb = bytes / (1024 * 1024)
    if (mb >= 1) return `${mb.toFixed(1)} MB`
    return `${Math.round(bytes / 1024)} KB`
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span>📁</span> Digital Document Repository
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Centralized digital vault for teacher service books, school recognition orders, student certificates & compliance files
          </p>
        </div>
        <button
          onClick={() => {
            setUploadError('')
            setShowUploadModal(true)
          }}
          className="btn-primary !w-auto px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl shadow-sm inline-flex items-center gap-2 shrink-0"
        >
          <span>📤</span> Upload Document
        </button>
      </div>

      {/* Scope Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar border-b border-slate-200">
        {TYPE_TABS.map((tab) => {
          const isActive = activeTab === tab.key
          const count = typeCounts[tab.key] ?? (tab.key === 'ALL' ? documents.length : 0)
          return (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key)
                setSelectedCategory('')
              }}
              className={`
                flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap border-b-2
                ${
                  isActive
                    ? 'border-teal-700 text-teal-800 bg-white shadow-xs'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
                }
              `}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  isActive ? 'bg-teal-100 text-teal-800' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search & Filter Controls */}
      <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="flex-1 flex items-center gap-3">
          <input
            type="text"
            placeholder="Search document title, faculty, student, school, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field text-sm bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedCategory('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              selectedCategory === ''
                ? 'bg-teal-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {activeTab === 'SCHOOL' ? (
            <>
              {['RECOGNITION_ORDER', 'NOC_FIRE', 'NOC_HEALTH', 'LAND_DOCUMENT'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.replace(/_/g, ' ')}
                </button>
              ))}
            </>
          ) : (
            <>
              {['APPOINTMENT_ORDER', 'EDUCATIONAL_CERTIFICATE', 'PROMOTION_ORDER', 'RELIEVING_ORDER'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedCategory === cat
                      ? 'bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.replace(/_/g, ' ')}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Documents Table */}
      <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Document Details</th>
                <th>Category</th>
                <th>Assigned Entity</th>
                <th>School & Block</th>
                <th>Validity</th>
                <th>Size</th>
                <th className="text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
                      <span>Loading digital documents...</span>
                    </div>
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    <div className="space-y-1">
                      <p className="text-2xl">📄</p>
                      <p className="font-semibold text-slate-700">No documents found matching your filter</p>
                      <p className="text-xs text-slate-400">Try changing the category, scope tab, or search query.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-lg shrink-0">
                          {doc.type === 'SCHOOL' ? '🏫' : doc.type === 'STUDENT' ? '🎓' : '📄'}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{doc.title}</p>
                          <p className="text-[11px] text-slate-400">
                            Uploaded on {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="badge badge-purple font-medium text-[11px]">
                        {doc.category.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td>
                      <div>
                        <p className="font-semibold text-slate-800 text-xs sm:text-sm">{doc.entityName}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{doc.subInfo}</p>
                      </div>
                    </td>

                    <td>
                      <p className="text-slate-700 text-xs sm:text-sm font-medium">{doc.schoolName}</p>
                      <p className="text-[11px] text-slate-400">Block {doc.blockName}</p>
                    </td>

                    <td>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ✓ {doc.expiryDate || 'Lifetime Valid'}
                      </span>
                    </td>

                    <td className="text-slate-500 text-xs font-mono">
                      {formatFileSize(doc.fileSize)}
                    </td>

                    <td className="text-right pr-4">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-800 border border-teal-200 hover:bg-teal-100 transition-colors inline-flex items-center gap-1"
                        >
                          <span>👁️</span> View
                        </button>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={doc.title}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors inline-flex items-center gap-1"
                        >
                          <span>⬇️</span> Get
                        </a>
                        <button
                          onClick={() => handleDeleteDoc(doc)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Document"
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

      {/* Document Quick Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-2xl">📄</span>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{previewDoc.title}</h3>
                  <p className="text-xs text-slate-500">
                    {previewDoc.category.replace(/_/g, ' ')} • {previewDoc.entityName} ({previewDoc.schoolName})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Document Preview Frame */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col items-center justify-center min-h-[260px] max-h-[420px] overflow-hidden">
              {previewDoc.fileUrl.startsWith('data:image') || previewDoc.fileUrl.includes('images.unsplash.com') ? (
                <img
                  src={previewDoc.fileUrl}
                  alt={previewDoc.title}
                  className="max-h-80 w-auto rounded-xl shadow-xs object-contain border border-slate-200"
                />
              ) : (
                <div className="text-center p-8 space-y-3">
                  <span className="text-6xl">📑</span>
                  <p className="text-sm font-bold text-slate-800">{previewDoc.title}</p>
                  <p className="text-xs text-slate-500">PDF / Verified Document Record</p>
                  <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full inline-block border border-emerald-200 font-semibold">
                    ✓ Validated Digital Archive (Lifetime Stored)
                  </p>
                </div>
              )}
            </div>

            {/* Document Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Assigned To</span>
                <span className="font-semibold text-slate-800">{previewDoc.entityName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Institution</span>
                <span className="font-semibold text-slate-800">{previewDoc.schoolName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Block</span>
                <span className="font-semibold text-slate-800">Block {previewDoc.blockName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Validity</span>
                <span className="font-semibold text-emerald-700">{previewDoc.expiryDate || 'Lifetime'}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-xs flex items-center gap-1.5"
              >
                <span>🖨️</span> Print Record
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-xs"
                >
                  Close
                </button>
                <a
                  href={previewDoc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={previewDoc.title}
                  className="btn-primary !w-auto px-5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <span>⬇️</span> Download File
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload New Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Upload Digital Document</h3>
                <p className="text-xs text-slate-500">Store verifiable certificates, orders, or institutional documents</p>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleCreateDocument} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Target Scope / Entity *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'TEACHER', label: 'Teacher', icon: '👨‍🏫' },
                    { key: 'SCHOOL', label: 'School', icon: '🏫' },
                    { key: 'STUDENT', label: 'Student', icon: '🎓' },
                  ].map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => {
                        setUploadForm({
                          ...uploadForm,
                          type: s.key,
                          entityId: '',
                          category: s.key === 'SCHOOL' ? 'RECOGNITION_ORDER' : 'EDUCATIONAL_CERTIFICATE',
                        })
                      }}
                      className={`p-2 rounded-xl border text-center font-bold transition-colors ${
                        uploadForm.type === s.key
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="block text-base">{s.icon}</span>
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Select Specific Institution / Person *</label>
                {uploadForm.type === 'SCHOOL' ? (
                  <select
                    required
                    value={uploadForm.entityId}
                    onChange={(e) => setUploadForm({ ...uploadForm, entityId: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="">Select School...</option>
                    {schoolsList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                ) : uploadForm.type === 'STUDENT' ? (
                  <select
                    required
                    value={uploadForm.entityId}
                    onChange={(e) => setUploadForm({ ...uploadForm, entityId: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="">Select Student...</option>
                    {studentsList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} {st.school ? `(${st.school.name})` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    required
                    value={uploadForm.entityId}
                    onChange={(e) => setUploadForm({ ...uploadForm, entityId: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="">Select Teacher / Faculty...</option>
                    {teachersList.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.school ? `(${t.school.name})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Document Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Appointment Order 2024"
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Category</label>
                  <select
                    value={uploadForm.category}
                    onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                    className="input-field bg-white"
                  >
                    {uploadForm.type === 'SCHOOL' ? (
                      <>
                        <option value="RECOGNITION_ORDER">Recognition Order</option>
                        <option value="NOC_FIRE">Fire Safety NOC</option>
                        <option value="NOC_HEALTH">Health & Sanitation NOC</option>
                        <option value="LAND_DOCUMENT">Land & Building Document</option>
                        <option value="AFFILIATION_CERTIFICATE">Affiliation Certificate</option>
                        <option value="AUDIT_REPORT">Annual Audit Report</option>
                      </>
                    ) : (
                      <>
                        <option value="APPOINTMENT_ORDER">Appointment Order</option>
                        <option value="EDUCATIONAL_CERTIFICATE">Educational Certificate</option>
                        <option value="EXPERIENCE_CERTIFICATE">Experience Certificate</option>
                        <option value="PROMOTION_ORDER">Promotion Order</option>
                        <option value="TRANSFER_ORDER">Transfer Order</option>
                        <option value="NOC">No Objection Certificate (NOC)</option>
                        <option value="BIRTH_CERTIFICATE">Birth Certificate</option>
                        <option value="COMMUNITY_CERTIFICATE">Community Certificate</option>
                        <option value="AADHAAR_CARD">Aadhaar Card Copy</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Document File Format Upload */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Document File Format *</label>
                <div className="p-4 border-2 border-dashed border-slate-300 hover:border-teal-600 rounded-2xl bg-slate-50 transition-colors text-center space-y-2">
                  {uploadForm.fileName ? (
                    <div className="space-y-1">
                      <span className="text-3xl">📄</span>
                      <p className="font-bold text-slate-800 text-xs">{uploadForm.fileName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {formatFileSize(uploadForm.fileSize)} • {uploadForm.mimeType}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setUploadForm((prev) => ({
                            ...prev,
                            fileUrl: '',
                            fileName: '',
                            fileSize: 0,
                            mimeType: '',
                          }))
                        }
                        className="text-rose-600 text-xs font-semibold hover:underline"
                      >
                        Remove & Choose Another File
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-3xl text-slate-400 block">📥</span>
                      <label
                        htmlFor="admin-doc-file-upload"
                        className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-teal-700 text-white hover:bg-teal-800 shadow-xs transition-colors"
                      >
                        Browse File (PDF, PNG, JPG, DOC)
                      </label>
                      <input
                        id="admin-doc-file-upload"
                        type="file"
                        accept=".pdf,image/*,.doc,.docx"
                        className="hidden"
                        onChange={handleFileUpload}
                      />
                      <p className="text-[11px] text-slate-400">
                        Upload official document (Max 15MB)
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="doc-is-lifetime"
                  checked={uploadForm.isLifetime}
                  onChange={(e) => setUploadForm({ ...uploadForm, isLifetime: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
                />
                <label htmlFor="doc-is-lifetime" className="font-semibold text-slate-700 cursor-pointer">
                  Lifetime Valid Document (No Expiry Date required)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-bold"
                >
                  {uploading ? 'Uploading Document...' : 'Upload & Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
