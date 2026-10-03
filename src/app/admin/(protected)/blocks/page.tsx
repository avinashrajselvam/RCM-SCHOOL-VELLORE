'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Block {
  id: string
  name: string
  description: string | null
  isActive: boolean
  _count: { schools: number }
  createdAt: string
}

export default function BlocksPage() {
  const [blocks, setBlocks] = useState<Block[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchBlocks = () => {
    setLoading(true)
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => { setBlocks(d.blocks || []); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { fetchBlocks() }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const res = await fetch('/api/admin/blocks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error); setSaving(false); return }
    setShowForm(false)
    setForm({ name: '', description: '' })
    setSaving(false)
    fetchBlocks()
  }

  const handleToggle = async (id: string, isActive: boolean) => {
    await fetch(`/api/admin/blocks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    })
    fetchBlocks()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Administrative Blocks</h1>
          <p className="text-slate-500 text-sm mt-1">Manage administrative blocks (A–K) for Vellore district</p>
        </div>
        <button
          id="create-block-btn"
          onClick={() => setShowForm(true)}
          className="btn-primary !w-auto px-4 py-2.5 text-sm rounded-lg"
        >
          + New Block
        </button>
      </div>

      {/* Create form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-200">
            <h2 className="text-slate-800 font-bold text-lg mb-4">Create New Block</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">Block Name *</label>
                <input
                  id="block-name"
                  type="text"
                  required
                  className="input-field"
                  placeholder="e.g. L"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value.toUpperCase() })}
                  maxLength={10}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">Description</label>
                <input
                  id="block-desc"
                  type="text"
                  className="input-field"
                  placeholder="Optional description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              {error && <p className="text-red-600 text-sm">{error}</p>}
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                <button id="save-block-btn" type="submit" disabled={saving} className="btn-primary flex-1 !py-2 !text-sm rounded-lg">
                  {saving ? 'Creating...' : 'Create Block'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Blocks grid */}
      {loading ? (
        <div className="flex items-center justify-center h-40 text-slate-400">Loading blocks...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {blocks.map((block) => (
            <div key={block.id} className="card-clean rounded-2xl p-5 flex flex-col justify-between hover:border-teal-400 transition-all">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-teal-700 flex items-center justify-center text-white font-bold text-xl shadow-sm">
                    {block.name}
                  </div>
                  <span className={`badge ${block.isActive ? 'badge-green' : 'badge-red'}`}>
                    {block.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="text-slate-800 font-bold text-base">Block {block.name}</h3>
                {block.description && <p className="text-slate-500 text-xs mt-1">{block.description}</p>}
                <p className="text-teal-700 text-sm mt-2 font-semibold">{block._count.schools} schools</p>
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-slate-100">
                <Link
                  href={`/admin/blocks/${block.id}`}
                  className="flex-1 text-center text-xs py-2 rounded-lg bg-teal-50 text-teal-700 font-semibold hover:bg-teal-100 transition-colors"
                >
                  View Details
                </Link>
                <button
                  onClick={() => handleToggle(block.id, block.isActive)}
                  className={`flex-1 text-xs py-2 font-semibold rounded-lg transition-colors ${
                    block.isActive
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {block.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
          {blocks.length === 0 && (
            <div className="col-span-full text-center py-12 text-slate-500">
              No blocks found. <button onClick={() => setShowForm(true)} className="text-indigo-400 hover:underline">Create the first block</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
