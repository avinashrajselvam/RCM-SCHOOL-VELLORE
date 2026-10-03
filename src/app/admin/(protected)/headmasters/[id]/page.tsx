'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface HeadmasterDetail {
  id: string
  name: string
  employeeId: string | null
  phone: string | null
  joiningDate: string | null
  isActive: boolean
  school: {
    id: string
    name: string
    block: { name: string }
    _count: { teachers: number; students: number }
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

  useEffect(() => {
    if (!params.id) return
    fetch(`/api/admin/headmasters/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.headmaster) setHm(d.headmaster)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [params.id])

  const handleDeactivate = async () => {
    if (!confirm('Are you sure you want to deactivate this Headmaster?')) return
    try {
      const res = await fetch(`/api/admin/headmasters/${params.id}`, { method: 'DELETE' })
      if (res.ok) router.push('/admin/headmasters')
    } catch {
      alert('Failed to deactivate headmaster')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading headmaster details...</div>
  }

  if (!hm) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">Headmaster not found.</p>
        <Link href="/admin/headmasters" className="text-teal-600 hover:underline text-sm mt-2 inline-block">
          ← Back to Headmasters
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/headmasters" className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="w-14 h-14 rounded-2xl bg-amber-600 flex items-center justify-center text-white font-bold text-2xl shadow-sm">
            {hm.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-800">{hm.name}</h1>
              <span className={`badge ${hm.isActive ? 'badge-green' : 'badge-red'}`}>
                {hm.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-slate-500 text-sm">
              Headmaster • {hm.school.name} (Block {hm.school.block.name})
            </p>
          </div>
        </div>

        <button
          onClick={handleDeactivate}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-all"
        >
          Deactivate
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-clean rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">Headmaster Info</h2>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-slate-400 font-medium">Employee ID</p>
              <p className="text-slate-800">{hm.employeeId || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Login Email</p>
              <p className="text-slate-800 font-medium">{hm.user.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Phone</p>
              <p className="text-slate-800">{hm.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Last Active Login</p>
              <p className="text-slate-800">
                {hm.user.lastLoginAt ? new Date(hm.user.lastLoginAt).toLocaleString('en-IN') : 'Never'}
              </p>
            </div>
          </div>
        </div>

        <div className="card-clean rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">Assigned School</h2>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-slate-400 font-medium">School</p>
              <Link href={`/admin/schools/${hm.school.id}`} className="text-teal-700 font-semibold hover:underline">
                {hm.school.name}
              </Link>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Block</p>
              <p className="text-slate-800">Block {hm.school.block.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Teachers Under Supervision</p>
              <p className="text-slate-800">{hm.school._count.teachers} Teachers</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Enrolled Students</p>
              <p className="text-slate-800">{hm.school._count.students} Students</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
