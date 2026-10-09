'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface School {
  id: string
  name: string
  blockId?: string
  block: { id?: string; name: string }
  headmaster: { id: string } | null
}

interface Block {
  id: string
  name: string
}

function NewHeadmasterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialSchoolId = searchParams.get('schoolId') || ''
  const initialBlockId = searchParams.get('blockId') || ''

  const [schools, setSchools] = useState<School[]>([])
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedBlock, setSelectedBlock] = useState(initialBlockId)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    qualification: 'M.Ed., M.A.',
    experienceYears: '' as unknown as number,
    phone: '',
    schoolId: initialSchoolId,
  })
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})

    fetch('/api/admin/schools?limit=200')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) {
          setSchools(d.schools)
          if (initialSchoolId) {
            const found = d.schools.find((s: School) => s.id === initialSchoolId)
            if (found && (found.blockId || found.block?.id)) {
              setSelectedBlock(found.blockId || found.block?.id || '')
            }
          }
        }
      })
      .catch(() => {})
  }, [initialSchoolId])

  const filteredSchools = selectedBlock
    ? schools.filter((s) => s.blockId === selectedBlock || s.block?.id === selectedBlock)
    : schools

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold uppercase text-slate-600 mb-1 flex items-center justify-between">
                <span>Administrative Block</span>
                <span className="text-[10px] text-blue-700 font-bold lowercase">filters schools</span>
              </label>
              <select
                value={selectedBlock}
                onChange={(e) => {
                  const bId = e.target.value
                  setSelectedBlock(bId)
                  if (bId) {
                    const match = schools.find((s) => s.blockId === bId || s.block?.id === bId)
                    if (match && (!formData.schoolId || !schools.find(s => s.id === formData.schoolId && (s.blockId === bId || s.block?.id === bId)))) {
                      setFormData((prev) => ({ ...prev, schoolId: match.id }))
                    }
                  }
                }}
                className="input-field bg-white font-semibold"
              >
                <option value="">All Blocks (Show all institutions)</option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    Block {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold uppercase text-slate-600 mb-1">Assign to School *</label>
              <select
                required
                value={formData.schoolId}
                onChange={(e) => {
                  const scId = e.target.value
                  setFormData({ ...formData, schoolId: scId })
                  const chosen = schools.find((s) => s.id === scId)
                  if (chosen && (chosen.blockId || chosen.block?.id)) {
                    setSelectedBlock(chosen.blockId || chosen.block?.id || '')
                  }
                }}
                className="input-field bg-white"
              >
                <option value="">Select School</option>
                {filteredSchools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.block.name}) {s.headmaster ? '— [Has Headmaster]' : ''}
                  </option>
                ))}
              </select>
            </div>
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
              <label className="block font-semibold uppercase text-slate-600 mb-1">Total Experience (Years)</label>
              <input
                type="number"
                min={0}
                max={50}
                placeholder="e.g. 15"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value === '' ? '' as any : parseInt(e.target.value) || 0 })}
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
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Min. 6 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-field font-mono pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-none p-1 transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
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
