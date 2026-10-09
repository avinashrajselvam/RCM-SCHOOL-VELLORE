'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface Block {
  id: string
  name: string
}

function NewSchoolForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialBlockId = searchParams.get('blockId') || ''

  const [blocks, setBlocks] = useState<Block[]>([])
  const [formData, setFormData] = useState({
    name: '',
    blockId: initialBlockId,
    udiseCode: '',
    correspondentName: '',
    address: '',
    pincode: '',
    phone: '',
    email: '',
    attendanceRadius: 100,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) {
          setBlocks(d.blocks)
          if (!formData.blockId && d.blocks.length > 0) {
            setFormData((prev) => ({ ...prev, blockId: d.blocks[0].id }))
          }
        }
      })
      .catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/schools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (res.ok && data.school) {
        router.push(`/admin/schools/${data.school.id}`)
      } else {
        setError(data.error || 'Failed to create school')
      }
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/schools" className="text-slate-400 hover:text-slate-600 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Add New School</h1>
          <p className="text-slate-500 text-sm">Register a new institution under RCM Schools</p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="card-clean rounded-2xl p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">School Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. RCM Primary School, Katpadi"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Correspondent Name</label>
              <input
                type="text"
                placeholder="e.g. Rev. Fr. Correspondent"
                value={formData.correspondentName}
                onChange={(e) => setFormData({ ...formData, correspondentName: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Block *</label>
              <select
                required
                value={formData.blockId}
                onChange={(e) => setFormData({ ...formData, blockId: e.target.value })}
                className="input-field bg-white"
              >
                <option value="">Select Block</option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    Block {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">UDISE Code</label>
              <input
                type="text"
                placeholder="11-digit UDISE code"
                value={formData.udiseCode}
                onChange={(e) => setFormData({ ...formData, udiseCode: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Contact Phone</label>
              <input
                type="text"
                placeholder="Phone number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Email Address</label>
              <input
                type="email"
                placeholder="school@rcmschools.in"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Address</label>
              <input
                type="text"
                placeholder="Street address / locality"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Pincode</label>
              <input
                type="text"
                placeholder="632001"
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Geo-Fence Radius (Meters)</label>
              <input
                type="number"
                min={10}
                max={500}
                value={formData.attendanceRadius}
                onChange={(e) => setFormData({ ...formData, attendanceRadius: parseInt(e.target.value) || 100 })}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <Link
              href="/admin/schools"
              className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary !w-auto px-6 py-2 text-sm rounded-lg"
            >
              {loading ? 'Creating School...' : 'Create School'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function NewSchoolPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading form...</div>}>
      <NewSchoolForm />
    </Suspense>
  )
}
