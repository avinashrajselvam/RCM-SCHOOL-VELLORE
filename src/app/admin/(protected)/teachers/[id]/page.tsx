'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface TeacherProfile {
  id: string
  name: string
  employeeId: string
  fatherName: string | null
  gender: string
  dateOfBirth: string | null
  phone: string
  altPhone: string | null
  permanentAddress: string | null
  designation: string | null
  subjectSpecialization: string | null
  qualification: string | null
  experienceYears: number | null
  dateOfJoining: string | null
  serviceType: string | null
  salaryGrade: string | null
  isActive: boolean
  user: { email: string; lastLoginAt: string | null }
  assignments: Array<{
    id: string
    assignedAt: string
    isCurrent: boolean
    school: { id: string; name: string; block: { name: string } }
  }>
  documents: Array<{
    id: string
    title: string
    category: string
    fileUrl: string
    createdAt: string
  }>
  attendances: Array<{
    id: string
    date: string
    status: string
    checkInTime: string | null
    checkOutTime: string | null
  }>
}

export default function TeacherProfilePage() {
  const params = useParams()
  const router = useRouter()
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!params.id) return
    fetch(`/api/admin/teachers/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.teacher) setTeacher(d.teacher)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [params.id])

  const handleDeactivate = async () => {
    if (!confirm('Are you sure you want to deactivate this teacher?')) return
    try {
      const res = await fetch(`/api/admin/teachers/${params.id}`, { method: 'DELETE' })
      if (res.ok) {
        router.push('/admin/teachers')
      }
    } catch {
      alert('Failed to deactivate teacher')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading teacher profile...</div>
  }

  if (!teacher) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">Teacher not found.</p>
        <Link href="/admin/teachers" className="text-teal-600 hover:underline text-sm mt-2 inline-block">
          ← Back to Teachers
        </Link>
      </div>
    )
  }

  const currentSchool = teacher.assignments.find((a) => a.isCurrent)?.school

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/teachers" className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="w-14 h-14 rounded-2xl bg-teal-700 flex items-center justify-center text-white font-bold text-2xl shadow-sm">
            {teacher.name.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-800">{teacher.name}</h1>
              <span className={`badge ${teacher.isActive ? 'badge-green' : 'badge-red'}`}>
                {teacher.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-slate-500 text-sm">
              Emp ID: {teacher.employeeId} • {teacher.designation || 'Teacher'} • {teacher.qualification || 'B.Ed'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDeactivate}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-all"
          >
            Deactivate Teacher
          </button>
        </div>
      </div>

      {/* Grid of Profile Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Personal & Professional */}
        <div className="space-y-6 lg:col-span-1">
          <div className="card-clean rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">Personal & Contact</h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-400 font-medium">Email Account</p>
                <p className="text-slate-800 font-medium">{teacher.user.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">Primary Phone</p>
                <p className="text-slate-800">{teacher.phone}</p>
              </div>
              {teacher.altPhone && (
                <div>
                  <p className="text-xs text-slate-400 font-medium">Alternate Phone</p>
                  <p className="text-slate-800">{teacher.altPhone}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-slate-400 font-medium">Gender</p>
                <p className="text-slate-800 capitalize">{teacher.gender.toLowerCase()}</p>
              </div>
              {teacher.permanentAddress && (
                <div>
                  <p className="text-xs text-slate-400 font-medium">Address</p>
                  <p className="text-slate-800">{teacher.permanentAddress}</p>
                </div>
              )}
            </div>
          </div>

          <div className="card-clean rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">Service & School</h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-slate-400 font-medium">Current School</p>
                {currentSchool ? (
                  <div>
                    <Link href={`/admin/schools/${currentSchool.id}`} className="text-teal-700 font-semibold hover:underline">
                      {currentSchool.name}
                    </Link>
                    <p className="text-xs text-slate-500">Block {currentSchool.block.name}</p>
                  </div>
                ) : (
                  <span className="text-slate-400 italic">Not Assigned</span>
                )}
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">Subject Specialization</p>
                <p className="text-slate-800">{teacher.subjectSpecialization || 'General'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">Service Type</p>
                <p className="text-slate-800">{teacher.serviceType || 'Permanent'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium">Experience</p>
                <p className="text-slate-800">{teacher.experienceYears ? `${teacher.experienceYears} Years` : '—'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Documents & Recent Attendance */}
        <div className="space-y-6 lg:col-span-2">
          {/* Documents */}
          <div className="card-clean rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-800">Digital Service Records & Documents ({teacher.documents.length})</h2>
              <span className="badge badge-blue">{teacher.documents.length} Files Uploaded</span>
            </div>

            {teacher.documents.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                No documents uploaded for this teacher yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teacher.documents.map((doc) => (
                  <div key={doc.id} className="p-3 rounded-xl border border-slate-200 hover:border-teal-400 flex items-center justify-between transition-all">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">📄</span>
                      <div>
                        <p className="font-medium text-slate-800 text-sm">{doc.title}</p>
                        <p className="text-xs text-slate-400">{doc.category.replace(/_/g, ' ')}</p>
                      </div>
                    </div>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-teal-600 font-semibold hover:underline"
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Attendance */}
          <div className="card-clean rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">Recent Attendance Logs</h2>
            {teacher.attendances.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                No attendance records found for this teacher.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Check-In</th>
                      <th>Check-Out</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacher.attendances.map((att) => (
                      <tr key={att.id}>
                        <td>{new Date(att.date).toLocaleDateString('en-IN')}</td>
                        <td>
                          <span
                            className={`badge ${
                              att.status === 'PRESENT'
                                ? 'badge-green'
                                : att.status === 'ABSENT'
                                ? 'badge-red'
                                : 'badge-yellow'
                            }`}
                          >
                            {att.status}
                          </span>
                        </td>
                        <td className="text-slate-500">{att.checkInTime || '—'}</td>
                        <td className="text-slate-500">{att.checkOutTime || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
