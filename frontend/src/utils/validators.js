// Quick feedback in the browser. The Flask API checks everything again.
export const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL']
export const YEARS = [1, 2, 3, 4]
export const GENDERS = ['Female', 'Male', 'Other']

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const percent = (v) => String(v).trim() !== '' && Number(v) >= 0 && Number(v) <= 100

export function localToday() {
  const d = new Date()
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

export function validateStudent(s) {
  const errors = {}
  if (!/^[A-Za-z0-9/-]{3,20}$/.test(s.roll_number.trim())) errors.roll_number = 'Use 3-20 letters, numbers, / or -.'
  const name = s.full_name.trim()
  if (name.length < 2 || name.length > 100) errors.full_name = 'Name must be 2-100 characters.'
  if (!EMAIL.test(s.email.trim())) errors.email = 'Enter a valid email address.'
  if (s.phone.trim() && !/^[0-9+ -]{7,20}$/.test(s.phone.trim())) errors.phone = 'Use 7-20 digits, spaces, + or -.'
  if (s.date_of_birth && (s.date_of_birth < '1950-01-01' || s.date_of_birth > localToday())) errors.date_of_birth = 'Enter a real past date.'
  if (!s.branch) errors.branch = 'Choose a branch.'
  if (!s.year) errors.year = 'Choose a year.'
  if (!percent(s.marks)) errors.marks = 'Enter a number from 0 to 100.'
  if (!percent(s.attendance)) errors.attendance = 'Enter a number from 0 to 100.'
  if (s.address.length > 300) errors.address = 'Keep it under 300 characters.'
  return errors
}

export function validateLogin({ email, password }) {
  const errors = {}
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address.'
  if (!password) errors.password = 'Enter your password.'
  return errors
}

export function validatePassword({ current_password, new_password, confirm }) {
  const errors = {}
  if (!current_password) errors.current_password = 'Enter your current password.'
  if (new_password.length < 8 || new_password.length > 72) errors.new_password = 'Use 8-72 characters.'
  if (confirm !== new_password) errors.confirm = 'Passwords do not match.'
  return errors
}
