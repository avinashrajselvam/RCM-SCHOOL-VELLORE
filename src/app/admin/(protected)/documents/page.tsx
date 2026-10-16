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
  blockId?: string
  blockName: string
  fileUrl: string
  fileSize: number | null
  mimeType: string | null
  expiryDate: string | null
  isVerified?: boolean
  createdAt: string
}

interface BlockOption {
  id: string
  name: string
  _count?: { schools: number }
}

interface SchoolOption {
  id: string
  name: string
  udiseCode?: string | null
  blockId?: string
  block?: { id?: string; name: string }
}

interface TeacherOption {
  id: string
  name: string
  employeeId?: string
  assignments?: Array<{ school?: { id: string; name: string; block?: { id?: string; name: string } } }>
}

interface StudentOption {
  id: string
  name: string
  admissionNo?: string
  class?: string
  school?: { id: string; name: string; block?: { id?: string; name: string } }
}

const TYPE_TABS = [
  { key: 'ALL', label: 'All Records', icon: '📁' },
  { key: 'TEACHER', label: 'Teacher Docs', icon: '👨‍🏫' },
  { key: 'SCHOOL', label: 'School Docs', icon: '🏫' },
  { key: 'STUDENT', label: 'Student Docs', icon: '🎓' },
]

export const TEACHER_DOC_CATEGORIES = [
  { value: 'APPOINTMENT_ORDER', label: 'Appointment Order' },
  { value: 'EDUCATIONAL_CERTIFICATE', label: 'Education Certificate' },
  { value: 'TRANSFER_CERTIFICATE', label: 'Transfer Certificate' },
  { value: 'PROMOTION_CERTIFICATE', label: 'Promotion Certificate' },
  { value: 'BIRTH_CERTIFICATE', label: 'Birth Certificate' },
  { value: 'COMMUNITY_CERTIFICATE', label: 'Community Certificate' },
  { value: 'AADHAAR_CARD', label: 'Aadhar' },
  { value: 'PAN_CARD', label: 'PAN Card' },
  { value: 'TET_QUALIFY_CERTIFICATE', label: 'TET Qualify Certificate' },
  { value: 'OTHER', label: 'Others / Special Orders' },
]

