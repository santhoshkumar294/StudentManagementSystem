import { NavLink, Link, useLocation } from 'react-router-dom'
import { BarChart3, LayoutDashboard, LogOut, Settings, UserPlus, Users, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: Users },
  { to: '/students/new', label: 'Add Student', icon: UserPlus },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar({ open, onClose }) {
  const { logout } = useAuth()
  const { pathname } = useLocation()
  const active = (to) =>
    to === '/students'
      ? pathname.startsWith('/students') && pathname !== '/students/new'
      : pathname === to

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-navy-900/50 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-900 p-4 text-slate-300 transition-all
        lg:visible lg:translate-x-0 ${open ? 'visible translate-x-0' : 'invisible -translate-x-full'}`}>
        <div className="mb-8 flex items-center justify-between px-2">
          <Link to="/" onClick={onClose} className="flex items-center gap-3 text-xl font-bold text-white">
            <img src="/logo.svg" alt="" className="h-9 w-9" /> EduManage
          </Link>
          <button onClick={onClose} aria-label="Close menu" className="lg:hidden"><X /></button>
        </div>
        <nav className="flex-1 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end onClick={onClose}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition
                ${active(to) ? 'bg-indigo-600 text-white' : 'hover:bg-navy-700 hover:text-white'}`}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-navy-700 hover:text-white">
          <LogOut size={18} /> Sign out
        </button>
      </aside>
    </>
  )
}
