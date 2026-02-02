import './Dashboard.css'
import { mlToOz } from '../utils/analytics'
import StatCard from './StatCard'

function Dashboard({ activities, selectedDate, babyName, volumeUnit = 'oz', onCardClick, pinnedActivities = ['feeding', 'diaper', 'pumping', 'sleep'], onCustomize }) {
  const todayActivities = activities.filter(activity => activity.date === selectedDate)

  // Format date for display (e.g., "Friday, January 31, 2026")
  const formatDate = (dateString) => {
    const date = new Date(dateString + 'T00:00:00')
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  }

  // Calculate time since last activity of a given type
  const getTimeSinceLastActivity = (activityType) => {
    const allActivities = activities.filter(a => a.type === activityType)
    if (allActivities.length === 0) return null

    // Get the most recent activity
    const lastActivity = allActivities.reduce((latest, current) => {
      const latestTime = new Date(latest.date + 'T' + (latest.time || '00:00'))
      const currentTime = new Date(current.date + 'T' + (current.time || '00:00'))
      return currentTime > latestTime ? current : latest
    })

    const lastTime = new Date(lastActivity.date + 'T' + (lastActivity.time || '00:00'))
    const now = new Date()
    const diffMs = now - lastTime
    const diffMinutes = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMinutes < 1) return 'Just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  // Calculate stats for selected date
  const stats = {
    feedings: todayActivities.filter(a => a.type === 'feeding').length,
    totalMilk: todayActivities
      .filter(a => a.type === 'feeding')
      .reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0),
    diaperChanges: todayActivities.filter(a => a.type === 'diaper').length,
    diaperTypes: {
      wet: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === 'wet').length,
      dirty: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === 'dirty').length,
      mixed: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === 'mixed').length,
      dry: todayActivities.filter(a => a.type === 'diaper' && a.diaperType === 'dry').length,
    },
    pumpedMilk: todayActivities
      .filter(a => a.type === 'pumping')
      .reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0),
    sleepMinutes: todayActivities
      .filter(a => a.type === 'sleep')
      .reduce((sum, a) => sum + (parseFloat(a.duration) || 0), 0),
    temperature: todayActivities.find(a => a.type === 'temperature')?.temperature || null,
    weight: todayActivities.find(a => a.type === 'weight')?.weight || null,
  }

  const sleepHours = Math.floor(stats.sleepMinutes / 60)
  const sleepMins = stats.sleepMinutes % 60
  const displayMilk = volumeUnit === 'oz' ? mlToOz(stats.totalMilk) : stats.totalMilk
  const displayPumpedMilk = volumeUnit === 'oz' ? mlToOz(stats.pumpedMilk) : stats.pumpedMilk

  // Format diaper breakdown with emojis and counts
  const getDiaperBreakdown = () => {
    const parts = []
    if (stats.diaperTypes.wet > 0) parts.push(`💧${stats.diaperTypes.wet}`)
    if (stats.diaperTypes.dirty > 0) parts.push(`💩${stats.diaperTypes.dirty}`)
    if (stats.diaperTypes.mixed > 0) parts.push(`🟫${stats.diaperTypes.mixed}`)
    if (stats.diaperTypes.dry > 0) parts.push(`🏜️${stats.diaperTypes.dry}`)
    return parts.length > 0 ? parts.join(' • ') : 'No details'
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2 className="dashboard-title">Summary</h2>
        <p className="dashboard-date">{formatDate(selectedDate)}</p>
        <button className="btn-customize" onClick={onCustomize} title="Customize dashboard">⚙️</button>
      </div>
      <div className="stats-grid">
        {pinnedActivities.includes('feeding') && (
          <StatCard
            icon="🍼"
            label="Feedings"
            value={stats.feedings}
            subText={[`${displayMilk}${volumeUnit} total`, `${getTimeSinceLastActivity('feeding') || 'Never'}`]}
            color="primary"
            onClick={() => onCardClick && onCardClick('feeding')}
          />
        )}
        {pinnedActivities.includes('diaper') && (
          <StatCard
            icon="💩"
            label="Diaper Changes"
            value={stats.diaperChanges}
            subText={[`${getDiaperBreakdown()}`, `${getTimeSinceLastActivity('diaper') || 'Never'}`]}
            color="secondary"
            onClick={() => onCardClick && onCardClick('diaper')}
          />
        )}
        {pinnedActivities.includes('pumping') && (
          <StatCard
            icon="💪"
            label="Milk Pumped"
            value={`${displayPumpedMilk}${volumeUnit}`}
            subText={`${getTimeSinceLastActivity('pumping') || 'Never'}`}
            color="accent"
            onClick={() => onCardClick && onCardClick('pumping')}
          />
        )}
        {pinnedActivities.includes('sleep') && (
          <StatCard
            icon="😴"
            label="Sleep"
            value={sleepHours > 0 ? `${sleepHours}h ${sleepMins}m` : `${sleepMins}m`}
            subText={`${getTimeSinceLastActivity('sleep') || 'Never'}`}
            color="info"
            onClick={() => onCardClick && onCardClick('sleep')}
          />
        )}
        {pinnedActivities.includes('breastfeeding') && (
          <StatCard
            icon="🤱"
            label="Breastfeeding"
            value={`${todayActivities.filter(a => a.type === 'breastfeeding').reduce((sum, a) => sum + (parseFloat(a.leftDuration || 0) + parseFloat(a.rightDuration || 0)), 0) || 0}m`}
            subText={[`${todayActivities.filter(a => a.type === 'breastfeeding').length} session(s)`, `${getTimeSinceLastActivity('breastfeeding') || 'Never'}`]}
            color="secondary"
            onClick={() => onCardClick && onCardClick('breastfeeding')}
          />
        )}
        {pinnedActivities.includes('temperature') && stats.temperature && (
          <StatCard
            icon="🌡️"
            label="Temperature"
            value={`${stats.temperature}°F`}
            subText={[`${getTimeSinceLastActivity('temperature') || 'Never'}`, `${parseFloat(stats.temperature) <= 100.4 ? 'Normal' : 'Elevated'}`]}
            color="warning"
            onClick={() => onCardClick && onCardClick('temperature')}
          />
        )}
        {pinnedActivities.includes('weight') && stats.weight && (
          <StatCard
            icon="⚖️"
            label="Weight"
            value={`${stats.weight}lbs`}
            subText={`${getTimeSinceLastActivity('weight') || 'Never'}`}
            color="success"
            onClick={() => onCardClick && onCardClick('weight')}
          />
        )}
      </div>
    </div>
  )
}

export default Dashboard
