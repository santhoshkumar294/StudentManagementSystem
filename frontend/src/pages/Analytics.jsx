import { RefreshCw } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader.jsx'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StudentChart from '../components/dashboard/StudentChart.jsx'
import PerformanceChart from '../components/dashboard/PerformanceChart.jsx'
import { useStudents } from '../hooks/useStudents.js'
import { studentService } from '../services/studentService.js'
import { GRADES } from '../utils/gradeCalculator.js'
import { YEARS } from '../utils/validators.js'

export default function Analytics() {
  const { data, loading, error, reload } = useStudents(studentService.stats, 'stats')

  return (
    <>
      <PageHeader title="Analytics" subtitle="Performance and enrolment across the college">
        <Button variant="secondary" icon={RefreshCw} onClick={reload} loading={loading}>Refresh</Button>
      </PageHeader>
      {loading && !data && <Loader />}
      {error && <EmptyState error title="Could not load analytics" message={error} action={<Button onClick={reload}>Retry</Button>} />}
      {data && data.total === 0 && (
        <EmptyState title="Nothing to analyse yet" message="Add students to see charts here."
          action={<Button to="/students/new">Add student</Button>} />
      )}
      {data && data.total > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <PerformanceChart title="Marks and attendance by branch" data={data.by_branch} showAttendance />
          <StudentChart title="Grade distribution" xKey="grade"
            data={GRADES.map(({ grade }) => ({ grade, count: data.by_grade.find((g) => g.grade === grade)?.count ?? 0 }))} />
          <StudentChart title="Students by year" xKey="label"
            data={YEARS.map((y) => ({ label: `Year ${y}`, count: data.by_year.find((r) => r.year === y)?.count ?? 0 }))} />
          <StudentChart title="Records added per month (last 12 months)" type="area" xKey="month" data={data.by_month} />
          <section className="card overflow-x-auto lg:col-span-2">
            <h2 className="mb-3 font-semibold text-slate-900">Branch summary</h2>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr><th className="py-2">Branch</th><th>Students</th><th>Avg. marks</th><th>Avg. attendance</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.by_branch.map((b) => (
                  <tr key={b.branch}>
                    <td className="py-2.5 font-semibold">{b.branch}</td><td>{b.count}</td>
                    <td>{b.average_marks}</td><td>{b.average_attendance}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </>
  )
}
