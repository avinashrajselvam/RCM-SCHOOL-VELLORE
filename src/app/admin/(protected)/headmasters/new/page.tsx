'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface School {
  id: string
  name: string
  block: { name: string }
  headmaster: { id: string } | null
}

function NewHeadmasterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialSchoolId = searchParams.get('schoolId') || ''

  const [schools, setSchools] = useState<School[]>([])
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    qualification: 'M.Ed., M.A.',
    phone: '',
    schoolId: initialSchoolId,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/schools?limit=100')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) setSchools(d.schools)
      })
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/headmasters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (res.ok && data.headmaster) {
        router.push('/admin/headmasters')
      } else {
        setError(data.error || 'Failed to create headmaster')
      }
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/headmasters" className="text-slate-400 hover:text-slate-600 transition-colors p-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Add Headmaster</h1>
          <p className="text-slate-500 text-xs sm:text-sm">Assign a headmaster to a school with login credentials</p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase text-slate-600 mb-1">Headmaster Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Fr. Augustine Raj / Mr. John Britto"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-slate-600 mb-1">Assign to School *</label>
            <select
              required
              value={formData.schoolId}
              onChange={(e) => setFormData({ ...formData, schoolId: e.target.value })}
              className="input-field bg-white"
            >
              <option value="">Select School</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.block.name}) {s.headmaster ? '— [Has Headmaster]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold uppercase text-slate-600 mb-1">Educational Qualification *</label>
              <input
                type="text"
                required
                placeholder="e.g. M.Sc., M.Ed., M.Phil"
                value={formData.qualification}
                onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase text-slate-600 mb-1">Official Phone Number *</label>
              <input
                type="text"
                required
                placeholder="10-digit mobile number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase text-slate-600 mb-1">Email (Login ID / User ID) *</label>
              <input
                type="email"
                required
                placeholder="hm.school@rcmschools.in"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase text-slate-600 mb-1">Initial Password *</label>
              <input
                type="password"
                required
                placeholder="Min. 6 characters"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input-field font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Link
              href="/admin/headmasters"
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary !w-auto px-6 py-2 text-xs font-semibold rounded-xl"
            >
              {loading ? 'Creating Headmaster...' : 'Create Headmaster'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function NewHeadmasterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading form...</div>}>
      <NewHeadmasterForm />
    </Suspense>
  )
}
