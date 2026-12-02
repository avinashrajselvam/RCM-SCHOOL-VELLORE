'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

interface TeacherProfile {
  id: string
  name: string
  employeeId: string
  ifhrmsId?: string | null
  photoUrl?: string | null
  fatherName: string | null
  motherName?: string | null
  gender: string
  dateOfBirth: string | null
  religion?: string | null
  caste?: string | null
  community?: string | null
  maritalStatus?: string | null
  phone: string
  altPhone: string | null
  permanentAddress: string | null
  presentAddress?: string | null
  pincode?: string | null
  aadhaarNumber?: string | null
  panNumber?: string | null
  bankAccountNo?: string | null
  bankName?: string | null
  bankBranch?: string | null
  ifscCode?: string | null
  designation: string | null
  subjectSpecialization: string | null
  qualification: string | null
  experienceYears: number | null
  dateOfJoining: string | null
  dateOfPromotion?: string | null
  dateOfRetirement?: string | null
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

  // Edit Bio-Data Modal State
  const [showEditBioData, setShowEditBioData] = useState(false)
  const [bioForm, setBioForm] = useState({
    name: '',
    ifhrmsId: '',
    fatherName: '',
    motherName: '',
    phone: '',
    altPhone: '',
    gender: 'MALE',
    dateOfBirth: '',
    religion: 'Christian',
    caste: '',
    community: 'BC',
    maritalStatus: 'Married',
    aadhaarNumber: '',
    panNumber: '',
    bankAccountNo: '',
    bankName: '',
    bankBranch: '',
    ifscCode: '',
    permanentAddress: '',
    presentAddress: '',
    pincode: '',
    qualification: '',
    designation: '',
    subjectSpecialization: '',
    serviceType: 'Permanent',
    experienceYears: 0,
    dateOfJoining: '',
    dateOfPromotion: '',
    photoUrl: '',
  })
  const [savingBio, setSavingBio] = useState(false)
  const [bioError, setBioError] = useState('')

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, JPEG, WEBP)')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        callback(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const fetchTeacher = () => {
    if (!params.id) return
    setLoading(true)
    fetch(`/api/admin/teachers/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.teacher) {
          setTeacher(d.teacher)
          setBioForm({
            name: d.teacher.name || '',
            ifhrmsId: d.teacher.ifhrmsId || '',
            fatherName: d.teacher.fatherName || '',
            motherName: d.teacher.motherName || '',
            phone: d.teacher.phone || '',
            altPhone: d.teacher.altPhone || '',
            gender: d.teacher.gender || 'MALE',
            dateOfBirth: d.teacher.dateOfBirth ? d.teacher.dateOfBirth.split('T')[0] : '',
            religion: d.teacher.religion || 'Christian',
            caste: d.teacher.caste || '',
            community: d.teacher.community || 'BC',
            maritalStatus: d.teacher.maritalStatus || 'Married',
            aadhaarNumber: d.teacher.aadhaarNumber || '',
            panNumber: d.teacher.panNumber || '',
            bankAccountNo: d.teacher.bankAccountNo || '',
            bankName: d.teacher.bankName || '',
            bankBranch: d.teacher.bankBranch || '',
            ifscCode: d.teacher.ifscCode || '',
            permanentAddress: d.teacher.permanentAddress || '',
            presentAddress: d.teacher.presentAddress || '',
            pincode: d.teacher.pincode || '',
            qualification: d.teacher.qualification || '',
            designation: d.teacher.designation || '',
            subjectSpecialization: d.teacher.subjectSpecialization || '',
            serviceType: d.teacher.serviceType || 'Permanent',
            experienceYears: d.teacher.experienceYears || 0,
            dateOfJoining: d.teacher.dateOfJoining ? d.teacher.dateOfJoining.split('T')[0] : '',
            dateOfPromotion: d.teacher.dateOfPromotion ? d.teacher.dateOfPromotion.split('T')[0] : '',
            photoUrl: d.teacher.photoUrl || '',
          })
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchTeacher()
  }, [params.id])

  const handleDeleteTeacher = async () => {
    if (!confirm('Are you sure you want to permanently delete this teacher? This action cannot be undone.')) return
    try {
      const res = await fetch(`/api/admin/teachers/${params.id}`, { method: 'DELETE' })
      if (res.ok) {
        router.push('/admin/teachers')
      } else {
        alert('Failed to delete teacher')
      }
    } catch {
      alert('Failed to delete teacher')
    }
  }

  const handleSaveBioData = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingBio(true)
    setBioError('')

    try {
      const res = await fetch(`/api/admin/teachers/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bioForm),
      })
      const data = await res.json()
      if (res.ok) {
        setShowEditBioData(false)
        fetchTeacher()
      } else {
        setBioError(data.error || 'Failed to update teacher bio data')
      }
    } catch {
      setBioError('Network error occurred')
    } finally {
      setSavingBio(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-400">Loading teacher profile & bio-data...</div>
  }

  if (!teacher) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500 font-medium">Teacher not found.</p>
        <Link href="/admin/teachers" className="text-blue-600 hover:underline text-sm mt-2 inline-block">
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
          <Link href="/admin/teachers" className="text-slate-400 hover:text-slate-600 transition-colors p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          {/* Profile Photo Display */}
          <div className="w-16 h-16 rounded-2xl bg-[#0f2744] flex items-center justify-center text-white font-extrabold text-2xl shadow-sm overflow-hidden flex-shrink-0 border-2 border-white">
            {teacher.photoUrl ? (
              <img src={teacher.photoUrl} alt={teacher.name} className="w-full h-full object-cover" />
            ) : (
              teacher.name.charAt(0)
            )}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{teacher.name}</h1>
              <span className={`badge ${teacher.isActive ? 'badge-green' : 'badge-red'}`}>
                {teacher.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Emp ID: <span className="font-mono font-semibold text-slate-700">{teacher.employeeId}</span> • {teacher.designation || 'Teacher'} • {teacher.qualification || 'B.Ed'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowEditBioData(true)}
            className="btn-primary !w-auto px-4 py-2 text-xs font-semibold rounded-xl"
          >
            ✏️ Edit Bio-Data
          </button>
          <button
            onClick={handleDeleteTeacher}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-all"
          >
            Delete Teacher
          </button>
        </div>
      </div>

      {/* Grid of Bio-Data & Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Comprehensive Bio-Data Information */}
        <div className="space-y-6 lg:col-span-2">
          {/* BIO DATA INFORMATION SECTION (Requirement 7) */}
          <div className="card-clean rounded-2xl p-6 space-y-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">📋</span>
                <h2 className="text-base font-bold text-slate-900">Bio-Data Information</h2>
              </div>
              <button
                onClick={() => setShowEditBioData(true)}
                className="text-xs text-blue-700 font-semibold hover:underline"
              >
                Edit Bio-Data
              </button>
            </div>

            {/* Personal & Family Details */}
            <div>
              <p className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2.5">👤 Personal & Family Profile</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Full Legal Name</span>
                  <span className="font-bold text-slate-800 text-sm">{teacher.name}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Father's Name</span>
                  <span className="font-semibold text-slate-800">{teacher.fatherName || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Mother's Name</span>
                  <span className="font-semibold text-slate-800">{teacher.motherName || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Date of Birth</span>
                  <span className="font-semibold text-slate-800">
                    {teacher.dateOfBirth ? new Date(teacher.dateOfBirth).toLocaleDateString('en-IN') : '—'}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Gender</span>
                  <span className="font-semibold text-slate-800 capitalize">{teacher.gender.toLowerCase()}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Marital Status</span>
                  <span className="font-semibold text-slate-800">{teacher.maritalStatus || 'Married'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Religion</span>
                  <span className="font-semibold text-slate-800">{teacher.religion || 'Christian'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Community / Caste</span>
                  <span className="font-semibold text-slate-800">{teacher.community || 'BC'} {teacher.caste ? `(${teacher.caste})` : ''}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Employee ID</span>
                  <span className="font-mono font-bold text-slate-800">{teacher.employeeId}</span>
                </div>
              </div>
            </div>

            {/* Official Identification & Banking */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">💳 Official IDs & Banking</p>
                <button
                  type="button"
                  onClick={() => setShowEditBioData(true)}
                  className="text-[11px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-lg transition-colors"
                >
                  ✏️ Edit Banking & IDs
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">IFHRMS ID</span>
                  <span className="font-mono font-bold text-blue-900">{teacher.ifhrmsId || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Aadhaar Number</span>
                  <span className="font-mono font-bold text-slate-800">{teacher.aadhaarNumber || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">PAN Card Number</span>
                  <span className="font-mono font-bold text-slate-800">{teacher.panNumber || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Bank Account Number</span>
                  <span className="font-mono font-semibold text-slate-800">{teacher.bankAccountNo || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Bank Name</span>
                  <span className="font-semibold text-slate-800">{teacher.bankName || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Branch</span>
                  <span className="font-semibold text-slate-800">{teacher.bankBranch || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 sm:col-span-2">
                  <span className="text-slate-400 block mb-0.5">IFSC Code</span>
                  <span className="font-mono font-bold text-slate-800">{teacher.ifscCode || '—'}</span>
                </div>
              </div>
            </div>

            {/* Contact & Residential Details */}
            <div>
              <p className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2.5">📍 Contact & Residential Information</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Primary Mobile Phone</span>
                  <span className="font-mono font-bold text-blue-900">{teacher.phone}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-400 block mb-0.5">Alternate Mobile Phone</span>
                  <span className="font-mono font-semibold text-slate-700">{teacher.altPhone || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 sm:col-span-2">
                  <span className="text-slate-400 block mb-0.5">Permanent Address</span>
                  <span className="font-medium text-slate-800">{teacher.permanentAddress ? `${teacher.permanentAddress} ${teacher.pincode || ''}` : '—'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Documents Section */}
          <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Digital Service Records & Uploaded Docs ({teacher.documents.length})</h2>
              <span className="badge badge-blue">{teacher.documents.length} Files</span>
            </div>

            {teacher.documents.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                No documents uploaded for this teacher yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {teacher.documents.map((doc) => (
                  <div key={doc.id} className="p-3 rounded-xl border border-slate-200 hover:border-blue-400 flex items-center justify-between transition-all bg-white">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">📄</span>
                      <div>
                        <p className="font-bold text-slate-800 text-xs">{doc.title}</p>
                        <p className="text-[10px] text-slate-400">{doc.category.replace(/_/g, ' ')}</p>
                      </div>
                    </div>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-700 font-bold hover:underline"
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Professional Service & School Assignment */}
        <div className="space-y-6 lg:col-span-1">
          <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Service & School</h2>
            <div className="space-y-3.5 text-xs">
              <div>
                <p className="text-slate-400 font-medium">Current Institution</p>
                {currentSchool ? (
                  <div className="mt-1">
                    <Link href={`/admin/schools/${currentSchool.id}`} className="text-blue-700 font-bold hover:underline text-sm block">
                      {currentSchool.name}
                    </Link>
                    <p className="text-[11px] text-slate-500 font-semibold">Block {currentSchool.block.name}</p>
                  </div>
                ) : (
                  <span className="text-slate-400 italic">Not Assigned</span>
                )}
              </div>

              <div>
                <p className="text-slate-400 font-medium">Designation</p>
                <p className="text-slate-900 font-semibold text-sm mt-0.5">{teacher.designation || 'Teacher'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Educational Qualification</p>
                <p className="text-slate-900 font-semibold mt-0.5">{teacher.qualification || 'B.Ed'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Subject Specialization</p>
                <p className="text-slate-900 font-semibold mt-0.5">{teacher.subjectSpecialization || 'General'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Service Type</p>
                <p className="text-slate-900 font-semibold mt-0.5">{teacher.serviceType || 'Permanent'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Experience</p>
                <p className="text-slate-900 font-semibold mt-0.5">{teacher.experienceYears ? `${teacher.experienceYears} Years` : '—'}</p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Date of Joining</p>
                <p className="text-slate-900 font-semibold mt-0.5">
                  {teacher.dateOfJoining ? new Date(teacher.dateOfJoining).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Date of Promotion</p>
                <p className="text-slate-900 font-semibold mt-0.5">
                  {teacher.dateOfPromotion ? new Date(teacher.dateOfPromotion).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </p>
              </div>

              <div>
                <p className="text-slate-400 font-medium">Login User ID / Email</p>
                <p className="text-slate-900 font-mono font-semibold mt-0.5">{teacher.user.email}</p>
              </div>
            </div>
          </div>

          {/* Recent Attendance */}
          <div className="card-clean rounded-2xl p-6 space-y-4 border border-slate-200 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Recent Attendance Logs</h2>
            {teacher.attendances.length === 0 ? (
              <div className="text-center py-4 text-slate-400 text-xs">
                No attendance logs recorded.
              </div>
            ) : (
              <div className="space-y-2">
                {teacher.attendances.slice(0, 5).map((att) => (
                  <div key={att.id} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <span className="font-semibold text-slate-700">{new Date(att.date).toLocaleDateString('en-IN')}</span>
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
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Edit Complete Bio-Data */}
      {showEditBioData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Edit Teacher Bio-Data</h3>
                <p className="text-xs text-slate-500">Update complete biodata and professional details</p>
              </div>
              <button
                onClick={() => setShowEditBioData(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {bioError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {bioError}
              </div>
            )}

            <form onSubmit={handleSaveBioData} className="space-y-4 text-xs">
              {/* Photo & Basic */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Teacher Full Name *</label>
                  <input
                    type="text"
                    required
                    value={bioForm.name}
                    onChange={(e) => setBioForm({ ...bioForm, name: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Teacher Photo (Upload File)</label>
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                      {bioForm.photoUrl ? (
                        <img src={bioForm.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-base">📸</span>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <input
                        type="file"
                        accept="image/*"
                        id="bio-teacher-photo-upload"
                        onChange={(e) => handleImageFile(e, (url) => setBioForm({ ...bioForm, photoUrl: url }))}
                        className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer w-full"
                      />
                      {bioForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setBioForm({ ...bioForm, photoUrl: '' })}
                          className="text-[10px] text-red-600 font-semibold hover:underline block mt-0.5"
                        >
                          ✕ Remove Photo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Parents & Personal */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={bioForm.fatherName}
                    onChange={(e) => setBioForm({ ...bioForm, fatherName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Mother's Name</label>
                  <input
                    type="text"
                    value={bioForm.motherName}
                    onChange={(e) => setBioForm({ ...bioForm, motherName: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={bioForm.dateOfBirth}
                    onChange={(e) => setBioForm({ ...bioForm, dateOfBirth: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Gender</label>
                  <select
                    value={bioForm.gender}
                    onChange={(e) => setBioForm({ ...bioForm, gender: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Religion</label>
                  <input
                    type="text"
                    value={bioForm.religion}
                    onChange={(e) => setBioForm({ ...bioForm, religion: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Community</label>
                  <select
                    value={bioForm.community}
                    onChange={(e) => setBioForm({ ...bioForm, community: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="OC">OC</option>
                    <option value="BC">BC</option>
                    <option value="MBC">MBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Caste</label>
                  <input
                    type="text"
                    value={bioForm.caste}
                    onChange={(e) => setBioForm({ ...bioForm, caste: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* IDs & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">IFHRMS ID</label>
                  <input
                    type="text"
                    placeholder="e.g. IFHRMS-77218"
                    value={bioForm.ifhrmsId}
                    onChange={(e) => setBioForm({ ...bioForm, ifhrmsId: e.target.value })}
                    className="input-field font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Primary Phone *</label>
                  <input
                    type="text"
                    required
                    value={bioForm.phone}
                    onChange={(e) => setBioForm({ ...bioForm, phone: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Alt Phone</label>
                  <input
                    type="text"
                    value={bioForm.altPhone}
                    onChange={(e) => setBioForm({ ...bioForm, altPhone: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Aadhaar Number</label>
                  <input
                    type="text"
                    placeholder="xxxx xxxx xxxx"
                    value={bioForm.aadhaarNumber}
                    onChange={(e) => setBioForm({ ...bioForm, aadhaarNumber: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Official IDs & Banking */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-blue-900">💳 PAN & Banking Details</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">PAN Card Number</label>
                    <input
                      type="text"
                      placeholder="e.g. ABCDE1234F"
                      value={bioForm.panNumber}
                      onChange={(e) => setBioForm({ ...bioForm, panNumber: e.target.value.toUpperCase() })}
                      className="input-field bg-white font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Bank Account Number</label>
                    <input
                      type="text"
                      placeholder="Account number"
                      value={bioForm.bankAccountNo}
                      onChange={(e) => setBioForm({ ...bioForm, bankAccountNo: e.target.value })}
                      className="input-field bg-white font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Bank Name</label>
                    <input
                      type="text"
                      placeholder="e.g. State Bank of India"
                      value={bioForm.bankName}
                      onChange={(e) => setBioForm({ ...bioForm, bankName: e.target.value })}
                      className="input-field bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Branch</label>
                    <input
                      type="text"
                      placeholder="e.g. Vellore Main"
                      value={bioForm.bankBranch}
                      onChange={(e) => setBioForm({ ...bioForm, bankBranch: e.target.value })}
                      className="input-field bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">IFSC Code</label>
                    <input
                      type="text"
                      placeholder="e.g. SBIN0000944"
                      value={bioForm.ifscCode}
                      onChange={(e) => setBioForm({ ...bioForm, ifscCode: e.target.value.toUpperCase() })}
                      className="input-field bg-white font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Professional */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Qualification</label>
                  <input
                    type="text"
                    placeholder="e.g. M.Sc., B.Ed."
                    value={bioForm.qualification}
                    onChange={(e) => setBioForm({ ...bioForm, qualification: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Designation</label>
                  <input
                    type="text"
                    value={bioForm.designation}
                    onChange={(e) => setBioForm({ ...bioForm, designation: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Specialization</label>
                  <input
                    type="text"
                    placeholder="e.g. Mathematics, Tamil"
                    value={bioForm.subjectSpecialization}
                    onChange={(e) => setBioForm({ ...bioForm, subjectSpecialization: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Service & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Service Type</label>
                  <select
                    value={bioForm.serviceType}
                    onChange={(e) => setBioForm({ ...bioForm, serviceType: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Consolidated">Consolidated</option>
                    <option value="Temporary">Temporary</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Date of Joining</label>
                  <input
                    type="date"
                    value={bioForm.dateOfJoining}
                    onChange={(e) => setBioForm({ ...bioForm, dateOfJoining: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Date of Promotion</label>
                  <input
                    type="date"
                    value={bioForm.dateOfPromotion}
                    onChange={(e) => setBioForm({ ...bioForm, dateOfPromotion: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Permanent Residential Address</label>
                <textarea
                  rows={2}
                  value={bioForm.permanentAddress}
                  onChange={(e) => setBioForm({ ...bioForm, permanentAddress: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditBioData(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBio}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingBio ? 'Saving Bio-Data...' : 'Update Bio-Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
