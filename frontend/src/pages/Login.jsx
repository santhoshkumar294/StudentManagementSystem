import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import Input from '../components/common/Input.jsx'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { errorMessage } from '../services/api.js'
import { validateLogin } from '../utils/validators.js'
import campus from '../assets/illustrations/campus.svg'

export default function Login() {
  const { user, loading, login } = useAuth()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  if (loading) return <Loader fullScreen />
  if (user) {
    const from = location.state?.from
    return <Navigate to={from ? from.pathname + from.search : '/'} replace />
  }

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const found = validateLogin(form)
    setErrors(found)
    setMessage('')
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await login(form.email.trim(), form.password)
    } catch (error) {
      setMessage(errorMessage(error))
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <div className="hidden flex-col items-center justify-center bg-navy-900 p-12 text-center text-white lg:flex">
        <img src={campus} alt="" className="w-full max-w-md" />
        <h2 className="mt-8 text-3xl font-bold">Every student record, in one place</h2>
        <p className="mt-3 max-w-md text-slate-300">Manage admissions, marks and attendance from a single dashboard.</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          onSubmit={submit} noValidate className="w-full max-w-sm space-y-5">
          <div className="flex items-center gap-3 text-xl font-bold text-navy-900">
            <img src="/logo.svg" alt="" className="h-10 w-10" /> EduManage
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin sign in</h1>
            <p className="mt-1 text-sm text-slate-500">Use your administrator account.</p>
          </div>
          {message && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{message}</p>}
          <Input label="Email" name="email" type="email" autoComplete="username" autoFocus
            value={form.email} onChange={change} error={errors.email} />
          <div className="relative">
            <Input label="Password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password"
              value={form.password} onChange={change} error={errors.password} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-9 text-slate-400">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          <Button type="submit" icon={LogIn} loading={busy} className="w-full">Sign in</Button>
        </motion.form>
      </div>
    </div>
  )
}
