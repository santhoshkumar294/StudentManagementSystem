import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'

const styles = {
  primary: 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
}

export default function Button({ variant = 'primary', loading, icon: Icon, to, className = '', children, ...props }) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600
    disabled:opacity-60 ${styles[variant]} ${className}`
  const content = (
    <>
      {loading ? <Loader2 size={16} className="animate-spin" /> : Icon && <Icon size={16} />}
      {children}
    </>
  )
  if (to) return <Link to={to} className={classes} {...props}>{content}</Link>
  return (
    <button type="button" {...props} className={classes} disabled={loading || props.disabled}>
      {content}
    </button>
  )
}
