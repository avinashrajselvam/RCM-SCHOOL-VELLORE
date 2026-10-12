import Link from 'next/link'

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-brand-pattern flex flex-col items-center justify-center p-4 relative font-sans">
      {/* Top Left Corner Brand Logo Badge */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-3 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-slate-200/90 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="RCM Schools Logo"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shadow-xs border border-slate-200"
        />
        <div className="hidden sm:block">
          <p className="text-xs font-black text-slate-900 leading-tight uppercase">RCM SCHOOLS</p>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Vellore Diocese</p>
        </div>
      </div>

      <div className="card-elevated rounded-3xl w-full max-w-md p-10 text-center bg-white shadow-2xl border border-slate-100 mt-12 sm:mt-0">
        <div className="w-20 h-20 rounded-full p-1 bg-white ring-4 ring-red-500/20 shadow-lg mx-auto mb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="RCM Schools Emblem"
            className="w-full h-full rounded-full object-cover grayscale opacity-80"
          />
        </div>
        <h1 className="text-2xl font-black text-slate-900 mb-2">Access Denied</h1>
        <p className="text-slate-500 text-xs mb-8">You don&apos;t have permission to view this page. Please log in with the appropriate credentials.</p>
        <Link href="/login" className="btn-primary !w-auto inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold">
          ← Back to Login
        </Link>
      </div>
    </div>
  )
}
