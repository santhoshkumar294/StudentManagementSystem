import { CalendarCheck, CheckCircle2, TrendingUp, UserPlus, Users } from 'lucide-react'
import PageHeader from '../components/layout/PageHeader.jsx'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import StatCard from '../components/dashboard/StatCard.jsx'
import StudentChart from '../components/dashboard/StudentChart.jsx'
import PerformanceChart from '../components/dashboard/PerformanceChart.jsx'
import RecentStudents from '../components/dashboard/RecentStudents.jsx'
import { useStudents } from '../hooks/useStudents.js'
import { studentService } from '../services/studentService.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Dashboard() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useStudents(studentService.stats, 'stats')

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${user.full_name || user.email}`}>
        <Button to="/students/new" icon={UserPlus}>Add student</Button>
      </PageHeader>
      {loading && <Loader />}
      {error && <EmptyState error title="Could not load the dashboard" message={error} action={<Button onClick={reload}>Retry</Button>} />}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard index={0} label="Total students" value={data.total} icon={Users} />
            <StatCard index={1} label="Average marks" value={data.average_marks} icon={TrendingUp} tone="bg-sky-50 text-sky-600" />
            <StatCard index={2} label="Pass rate" value={`${data.pass_rate}%`} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
            <StatCard index={3} label="Average attendance" value={`${data.average_attendance}%`} icon={CalendarCheck} tone="bg-amber-50 text-amber-600" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <StudentChart title="Students by branch" data={data.by_branch} xKey="branch" />
            <PerformanceChart title="Average marks by branch" data={data.by_branch} />
            <RecentStudents title="Recently added" students={data.recent} />
            <RecentStudents title="Top performers" students={data.top_performers} />
          </div>
        </div>
      )}
    </>
  )
}
