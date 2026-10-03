'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface School {
  id: string
  name: string
  udiseCode: string | null
  block: { name: string }
  headmaster: { name: string } | null
  _count: { teachers: number; students: number }
  isActive: boolean
}

export default function SchoolsPage() {
  const [schools, setSchools] = useState<School[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchSchools = (p = 1, s = search) => {
    setLoading(true)
    fetch(`/api/admin/schools?page=${p}&search=${s}`)
      .then(res => res.json())
      .then(data => {
        setSchools(data.schools || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchSchools(1, search)
      setPage(1)
    }, 500)
    return () => clearTimeout(delayDebounceFn)
  }, [search])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchSchools(newPage, search)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Schools</h1>
          <p className="text-slate-500 text-sm mt-1">Manage all schools in the district</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search schools..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />
          <Link href="/admin/schools/new" className="btn-primary !w-auto px-4 py-2 text-sm whitespace-nowrap rounded-lg">
            + New School
          </Link>
        </div>
      </div>

      <div className="card-clean rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>School Name</th>
                <th>UDISE Code</th>
                <th>Block</th>
                <th>Headmaster</th>
                <th>Teachers</th>
                <th>Students</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">Loading schools...</td>
                </tr>
              ) : schools.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">No schools found.</td>
                </tr>
              ) : (
                schools.map((school) => (
                  <tr key={school.id}>
                    <td className="font-semibold text-slate-800">{school.name}</td>
                    <td className="text-slate-500 font-mono text-xs">{school.udiseCode || '—'}</td>
                    <td><span className="badge badge-purple">Block {school.block.name}</span></td>
                    <td className="text-slate-700">{school.headmaster?.name || <span className="text-slate-400 italic">Not Assigned</span>}</td>
                    <td className="text-slate-700 font-medium">{school._count.teachers}</td>
                    <td className="text-slate-700 font-medium">{school._count.students}</td>
                    <td>
                      <span className={`badge ${school.isActive ? 'badge-green' : 'badge-red'}`}>
                        {school.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/schools/${school.id}`} className="text-teal-700 hover:text-teal-900 text-sm font-semibold">
                        View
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
