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

  // Edit Block Modal State
  const [editingBlock, setEditingBlock] = useState<Block | null>(null)
  const [editForm, setEditForm] = useState({ name: '', description: '', isActive: true })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  const fetchBlocks = () => {
    setLoading(true)
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        setBlocks(d.blocks || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchBlocks()
  }, [])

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
    if (!res.ok) {
      setError(data.error || 'Failed to create block')
      setSaving(false)
      return
    }
    setShowForm(false)
    setForm({ name: '', description: '' })
    setSaving(false)
    fetchBlocks()
  }

  const openEditModal = (block: Block) => {
    setEditingBlock(block)
    setEditForm({
      name: block.name,
      description: block.description || '',
      isActive: block.isActive,
    })
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBlock) return
    setSavingEdit(true)
    setEditError('')

    try {
      const res = await fetch(`/api/admin/blocks/${editingBlock.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })
      if (res.ok) {
        setEditingBlock(null)
        fetchBlocks()
      } else {
        const data = await res.json()
        setEditError(data.error || 'Failed to update block')
      }
    } catch {
      setEditError('An unexpected error occurred')
    } finally {
      setSavingEdit(false)
    }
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Administrative Blocks</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Manage administrative blocks (A–K) for Vellore district schools</p>
        </div>
        <button
          id="create-block-btn"
          onClick={() => setShowForm(true)}
          className="btn-primary !w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl shadow-sm"
        >
          + New Block
        </button>
      </div>

      {/* Create form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-slate-900 font-bold text-base">Create New Block</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Block Code / Identifier *</label>
                <input
                  id="block-name"
                  type="text"
                  required
                  className="input-field uppercase font-bold"
                  placeholder="e.g. L"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value.toUpperCase() })}
                  maxLength={10}
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Description / Location Details</label>
                <input
                  id="block-desc"
                  type="text"
                  className="input-field"
                  placeholder="e.g. Block L - Pernambut Region"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              {error && <p className="text-red-600 text-xs font-semibold">{error}</p>}
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button id="save-block-btn" type="submit" disabled={saving} className="btn-primary flex-1 !py-2 !text-xs rounded-xl font-semibold">
                  {saving ? 'Creating...' : 'Create Block'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit form modal */}
      {editingBlock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-slate-900 font-bold text-base">Edit Block {editingBlock.name}</h2>
                <p className="text-[11px] text-slate-500">Update block name and details</p>
              </div>
              <button onClick={() => setEditingBlock(null)} className="text-slate-400 hover:text-slate-600 text-sm font-bold">
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Block Code *</label>
                <input
                  type="text"
                  required
                  className="input-field uppercase font-bold"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value.toUpperCase() })}
                  maxLength={10}
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Description</label>
                <input
                  type="text"
                  className="input-field"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="block-is-active"
                  checked={editForm.isActive}
                  onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500"
                />
                <label htmlFor="block-is-active" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Block is Currently Active
                </label>
              </div>

              {editError && <p className="text-red-600 text-xs font-semibold">{editError}</p>}
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingBlock(null)}
                  className="flex-1 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="btn-primary flex-1 !py-2 !text-xs rounded-xl font-semibold">
                  {savingEdit ? 'Saving...' : 'Update Block'}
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
            <div key={block.id} className="card-clean rounded-2xl p-5 flex flex-col justify-between hover:border-teal-400 transition-all border border-slate-200 shadow-2xs">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-teal-700 flex items-center justify-center text-white font-black text-xl shadow-sm">
                    {block.name}
                  </div>
                  <span className={`badge ${block.isActive ? 'badge-green' : 'badge-red'}`}>
                    {block.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="text-slate-900 font-bold text-base">Block {block.name}</h3>
                {block.description && <p className="text-slate-500 text-xs mt-1 leading-relaxed">{block.description}</p>}
                <p className="text-teal-700 text-xs mt-2.5 font-bold">🏫 {block._count?.schools ?? 4} Schools</p>
              </div>

              <div className="flex gap-2 mt-4 pt-4 border-t border-slate-100">
                <Link
                  href={`/admin/blocks/${block.id}`}
                  className="flex-1 text-center text-xs py-2 rounded-xl bg-teal-50 text-teal-700 font-bold hover:bg-teal-100 transition-colors"
                >
                  View
                </Link>
                <button
                  onClick={() => openEditModal(block)}
                  className="flex-1 text-center text-xs py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleToggle(block.id, block.isActive)}
                  className={`text-xs px-2.5 py-2 font-bold rounded-xl transition-colors ${
                    block.isActive
                      ? 'bg-red-50 text-red-600 hover:bg-red-100'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                  title={block.isActive ? 'Deactivate Block' : 'Activate Block'}
                >
                  {block.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
          {blocks.length === 0 && (
            <div className="col-span-full text-center py-12 text-slate-500 text-sm">
              No blocks found. <button onClick={() => setShowForm(true)} className="text-teal-700 hover:underline font-bold">Create the first block</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
