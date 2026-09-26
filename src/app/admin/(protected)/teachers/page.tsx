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
          <h1 className="text-2xl font-bold text-white">Teachers</h1>
          <p className="text-slate-400 text-sm mt-1">Manage teaching staff across all blocks</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search name, ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />
          <Link href="/admin/teachers/new" className="btn-primary !w-auto px-4 py-2 text-sm whitespace-nowrap">
            + Add Teacher
          </Link>
        </div>
      </div>

      <div className="glass-strong rounded-2xl overflow-hidden border border-white/10">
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
                  <td colSpan={8} className="text-center py-8 text-slate-400">Loading...</td>
                </tr>
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-slate-400">No teachers found.</td>
                </tr>
              ) : (
                teachers.map((teacher) => (
                  <tr key={teacher.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-pink-600 flex items-center justify-center text-white font-bold text-xs">
                          {teacher.name.charAt(0)}
                        </div>
                        <span className="font-medium text-white">{teacher.name}</span>
                      </div>
                    </td>
                    <td className="text-slate-300">{teacher.employeeId}</td>
                    <td>
                      {teacher.assignments[0] ? (
                        <div>
                          <p className="text-white text-sm">{teacher.assignments[0].school.name}</p>
                          <p className="text-xs text-slate-500">Block {teacher.assignments[0].school.block.name}</p>
                        </div>
                      ) : (
                        <span className="text-slate-500 italic">Unassigned</span>
                      )}
                    </td>
                    <td>{teacher.phone}</td>
                    <td>{teacher.designation || '-'}</td>
                    <td>
                      <span className="badge badge-blue">{teacher._count.documents} files</span>
                    </td>
                    <td>
                      <span className={`badge ${teacher.isActive ? 'badge-green' : 'badge-red'}`}>
                        {teacher.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/teachers/${teacher.id}`} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">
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
