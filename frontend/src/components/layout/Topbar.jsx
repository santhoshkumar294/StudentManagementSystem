import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Menu, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Topbar({ onMenu }) {
  const { user } = useAuth()
  const [term, setTerm] = useState('')
  const navigate = useNavigate()
  const name = user.full_name || user.email

  const submit = (e) => {
    e.preventDefault()
    navigate(`/students${term.trim() ? `?search=${encodeURIComponent(term.trim())}` : ''}`)
    setTerm('')
  }

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-8">
      <button onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden">
        <Menu size={20} />
      </button>
      <form onSubmit={submit} role="search" className="relative max-w-md flex-1">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Quick student search"
          placeholder="Quick search, then press Enter" className="field !pl-9" />
      </form>
      <Link to="/settings" className="ml-auto flex items-center gap-3">
        <span className="hidden text-right sm:block">
          <span className="block text-sm font-semibold text-slate-900">{name}</span>
          <span className="block text-xs capitalize text-slate-500">{user.role}</span>
        </span>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 font-bold text-indigo-700">
          {name[0].toUpperCase()}
        </span>
      </Link>
    </header>
  )
}
