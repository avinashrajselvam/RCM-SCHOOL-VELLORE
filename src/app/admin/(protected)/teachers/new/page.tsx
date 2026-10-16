'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface School {
  id: string
  name: string
  blockId?: string
  block: { id?: string; name: string }
}

interface Block {
  id: string
  name: string
}

function NewTeacherForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialSchoolId = searchParams.get('schoolId') || ''
  const initialBlockId = searchParams.get('blockId') || ''

  const [schools, setSchools] = useState<School[]>([])
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedBlock, setSelectedBlock] = useState(initialBlockId)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    employeeId: '',
    ifhrmsId: '',
    phone: '',
    gender: 'MALE',
    designation: '',
    qualification: '',
    schoolId: initialSchoolId,
    subjectSpecialization: '',
    serviceType: 'Permanent',
    dateOfJoining: '',
    dateOfPromotion: '',
    photoUrl: '',
  })
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, JPEG, WEBP)')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, photoUrl: reader.result as string }))
      }
    }
    reader.readAsDataURL(file)
  }

  useEffect(() => {
    // Fetch Blocks
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})

    // Fetch Schools
    fetch('/api/admin/schools?limit=200')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) {
          setSchools(d.schools)
          // If initialSchoolId is provided, sync selectedBlock
          if (initialSchoolId) {
            const found = d.schools.find((s: School) => s.id === initialSchoolId)
            if (found && (found.blockId || found.block?.id)) {
              setSelectedBlock(found.blockId || found.block?.id || '')
            }
          }
        }
      })
      .catch(() => {})
  }, [initialSchoolId])

  const filteredSchools = selectedBlock
    ? schools.filter((s) => s.blockId === selectedBlock || s.block?.id === selectedBlock)
    : schools

  const handleBlockChange = (blockId: string) => {
    setSelectedBlock(blockId)
    // If current selected school does not belong to this block, reset or pick appropriate
    if (blockId) {
      const isCurrentSchoolInBlock = schools.some(
        (s) => s.id === formData.schoolId && (s.blockId === blockId || s.block?.id === blockId)
      )
      if (!isCurrentSchoolInBlock) {
        setFormData((prev) => ({ ...prev, schoolId: '' }))
      }
    }
  }

  const handleSchoolChange = (schoolId: string) => {
    setFormData((prev) => ({ ...prev, schoolId }))
    if (schoolId) {
      const chosen = schools.find((s) => s.id === schoolId)
      if (chosen && (chosen.blockId || chosen.block?.id)) {
        setSelectedBlock(chosen.blockId || chosen.block?.id || '')
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/teachers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (res.ok && data.teacher) {
        router.push(`/admin/teachers/${data.teacher.id}`)
      } else {
        setError(data.error || 'Failed to create teacher')
      }
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/teachers"
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Add New Teacher</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Register a new faculty profile, block assignment and create their login account</p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold flex items-center justify-between shadow-2xs">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-800 font-bold ml-3">✕</button>
        </div>
      )}

      <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Basic Bio & Account */}
          <div className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
              1. Personal Profile & Credentials
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mrs. Mary Priya"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Employee ID *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TCH-2024-001"
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">IFHRMS ID</label>
                <input
                  type="text"
                  placeholder="e.g. IFHRMS-77218"
                  value={formData.ifhrmsId}
                  onChange={(e) => setFormData({ ...formData, ifhrmsId: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="teacher@rcmschools.in"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Temporary login password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 focus:outline-none p-1 transition-colors"
                  >
                    {showPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Phone Number *</label>
                <input
                  type="text"
                  required
                  placeholder="10-digit mobile number"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Gender</label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="input-field bg-white font-semibold"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Academic & Block Assignment */}
          <div className="space-y-4 pt-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
              2. Designation, Block & Institution Assignment
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Designation</label>
                <input
                  type="text"
                  placeholder="e.g. B.T. Assistant / Primary Teacher"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Subject Specialization</label>
                <input
                  type="text"
                  placeholder="e.g. Mathematics, Science, English"
                  value={formData.subjectSpecialization}
                  onChange={(e) => setFormData({ ...formData, subjectSpecialization: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Highest Qualification</label>
                <input
                  type="text"
                  placeholder="e.g. M.Sc., B.Ed."
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Service Type</label>
                <select
                  value={formData.serviceType}
                  onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="Permanent">Permanent</option>
                  <option value="Consolidated">Consolidated</option>
                  <option value="Temporary">Temporary</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Date of Joining</label>
                <input
                  type="date"
                  value={formData.dateOfJoining}
                  onChange={(e) => setFormData({ ...formData, dateOfJoining: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Date of Promotion</label>
                <input
                  type="date"
                  value={formData.dateOfPromotion}
                  onChange={(e) => setFormData({ ...formData, dateOfPromotion: e.target.value })}
                  className="input-field"
                />
              </div>

              {/* Administrative Block Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1 flex items-center justify-between">
                  <span>Administrative Block</span>
                  <span className="text-[10px] text-blue-700 font-bold lowercase">filters schools</span>
                </label>
                <select
                  value={selectedBlock}
                  onChange={(e) => handleBlockChange(e.target.value)}
                  className="input-field bg-white font-semibold"
                >
                  <option value="">All Blocks (Show all institutions)</option>
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      Block {b.name}
                    </option>
                  ))}
                </select>
                {selectedBlock && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Showing {filteredSchools.length} {filteredSchools.length === 1 ? 'school' : 'schools'} in this block
                  </p>
                )}
              </div>

              {/* Assigned School Dropdown */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Assigned School Institution
                </label>
                <select
                  value={formData.schoolId}
                  onChange={(e) => handleSchoolChange(e.target.value)}
                  className="input-field bg-white"
                >
                  <option value="">Select School Institution (Optional)</option>
                  {filteredSchools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.block ? `Block ${s.block.name}` : 'RCM'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Photo Upload */}
          <div className="space-y-4 pt-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
              3. Faculty Photo
            </h2>

            <div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 border border-dashed border-slate-300 rounded-2xl">
                <div className="w-16 h-16 rounded-xl bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl text-slate-400 font-bold">📷</span>
                  )}
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="teacher-new-photo-upload"
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-[#0f2744] text-white hover:bg-[#1e40af] shadow-sm transition-colors"
                    >
                      📁 Browse Photo File...
                    </label>
                    <input
                      id="teacher-new-photo-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageFile}
                    />
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200 transition-colors"
                      >
                        ✕ Remove Photo
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Upload passport size photo (PNG, JPG, JPEG, WEBP).
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <Link
              href="/admin/teachers"
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary !w-auto px-8 py-2.5 text-xs sm:text-sm font-bold rounded-xl shadow-md flex items-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating Teacher...
                </>
              ) : (
                'Create Teacher Profile'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function NewTeacherPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400 font-semibold">Loading enrollment form...</div>}>
      <NewTeacherForm />
    </Suspense>
  )
}
