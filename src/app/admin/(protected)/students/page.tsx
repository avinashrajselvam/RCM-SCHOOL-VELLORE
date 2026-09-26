'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Student {
  id: string
  name: string
  admissionNo: string
  class: string
  section: string | null
  gender: string
  school: { name: string, block: { name: string } }
  isActive: boolean
}

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchStudents = (p = 1, s = search) => {
    setLoading(true)
    fetch(`/api/admin/students?page=${p}&search=${s}`)
      .then(res => res.json())
      .then(data => {
        setStudents(data.students || [])
        setTotalPages(data.totalPages || 1)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchStudents(1, search)
      setPage(1)
    }, 500)
    return () => clearTimeout(delayDebounceFn)
  }, [search])

  const handlePageChange = (newPage: number) => {
    if (newPage > 0 && newPage <= totalPages) {
      setPage(newPage)
      fetchStudents(newPage, search)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Students</h1>
          <p className="text-slate-400 text-sm mt-1">Manage student enrollments and records</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search name, admission..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs"
          />
          <Link href="/admin/students/new" className="btn-primary !w-auto px-4 py-2 text-sm whitespace-nowrap">
            + Enroll Student
          </Link>
        </div>
      </div>

      <div className="glass-strong rounded-2xl overflow-hidden border border-white/10">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Admission No</th>
                <th>Class/Sec</th>
                <th>Gender</th>
                <th>School</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">Loading...</td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">No students found.</td>
                </tr>
              ) : (
                students.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-xs">
                          {student.name.charAt(0)}
                        </div>
                        <span className="font-medium text-white">{student.name}</span>
                      </div>
                    </td>
                    <td className="text-slate-300">{student.admissionNo}</td>
                    <td>
                      <span className="badge badge-blue">
                        {student.class} {student.section ? `- ${student.section}` : ''}
                      </span>
                    </td>
                    <td>{student.gender}</td>
                    <td>
                      <p className="text-white text-sm">{student.school.name}</p>
                      <p className="text-xs text-slate-500">Block {student.school.block.name}</p>
                    </td>
                    <td>
                      <span className={`badge ${student.isActive ? 'badge-green' : 'badge-red'}`}>
                        {student.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Link href={`/admin/students/${student.id}`} className="text-indigo-400 hover:text-indigo-300 text-sm font-medium">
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
