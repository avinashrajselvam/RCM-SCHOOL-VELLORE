'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Headmaster {
  id: string
  name: string
  employeeId: string | null
  phone: string | null
  school: { name: string, block: { name: string } }
  user: { email: string, lastLoginAt: string | null }
  isActive: boolean
}

export default function HeadmastersPage() {
  const [headmasters, setHeadmasters] = useState<Headmaster[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchHeadmasters = (p = 1, s = search) => {
    setLoading(true)
    fetch(`/api/admin/headmasters?page=${p}&search=${s}`)
      .then(res => res.json())
      .then(data => {
        setHeadmasters(data.headmasters || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchHeadmasters(1, search)
      setPage(1)
    }, 500)
    return () => clearTimeout(delayDebounceFn)
  }, [search])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchHeadmasters(newPage, search)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Headmasters</h1>
          <p className="text-slate-500 text-sm mt-1">Manage school headmasters and their credentials</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search name, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />
          <Link href="/admin/headmasters/new" className="btn-primary !w-auto px-4 py-2 text-sm whitespace-nowrap rounded-lg">
            + Add Headmaster
          </Link>
        </div>
      </div>

      <div className="card-clean rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Headmaster</th>
                <th>Employee ID</th>
                <th>School</th>
                <th>Email Login</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">Loading headmasters...</td>
                </tr>
              ) : headmasters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">No headmasters found.</td>
                </tr>
              ) : (
                headmasters.map((hm) => (
                  <tr key={hm.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-amber-600/10 text-amber-800 flex items-center justify-center font-bold text-xs">
                          {hm.name.charAt(0)}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800 block">{hm.name}</span>
                          <span className="text-xs text-slate-400">{hm.phone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-600 font-mono text-xs">{hm.employeeId || '—'}</td>
                    <td>
                      <p className="text-slate-800 font-medium text-sm">{hm.school.name}</p>
                      <p className="text-xs text-slate-400">Block {hm.school.block.name}</p>
                    </td>
                    <td className="text-slate-600 text-sm font-medium">{hm.user.email}</td>
                    <td>
                      <span className={`badge ${hm.isActive ? 'badge-green' : 'badge-red'}`}>
                        {hm.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/headmasters/${hm.id}`} className="text-teal-700 hover:text-teal-900 text-sm font-semibold">
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 bg-slate-50/50">
            <button 
              onClick={() => handlePageChange(page - 1)} 
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
            <button 
              onClick={() => handlePageChange(page + 1)} 
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
