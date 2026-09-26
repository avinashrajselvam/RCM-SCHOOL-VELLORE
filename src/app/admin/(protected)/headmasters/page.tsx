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
          <h1 className="text-2xl font-bold text-white">Headmasters</h1>
          <p className="text-slate-400 text-sm mt-1">Manage school headmasters and their credentials</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search name, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />
          <Link href="/admin/headmasters/new" className="btn-primary !w-auto px-4 py-2 text-sm whitespace-nowrap">
            + Add Headmaster
          </Link>
        </div>
      </div>

      <div className="glass-strong rounded-2xl overflow-hidden border border-white/10">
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
                  <td colSpan={6} className="text-center py-8 text-slate-400">Loading...</td>
                </tr>
              ) : headmasters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">No headmasters found.</td>
                </tr>
              ) : (
                headmasters.map((hm) => (
                  <tr key={hm.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white font-bold text-xs">
                          {hm.name.charAt(0)}
                        </div>
                        <div>
                          <span className="font-medium text-white block">{hm.name}</span>
                          <span className="text-xs text-slate-500">{hm.phone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-300">{hm.employeeId || '-'}</td>
                    <td>
                      <p className="text-white text-sm">{hm.school.name}</p>
                      <p className="text-xs text-slate-500">Block {hm.school.block.name}</p>
                    </td>
                    <td className="text-slate-300 text-sm">{hm.user.email}</td>
                    <td>
                      <span className={`badge ${hm.isActive ? 'badge-green' : 'badge-red'}`}>
                        {hm.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/headmasters/${hm.id}`} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">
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
          <div className="flex items-center justify-between p-4 border-t border-white/5 bg-white/5">
            <button 
              onClick={() => handlePageChange(page - 1)} 
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border border-white/10 text-sm text-slate-300 disabled:opacity-50 hover:bg-white/5"
            >
              Previous
            </button>
            <span className="text-sm text-slate-400">Page {page} of {totalPages}</span>
            <button 
              onClick={() => handlePageChange(page + 1)} 
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-white/10 text-sm text-slate-300 disabled:opacity-50 hover:bg-white/5"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
