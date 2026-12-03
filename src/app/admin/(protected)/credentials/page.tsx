'use client'

import { useEffect, useState } from 'react'

interface CredentialItem {
  userId: string
  email: string
  role: 'HEADMASTER' | 'TEACHER' | 'ADMIN'
  name: string
  phone: string
  schoolName: string
  blockName: string
  schoolId: string
  photoUrl?: string | null
  issuedPassword?: string | null
  isActive: boolean
  lastLoginAt: string | null
  createdAt: string
}

interface SchoolOption {
  id: string
  name: string
  block: { id?: string; name: string }
}

export default function CredentialsPage() {
  const [credentials, setCredentials] = useState<CredentialItem[]>([])
  const [blocks, setBlocks] = useState<Array<{ id: string; name: string }>>([])
  const [schools, setSchools] = useState<SchoolOption[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [blockFilter, setBlockFilter] = useState('')
  const [schoolFilter, setSchoolFilter] = useState('')

  // Create Credential Modal State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [formRole, setFormRole] = useState<'HEADMASTER' | 'TEACHER'>('TEACHER')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    schoolId: '',
    designation: 'Teacher',
    qualification: 'B.Ed',
  })
  const [savingCred, setSavingCred] = useState(false)
  const [formError, setFormError] = useState('')

  // Reset Password Modal State
  const [resetUser, setResetUser] = useState<CredentialItem | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [resetting, setResetting] = useState(false)
  const [resetError, setResetError] = useState('')

  // Edit Credential Modal State
  const [editUser, setEditUser] = useState<CredentialItem | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    schoolId: '',
    isActive: true,
    newPassword: '',
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Print Slip Modal State
  const [slipUser, setSlipUser] = useState<{ cred: CredentialItem; pass?: string } | null>(null)
  const [copiedId, setCopiedId] = useState('')

  const fetchCredentials = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (roleFilter) params.set('role', roleFilter)
    if (blockFilter) params.set('blockId', blockFilter)
    if (schoolFilter) params.set('schoolId', schoolFilter)
    if (search) params.set('search', search)

    fetch(`/api/admin/credentials?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.credentials) setCredentials(d.credentials)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetch('/api/admin/blocks')
      .then((r) => r.json())
      .then((d) => {
        if (d.blocks) setBlocks(d.blocks)
      })
      .catch(() => {})

    fetch('/api/admin/schools?limit=100')
      .then((r) => r.json())
      .then((d) => {
        if (d.schools) setSchools(d.schools)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchCredentials()
  }, [roleFilter, blockFilter, schoolFilter])

  useEffect(() => {
    const t = setTimeout(() => {
      fetchCredentials()
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#'
    let pass = ''
    for (let i = 0; i < 10; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return pass
  }

  const handleAutoSuggest = (name: string, role: string) => {
    const cleanName = name.toLowerCase().replace(/[^a-z]/g, '')
    if (!cleanName) return
    const prefix = role === 'HEADMASTER' ? 'hm' : 'teacher'
    const suggestedEmail = `${prefix}.${cleanName}@rcmschools.in`
    setFormData((prev) => ({
      ...prev,
      name,
      email: prev.email ? prev.email : suggestedEmail,
    }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.schoolId) {
      setFormError('Please select an assigned school.')
      return
    }
    setSavingCred(true)
    setFormError('')

    try {
      const res = await fetch('/api/admin/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          role: formRole,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        setShowCreateModal(false)
        const createdSchool = schools.find((s) => s.id === formData.schoolId)
        // Show credentials slip for printing
        setSlipUser({
          cred: {
            userId: 'new-' + Date.now(),
            email: formData.email,
            role: formRole,
            name: formData.name,
            phone: formData.phone,
            schoolName: createdSchool?.name || 'Assigned School',
            blockName: createdSchool?.block?.name || 'Vellore',
            schoolId: formData.schoolId,
            isActive: true,
            lastLoginAt: null,
            createdAt: new Date().toISOString(),
          },
          pass: formData.password,
        })
        setFormData({
          name: '',
          email: '',
          password: '',
          phone: '',
          schoolId: '',
          designation: 'Teacher',
          qualification: 'B.Ed',
        })
        fetchCredentials()
      } else {
        setFormError(data.error || 'Failed to create login credentials')
      }
    } catch {
      setFormError('An unexpected error occurred')
    } finally {
      setSavingCred(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resetUser) return
    setResetting(true)
    setResetError('')

    try {
      const res = await fetch('/api/admin/credentials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: resetUser.userId,
          newPassword,
        }),
      })
      if (res.ok) {
        setSlipUser({
          cred: { ...resetUser, issuedPassword: newPassword },
          pass: newPassword,
        })
        setResetUser(null)
        setNewPassword('')
        fetchCredentials()
      } else {
        setResetError('Failed to reset password')
      }
    } catch {
      setResetError('Network error occurred')
    } finally {
      setResetting(false)
    }
  }

  const openEditModal = (cred: CredentialItem) => {
    setEditUser(cred)
    setEditForm({
      name: cred.name,
      email: cred.email,
      phone: cred.phone === '—' ? '' : cred.phone,
      schoolId: cred.schoolId || '',
      isActive: cred.isActive,
      newPassword: '',
    })
    setEditError('')
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editUser) return
    setSavingEdit(true)
    setEditError('')

    try {
      const res = await fetch('/api/admin/credentials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editUser.userId,
          name: editUser.role === 'ADMIN' ? undefined : editForm.name,
          email: editForm.email,
          phone: editUser.role === 'ADMIN' ? undefined : editForm.phone,
          schoolId: editUser.role === 'ADMIN' ? undefined : editForm.schoolId,
          isActive: editForm.isActive,
          newPassword: editForm.newPassword.trim() || undefined,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setEditUser(null)
        fetchCredentials()
      } else {
        setEditError(data.error || 'Failed to update credentials')
      }
    } catch {
      setEditError('Network error occurred')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteCredential = async (cred: CredentialItem) => {
    if (cred.role === 'ADMIN') return
    if (!confirm(`Are you sure you want to permanently delete the login account for "${cred.name}" (${cred.email})?`)) {
      return
    }
    try {
      setDeletingId(cred.userId)
      const res = await fetch(`/api/admin/credentials?userId=${encodeURIComponent(cred.userId)}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (res.ok) {
        fetchCredentials()
      } else {
        alert(data.error || 'Failed to delete credential')
      }
    } catch {
      alert('Network error while deleting credential')
    } finally {
      setDeletingId(null)
    }
  }

  const copyToClipboard = (cred: CredentialItem, pass?: string) => {
    const effectivePass = pass || cred.issuedPassword || undefined
    const text = `RCM SCHOOLS MANAGEMENT PORTAL
-----------------------------
Staff Name: ${cred.name}
Role: ${cred.role}
Assigned School: ${cred.schoolName} (Block ${cred.blockName})
Portal Login ID / Email: ${cred.email}
${effectivePass ? `Password: ${effectivePass}\n` : ''}Login URL: https://www.rcmschoolsvellorediocese.com/login`

    navigator.clipboard.writeText(text)
    setCopiedId(cred.userId)
    setTimeout(() => setCopiedId(''), 2500)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Login Credentials Manager</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Admin management for Headmaster and Teacher portal access, User IDs, passwords and login slips
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              name: '',
              email: '',
              password: generatePassword(),
              phone: '',
              schoolId: schools[0]?.id || '',
              designation: 'Teacher',
              qualification: 'B.Ed',
            })
            setShowCreateModal(true)
          }}
          className="btn-primary !w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shadow-sm"
        >
          + Create Login Credentials
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card-clean rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between border border-slate-200 shadow-2xs">
        <div className="flex flex-1 flex-wrap gap-2.5">
          <input
            type="text"
            placeholder="Search staff name or User ID / Email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field max-w-xs text-xs sm:text-sm bg-white"
          />

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="input-field !w-auto text-xs font-semibold bg-white"
          >
            <option value="">All Staff Roles</option>
            <option value="HEADMASTER">Headmasters Only</option>
            <option value="TEACHER">Teachers Only</option>
          </select>

          <select
            value={blockFilter}
            onChange={(e) => {
              setBlockFilter(e.target.value)
              setSchoolFilter('')
            }}
            className="input-field !w-auto text-xs font-semibold bg-white"
          >
            <option value="">All Blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                Block {b.name}
              </option>
            ))}
          </select>

          <select
            value={schoolFilter}
            onChange={(e) => setSchoolFilter(e.target.value)}
            className="input-field !w-auto max-w-[220px] text-xs font-semibold bg-white"
          >
            <option value="">All Schools</option>
            {schools
              .filter((sc) => !blockFilter || sc.block?.id === blockFilter)
              .map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                </option>
              ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium whitespace-nowrap">
          Total Accounts: <span className="font-bold text-slate-800">{credentials.length}</span>
        </div>
      </div>

      {/* Credentials Table */}
      <div className="card-clean rounded-2xl overflow-hidden shadow-xs border border-slate-200">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Staff Member</th>
                <th>Role</th>
                <th>Portal Login ID (User ID)</th>
                <th>Block</th>
                <th>School</th>
                <th>Phone</th>
                <th>Last Login</th>
                <th>Status</th>
                <th className="text-right pr-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400">Loading user credentials...</td>
                </tr>
              ) : credentials.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-400">No credentials found matching criteria.</td>
                </tr>
              ) : (
                credentials.map((cred) => (
                  <tr key={cred.userId} className="hover:bg-slate-50/70 transition-colors">
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shadow-2xs border overflow-hidden flex-shrink-0 ${
                          cred.role === 'ADMIN'
                            ? 'bg-purple-100 text-purple-900 border-purple-200'
                            : cred.role === 'HEADMASTER'
                            ? 'bg-amber-100 text-amber-900 border-amber-200'
                            : 'bg-blue-100 text-blue-900 border-blue-200'
                        }`}>
                          {cred.photoUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={cred.photoUrl} alt={cred.name} className="w-full h-full object-cover" />
                          ) : (
                            cred.name.charAt(0)
                          )}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block text-xs sm:text-sm">{cred.name}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${
                        cred.role === 'ADMIN'
                          ? 'bg-purple-50 text-purple-800 border-purple-200'
                          : cred.role === 'HEADMASTER'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'badge-blue'
                      }`}>
                        {cred.role === 'ADMIN' ? '🛡️ Admin' : cred.role === 'HEADMASTER' ? '👔 Headmaster' : '👨‍🏫 Teacher'}
                      </span>
                    </td>
                    <td>
                      <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded-md border border-slate-200">
                        {cred.email}
                      </span>
                    </td>
                    <td>
                      {cred.blockName && cred.blockName !== '—' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
                          {cred.blockName === 'Central' ? 'Central' : `Block ${cred.blockName}`}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-xs">—</span>
                      )}
                    </td>
                    <td>
                      <p className="text-slate-900 font-semibold text-xs">{cred.schoolName}</p>
                    </td>
                    <td className="font-mono text-xs text-slate-700">{cred.phone}</td>
                    <td className="text-slate-500 text-[11px]">
                      {cred.lastLoginAt ? new Date(cred.lastLoginAt).toLocaleDateString('en-IN') : 'Never'}
                    </td>
                    <td>
                      <span className={`badge ${cred.isActive ? 'badge-green' : 'badge-red'}`}>
                        {cred.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="text-right pr-4">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(cred)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                          title="Edit Credential"
                        >
                          ✏️ Edit
                        </button>

                        <button
                          onClick={() => {
                            setResetUser(cred)
                            setNewPassword(generatePassword())
                          }}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
                          title="Reset Password"
                        >
                          🔑 Reset Pass
                        </button>

                        <button
                          onClick={() => copyToClipboard(cred)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                          title="Copy Login Details"
                        >
                          {copiedId === cred.userId ? '✓ Copied' : '📋 Copy'}
                        </button>

                        <button
                          onClick={() => setSlipUser({ cred })}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors"
                          title="Print Credentials Slip"
                        >
                          🖨️ Slip
                        </button>

                        {cred.role !== 'ADMIN' && (
                          <button
                            onClick={() => handleDeleteCredential(cred)}
                            disabled={deletingId === cred.userId}
                            className="px-2 py-1 text-xs font-semibold rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors disabled:opacity-50"
                            title="Delete Credential"
                          >
                            {deletingId === cred.userId ? '...' : '🗑️'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MODAL: CREATE NEW CREDENTIALS (Requirement 11)
         ───────────────────────────────────────────────────────────── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Create Staff Login Credentials</h3>
                <p className="text-xs text-slate-500">Generate portal username and password for teacher or headmaster</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              {/* Role Picker */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">User Role *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormRole('TEACHER')}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                      formRole === 'TEACHER'
                        ? 'bg-[#0f2744] text-white border-[#0f2744] shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    👨‍🏫 Teacher Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormRole('HEADMASTER')}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                      formRole === 'HEADMASTER'
                        ? 'bg-amber-700 text-white border-amber-700 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    👔 Headmaster Account
                  </button>
                </div>
              </div>

              {/* Institution Selection */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Assigned School *</label>
                <select
                  required
                  value={formData.schoolId}
                  onChange={(e) => setFormData({ ...formData, schoolId: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="">Select Institution</option>
                  {schools.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name} (Block {sc.block.name})
                    </option>
                  ))}
                </select>
              </div>

              {/* Staff Full Name */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Staff Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Britto / Kavitha S"
                  value={formData.name}
                  onChange={(e) => handleAutoSuggest(e.target.value, formRole)}
                  className="input-field"
                />
              </div>

              {/* Login Email / User ID */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Portal User ID / Email *</label>
                <input
                  type="email"
                  required
                  placeholder="username@rcmschools.in"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              {/* Password with Auto-Generator */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold uppercase text-slate-600">Initial Password *</label>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, password: generatePassword() })}
                    className="text-[11px] font-bold text-blue-700 hover:underline"
                  >
                    🎲 Generate Secure Password
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-field font-mono bg-slate-50 font-bold text-slate-900"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Contact Phone Number</label>
                <input
                  type="text"
                  placeholder="10-digit mobile"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCred}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {savingCred ? 'Creating...' : 'Create Credentials'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: RESET PASSWORD
         ───────────────────────────────────────────────────────────── */}
      {resetUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Reset Account Password</h3>
                <p className="text-xs text-slate-500">{resetUser.name} ({resetUser.email})</p>
              </div>
              <button onClick={() => setResetUser(null)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {resetError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold uppercase text-slate-600">New Password *</label>
                  <button
                    type="button"
                    onClick={() => setNewPassword(generatePassword())}
                    className="text-[11px] font-bold text-blue-700 hover:underline"
                  >
                    🎲 Auto Generate
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input-field font-mono font-bold text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setResetUser(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="btn-primary !w-auto px-6 py-2 rounded-xl font-semibold"
                >
                  {resetting ? 'Resetting...' : 'Save & Issue Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: EDIT CREDENTIAL
         ───────────────────────────────────────────────────────────── */}
      {editUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Edit Login Credentials</h3>
                <p className="text-xs text-slate-500">{editUser.role} • {editUser.email}</p>
              </div>
              <button onClick={() => setEditUser(null)} className="text-slate-400 hover:text-slate-600 text-lg">
                ✕
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              {editUser.role !== 'ADMIN' && (
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Staff Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold uppercase text-slate-600 mb-1">Portal Login ID / Email *</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              {editUser.role !== 'ADMIN' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Phone</label>
                    <input
                      type="text"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="input-field font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-slate-600 mb-1">Account Status</label>
                    <select
                      value={editForm.isActive ? 'ACTIVE' : 'DISABLED'}
                      onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === 'ACTIVE' })}
                      className="input-field bg-white font-semibold"
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="DISABLED">Disabled</option>
                    </select>
                  </div>
                </div>
              )}

              {editUser.role !== 'ADMIN' && (
                <div>
                  <label className="block font-semibold uppercase text-slate-600 mb-1">Assigned School</label>
                  <select
                    value={editForm.schoolId}
                    onChange={(e) => setEditForm({ ...editForm, schoolId: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="">-- Unassigned --</option>
                    {schools.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name} (Block {sc.block?.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold uppercase text-slate-600">New Password (Optional)</label>
                  <button
                    type="button"
                    onClick={() => setEditForm({ ...editForm, newPassword: generatePassword() })}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    ↻ Auto-generate
                  </button>
                </div>
                <input
                  type="text"
                  minLength={6}
                  placeholder="Leave blank to keep current password"
                  value={editForm.newPassword}
                  onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                  className="input-field font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="btn-primary !w-auto px-5 py-2 rounded-xl font-bold"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: OFFICIAL CREDENTIALS SLIP (Print & Copy)
         ───────────────────────────────────────────────────────────── */}
      {slipUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
              <h3 className="text-base font-bold text-slate-900">Official Portal Login Slip</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-bold rounded-lg bg-[#0f2744] text-white shadow-2xs hover:bg-[#1e40af]"
                >
                  🖨️ Print
                </button>
                <button
                  onClick={() => setSlipUser(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Official Slip Printable Card */}
            <div className="p-6 rounded-2xl border-2 border-slate-900 bg-slate-50 text-slate-900 space-y-4 text-xs font-sans">
              <div className="text-center border-b-2 border-slate-900 pb-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-600">R.C.M. SCHOOLS MANAGEMENT SYSTEM</p>
                <h4 className="text-base font-black text-slate-900 uppercase">OFFICIAL PORTAL ACCESS CREDENTIALS</h4>
                <p className="text-[11px] font-semibold text-blue-900 mt-0.5">{slipUser.cred.schoolName} (Block {slipUser.cred.blockName})</p>
              </div>

              <div className="space-y-2.5 bg-white p-4 rounded-xl border border-slate-200">
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-slate-500 font-medium">Staff Member Name:</span>
                  <span className="font-extrabold text-slate-900">{slipUser.cred.name}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-slate-500 font-medium">Designated Role:</span>
                  <span className="font-bold text-blue-900">{slipUser.cred.role}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-slate-500 font-medium">Login User ID / Email:</span>
                  <span className="font-mono font-black text-slate-900">{slipUser.cred.email}</span>
                </div>
                {(() => {
                  const effectivePass = slipUser.pass || slipUser.cred.issuedPassword
                  if (effectivePass) {
                    return (
                      <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 bg-amber-50 p-2 rounded-lg">
                        <span className="text-amber-900 font-bold">Password:</span>
                        <span className="font-mono font-black text-amber-950 text-sm">{effectivePass}</span>
                      </div>
                    )
                  }
                  return (
                    <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 bg-slate-50 p-2 rounded-lg print:hidden">
                      <span className="text-slate-500 font-medium">Password:</span>
                      <button
                        type="button"
                        onClick={() => {
                          const targetCred = slipUser.cred
                          setSlipUser(null)
                          setResetUser(targetCred)
                          setNewPassword(generatePassword())
                        }}
                        className="text-[11px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-md border border-amber-300 transition-colors"
                      >
                        🔑 Issue / Reset Password to Show
                      </button>
                    </div>
                  )
                })()}
                <div className="flex justify-between pt-1">
                  <span className="text-slate-500 font-medium">Portal Web Address:</span>
                  <span className="font-mono font-semibold text-slate-700">https://www.rcmschoolsvellorediocese.com/login</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 italic text-center">
                Please keep these credentials secure. Change your password after your first successful login.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 print:hidden">
              <button
                onClick={() => copyToClipboard(slipUser.cred, slipUser.pass)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100"
              >
                📋 Copy Text to Clipboard
              </button>
              <button
                onClick={() => setSlipUser(null)}
                className="btn-primary !w-auto px-5 py-2 text-xs font-semibold rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
