import { AlertTriangle, Inbox } from 'lucide-react'

export default function EmptyState({ title, message, action, error }) {
  const Icon = error ? AlertTriangle : Inbox
  return (
    <div role={error ? 'alert' : undefined} className="flex flex-col items-center px-4 py-14 text-center">
      <span className={`mb-4 rounded-2xl p-4 ${error ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
        <Icon size={28} />
      </span>
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
