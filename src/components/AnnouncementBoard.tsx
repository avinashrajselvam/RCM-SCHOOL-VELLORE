'use client'

import { useEffect, useState, useMemo } from 'react'

export interface AnnouncementItem {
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

interface AnnouncementBoardProps {
  role?: 'HEADMASTER' | 'TEACHER' | 'ADMIN' | 'ALL' | 'STUDENT'
  schoolId?: string | null
  variant?: 'widget' | 'full' | 'banner'
  onViewAll?: () => void
}

export function AnnouncementBoard({
  role = 'ALL',
  schoolId,
  variant = 'widget',
  onViewAll,
}: AnnouncementBoardProps) {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filterPriority, setFilterPriority] = useState<string>('ALL')

  // Lightbox preview for images
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null)

  const fetchAnnouncements = async () => {
    try {
      const params = new URLSearchParams()
      if (role && role !== 'ALL') params.set('role', role)
      if (schoolId) params.set('schoolId', schoolId)
      params.set('limit', variant === 'banner' ? '3' : variant === 'widget' ? '5' : '30')

      const res = await fetch(`/api/announcements?${params.toString()}`)
      const data = await res.json()
      if (res.ok && data.announcements) {
        setAnnouncements(data.announcements)
      }
    } catch (e) {
      console.error('Failed to fetch announcements:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnnouncements()
    // Poll every 60 seconds so members get real-time broadcasts
    const interval = setInterval(fetchAnnouncements, 60000)
    return () => clearInterval(interval)
  }, [role, schoolId, variant])

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      if (search) {
        const q = search.toLowerCase()
        const matches =
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          (a.attachmentName && a.attachmentName.toLowerCase().includes(q))
        if (!matches) return false
      }
      if (filterPriority !== 'ALL' && a.priority !== filterPriority) return false
      return true
    })
  }, [announcements, search, filterPriority])

  const urgentList = useMemo(() => {
    return announcements.filter((a) => a.priority === 'URGENT')
  }, [announcements])

  // If banner variant
  if (variant === 'banner') {
    if (loading || urgentList.length === 0) return null
    const topUrgent = urgentList[0]
    return (
      <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white rounded-2xl p-4 shadow-md border border-rose-400/40 relative overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-white animate-ping flex-shrink-0" />
            <div className="text-xs sm:text-sm">
              <span className="font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-sm mr-2 text-[10px]">
                🚨 Urgent Announcement
              </span>
              <strong className="font-extrabold">{topUrgent.title}:</strong>{' '}
              <span className="text-rose-100">{topUrgent.content}</span>
            </div>
          </div>
          {onViewAll && (
            <button
              onClick={onViewAll}
              className="text-xs font-bold text-white underline hover:text-rose-200 flex-shrink-0"
            >
              View details →
            </button>
          )}
        </div>
      </div>
    )
  }

  // Full page view (used inside dedicated tab)
  if (variant === 'full') {
    return (
      <div className="space-y-6">
        {/* Header with Search and Filter */}
        <div className="bg-white dark:bg-[#0c1628] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 transition-colors">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circulars, attached files, notices, and instructions..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-hidden focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">🚨 Urgent Only</option>
              <option value="IMPORTANT">⚠️ Important Only</option>
              <option value="NORMAL">ℹ️ Normal Notices</option>
            </select>

            <button
              onClick={fetchAnnouncements}
              title="Refresh announcements"
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        {/* Content list */}
        {loading ? (
          <div className="bg-white dark:bg-[#0c1628] rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-800">
            <div className="inline-flex items-center gap-3 text-slate-500 dark:text-slate-400 text-sm font-semibold">
              <svg className="animate-spin h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Checking for Diocese announcements...
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#0c1628] rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-3xl mb-3">
              📢
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Announcements at this time</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Any official circulars, alerts, pictures, or PDF files published by Diocese Administration will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const isUrgent = item.priority === 'URGENT'
              const isImportant = item.priority === 'IMPORTANT'
              return (
                <div
                  key={item.id}
                  className={`bg-white dark:bg-[#0c1628] rounded-2xl p-5 border shadow-xs transition-all hover:shadow-md relative overflow-hidden ${
                    isUrgent
                      ? 'border-rose-300 dark:border-rose-900 bg-rose-50/20 dark:bg-rose-950/20'
                      : isImportant
                      ? 'border-amber-300 dark:border-amber-900 bg-amber-50/20 dark:bg-amber-950/20'
                      : 'border-slate-200/90 dark:border-slate-800'
                  }`}
                >
                  {/* Left Accent Bar */}
                  <div
                    className={`absolute top-0 bottom-0 left-0 w-1.5 ${
                      isUrgent ? 'bg-rose-500' : isImportant ? 'bg-amber-500' : 'bg-blue-600'
                    }`}
                  />

                  <div className="pl-2">
                    {/* Badge Row */}
                    <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isUrgent
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                            : isImportant
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-200 dark:border-amber-800'
                            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200 border border-blue-200 dark:border-blue-800'
                        }`}
                      >
                        {isUrgent && <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-ping" />}
                        {item.priority}
                      </span>

                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        🏷️ {item.category}
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          item.targetRole === 'ALL'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200'
                            : item.targetRole === 'HEADMASTER'
                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200'
                            : item.targetRole === 'TEACHER'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200'
                            : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-200'
                        }`}
                      >
                        {item.targetRole === 'ALL'
                          ? '🌐 Overall General'
                          : item.targetRole === 'HEADMASTER'
                          ? '👔 Headmasters'
                          : item.targetRole === 'TEACHER'
                          ? '👨‍🏫 Teachers'
                          : '🎓 Students'}
                      </span>

                      {item.isPinned && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-900">
                          📌 Pinned
                        </span>
                      )}

                      <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                        {new Intl.DateTimeFormat('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        }).format(new Date(item.createdAt))}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-black text-slate-900 dark:text-slate-100 mt-3 tracking-tight">
                      {item.title}
                    </h3>

                    {/* Content */}
                    <div className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {item.content}
                    </div>

                    {/* Attachment Section (Picture or PDF) */}
                    {item.attachmentUrl && (
                      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                        {item.attachmentType === 'IMAGE' || (!item.attachmentType && /\.(png|jpe?g|webp|gif)$/i.test(item.attachmentUrl)) ? (
                          <div className="flex items-start gap-3">
                            <div
                              onClick={() => setPreviewImage({ url: item.attachmentUrl!, title: item.title })}
                              className="w-24 h-24 sm:w-36 sm:h-36 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity shadow-2xs group relative flex-shrink-0"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.attachmentUrl}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                                🔍 Click to Enlarge
                              </div>
                            </div>
                            <div className="text-xs">
                              <p className="font-bold text-slate-800 dark:text-slate-200">Attached Picture</p>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{item.attachmentName || 'Circular / Notice Image'}</p>
                              <button
                                onClick={() => setPreviewImage({ url: item.attachmentUrl!, title: item.title })}
                                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 border border-blue-200 dark:border-blue-800 transition-colors"
                              >
                                <span>🔍 View Full Picture</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-3 p-3 bg-rose-50/70 dark:bg-rose-950/40 rounded-xl border border-rose-200/80 dark:border-rose-900/60 shadow-2xs">
                            <div className="w-10 h-10 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center justify-center text-xl flex-shrink-0">
                              📄
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                {item.attachmentName || 'Official Circular Document.pdf'}
                              </p>
                              <p className="text-[10px] text-rose-700 dark:text-rose-400 font-semibold uppercase">PDF Attachment</p>
                            </div>
                            <a
                              href={item.attachmentUrl}
                              target="_blank"
                              rel="noreferrer"
                              download={item.attachmentName || 'circular.pdf'}
                              className="ml-3 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors flex items-center gap-1"
                            >
                              <span>📥 View / Download PDF</span>
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Author footer */}
                    <div className="mt-4 pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                      <div className="flex items-center gap-1.5">
                        <span>🏛️ Published by:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{item.authorName}</span>
                      </div>
                      {item.school && (
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          🏫 School: {item.school.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Lightbox Modal */}
        {previewImage && (
          <div
            onClick={() => setPreviewImage(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-white/20 flex flex-col"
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
              <div className="p-4 bg-slate-100 dark:bg-slate-950 flex items-center justify-center max-h-[75vh] overflow-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewImage.url} alt="Attachment" className="max-w-full max-h-[70vh] rounded-lg object-contain shadow-md" />
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // Default: Widget view (embedded in main dashboard overview)
  return (
    <div className="bg-white dark:bg-[#0c1628] rounded-3xl p-5 sm:p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm relative overflow-hidden transition-colors">
      {/* Accent Header Line */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />

      {/* Widget Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/50 flex items-center justify-center text-lg shadow-2xs">
            📢
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">
                Diocese Announcements & Circulars
              </h3>
              {urgentList.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                  {urgentList.length} URGENT
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
              Official communications from the Catholic Bishop&apos;s House / Diocese Administration
            </p>
          </div>
        </div>

        {onViewAll && announcements.length > 0 && (
          <button
            onClick={onViewAll}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline flex items-center gap-1"
          >
            <span>View All ({announcements.length})</span>
            <span>→</span>
          </button>
        )}
      </div>

      {/* Announcements Body */}
      {loading ? (
        <div className="py-8 text-center text-slate-400 text-xs font-medium flex items-center justify-center gap-2">
          <svg className="animate-spin h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading latest diocese announcements...
        </div>
      ) : announcements.length === 0 ? (
        <div className="py-6 text-center text-slate-400 dark:text-slate-500 text-xs">
          <span className="block text-2xl mb-1.5">📯</span>
          No new announcements at this time. All official circulars will be displayed here.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-1">
          {announcements.slice(0, 4).map((item) => {
            const isUrgent = item.priority === 'URGENT'
            const isImportant = item.priority === 'IMPORTANT'
            const isExpanded = expandedId === item.id
            const isLong = item.content.length > 140

            return (
              <div
                key={item.id}
                className={`py-3.5 transition-colors rounded-xl px-2.5 my-1 ${
                  isUrgent
                    ? 'bg-rose-50/40 dark:bg-rose-950/20 border-l-4 border-rose-500 pl-3'
                    : isImportant
                    ? 'bg-amber-50/40 dark:bg-amber-950/20 border-l-4 border-amber-500 pl-3'
                    : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* Header row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Priority badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                        isUrgent
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
                          : isImportant
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200'
                      }`}
                    >
                      {isUrgent && <span className="w-1 h-1 rounded-full bg-rose-600 animate-ping" />}
                      {item.priority}
                    </span>

                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                      {item.category}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.targetRole === 'ALL'
                          ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                          : item.targetRole === 'HEADMASTER'
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                          : item.targetRole === 'TEACHER'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                      }`}
                    >
                      {item.targetRole === 'ALL'
                        ? '🌐 General'
                        : item.targetRole === 'HEADMASTER'
                        ? '👔 HMs'
                        : item.targetRole === 'TEACHER'
                        ? '👨‍🏫 Teachers'
                        : '🎓 Students'}
                    </span>

                    {item.isPinned && (
                      <span className="text-[10px] font-bold text-amber-900 bg-amber-300 px-1.5 py-0.5 rounded-md">
                        📌 Pinned
                      </span>
                    )}

                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </h4>
                  </div>

                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono whitespace-nowrap">
                    {new Intl.DateTimeFormat('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    }).format(new Date(item.createdAt))}
                  </span>
                </div>

                {/* Content */}
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed whitespace-pre-line font-normal">
                  {isLong && !isExpanded ? `${item.content.slice(0, 140)}...` : item.content}
                </p>

                {/* Attachment in Widget view */}
                {item.attachmentUrl && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                    {item.attachmentType === 'IMAGE' || (!item.attachmentType && /\.(png|jpe?g|webp|gif)$/i.test(item.attachmentUrl)) ? (
                      <div className="flex items-center gap-2">
                        <div
                          onClick={() => setPreviewImage({ url: item.attachmentUrl!, title: item.title })}
                          className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 cursor-pointer hover:opacity-80 flex-shrink-0"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.attachmentUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                        </div>
                        <button
                          onClick={() => setPreviewImage({ url: item.attachmentUrl!, title: item.title })}
                          className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <span>🖼️ View Attached Picture ({item.attachmentName || 'Photo'})</span>
                        </button>
                      </div>
                    ) : (
                      <a
                        href={item.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        download={item.attachmentName || 'document.pdf'}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-100 transition-colors"
                      >
                        <span>📄</span>
                        <span className="truncate max-w-[200px]">{item.attachmentName || 'View PDF Circular'}</span>
                        <span className="text-[10px] uppercase font-semibold">📥 Download</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Expand / Collapse toggle for long text */}
                <div className="flex items-center justify-between mt-2 pt-1">
                  {isLong ? (
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {isExpanded ? 'Show less' : 'Read full announcement →'}
                    </button>
                  ) : (
                    <span />
                  )}

                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    ✍️ {item.authorName}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-white/20 flex flex-col"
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
            <div className="p-4 bg-slate-100 dark:bg-slate-950 flex items-center justify-center max-h-[75vh] overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewImage.url} alt="Attachment" className="max-w-full max-h-[70vh] rounded-lg object-contain shadow-md" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
