import { Loader2 } from 'lucide-react'

export default function Loader({ label = 'Loading…', fullScreen }) {
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-3 ${fullScreen ? 'min-h-screen' : 'py-16'}`}>
      <Loader2 className="animate-spin text-indigo-600" size={32} />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  )
}
