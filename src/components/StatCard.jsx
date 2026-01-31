import './StatCard.css'

function StatCard({ icon, label, value, subText, color = 'primary' }) {
  return (
    <div className={`stat-card stat-card--${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subText && <div className="stat-subtext">{subText}</div>}
      </div>
    </div>
  )
}

export default StatCard
