'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface SchoolItem {
  id: string
  name: string
  udiseCode: string | null
  address?: string | null
  phone?: string | null
  email?: string | null
  headmaster: { id: string; name: string; phone: string | null; employeeId: string | null } | null
  _count: { teachers: number; students: number; schoolDocuments: number }
}

interface BlockDetail {
  id: string
  name: string
  description: string | null
  isActive: boolean
  schools: SchoolItem[]
}

export default function BlockDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [block, setBlock] = useState<BlockDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id

  const fetchBlock = () => {
    if (!rawId) return
    setLoading(true)
    fetch(`/api/admin/blocks/${encodeURIComponent(rawId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d && d.block) {
          setBlock(d.block)
        } else {
          setBlock(null)
        }
        setLoading(false)
      })
      .catch(() => {
        setBlock(null)
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchBlock()
  }, [rawId])

  const handleDeleteBlock = async () => {
    if (!block) return
    if (!confirm(`Are you sure you want to permanently delete Block ${block.name}? This will remove the block and all schools within it.`)) return
    try {
      const res = await fetch(`/api/admin/blocks/${block.id}`, { method: 'DELETE' })
      if (res.ok) {
        router.push('/admin/blocks')
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete block')
      }
    } catch {
      alert('Error deleting block')
    }
  }

  const handleDeleteSchool = async (schoolId: string, schoolName: string, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (!confirm(`Are you sure you want to permanently delete school "${schoolName}"?`)) return
    try {
      const res = await fetch(`/api/admin/schools/${schoolId}`, { method: 'DELETE' })
      if (res.ok) {
        fetchBlock()
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete school')
      }
    } catch {
      alert('Error deleting school')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-slate-500 text-sm font-medium">
          <svg className="animate-spin h-5 w-5 text-blue-700" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Loading Block dashboard and institutions...
        </div>
      </div>
    )
  }

  if (!block) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">Block not found.</p>
        <Link href="/admin/blocks" className="text-blue-700 hover:underline text-sm mt-2 inline-block font-semibold">
          ← Back to Blocks
        </Link>
      </div>
    )
  }

  const totalSchools = block.schools.length
  const totalTeachers = block.schools.reduce((s, sc) => s + (sc._count?.teachers || 0), 0)
  const totalStudents = block.schools.reduce((s, sc) => s + (sc._count?.students || 0), 0)
  const headmasterAssignedCount = block.schools.filter((sc) => sc.headmaster).length

  const filteredSchools = block.schools.filter((s) => {
    const q = search.toLowerCase()
    return (
      s.name.toLowerCase().includes(q) ||
      (s.udiseCode && s.udiseCode.toLowerCase().includes(q)) ||
      (s.headmaster?.name && s.headmaster.name.toLowerCase().includes(q))
    )
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/admin/blocks"
            className="p-2.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors border border-slate-200/80 bg-white"
            title="Back to Blocks"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-[#0f2744] flex items-center justify-center text-white font-black text-2xl shadow-sm">
              {block.name}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Block {block.name} Dashboard</h1>
              </div>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                {block.description || `Block ${block.name} - Vellore District`} • Overview & Institution Roster
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href={`/admin/schools/new?blockId=${block.id}`}
            className="btn-primary !w-auto px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl shadow-xs"
          >
            + Add School to Block
          </Link>
          <button
            onClick={handleDeleteBlock}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete Block
          </button>
        </div>
      </div>

      {/* DASHBOARD STAT BOXES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Box 1: Total Schools (Blue Top Line) */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all group flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-blue-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">{totalSchools}</p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Total Schools</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-xl text-blue-600 shadow-2xs group-hover:scale-105 transition-transform">
              🏫
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">In Block {block.name}</span>
            <span className="text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform">
              View roster ↓
            </span>
          </div>
        </div>

        {/* Box 2: Total Teachers (Green Top Line) */}
        <Link
          href={`/admin/teachers`}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-emerald-400 hover:shadow-md transition-all group flex flex-col justify-between cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">{totalTeachers}</p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Assigned Teachers</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-xl text-emerald-600 shadow-2xs group-hover:scale-105 transition-transform">
              👨‍🏫
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Active Teaching Staff</span>
            <span className="text-emerald-600 font-bold group-hover:translate-x-0.5 transition-transform">
              All teachers →
            </span>
          </div>
        </Link>

        {/* Box 3: Total Students (Purple Top Line) */}
        <Link
          href={`/admin/students`}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-purple-400 hover:shadow-md transition-all group flex flex-col justify-between cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-purple-500 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">{totalStudents}</p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Enrolled Students</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-xl text-purple-600 shadow-2xs group-hover:scale-105 transition-transform">
              🎓
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Classes 1–12</span>
            <span className="text-purple-600 font-bold group-hover:translate-x-0.5 transition-transform">
              Student list →
            </span>
          </div>
        </Link>

        {/* Box 4: Headmasters (Amber Top Line) */}
        <Link
          href={`/admin/headmasters`}
          className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:border-amber-400 hover:shadow-md transition-all group flex flex-col justify-between cursor-pointer relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-400 rounded-t-2xl" />
          <div className="flex items-start justify-between pt-1">
            <div>
              <p className="text-3xl font-black text-slate-900 tracking-tight">
                {headmasterAssignedCount}
                <span className="text-base font-bold text-slate-400">/{totalSchools}</span>
              </p>
              <p className="text-slate-500 text-xs font-semibold mt-1">Headmasters</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-xl text-amber-600 shadow-2xs group-hover:scale-105 transition-transform">
              👔
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              {headmasterAssignedCount === totalSchools && totalSchools > 0 ? '✓ 100% Assigned' : 'Institutions Covered'}
            </span>
            <span className="text-amber-600 font-bold group-hover:translate-x-0.5 transition-transform">
              Headmasters →
            </span>
          </div>
        </Link>
      </div>

      {/* Schools List Section */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Schools in Block {block.name}</h2>
            <p className="text-slate-500 text-xs">
              Click any school to view full school details, assigned teachers list, and student rosters
            </p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Search school by name, UDISE or Headmaster..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field text-xs py-2 px-3.5 !w-72 bg-white"
            />
          </div>
        </div>

        <div className="card-clean rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>School Name</th>
                  <th>UDISE Code</th>
                  <th>Headmaster</th>
                  <th className="text-center">Teachers</th>
                  <th className="text-center">Students</th>
                  <th className="text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchools.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400 text-sm">
                      {search ? (
                        'No schools matched your search.'
                      ) : (
                        <>
                          No schools found in Block {block.name}.{' '}
                          <Link href={`/admin/schools/new?blockId=${block.id}`} className="text-blue-700 font-bold hover:underline">
                            Add the first school
                          </Link>
                        </>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredSchools.map((school) => (
                    <tr
                      key={school.id}
                      onClick={() => router.push(`/admin/schools/${school.id}`)}
                      className="hover:bg-slate-50/90 cursor-pointer transition-colors group"
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center text-lg flex-shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                            🏫
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block text-sm group-hover:text-blue-700 transition-colors">
                              {school.name}
                            </span>
                            <span className="text-[11px] text-slate-400">Block {block.name}</span>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono text-xs text-slate-600 font-medium">{school.udiseCode || '—'}</td>
                      <td>
                        {school.headmaster ? (
                          <div>
                            <p className="font-semibold text-slate-800 text-xs">{school.headmaster.name}</p>
                            {school.headmaster.phone && (
                              <p className="text-[11px] text-slate-400 font-mono">{school.headmaster.phone}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-xs">Not assigned</span>
                        )}
                      </td>
                      <td className="text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                          👨‍🏫 {school._count?.teachers ?? 0}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-100">
                          🎓 {school._count?.students ?? 0}
                        </span>
                      </td>
                      <td className="text-right pr-4">
                        <div className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Link
                            href={`/admin/schools/${school.id}`}
                            className="px-3 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                          >
                            View Details →
                          </Link>
                          <button
                            onClick={(e) => handleDeleteSchool(school.id, school.name, e)}
                            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors"
                            title="Delete School"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
