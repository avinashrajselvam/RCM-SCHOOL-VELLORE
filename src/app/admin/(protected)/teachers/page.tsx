'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Teacher {
  id: string
  name: string
  employeeId: string
  phone: string
  designation: string | null
  assignments: { school: { name: string, block: { name: string } } }[]
  _count: { documents: number, attendances: number }
  isActive: boolean
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchTeachers = (p = 1, s = search) => {
    setLoading(true)
    fetch(`/api/admin/teachers?page=${p}&search=${s}`)
      .then(res => res.json())
      .then(data => {
        setTeachers(data.teachers || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchTeachers(1, search)
      setPage(1)
    }, 500)
    return () => clearTimeout(delayDebounceFn)
  }, [search])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchTeachers(newPage, search)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Teachers</h1>
          <p className="text-slate-500 text-sm mt-1">Manage teaching staff across all blocks</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search name, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />
          <Link href="/admin/teachers/new" className="btn-primary !w-auto px-4 py-2 text-sm whitespace-nowrap rounded-lg">
            + Add Teacher
          </Link>
        </div>
      </div>

      <div className="card-clean rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Teacher</th>
                <th>Employee ID</th>
                <th>Current School</th>
                <th>Phone</th>
                <th>Designation</th>
                <th>Docs</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">Loading teachers...</td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">No teachers found.</td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-teal-700/10 text-teal-800 flex items-center justify-center font-bold text-xs">
                          {teacher.name.charAt(0)}
                        </div>
                        <span className="font-semibold text-slate-800">{teacher.name}</span>
                      </div>
                    </td>
                    <td className="text-slate-600 font-mono text-xs">{teacher.employeeId}</td>
                    <td>
                      {teacher.assignments[0] ? (
                        <div>
                          <p className="text-slate-800 font-medium text-sm">{teacher.assignments[0].school.name}</p>
                          <p className="text-xs text-slate-400">Block {teacher.assignments[0].school.block.name}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="text-slate-600">{teacher.phone}</td>
                    <td className="text-slate-600">{teacher.designation || '—'}</td>
                    <td>
                      <span className="badge badge-blue">{teacher._count.documents} files</span>
                    </td>
                    <td>
                      <span className={`badge ${teacher.isActive ? 'badge-green' : 'badge-red'}`}>
                        {teacher.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/teachers/${teacher.id}`} className="text-teal-700 hover:text-teal-900 text-sm font-semibold">
                        Profile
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
