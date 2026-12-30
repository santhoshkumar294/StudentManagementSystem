import { motion } from 'framer-motion'

export default function StatCard({ label, value, icon: Icon, tone = 'bg-indigo-50 text-indigo-600', index = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="card flex items-center gap-4">
      <span className={`rounded-xl p-3 ${tone}`}><Icon size={22} /></span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </motion.div>
  )
}
