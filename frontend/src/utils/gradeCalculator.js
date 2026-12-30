// Mirrors the generated `grade` column in supabase/schema.sql.
// Change both together if your college uses different boundaries.
export const GRADES = [
  { grade: 'O', min: 90, points: 10, label: 'Outstanding', style: 'bg-emerald-100 text-emerald-800' },
  { grade: 'A+', min: 80, points: 9, label: 'Excellent', style: 'bg-teal-100 text-teal-800' },
  { grade: 'A', min: 70, points: 8, label: 'Very good', style: 'bg-sky-100 text-sky-800' },
  { grade: 'B+', min: 60, points: 7, label: 'Good', style: 'bg-indigo-100 text-indigo-800' },
  { grade: 'B', min: 50, points: 6, label: 'Above average', style: 'bg-violet-100 text-violet-800' },
  { grade: 'C', min: 40, points: 5, label: 'Pass', style: 'bg-amber-100 text-amber-800' },
  { grade: 'F', min: 0, points: 0, label: 'Fail', style: 'bg-rose-100 text-rose-800' },
]

export function calculateGrade(marks) {
  if (marks === '' || marks === null || marks === undefined) return null
  const value = Math.round(Number(marks) * 100) / 100
  if (!(value >= 0 && value <= 100)) return null
  return GRADES.find((g) => value >= g.min)
}

export const gradeInfo = (grade) => GRADES.find((g) => g.grade === grade)
