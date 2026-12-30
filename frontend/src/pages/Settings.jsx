import { useState } from 'react'
import { KeyRound, LogOut, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../components/layout/PageHeader.jsx'
import Input from '../components/common/Input.jsx'
import Button from '../components/common/Button.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { api, errorMessage } from '../services/api.js'
import { validatePassword } from '../utils/validators.js'

const BLANK = { current_password: '', new_password: '', confirm: '' }

export default function Settings() {
  const { user, setUser, logout } = useAuth()
  const [name, setName] = useState(user.full_name)
  const [nameError, setNameError] = useState('')
  const [passwords, setPasswords] = useState(BLANK)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState('')

  const saveName = async (e) => {
    e.preventDefault()
    if (name.trim().length < 2) { setNameError('Name must be 2-100 characters.'); return }
    setNameError('')
    setBusy('name')
    try {
      const { data } = await api.put('/profile', { full_name: name })
      setUser(data.user)
      setName(data.user.full_name)
      toast.success('Profile updated')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy('')
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    const found = validatePassword(passwords)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy('password')
    try {
      await api.put('/profile/password', passwords)
      setPasswords(BLANK)
      toast.success('Password changed')
    } catch (error) {
      setErrors(error.response?.data?.fields ?? {})
      toast.error(errorMessage(error))
    } finally {
      setBusy('')
    }
  }

  const bind = (field) => ({
    type: 'password',
    value: passwords[field],
    error: errors[field],
    onChange: (e) => setPasswords({ ...passwords, [field]: e.target.value }),
  })

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" subtitle="Your administrator account" />
      <div className="space-y-6">
        <form onSubmit={saveName} noValidate className="card space-y-4">
          <h2 className="font-semibold text-slate-900">Profile</h2>
          <Input label="Full name" value={name} maxLength={100} error={nameError} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" value={user.email} disabled readOnly hint="Change this in the Supabase dashboard." />
          <Button type="submit" icon={Save} loading={busy === 'name'}>Save profile</Button>
        </form>
        <form onSubmit={savePassword} noValidate className="card space-y-4">
          <h2 className="font-semibold text-slate-900">Change password</h2>
          <Input label="Current password" autoComplete="current-password" {...bind('current_password')} />
          <Input label="New password" autoComplete="new-password" {...bind('new_password')} />
          <Input label="Confirm new password" autoComplete="new-password" {...bind('confirm')} />
          <Button type="submit" icon={KeyRound} loading={busy === 'password'}>Update password</Button>
        </form>
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Sign out of EduManage on this browser.</p>
          <Button variant="secondary" icon={LogOut} onClick={logout}>Sign out</Button>
        </div>
      </div>
    </div>
  )
}
