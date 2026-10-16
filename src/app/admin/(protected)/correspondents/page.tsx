'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface CorrespondentSchool {
  id: string
  name: string
  udiseCode: string | null
  correspondentName: string | null
  phone: string | null
  email: string | null
  block: { id?: string; name: string }
  headmaster: { id?: string; name: string; phone?: string | null } | null
  _count: { teachers: number; students: number; schoolDocuments?: number }
}

interface Block {
  id: string
  name: string
}

export default function CorrespondentsPage() {
  const [schools, setSchools] = useState<CorrespondentSchool[]>([])
  const [blocks, setBlocks] = useState<Block[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedBlock, setSelectedBlock] = useState('')

  // Edit Modal State
  const [editingSchool, setEditingSchool] = useState<CorrespondentSchool | null>(null)
  const [correspondentName, setCorrespondentName] = useState('')
  const [schoolPhone, setSchoolPhone] = useState('')
  const [schoolEmail, setSchoolEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const fetchCorrespondents = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (selectedBlock) params.set('blockId', selectedBlock)

    fetch(`/api/admin/correspondents?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) setSchools(d.schools)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    // Fetch Blocks
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})

    fetchCorrespondents()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCorrespondents()
    }, 250)
    return () => clearTimeout(timer)
  }, [search, selectedBlock])

  const openEditModal = (s: CorrespondentSchool) => {
    setEditingSchool(s)
    setCorrespondentName(s.correspondentName || '')
    setSchoolPhone(s.phone || '')
    setSchoolEmail(s.email || '')
    setError('')
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSchool) return
    setSaving(true)
    setError('')

    try {
      const res = await fetch('/api/admin/correspondents', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolId: editingSchool.id,
          correspondentName: correspondentName.trim(),
          phone: schoolPhone.trim(),
          email: schoolEmail.trim(),
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setEditingSchool(null)
        fetchCorrespondents()
      } else {
        setError(data.error || 'Failed to update correspondent')
      }
    } catch {
      setError('Network error occurred')
    } finally {
      setSaving(false)
    }
  }

  // Calculate statistics
  const totalSchools = schools.length
  const assignedCorrespondents = schools.filter((s) => s.correspondentName && s.correspondentName.trim().length > 0)
  const totalTeachers = schools.reduce((acc, s) => acc + (s._count?.teachers || 0), 0)
  const totalStudents = schools.reduce((acc, s) => acc + (s._count?.students || 0), 0)

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">School Correspondents</h1>
            <span className="badge badge-blue font-bold">Vellore Diocese</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Directory and management of School Correspondents (Rev. Fathers) overseeing RCM institutions.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card-clean rounded-2xl p-4 border border-slate-200/90 shadow-2xs bg-white">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Correspondents Active</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-slate-900">{assignedCorrespondents.length}</span>
            <span className="text-xs text-slate-500">/ {totalSchools} schools</span>
          </div>
        </div>

        <div className="card-clean rounded-2xl p-4 border border-slate-200/90 shadow-2xs bg-white">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Institutions</p>
          <p className="text-2xl font-black text-blue-900 mt-1">{totalSchools}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border border-slate-200/90 shadow-2xs bg-white">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Faculty Governed</p>
          <p className="text-2xl font-black text-emerald-800 mt-1">{totalTeachers}</p>
        </div>

        <div className="card-clean rounded-2xl p-4 border border-slate-200/90 shadow-2xs bg-white">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Students Enrolled</p>
          <p className="text-2xl font-black text-amber-800 mt-1">{totalStudents}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card-clean rounded-2xl p-4 border border-slate-200 shadow-2xs bg-white flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <input
            type="text"
            placeholder="Search by Correspondent name, Rev. Fr., or School..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9 text-xs"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={selectedBlock}
            onChange={(e) => setSelectedBlock(e.target.value)}
            className="input-field bg-white text-xs w-full sm:w-56 font-medium"
          >
            <option value="">All Administrative Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                Block {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Correspondents List Table */}
      <div className="card-clean rounded-2xl border border-slate-200 shadow-xs bg-white overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading correspondents directory...</div>
        ) : schools.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">No correspondents or schools found matching your search.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-clean w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-200/80 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Correspondent</th>
                  <th className="py-3 px-4">Governed Institution</th>
                  <th className="py-3 px-4">Headmaster</th>
                  <th className="py-3 px-4">Staff & Students</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schools.map((school) => {
                  const hasCorrespondent = Boolean(school.correspondentName && school.correspondentName.trim().length > 0)

                  return (
                    <tr key={school.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Correspondent Name */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shadow-2xs flex-shrink-0 ${
                            hasCorrespondent
                              ? 'bg-gradient-to-tr from-amber-100 to-amber-50 text-amber-900 border border-amber-200'
                              : 'bg-slate-100 text-slate-400 border border-slate-200'
                          }`}>
                            ✝️
                          </div>
                          <div>
                            {hasCorrespondent ? (
                              <p className="font-bold text-slate-900 text-sm">{school.correspondentName}</p>
                            ) : (
                              <span className="badge badge-yellow text-[10px] font-bold">Unassigned</span>
                            )}
                            <p className="text-[10px] text-slate-400 font-medium">Diocese of Vellore</p>
                          </div>
                        </div>
                      </td>

                      {/* Governed School */}
                      <td className="py-3 px-4">
                        <Link
                          href={`/admin/schools/${school.id}`}
                          className="font-bold text-blue-700 hover:text-blue-900 hover:underline block leading-tight text-xs"
                        >
                          {school.name}
                        </Link>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="badge badge-blue text-[10px] font-bold">Block {school.block?.name || '—'}</span>
                          {school.udiseCode && (
                            <span className="text-[10px] font-mono text-slate-500">UDISE: {school.udiseCode}</span>
                          )}
                        </div>
                      </td>

                      {/* Headmaster */}
                      <td className="py-3 px-4">
                        {school.headmaster ? (
                          <div>
                            <p className="font-semibold text-slate-800">{school.headmaster.name}</p>
                            {school.headmaster.phone && (
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">{school.headmaster.phone}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Not Assigned</span>
                        )}
                      </td>

                      {/* Teachers & Students */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                            👨‍🏫 {school._count?.teachers || 0}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                            🎓 {school._count?.students || 0}
                          </span>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-4">
                        {school.phone || school.email ? (
                          <div className="space-y-0.5">
                            {school.phone && <p className="font-mono text-slate-600 text-[11px]">📞 {school.phone}</p>}
                            {school.email && <p className="text-slate-500 text-[11px] truncate max-w-[150px]">✉️ {school.email}</p>}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openEditModal(school)}
                          className="btn-secondary !py-1 !px-2.5 text-xs font-bold rounded-lg inline-flex items-center gap-1"
                        >
                          ✏️ Edit
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Edit Correspondent */}
      {editingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Manage School Correspondent</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[280px]">{editingSchool.name}</p>
              </div>
              <button
                onClick={() => setEditingSchool(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">
                  Correspondent Name (Rev. Fr.) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rev. Fr. A. Xavier Raj"
                  value={correspondentName}
                  onChange={(e) => setCorrespondentName(e.target.value)}
                  className="input-field"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Include honorific prefix (e.g. Rev. Fr.) as designated by the Diocese of Vellore.
                </p>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Office Contact Phone</label>
                <input
                  type="text"
                  placeholder="e.g. 0416-2220000 or mobile"
                  value={schoolPhone}
                  onChange={(e) => setSchoolPhone(e.target.value)}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Official Email</label>
                <input
                  type="email"
                  placeholder="correspondent@rcmschools.in"
                  value={schoolEmail}
                  onChange={(e) => setSchoolEmail(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingSchool(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary !py-2 !px-5 font-bold rounded-xl shadow-xs"
                >
                  {saving ? 'Saving...' : 'Save Correspondent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
