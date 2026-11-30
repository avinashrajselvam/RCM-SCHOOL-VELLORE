'use client'

import { useEffect, useState, useMemo } from 'react'

interface SchoolOption {
  id: string
  name: string
}

interface Announcement {
  id: string
  title: string
  content: string
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT'
  category: string
  targetRole: 'ALL' | 'HEADMASTER' | 'TEACHER' | 'STUDENT'
  targetSchoolId: string | null
  authorName: string
  attachmentUrl?: string | null
  attachmentType?: 'IMAGE' | 'PDF' | null
  attachmentName?: string | null
  isPinned: boolean
  isActive: boolean
  createdAt: string
  school?: { id: string; name: string } | null
}

const CATEGORIES = [
  'General',
  'Academic',
  'Circular',
  'Holiday',
  'Meeting',
  'Emergency',
  'Examination',
  'Event',
]

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterPriority, setFilterPriority] = useState<string>('ALL')
  const [filterRole, setFilterRole] = useState<string>('ALL')
  const [filterStatus, setFilterStatus] = useState<string>('ALL')

  // Create Modal
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    priority: 'NORMAL',
    category: 'General',
    targetRole: 'ALL' as 'ALL' | 'HEADMASTER' | 'TEACHER' | 'STUDENT',
    targetSchoolId: '',
    authorName: 'Diocese Administration',
    isPinned: false,
    attachmentUrl: '',
    attachmentType: '' as 'IMAGE' | 'PDF' | '',
    attachmentName: '',
  })

  // Delete confirm state
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Image lightbox preview
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null)

  const fetchAnnouncements = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/announcements')
      const data = await res.json()
      if (res.ok && data.announcements) {
        setAnnouncements(data.announcements)
      }
    } catch (e) {
      console.error('Failed to load announcements', e)
    } finally {
      setLoading(false)
    }
  }

  const fetchSchools = async () => {
    try {
      const res = await fetch('/api/admin/schools?limit=100')
      const data = await res.json()
      if (res.ok && data.schools) {
        setSchools(data.schools.map((s: any) => ({ id: s.id, name: s.name })))
      }
    } catch (e) {
      console.error('Failed to load schools', e)
    }
  }

  useEffect(() => {
    fetchAnnouncements()
    fetchSchools()
  }, [])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 8MB limit
    if (file.size > 8 * 1024 * 1024) {
      setFormError('File size exceeds 8MB limit. Please upload a smaller file.')
      return
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name)

    if (!isPdf && !isImg) {
      setFormError('Please select a valid Picture (PNG, JPG, WEBP) or PDF file.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        attachmentUrl: reader.result as string,
        attachmentType: isPdf ? 'PDF' : 'IMAGE',
        attachmentName: file.name,
      }))
      setFormError('')
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setFormSuccess('')

    if (!formData.title.trim()) {
      setFormError('Please enter an announcement title.')
      return
    }
    if (!formData.content.trim()) {
      setFormError('Please enter the announcement message content.')
      return
    }

    try {
      setSubmitting(true)
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          targetSchoolId: formData.targetSchoolId || null,
          attachmentUrl: formData.attachmentUrl || null,
          attachmentType: formData.attachmentType || null,
          attachmentName: formData.attachmentName || null,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        setFormSuccess('Announcement broadcasted successfully!')
        setFormData({
          title: '',
          content: '',
          priority: 'NORMAL',
          category: 'General',
          targetRole: 'ALL',
          targetSchoolId: '',
          authorName: 'Diocese Administration',
          isPinned: false,
          attachmentUrl: '',
          attachmentType: '',
          attachmentName: '',
        })
        fetchAnnouncements()
        setTimeout(() => {
          setIsModalOpen(false)
          setFormSuccess('')
        }, 1200)
      } else {
        setFormError(data.error || 'Failed to create announcement')
      }
    } catch {
      setFormError('Network communication error.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
      })
      if (res.ok) {
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === id ? { ...a, isActive: !currentStatus } : a))
        )
      }
    } catch (e) {
      console.error('Toggle status error', e)
    }
  }

  const handleTogglePinned = async (id: string, currentPinned: boolean) => {
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: !currentPinned }),
      })
      if (res.ok) {
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === id ? { ...a, isPinned: !currentPinned } : a))
        )
      }
    } catch (e) {
      console.error('Toggle pin error', e)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      setDeletingId(id)
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== id))
      }
    } catch (e) {
      console.error('Delete error', e)
    } finally {
      setDeletingId(null)
    }
  }

  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((a) => {
      if (search) {
        const q = search.toLowerCase()
        const matches =
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          (a.attachmentName && a.attachmentName.toLowerCase().includes(q)) ||
          (a.school?.name && a.school.name.toLowerCase().includes(q))
        if (!matches) return false
      }
      if (filterPriority !== 'ALL' && a.priority !== filterPriority) return false
      if (filterRole !== 'ALL' && a.targetRole !== filterRole) return false
      if (filterStatus === 'ACTIVE' && !a.isActive) return false
      if (filterStatus === 'INACTIVE' && a.isActive) return false
      return true
    })
  }, [announcements, search, filterPriority, filterRole, filterStatus])

  const stats = useMemo(() => {
    return {
      total: announcements.length,
      active: announcements.filter((a) => a.isActive).length,
      urgent: announcements.filter((a) => a.priority === 'URGENT' && a.isActive).length,
      withFiles: announcements.filter((a) => a.attachmentUrl).length,
      headmasterOnly: announcements.filter((a) => a.targetRole === 'HEADMASTER').length,
      teacherOnly: announcements.filter((a) => a.targetRole === 'TEACHER').length,
      studentOnly: announcements.filter((a) => a.targetRole === 'STUDENT').length,
    }
  }, [announcements])

  return (
    <div className="space-y-6">
      {/* Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📢</span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              Announcements & Broadcasts
            </h1>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Broadcast administrative notices, circulars, pictures, and official PDF documents to Overall General, Headmasters, Teachers, or Students across Vellore Diocese.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError('')
            setFormSuccess('')
            setIsModalOpen(true)
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#0f2744] hover:bg-[#163a66] text-white shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="text-base font-black">+</span>
          <span>Publish New Announcement</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500" />
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Broadcasts</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Active Broadcasts</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{stats.active}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Urgent Alerts</p>
          </div>
          <p className="text-2xl font-black text-rose-700 mt-1">{stats.urgent}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">With Attachments (PDF/Img)</p>
          <p className="text-2xl font-black text-amber-700 mt-1">{stats.withFiles}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search announcements by title, content, attachment name, or category..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0f2744]/20 focus:border-[#0f2744]"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          {/* Priority */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-hidden focus:border-[#0f2744]"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">🚨 Urgent</option>
            <option value="IMPORTANT">⚠️ Important</option>
            <option value="NORMAL">ℹ️ Normal</option>
          </select>

          {/* Role Filter */}
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-hidden focus:border-[#0f2744]"
          >
            <option value="ALL">Target: All Audiences</option>
            <option value="ALL">🌐 Overall General</option>
            <option value="HEADMASTER">👔 Headmasters</option>
            <option value="TEACHER">👨‍🏫 Teachers</option>
            <option value="STUDENT">🎓 Students</option>
          </select>

          {/* Status */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 focus:outline-hidden focus:border-[#0f2744]"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Archived / Hidden</option>
          </select>
        </div>
      </div>

      {/* Announcements List */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80">
          <div className="inline-flex items-center gap-3 text-slate-500 text-sm font-semibold">
            <svg className="animate-spin h-5 w-5 text-[#0f2744]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading announcements...
          </div>
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200/80 shadow-xs">
          <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-3xl mb-3">
            📢
          </div>
          <h3 className="text-base font-bold text-slate-800">No Announcements Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {search || filterPriority !== 'ALL' || filterRole !== 'ALL'
              ? 'No announcements match your search criteria. Try resetting the filters.'
              : 'You have not published any diocese announcements yet. Click the button above to broadcast your first message.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAnnouncements.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl p-5 border transition-all shadow-xs hover:shadow-md relative overflow-hidden ${
                item.priority === 'URGENT'
                  ? 'border-rose-200 bg-rose-50/20'
                  : item.priority === 'IMPORTANT'
                  ? 'border-amber-200 bg-amber-50/20'
                  : 'border-slate-200/90'
              } ${!item.isActive ? 'opacity-60 bg-slate-50/60' : ''}`}
            >
              {/* Left Accent Bar */}
              <div
                className={`absolute top-0 bottom-0 left-0 w-1.5 ${
                  item.priority === 'URGENT'
                    ? 'bg-rose-500'
                    : item.priority === 'IMPORTANT'
                    ? 'bg-amber-500'
                    : 'bg-blue-600'
                }`}
              />

              <div className="pl-2">
                {/* Header row with badges and action controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Priority Badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.priority === 'URGENT'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : item.priority === 'IMPORTANT'
                          ? 'bg-amber-100 text-amber-800 border border-amber-300'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {item.priority === 'URGENT' && <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping" />}
                      {item.priority}
                    </span>

                    {/* Category */}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      🏷️ {item.category}
                    </span>

                    {/* Target Audience Badge */}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.targetRole === 'ALL'
                          ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                          : item.targetRole === 'HEADMASTER'
                          ? 'bg-purple-100 text-purple-800 border border-purple-200'
                          : item.targetRole === 'TEACHER'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-sky-100 text-sky-800 border border-sky-200'
                      }`}
                    >
                      {item.targetRole === 'ALL'
                        ? '🌐 Overall General (Everyone)'
                        : item.targetRole === 'HEADMASTER'
                        ? '👔 Headmasters'
                        : item.targetRole === 'TEACHER'
                        ? '👨‍🏫 Teachers'
                        : '🎓 Students'}
                    </span>

                    {/* School Specific Badge if any */}
                    {item.school && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-900 border border-amber-200">
                        🏫 {item.school.name}
                      </span>
                    )}

                    {/* Pinned Badge */}
                    {item.isPinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-900">
                        📌 Pinned to Top
                      </span>
                    )}
                  </div>

                  {/* Actions: Pin toggle, Active toggle, Delete */}
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {/* Pin button */}
                    <button
                      onClick={() => handleTogglePinned(item.id, item.isPinned)}
                      title={item.isPinned ? 'Unpin announcement' : 'Pin announcement to top of dashboard'}
                      className={`px-2 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        item.isPinned
                          ? 'bg-amber-100 border-amber-300 text-amber-800 hover:bg-amber-200'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      📌 {item.isPinned ? 'Pinned' : 'Pin'}
                    </button>

                    {/* Active/Inactive switch */}
                    <button
                      onClick={() => handleToggleActive(item.id, item.isActive)}
                      title={item.isActive ? 'Hide from dashboards' : 'Show on dashboards'}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        item.isActive
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 border-slate-300 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {item.isActive ? '🟢 Active' : '⚪ Hidden'}
                    </button>

                    {/* Delete button */}
                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to delete the announcement "${item.title}"?`)) {
                          handleDelete(item.id)
                        }
                      }}
                      disabled={deletingId === item.id}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 hover:border-rose-300 transition-colors"
                    >
                      {deletingId === item.id ? 'Deleting...' : '🗑️'}
                    </button>
                  </div>
                </div>

                {/* Title & Body */}
                <div className="mt-3">
                  <h3 className="text-base font-black text-slate-900 tracking-tight">
                    {item.title}
                  </h3>
                  <div className="mt-2 text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed font-normal">
                    {item.content}
                  </div>
                </div>

                {/* Attachment Section (Picture or PDF) */}
                {item.attachmentUrl && (
                  <div className="mt-3.5 pt-3 border-t border-slate-100">
                    {item.attachmentType === 'IMAGE' || (!item.attachmentType && /\.(png|jpe?g|webp|gif)$/i.test(item.attachmentUrl)) ? (
                      <div className="flex items-start gap-3">
                        <div
                          onClick={() => setPreviewImage({ url: item.attachmentUrl!, title: item.title })}
                          className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity shadow-2xs group relative flex-shrink-0"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.attachmentUrl}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-slate-900/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                            🔍 Enlarge
                          </div>
                        </div>
                        <div className="text-xs">
                          <p className="font-bold text-slate-800">Attached Picture</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{item.attachmentName || 'Circular / Notice Poster'}</p>
                          <button
                            onClick={() => setPreviewImage({ url: item.attachmentUrl!, title: item.title })}
                            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                          >
                            <span>🔍 Click to View Full Image</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-3 p-3 bg-rose-50/60 rounded-xl border border-rose-200/80 shadow-2xs">
                        <div className="w-10 h-10 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center text-xl flex-shrink-0">
                          📄
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.attachmentName || 'Official Document.pdf'}
                          </p>
                          <p className="text-[10px] text-rose-700 font-semibold uppercase">PDF Document</p>
                        </div>
                        <a
                          href={item.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          download={item.attachmentName || 'announcement.pdf'}
                          className="ml-3 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors flex items-center gap-1"
                        >
                          <span>📥 View / Download PDF</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Footer with Author and Date */}
                <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span>✍️ Broadcasted by:</span>
                    <span className="font-semibold text-slate-600">{item.authorName}</span>
                  </div>
                  <div>
                    {new Intl.DateTimeFormat('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    }).format(new Date(item.createdAt))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          IMAGE PREVIEW LIGHTBOX MODAL
         ───────────────────────────────────────────────────────────── */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-white/20 flex flex-col"
          >
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <h4 className="font-bold text-sm truncate">{previewImage.title}</h4>
              <button
                onClick={() => setPreviewImage(null)}
                className="w-8 h-8 rounded-lg text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center"
              >
                ✕
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewImage.url} alt="Attachment" className="max-w-full max-h-[70vh] rounded-lg object-contain shadow-md" />
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          PUBLISH NEW ANNOUNCEMENT MODAL
         ───────────────────────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-[#0f2744] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">📢</span>
                <div>
                  <h3 className="text-base font-bold">New Diocese Announcement</h3>
                  <p className="text-[11px] text-slate-300">
                    Broadcast circular, picture, or PDF document across the Diocese
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  ⚠️ {formError}
                </div>
              )}
              {formSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                  ✓ {formSuccess}
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Announcement Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mandatory Staff Meeting on Friday / Annual Inspection Circular"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0f2744]/20 focus:border-[#0f2744]"
                />
              </div>

              {/* Priority & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Priority Level *
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-[#0f2744]"
                  >
                    <option value="NORMAL">ℹ️ Normal (Standard notice)</option>
                    <option value="IMPORTANT">⚠️ Important (High visibility)</option>
                    <option value="URGENT">🚨 Urgent (Top alert banner)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-[#0f2744]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Target Audience & Target School */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Target Selection Option *
                  </label>
                  <select
                    value={formData.targetRole}
                    onChange={(e: any) => setFormData({ ...formData, targetRole: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-[#0f2744]"
                  >
                    <option value="ALL">🌐 Overall General (Everyone)</option>
                    <option value="HEADMASTER">👔 Headmasters</option>
                    <option value="TEACHER">👨‍🏫 Teachers</option>
                    <option value="STUDENT">🎓 Students</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Specific School (Optional)
                  </label>
                  <select
                    value={formData.targetSchoolId}
                    onChange={(e) => setFormData({ ...formData, targetSchoolId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-[#0f2744]"
                  >
                    <option value="">Diocese-wide (All Schools)</option>
                    {schools.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Message Content */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Announcement Message Content *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Write the full announcement or instruction here..."
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0f2744]/20 focus:border-[#0f2744] resize-y"
                />
              </div>

              {/* Picture or PDF File Attachment */}
              <div className="p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Attach Picture or PDF File (Optional)
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Upload event posters, circulars, or inspection orders (JPG, PNG, WEBP, PDF up to 8MB)
                    </p>
                  </div>
                  {formData.attachmentUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          attachmentUrl: '',
                          attachmentType: '',
                          attachmentName: '',
                        }))
                      }
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline"
                    >
                      ✕ Remove
                    </button>
                  )}
                </div>

                {!formData.attachmentUrl ? (
                  <div className="flex items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition-colors">
                      <span>📎</span>
                      <span>Choose Picture or PDF...</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/jpg,application/pdf,.pdf"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    <span className="text-[11px] text-slate-400">PDF, PNG, JPG, WEBP accepted</span>
                  </div>
                ) : (
                  <div className="mt-2 p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      {formData.attachmentType === 'IMAGE' ? (
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={formData.attachmentUrl} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center text-2xl flex-shrink-0 font-bold">
                          📄
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {formData.attachmentName || (formData.attachmentType === 'IMAGE' ? 'Image Attachment' : 'PDF Document')}
                        </p>
                        <span className="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                          {formData.attachmentType === 'IMAGE' ? '🖼️ Picture Attached' : '📄 PDF Document Attached'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          attachmentUrl: '',
                          attachmentType: '',
                          attachmentName: '',
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Author & Pin option */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                    Author / Sender Name
                  </label>
                  <input
                    type="text"
                    value={formData.authorName}
                    onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800"
                  />
                </div>

                <div className="flex items-center gap-2 pt-3 sm:pt-4">
                  <input
                    type="checkbox"
                    id="isPinned"
                    checked={formData.isPinned}
                    onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                    className="w-4 h-4 text-[#0f2744] rounded-sm focus:ring-[#0f2744]"
                  />
                  <label htmlFor="isPinned" className="text-xs font-bold text-slate-700 select-none cursor-pointer">
                    📌 Pin to top of dashboards
                  </label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0f2744] hover:bg-[#163a66] text-white shadow-md disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Publishing...
                    </>
                  ) : (
                    '🚀 Broadcast Announcement'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
