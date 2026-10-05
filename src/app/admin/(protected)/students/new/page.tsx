'use client'

import { useEffect, useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface SchoolOption {
  id: string
  name: string
  blockId?: string
  block?: { id?: string; name: string }
}

interface BlockOption {
  id: string
  name: string
}

function NewStudentForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialSchoolId = searchParams.get('schoolId') || ''
  const initialBlockId = searchParams.get('blockId') || ''
  const initialClass = searchParams.get('class') || '10'

  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [blocks, setBlocks] = useState<BlockOption[]>([])
  const [selectedBlock, setSelectedBlock] = useState(initialBlockId)
  const [formData, setFormData] = useState({
    schoolId: initialSchoolId,
    firstName: '',
    lastName: '',
    admissionNo: '',
    class: initialClass,
    section: 'A',
    rollNo: '',
    emis: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    dateOfBirth: '',
    admissionDate: new Date().toISOString().split('T')[0],
    academicYear: '2024-2025',
    motherTongue: 'Tamil',
    religion: 'Christian',
    community: 'BC',
    caste: '',
    aadharNumber: '',
    motherName: '',
    fatherName: '',
    guardianName: '',
    parentPhone: '',
    parentEmail: '',
    parentOccupation: '',
    address: '',
    pincode: '',
    photoUrl: '',
  })

  const [loading, setLoading] = useState(false)
  const [fetchingSchools, setFetchingSchools] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})

    fetch('/api/admin/schools?limit=200')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) {
          setSchools(d.schools)
          if (initialSchoolId) {
            const found = d.schools.find((s: SchoolOption) => s.id === initialSchoolId)
            if (found && (found.blockId || found.block?.id)) {
              setSelectedBlock(found.blockId || found.block?.id || '')
            }
          } else if (!formData.schoolId && d.schools.length > 0) {
            setFormData((prev) => ({ ...prev, schoolId: d.schools[0].id }))
          }
        }
      })
      .catch(() => {})
      .finally(() => setFetchingSchools(false))
  }, [initialSchoolId])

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.schoolId) {
      setError('Please select an institution.')
      return
    }

    const fullName = `${formData.firstName} ${formData.lastName}`.trim()
    if (!fullName) {
      setError('Please enter the student\'s name.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const payload = {
        ...formData,
        name: fullName,
      }

      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (res.ok && data.student) {
        // Return to students directory or school detail
        if (initialSchoolId) {
          router.push(`/admin/schools/${initialSchoolId}`)
        } else {
          router.push('/admin/students')
        }
      } else {
        setError(data.error || 'Failed to enroll student. Please check input.')
      }
    } catch {
      setError('An unexpected network error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href={initialSchoolId ? `/admin/schools/${initialSchoolId}` : '/admin/students'}
          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Enroll New Student</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Register pupil bio-data, academic particulars and admission credentials</p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold flex items-center justify-between shadow-2xs">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-500 hover:text-red-800 font-bold ml-3">✕</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Institution & Academic Particulars */}
        <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center text-sm font-bold">1</span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Institution & Academic Details</h2>
              <p className="text-[11px] text-slate-500">School assignment, class level and admission credentials</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5 flex items-center justify-between">
                  <span>Administrative Block</span>
                  <span className="text-[10px] text-teal-700 font-bold lowercase">filters schools</span>
                </label>
                <select
                  value={selectedBlock}
                  onChange={(e) => {
                    const bId = e.target.value
                    setSelectedBlock(bId)
                    if (bId) {
                      const match = schools.find((s) => s.blockId === bId || s.block?.id === bId)
                      if (match) setFormData((prev) => ({ ...prev, schoolId: match.id }))
                    }
                  }}
                  className="input-field bg-white font-semibold"
                >
                  <option value="">All Blocks (Show all institutions)</option>
                  {blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      Block {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Select School Institution *</label>
                <select
                  required
                  value={formData.schoolId}
                  onChange={(e) => {
                    const scId = e.target.value
                    setFormData({ ...formData, schoolId: scId })
                    const chosen = schools.find((s) => s.id === scId)
                    if (chosen && (chosen.blockId || chosen.block?.id)) {
                      setSelectedBlock(chosen.blockId || chosen.block?.id || '')
                    }
                  }}
                  className="input-field bg-white"
                  disabled={fetchingSchools}
                >
                  <option value="">{fetchingSchools ? 'Loading institutions...' : 'Choose Institution'}</option>
                  {(selectedBlock
                    ? schools.filter((s) => s.blockId === selectedBlock || s.block?.id === selectedBlock)
                    : schools
                  ).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.block ? `(Block ${s.block.name})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Admission Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ADM-2024-101"
                  value={formData.admissionNo}
                  onChange={(e) => setFormData({ ...formData, admissionNo: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Admission Date *</label>
                <input
                  type="date"
                  required
                  value={formData.admissionDate}
                  onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Academic Year</label>
                <select
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="2023-2024">2023-2024</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2025-2026">2025-2026</option>
                  <option value="2026-2027">2026-2027</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Class / Standard *</label>
                <select
                  value={formData.class}
                  onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                  className="input-field bg-white font-semibold"
                >
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map((cl) => (
                    <option key={cl} value={cl}>Class {cl}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Section</label>
                <input
                  type="text"
                  placeholder="e.g. A"
                  value={formData.section}
                  onChange={(e) => setFormData({ ...formData, section: e.target.value.toUpperCase() })}
                  className="input-field uppercase font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Roll Number</label>
                <input
                  type="text"
                  placeholder="e.g. 15"
                  value={formData.rollNo}
                  onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">EMIS Number</label>
                <input
                  type="text"
                  placeholder="State EMIS (optional)"
                  value={formData.emis}
                  onChange={(e) => setFormData({ ...formData, emis: e.target.value })}
                  className="input-field font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Pupil Bio-Data & Personal Particulars */}
        <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center text-sm font-bold">2</span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Student Bio-Data & Personal Details</h2>
              <p className="text-[11px] text-slate-500">Full name, passport photo, demographics and identity records</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            {/* Name and Photo */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-5">
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">First Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Last Name / Initial</label>
                <input
                  type="text"
                  placeholder="e.g. Kumar S"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Student Photo</label>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-2xs">
                    {formData.photoUrl ? (
                      <img src={formData.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-base">📸</span>
                    )}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer w-full"
                    />
                    {formData.photoUrl && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photoUrl: '' })}
                        className="text-[10px] text-red-600 font-semibold hover:underline block mt-0.5"
                      >
                        ✕ Remove Photo
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Demographics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Date of Birth</label>
                <input
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Gender *</label>
                <select
                  value={formData.gender}
                  onChange={(e: any) => setFormData({ ...formData, gender: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Mother Tongue</label>
                <input
                  type="text"
                  placeholder="e.g. Tamil"
                  value={formData.motherTongue}
                  onChange={(e) => setFormData({ ...formData, motherTongue: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Religion</label>
                <input
                  type="text"
                  placeholder="e.g. Christian"
                  value={formData.religion}
                  onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Community</label>
                <select
                  value={formData.community}
                  onChange={(e) => setFormData({ ...formData, community: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="OC">OC (Open Competition)</option>
                  <option value="BC">BC (Backward Class)</option>
                  <option value="MBC">MBC (Most Backward Class)</option>
                  <option value="SC">SC (Scheduled Caste)</option>
                  <option value="ST">ST (Scheduled Tribe)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Caste / Sub-Caste</label>
                <input
                  type="text"
                  placeholder="e.g. Nadar / Vanniyar / Adi Dravidar"
                  value={formData.caste}
                  onChange={(e) => setFormData({ ...formData, caste: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Aadhaar Number *</label>
                <input
                  type="text"
                  required
                  placeholder="12-digit Aadhaar Card No"
                  value={formData.aadharNumber}
                  onChange={(e) => setFormData({ ...formData, aadharNumber: e.target.value })}
                  className="input-field font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Parent & Residential Particulars */}
        <div className="card-clean rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <span className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center text-sm font-bold">3</span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Parent / Guardian & Residential Information</h2>
              <p className="text-[11px] text-slate-500">Contact details, family information and residential address</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Mother's Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Mother's full name"
                  value={formData.motherName}
                  onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Father's Name</label>
                <input
                  type="text"
                  placeholder="Father's full name"
                  value={formData.fatherName}
                  onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Guardian Name (If applicable)</label>
                <input
                  type="text"
                  placeholder="Guardian's name"
                  value={formData.guardianName}
                  onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Parent Contact Phone *</label>
                <input
                  type="text"
                  required
                  placeholder="10-digit mobile number"
                  value={formData.parentPhone}
                  onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Parent Email</label>
                <input
                  type="email"
                  placeholder="parent@example.com (optional)"
                  value={formData.parentEmail}
                  onChange={(e) => setFormData({ ...formData, parentEmail: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Parent Occupation</label>
                <input
                  type="text"
                  placeholder="e.g. Farmer / Business / Service"
                  value={formData.parentOccupation}
                  onChange={(e) => setFormData({ ...formData, parentOccupation: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3">
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Residential Address</label>
                <input
                  type="text"
                  placeholder="Street name, Door no, Village / Town, District"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1.5">Pincode</label>
                <input
                  type="text"
                  placeholder="e.g. 632001"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  className="input-field font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Link
            href={initialSchoolId ? `/admin/schools/${initialSchoolId}` : '/admin/students'}
            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary !w-auto px-8 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Enrolling Student...
              </>
            ) : (
              'Enroll Student'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function NewStudentPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Loading enrollment form...</div>}>
      <NewStudentForm />
    </Suspense>
  )
}
