'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface HeadmasterDetail {
  id: string
  name: string
  phone: string | null
  qualification?: string | null
  experienceYears?: number | null
  joiningDate: string | null
  isActive: boolean
  school: {
    id: string
    name: string
    block: { name: string }
    _count: { teachers: number; students: number; schoolDocuments?: number }
  }
  user: {
    email: string
    lastLoginAt: string | null
    isActive: boolean
  }
}

export default function HeadmasterDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [hm, setHm] = useState<HeadmasterDetail | null>(null)
  const [loading, setLoading] = useState(true)

  // Edit Modal State
  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    qualification: '',
    experienceYears: 0,
    isActive: true,
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  const fetchHm = () => {
    if (!params.id) return
    setLoading(true)
    fetch(`/api/admin/headmasters/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.headmaster) {
          setHm(d.headmaster)
          setEditForm({
            name: d.headmaster.name || '',
            phone: d.headmaster.phone || '',
            qualification: d.headmaster.qualification || 'M.Ed., M.A.',
            experienceYears: d.headmaster.experienceYears || 0,
            isActive: d.headmaster.isActive,
          })
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchHm()
  }, [params.id])

  const handleDeleteHeadmaster = async () => {
    if (!confirm('Are you sure you want to permanently delete this Headmaster? This action cannot be undone.')) return
    try {
      const res = await fetch(`/api/admin/headmasters/${params.id}`, { method: 'DELETE' })
      if (res.ok) router.push('/admin/headmasters')
      else alert('Failed to delete headmaster')
    } catch {
      alert('Failed to delete headmaster')
    }
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingEdit(true)
    setEditError('')

    try {
      const res = await fetch(`/api/admin/headmasters/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })
      if (res.ok) {
        setShowEdit(false)
        fetchHm()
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

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading headmaster details...</div>
  }

  if (!hm) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">Headmaster not found.</p>
        <Link href="/admin/headmasters" className="text-blue-600 hover:underline text-sm mt-2 inline-block">
          ← Back to Headmasters
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/headmasters" className="text-slate-400 hover:text-slate-600 transition-colors p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="w-14 h-14 rounded-2xl bg-amber-600 flex items-center justify-center text-white font-extrabold text-2xl shadow-sm">
            {hm.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900">{hm.name}</h1>
            </div>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Headmaster • {hm.school.name} (Block {hm.school.block.name})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEdit(true)}
            className="btn-primary !w-auto px-4 py-2 text-xs font-semibold rounded-xl"
          >
            ✏️ Edit Headmaster
          </button>
          <button
            onClick={handleDeleteHeadmaster}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-all"
          >
            Delete Headmaster
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Headmaster Particulars</h2>
          <div className="space-y-3.5 text-xs">
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Educational Qualification</p>
              <p className="text-slate-900 font-bold text-sm mt-0.5">{hm.qualification || 'M.Ed., M.A., M.Phil'}</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Total Experience</p>
              <p className="text-emerald-800 font-bold text-sm mt-0.5">
                {hm.experienceYears ? `${hm.experienceYears} Years` : 'Not Specified'}
              </p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Official Phone Number</p>
              <p className="text-slate-900 font-mono font-bold mt-0.5">{hm.phone || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Login User ID / Email</p>
              <p className="text-slate-900 font-mono font-semibold mt-0.5">{hm.user.email}</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Last Active Login</p>
              <p className="text-slate-800 mt-0.5">
                {hm.user.lastLoginAt ? new Date(hm.user.lastLoginAt).toLocaleString('en-IN') : 'Never logged in yet'}
              </p>
            </div>
          </div>
        </div>

        <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Assigned School & Docs</h2>
          <div className="space-y-3.5 text-xs">
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Institutional Assignment</p>
              <Link href={`/admin/schools/${hm.school.id}`} className="text-blue-700 font-bold hover:underline text-sm block mt-0.5">
                {hm.school.name}
              </Link>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Administrative Block</p>
              <p className="text-slate-900 font-semibold mt-0.5">Block {hm.school.block.name}</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Faculty Under Supervision</p>
              <p className="text-slate-900 font-semibold mt-0.5">{hm.school._count.teachers} Teachers</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">Enrolled Student Strength</p>
              <p className="text-slate-900 font-semibold mt-0.5">{hm.school._count.students} Students</p>
            </div>
            <div>
              <p className="text-slate-400 font-semibold uppercase text-[10px]">School Digital Documents</p>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 mt-1">
                📄 {hm.school._count.schoolDocuments ?? 5} Official Files & Certificates
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Headmaster Modal */}
      {showEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Edit Headmaster Particulars</h3>
                <p className="text-xs text-slate-500">{hm.name}</p>
              </div>
              <button
                onClick={() => setShowEdit(false)}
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
                <label className="block font-semibold uppercase text-slate-600 mb-1">Full Name *</label>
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
                <label className="block font-semibold uppercase text-slate-600 mb-1">Phone Number *</label>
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
                  id="edit-hm-active"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="edit-hm-active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Headmaster is Active
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEdit(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
