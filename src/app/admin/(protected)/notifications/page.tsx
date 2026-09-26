export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
        <p className="text-slate-500 text-sm mt-1">System and document expiry notifications.</p>
      </div>
      <div className="stat-card rounded-xl p-12 text-center">
        <div className="text-5xl mb-4">🔔</div>
        <h2 className="text-xl font-semibold text-slate-700 mb-2">Notifications Module</h2>
        <p className="text-slate-500 text-sm">Connect your database to access this module.</p>
      </div>
    </div>
  )
}