export const formatDocumentCategory = (cat?: string) => {
  if (!cat) return 'General Document'
  const map: Record<string, string> = {
    APPOINTMENT_ORDER: 'Appointment Order',
    EDUCATIONAL_CERTIFICATE: 'Education Certificate',
    TRANSFER_CERTIFICATE: 'Transfer Certificate',
    TRANSFER_ORDER: 'Transfer Certificate',
    PROMOTION_CERTIFICATE: 'Promotion Certificate',
    PROMOTION_ORDER: 'Promotion Certificate',
    BIRTH_CERTIFICATE: 'Birth Certificate',
    COMMUNITY_CERTIFICATE: 'Community Certificate',
    AADHAAR_CARD: 'Aadhar',
    AADHAR_CARD: 'Aadhar',
    PAN_CARD: 'PAN Card',
    TET_QUALIFY_CERTIFICATE: 'TET Qualify Certificate',
    TET_CERTIFICATE: 'TET Qualify Certificate',
    OTHER: 'Others / Special Orders',
    SPECIAL_ORDERS: 'Others / Special Orders',
    OTHERS_SPECIAL_ORDERS: 'Others / Special Orders',
    RECOGNITION_ORDER: 'Recognition Order',
    AFFILIATION_CERTIFICATE: 'Affiliation Certificate',
    NOC_FIRE: 'Fire Safety NOC',
    NOC_HEALTH: 'Health & Sanitation NOC',
    LAND_DOCUMENT: 'Land & Building Document',
    AUDIT_REPORT: 'Annual Audit Report',
    EB_CARD: 'EB Card Record',
    SCHOOL_BLUEPRINT: 'Building Blue Print',
    BUILDING_PLAN: 'Building Safety Certificate',
    INFRASTRUCTURE_DETAILS: 'Infrastructure Record',
  }
  return map[cat] || cat.replace(/_/g, ' ')
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [typeCounts, setTypeCounts] = useState<Record<string, number>>({})
  const [activeTab, setActiveTab] = useState<string>('ALL')
  const [selectedBlock, setSelectedBlock] = useState<string>('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  // Selection entities for upload and filters
  const [blocksList, setBlocksList] = useState<BlockOption[]>([])
  const [schoolsList, setSchoolsList] = useState<SchoolOption[]>([])
  const [teachersList, setTeachersList] = useState<TeacherOption[]>([])
  const [studentsList, setStudentsList] = useState<StudentOption[]>([])

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null)

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploadBlock, setUploadBlock] = useState<string>('') // Selected block in modal
  const [uploadSchool, setUploadSchool] = useState<string>('') // Selected school in modal
  const [uploadForm, setUploadForm] = useState({
    title: '',
    type: 'TEACHER',
    category: 'APPOINTMENT_ORDER',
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

  // Passkey Security Gatekeeper State
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [passkeyInput, setPasskeyInput] = useState('')
  const [passkeyError, setPasskeyError] = useState('')
  const [showPasskey, setShowPasskey] = useState(false)
  const [showChangeKeyModal, setShowChangeKeyModal] = useState(false)
  const [newPasskey, setNewPasskey] = useState('')
  const [keySuccess, setKeySuccess] = useState('')

  // Check session unlock status on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const unlocked = sessionStorage.getItem('rcm_admin_docs_unlocked') === 'true'
      if (unlocked) {
        setIsUnlocked(true)
      }
    }
  }, [])

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    setPasskeyError('')
    const input = passkeyInput.trim()
    const customKey = typeof window !== 'undefined' ? localStorage.getItem('rcm_admin_docs_passkey') : null
    const validKeys = [
      customKey,
      'rcm@2026',
      'RCM@2026',
      'rcm2026',
      'Admin@123',
      'admin@123',
      '123456',
      'rcmdocs',
    ].filter(Boolean)

    if (validKeys.includes(input)) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('rcm_admin_docs_unlocked', 'true')
      }
      setIsUnlocked(true)
      setPasskeyInput('')
    } else {
      setPasskeyError('Invalid passkey. Access denied.')
    }
  }

  const handleLock = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('rcm_admin_docs_unlocked')
    }
    setIsUnlocked(false)
    setPasskeyInput('')
    setPasskeyError('')
  }

  const handleChangePasskey = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPasskey.trim() || newPasskey.trim().length < 4) {
      setPasskeyError('New passkey must be at least 4 characters long')
      return
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('rcm_admin_docs_passkey', newPasskey.trim())
    }
    setKeySuccess('Security passkey updated successfully!')
    setTimeout(() => {
      setShowChangeKeyModal(false)
      setKeySuccess('')
      setNewPasskey('')
    }, 1500)
  }

  const fetchDocs = () => {
    if (!isUnlocked) return
    setLoading(true)
    const params = new URLSearchParams()
    if (activeTab !== 'ALL') params.set('type', activeTab)
    if (selectedBlock) params.set('blockName', selectedBlock)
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

  useEffect(() => {
    if (isUnlocked) {
      fetchDocs()
    }
  }, [isUnlocked, activeTab, selectedBlock, selectedCategory])

  // Load selection options for upload modal & block filters
  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocksList(d.blocks)
      })
      .catch(() => {})

    fetch('/api/admin/schools?limit=200')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) setSchoolsList(d.schools)
      })
      .catch(() => {})

    fetch('/api/admin/teachers?limit=200')
      .then((r) => r.json())
      .then((d) => {
        if (d.teachers) setTeachersList(d.teachers)
      })
      .catch(() => {})

    fetch('/api/admin/students?limit=200')
      .then((r) => r.json())
      .then((d) => {
        if (d.students) setStudentsList(d.students)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchDocs()
  }, [activeTab, selectedBlock, selectedCategory])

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
          category: 'APPOINTMENT_ORDER',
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
    if (!confirm(`Are you sure you want to permanently delete document "${doc.title}"?`)) return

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

  // Filter entities in the modal by the selected uploadBlock and uploadSchool
  const modalSchools = uploadBlock
    ? schoolsList.filter((s) => s.block?.name === uploadBlock || s.blockId === uploadBlock || s.block?.id === uploadBlock)
    : schoolsList

  const modalTeachers = teachersList.filter((t) => {
    const sc = t.assignments?.[0]?.school
    if (uploadBlock && !(sc?.block?.name === uploadBlock || sc?.block?.id === uploadBlock)) {
      return false
    }
    if (uploadSchool && sc?.id !== uploadSchool) {
      return false
    }
    return true
  })

  const modalStudents = studentsList.filter((st) => {
    const sc = st.school
    if (uploadBlock && !(sc?.block?.name === uploadBlock || sc?.block?.id === uploadBlock)) {
      return false
    }
    if (uploadSchool && sc?.id !== uploadSchool) {
      return false
    }
    return true
  })

  if (!isUnlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="card-clean max-w-md w-full p-8 rounded-3xl border border-slate-200 shadow-xl bg-white text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 mx-auto flex items-center justify-center text-3xl shadow-xs">
            🔐
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Confidential Documents Vault</h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              This repository contains government recognition orders, staff appointments, and confidential diocesan credentials. Please enter your Admin Passkey to proceed.
            </p>
          </div>

          {passkeyError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {passkeyError}
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4 text-left">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                Security Passkey / PIN
              </label>
              <div className="relative">
                <input
                  type={showPasskey ? 'text' : 'password'}
                  required
                  placeholder="Enter Passkey"
                  value={passkeyInput}
                  onChange={(e) => {
                    setPasskeyInput(e.target.value)
                    setPasskeyError('')
                  }}
                  className="input-field pr-10 font-mono text-sm tracking-wider"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPasskey(!showPasskey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  {showPasskey ? '🙈' : '👁️'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 flex items-center justify-between">
                <span>Default Passkey: <code className="text-blue-700 font-bold font-mono">rcm@2026</code></span>
                <span className="text-[10px] text-slate-400">or admin@123 / 123456</span>
              </p>
            </div>

            <button
              type="submit"
              className="btn-primary w-full !py-2.5 rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-2"
            >
              <span>🔓</span> Unlock Documents Repository
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span>📁</span> Digital Document Repository
            <span className="badge badge-green text-[10px] font-bold">Unlocked</span>
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Centralized digital vault for teacher certificates, school recognition orders, student credentials & institutional records
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            onClick={() => setShowChangeKeyModal(true)}
            className="btn-secondary !w-auto px-3.5 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
            title="Change Security Passkey"
          >
            <span>🔑</span> Passkey
          </button>
          <button
            onClick={handleLock}
            className="btn-secondary !w-auto px-3.5 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 text-amber-700 border-amber-200 hover:bg-amber-50"
            title="Lock Documents Vault"
          >
            <span>🔒</span> Lock
          </button>
          <button
            onClick={() => {
              setUploadError('')
              setUploadBlock('')
              setUploadSchool('')
              setShowUploadModal(true)
            }}
            className="btn-primary !w-auto px-5 py-2 text-xs sm:text-sm font-semibold rounded-xl shadow-sm inline-flex items-center gap-2"
          >
            <span>📤</span> Upload Document
          </button>
        </div>
      </div>

      {/* Scope Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar border-b border-slate-200">
        {TYPE_TABS.map((tab) => {
          const isActive = activeTab === tab.key
          const count = typeCounts[tab.key] ?? (tab.key === 'ALL' ? documents.length : 0)
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-[#0f2744] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search, Block & Category Filter Controls */}
      <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 border border-slate-200 shadow-2xs">
        <div className="relative flex-1 w-full">
          <span className="absolute left-3.5 top-2.5 text-slate-400 text-sm">🔍</span>
          <input
            type="text"
            placeholder="Search documents by title, person name, employee ID, or school..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field !pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full md:w-auto">
          {/* Administrative Block Dropdown (List Wise) */}
          <select
            value={selectedBlock}
            onChange={(e) => setSelectedBlock(e.target.value)}
            className="input-field text-xs bg-white !w-full sm:!w-48 font-semibold"
          >
            <option value="">All Administrative Blocks</option>
            {blocksList.map((b) => (
              <option key={b.id} value={b.name}>
                Block {b.name} {b._count ? `(${b._count.schools} schools)` : ''}
              </option>
            ))}
          </select>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="input-field text-xs bg-white !w-full sm:!w-52"
          >
            <option value="">All Categories</option>
            <optgroup label="Teacher Document Categories">
              {TEACHER_DOC_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="School Document Categories">
              <option value="RECOGNITION_ORDER">Recognition Order</option>
              <option value="AFFILIATION_CERTIFICATE">Affiliation Certificate</option>
              <option value="NOC_FIRE">Fire Safety NOC</option>
              <option value="NOC_HEALTH">Health NOC</option>
              <option value="LAND_DOCUMENT">Land Document</option>
              <option value="AUDIT_REPORT">Audit Report</option>
            </optgroup>
          </select>

          {(selectedBlock || selectedCategory || search) && (
            <button
              onClick={() => {
                setSelectedBlock('')
                setSelectedCategory('')
                setSearch('')
              }}
              className="px-3 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl whitespace-nowrap transition-colors"
              title="Reset all filters"
            >
              Reset ✕
            </button>
          )}
        </div>
      </div>

      {/* Documents Table List */}
      <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-2xs">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Document Details</th>
                <th>Category</th>
                <th>Target Person / Entity</th>
                <th>School & Block</th>
                <th>Validity</th>
                <th className="text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 text-xs">
                    Loading digital documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 text-xs">
                    No documents found matching the selected filters.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-center justify-center text-lg flex-shrink-0 shadow-2xs">
                          {doc.type === 'SCHOOL' ? '🏫' : doc.type === 'STUDENT' ? '🎓' : '📄'}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block text-xs sm:text-sm">{doc.title}</span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {formatFileSize(doc.fileSize)} • {doc.mimeType?.split('/')[1]?.toUpperCase() || 'PDF'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue text-[10px]">
                        {formatDocumentCategory(doc.category)}
                      </span>
                    </td>
                    <td>
                      <p className="font-bold text-slate-900 text-xs">{doc.entityName}</p>
                      <p className="text-[11px] text-slate-500">{doc.subInfo}</p>
                    </td>
                    <td>
                      <p className="font-medium text-slate-800 text-xs">{doc.schoolName}</p>
                      <span className="inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200">
                        Block {doc.blockName}
                      </span>
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        ✓ {doc.expiryDate || 'Lifetime Valid'}
                      </span>
                    </td>
                    <td className="text-right pr-4">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          👁️ View
                        </button>
                        <button
                          onClick={() => handleDeleteDoc(doc)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg text-red-600 hover:bg-red-50 transition-colors"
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

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{previewDoc.title}</h3>
                <p className="text-xs text-slate-500">Block {previewDoc.blockName} • {previewDoc.schoolName}</p>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-2 gap-3">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Document Type</span>
                <span className="font-semibold text-slate-800">{previewDoc.type} Document</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Target Person / School</span>
                <span className="font-semibold text-slate-800">{previewDoc.entityName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Institution</span>
                <span className="font-semibold text-slate-800">{previewDoc.schoolName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Administrative Block</span>
                <span className="font-semibold text-blue-900">Block {previewDoc.blockName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Validity</span>
                <span className="font-semibold text-emerald-700">{previewDoc.expiryDate || 'Lifetime Valid'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Uploaded Date</span>
                <span className="font-semibold text-slate-800">
                  {new Date(previewDoc.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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
      )}

      {/* UPLOAD DOCUMENT MODAL WITH BLOCK & SCHOOL SELECTION */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Upload Digital Document</h3>
                <p className="text-xs text-slate-500">Store verifiable certificates, orders, or institutional records</p>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleCreateDocument} className="space-y-4 text-xs">
              {/* STEP 1: TARGET SCOPE / ENTITY */}
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px]">
                  Step 1: Choose Target Scope / Entity *
                </label>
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
                        setUploadBlock('')
                        setUploadSchool('')
                        setUploadForm({
                          ...uploadForm,
                          type: s.key,
                          entityId: '',
                          category: s.key === 'SCHOOL' ? 'RECOGNITION_ORDER' : s.key === 'STUDENT' ? 'BIRTH_CERTIFICATE' : 'APPOINTMENT_ORDER',
                        })
                      }}
                      className={`p-2.5 rounded-xl border text-center font-bold transition-all ${
                        uploadForm.type === s.key
                          ? 'bg-[#0f2744] text-white border-[#0f2744] shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="block text-base">{s.icon}</span>
                      <span className="text-xs">{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* STEP 2: SELECT ADMINISTRATIVE BLOCK (LIST WISE) */}
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px] flex items-center justify-between">
                  <span>Step 2: Administrative Block (List)</span>
                  <span className="text-[10px] text-blue-700 font-bold lowercase">filters institutions</span>
                </label>
                <select
                  value={uploadBlock}
                  onChange={(e) => {
                    const b = e.target.value
                    setUploadBlock(b)
                    setUploadSchool('')
                    setUploadForm((prev) => ({ ...prev, entityId: '' }))
                  }}
                  className="input-field bg-white font-semibold text-xs"
                >
                  <option value="">All Blocks (Show all institutions)</option>
                  {blocksList.map((b) => (
                    <option key={b.id} value={b.name}>
                      Block {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* STEP 3 & 4: SCHOOL & SPECIFIC ENTITY SELECTION */}
              {uploadForm.type === 'SCHOOL' ? (
                /* FOR SCHOOL: SELECT TARGET SCHOOL DIRECTLY */
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px] flex items-center justify-between">
                    <span>Step 3: Select School Name *</span>
                    {uploadBlock && <span className="text-blue-700 font-bold text-[10px]">Block {uploadBlock}</span>}
                  </label>
                  <select
                    required
                    value={uploadForm.entityId}
                    onChange={(e) => {
                      const scId = e.target.value
                      setUploadSchool(scId)
                      setUploadForm((prev) => ({ ...prev, entityId: scId }))
                    }}
                    className="input-field bg-white font-semibold text-xs"
                  >
                    <option value="">
                      {modalSchools.length === 0
                        ? `No schools found in Block ${uploadBlock}`
                        : `Select School ${uploadBlock ? `in Block ${uploadBlock}` : ''}...`}
                    </option>
                    {modalSchools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.udiseCode ? `(${s.udiseCode})` : ''} {s.block ? `— Block ${s.block.name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                /* FOR TEACHER & STUDENT: STEP 3 SCHOOL (FILTER) THEN STEP 4 PERSON */
                <>
                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px] flex items-center justify-between">
                      <span>Step 3: School Name (List)</span>
                      <span className="text-[10px] text-blue-700 font-bold lowercase">
                        filters {uploadForm.type === 'TEACHER' ? 'faculty' : 'students'}
                      </span>
                    </label>
                    <select
                      value={uploadSchool}
                      onChange={(e) => {
                        const scId = e.target.value
                        setUploadSchool(scId)
                        setUploadForm((prev) => ({ ...prev, entityId: '' }))
                      }}
                      className="input-field bg-white font-semibold text-xs"
                    >
                      <option value="">
                        All Schools {uploadBlock ? `in Block ${uploadBlock}` : '(Show all institutions)'}
                      </option>
                      {modalSchools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} {s.udiseCode ? `(${s.udiseCode})` : ''} {s.block ? `— Block ${s.block.name}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px] flex items-center justify-between">
                      <span>Step 4: Select Specific {uploadForm.type === 'STUDENT' ? 'Student' : 'Faculty / Teacher'} *</span>
                      {uploadSchool ? (
                        <span className="text-blue-700 font-bold text-[10px] truncate max-w-[200px]">
                          {schoolsList.find((s) => s.id === uploadSchool)?.name || 'Selected School'}
                        </span>
                      ) : uploadBlock ? (
                        <span className="text-blue-700 font-bold text-[10px]">Block {uploadBlock}</span>
                      ) : null}
                    </label>

                    {uploadForm.type === 'STUDENT' ? (
                      <select
                        required
                        value={uploadForm.entityId}
                        onChange={(e) => setUploadForm({ ...uploadForm, entityId: e.target.value })}
                        className="input-field bg-white font-semibold text-xs"
                      >
                        <option value="">
                          {modalStudents.length === 0
                            ? `No students found ${uploadSchool ? 'in selected school' : uploadBlock ? `in Block ${uploadBlock}` : ''}`
                            : `Select Student ${uploadSchool ? 'from this school' : uploadBlock ? `in Block ${uploadBlock}` : ''}...`}
                        </option>
                        {modalStudents.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} {st.admissionNo ? `(${st.admissionNo})` : ''} {st.class ? `• Class ${st.class}` : ''} — {st.school?.name || 'School'} {st.school?.block ? `[Block ${st.school.block.name}]` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        required
                        value={uploadForm.entityId}
                        onChange={(e) => setUploadForm({ ...uploadForm, entityId: e.target.value })}
                        className="input-field bg-white font-semibold text-xs"
                      >
                        <option value="">
                          {modalTeachers.length === 0
                            ? `No teachers found ${uploadSchool ? 'in selected school' : uploadBlock ? `in Block ${uploadBlock}` : ''}`
                            : `Select Teacher ${uploadSchool ? 'from this school' : uploadBlock ? `in Block ${uploadBlock}` : ''}...`}
                        </option>
                        {modalTeachers.map((t) => {
                          const sc = t.assignments?.[0]?.school
                          return (
                            <option key={t.id} value={t.id}>
                              {t.name} {t.employeeId ? `(ID: ${t.employeeId})` : ''} — {sc?.name || 'Unassigned'} {sc?.block ? `[Block ${sc.block.name}]` : ''}
                            </option>
                          )
                        })}
                      </select>
                    )}
                  </div>
                </>
              )}

              {/* DOCUMENT PARTICULARS & FILE */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px]">Document Title *</label>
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
                  <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px]">Category</label>
                  <select
                    value={uploadForm.category}
                    onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value })}
                    className="input-field bg-white"
                  >
                    {uploadForm.type === 'SCHOOL' ? (
                      <>
                        <option value="RECOGNITION_ORDER">Recognition Order</option>
                        <option value="AFFILIATION_CERTIFICATE">Affiliation Certificate</option>
                        <option value="NOC_FIRE">Fire Safety NOC</option>
                        <option value="NOC_HEALTH">Health & Sanitation NOC</option>
                        <option value="LAND_DOCUMENT">Land & Building Document</option>
                        <option value="AUDIT_REPORT">Annual Audit Report</option>
                        <option value="BUILDING_PLAN">Building Safety Certificate</option>
                        <option value="EB_CARD">EB Card Service Record</option>
                        <option value="SCHOOL_BLUEPRINT">School Building Blueprint</option>
                        <option value="OTHER">Other Institutional Document</option>
                      </>
                    ) : uploadForm.type === 'STUDENT' ? (
                      <>
                        <option value="BIRTH_CERTIFICATE">Birth Certificate</option>
                        <option value="COMMUNITY_CERTIFICATE">Community Certificate</option>
                        <option value="AADHAAR_CARD">Aadhar</option>
                        <option value="TRANSFER_CERTIFICATE">Transfer Certificate</option>
                        <option value="EDUCATIONAL_CERTIFICATE">Education Certificate / Marksheet</option>
                        <option value="OTHER">Others / Special Orders</option>
                      </>
                    ) : (
                      <>
                        <option value="APPOINTMENT_ORDER">Appointment Order</option>
                        <option value="EDUCATIONAL_CERTIFICATE">Education Certificate</option>
                        <option value="TRANSFER_CERTIFICATE">Transfer Certificate</option>
                        <option value="PROMOTION_CERTIFICATE">Promotion Certificate</option>
                        <option value="BIRTH_CERTIFICATE">Birth Certificate</option>
                        <option value="COMMUNITY_CERTIFICATE">Community Certificate</option>
                        <option value="AADHAAR_CARD">Aadhar</option>
                        <option value="PAN_CARD">PAN Card</option>
                        <option value="TET_QUALIFY_CERTIFICATE">TET Qualify Certificate</option>
                        <option value="OTHER">Others / Special Orders</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* FILE UPLOADER */}
              <div>
                <label className="block font-bold uppercase text-slate-600 mb-1 text-[10px]">Document File *</label>
                <div className="p-4 border-2 border-dashed border-slate-300 hover:border-blue-600 rounded-2xl bg-slate-50 transition-colors text-center space-y-2">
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
                        className="text-red-600 text-xs font-semibold hover:underline"
                      >
                        Remove & Choose Another File
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-3xl text-slate-400 block">📥</span>
                      <label
                        htmlFor="admin-doc-file-upload"
                        className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[#0f2744] text-white hover:bg-[#1e40af] shadow-xs transition-colors"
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
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="doc-is-lifetime" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Lifetime Valid Document (No Expiry Date required)
                </label>
              </div>

              {!uploadForm.isLifetime && (
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1 text-[10px]">Validity Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={uploadForm.expiryDate}
                    onChange={(e) => setUploadForm({ ...uploadForm, expiryDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              )}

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
                  className="btn-primary !w-auto px-6 py-2 rounded-xl text-xs font-bold shadow-xs"
                >
                  {uploading ? 'Uploading...' : 'Upload & Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: Change Passkey */}
      {showChangeKeyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Change Documents Passkey</h3>
              <button
                onClick={() => {
                  setShowChangeKeyModal(false)
                  setPasskeyError('')
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {keySuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                {keySuccess}
              </div>
            )}

            {passkeyError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {passkeyError}
              </div>
            )}

            <form onSubmit={handleChangePasskey} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">
                  New Documents Passkey / PIN
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. diocesedocs2026"
                  value={newPasskey}
                  onChange={(e) => setNewPasskey(e.target.value)}
                  className="input-field font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">Minimum 4 characters. Keep it secure.</p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowChangeKeyModal(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary !py-1.5 !px-4 font-bold rounded-xl">
                  Save Passkey
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
