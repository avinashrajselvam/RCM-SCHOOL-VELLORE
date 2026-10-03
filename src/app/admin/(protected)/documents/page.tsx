'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface DocumentItem {
  id: string
  title: string
  category: string
  fileUrl: string
  fileSize: number | null
  mimeType: string | null
  expiryDate: string | null
  createdAt: string
  teacherId: string
  teacherName: string
  employeeId: string
  schoolName: string
  blockName: string
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [categoryCounts, setCategoryCounts] = useState<any[]>([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchDocs = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (selectedCategory) params.set('category', selectedCategory)
    if (search) params.set('search', search)

    fetch(`/api/admin/documents?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.documents) setDocuments(d.documents)
        if (d.categories) setCategoryCounts(d.categories)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchDocs()
  }, [selectedCategory])

  useEffect(() => {
    const timer = setTimeout(() => fetchDocs(), 400)
    return () => clearTimeout(timer)
  }, [search])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Digital Document Repository</h1>
          <p className="text-slate-500 text-sm mt-1">
            Teacher certificates, appointment orders, service books, and compliance records
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="card-clean rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <input
          type="text"
          placeholder="Search document title or teacher..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field max-w-sm"
        />

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedCategory('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              selectedCategory === ''
                ? 'bg-teal-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories ({documents.length})
          </button>
          {[
            'APPOINTMENT_ORDER',
            'EDUCATIONAL_CERTIFICATE',
            'EXPERIENCE_CERTIFICATE',
            'TRANSFER_ORDER',
            'PROMOTION_ORDER',
            'NOC',
          ].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Grid / Table */}
      <div className="card-clean rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Document Title</th>
                <th>Category</th>
                <th>Teacher</th>
                <th>School</th>
                <th>Upload Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    Loading digital documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    No documents found.
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="text-xl">📄</span>
                        <span className="font-semibold text-slate-800">{doc.title}</span>
                      </div>
                    </td>

                    <td>
                      <span className="badge badge-purple">{doc.category.replace(/_/g, ' ')}</span>
                    </td>

                    <td>
                      <Link href={`/admin/teachers/${doc.teacherId}`} className="text-slate-800 font-medium hover:text-teal-700">
                        {doc.teacherName}
                      </Link>
                      <p className="text-xs text-slate-400 font-mono">{doc.employeeId}</p>
                    </td>

                    <td>
                      <p className="text-slate-700 text-sm">{doc.schoolName}</p>
                      <p className="text-xs text-slate-400">Block {doc.blockName}</p>
                    </td>

                    <td className="text-slate-500 text-sm">
                      {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                    </td>

                    <td>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100"
                      >
                        Download / View
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
