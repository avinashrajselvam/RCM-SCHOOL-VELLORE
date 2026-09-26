'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

interface BlockDetail {
  id: string
  name: string
  description: string | null
  isActive: boolean
  schools: Array<{
    id: string
    name: string
    udiseCode: string | null
    headmaster: { name: string } | null
    _count: { teachers: number; students: number }
  }>
}

export default function BlockDetailPage() {
  const params = useParams()
  const [block, setBlock] = useState<BlockDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/admin/blocks/${params.id}`)
      .then(r => r.json())
      .then(d => { setBlock(d.block); setLoading(false) })
      .catch(() => setLoading(false))
  }, [params.id])

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading...</div>
  }

  if (!block) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Block not found.</p>
        <Link href="/admin/blocks" className="text-teal-600 hover:underline text-sm mt-2 block">← Back to Blocks</Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/blocks" className="text-slate-400 hover:text-slate-600 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-teal-600 flex items-center justify-center text-white font-bold text-xl shadow-sm">
            {block.name}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Block {block.name}</h1>
            {block.description && <p className="text-slate-500 text-sm">{block.description}</p>}
          </div>
        </div>
        <span className={`badge ${block.isActive ? 'badge-green' : 'badge-red'} ml-auto`}>
          {block.isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Schools', value: block.schools.length, icon: '🏫' },
          { label: 'Teachers', value: block.schools.reduce((s, sc) => s + sc._count.teachers, 0), icon: '👨‍🏫' },
          { label: 'Students', value: block.schools.reduce((s, sc) => s + sc._count.students, 0), icon: '🎓' },
        ].map(card => (
          <div key={card.label} className="stat-card rounded-xl">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{card.icon}</span>
              <div>
                <p className="text-2xl font-bold text-slate-800">{card.value}</p>
                <p className="text-slate-500 text-sm">{card.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Schools list */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Schools in Block {block.name}</h2>
          <Link href={`/admin/schools/new?blockId=${block.id}`} className="btn-primary !w-auto px-4 py-2 text-sm rounded-lg">
            + Add School
          </Link>
        </div>
        <div className="card-clean rounded-xl overflow-hidden">
          <table className="data-table">
            <thead>
              <tr>
                <th>School Name</th>
                <th>UDISE Code</th>
                <th>Headmaster</th>
                <th>Teachers</th>
                <th>Students</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {block.schools.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">No schools in this block yet.</td>
                </tr>
              ) : (
                block.schools.map(school => (
                  <tr key={school.id}>
                    <td className="font-medium text-slate-800">{school.name}</td>
                    <td className="text-slate-500">{school.udiseCode || '—'}</td>
                    <td>{school.headmaster?.name || <span className="text-slate-400 italic">Not assigned</span>}</td>
                    <td>{school._count.teachers}</td>
                    <td>{school._count.students}</td>
                    <td>
                      <Link href={`/admin/schools/${school.id}`} className="text-teal-600 hover:text-teal-700 text-sm font-medium">
                        View
                      </Link>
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
