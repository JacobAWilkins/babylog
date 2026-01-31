import './Dashboard.css'
import { mlToOz } from '../utils/analytics'
import StatCard from './StatCard'

function Dashboard({ activities, selectedDate, babyName, volumeUnit = 'oz', onCardClick }) {
  const todayActivities = activities.filter(activity => activity.date === selectedDate)

  // Format date for display (e.g., "Friday, January 31, 2026")
  const formatDate = (dateString) => {
    const date = new Date(dateString + 'T00:00:00')
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  }

  // Calculate stats for selected date
  const stats = {
    feedings: todayActivities.filter(a => a.type === 'feeding').length,
    totalMilk: todayActivities
      .filter(a => a.type === 'feeding')
      .reduce((sum, a) => sum + (parseFloat(a.amount) || 0), 0),
    diaperChanges: todayActivities.filter(a => a.type === 'diaper').length,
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

  return (
    <div className="dashboard">
      <h2 className="dashboard-title">Today's Summary - {formatDate(selectedDate)}</h2>
      <div className="stats-grid">
        <StatCard
          icon="🍼"
          label="Feedings"
          value={stats.feedings}
          subText={`${displayMilk}${volumeUnit} total`}
          color="primary"
          onClick={() => onCardClick && onCardClick('feeding')}
        />
        <StatCard
          icon="🩷"
          label="Diaper Changes"
          value={stats.diaperChanges}
          subText={stats.diaperChanges > 0 ? 'Keep going!' : 'None yet'}
          color="secondary"
          onClick={() => onCardClick && onCardClick('diaper')}
        />
        <StatCard
          icon="💪"
          label="Milk Pumped"
          value={`${displayPumpedMilk}${volumeUnit}`}
          subText={stats.pumpedMilk > 0 ? 'Great job!' : 'None yet'}
          color="accent"
          onClick={() => onCardClick && onCardClick('pumping')}
        />
        <StatCard
          icon="😴"
          label="Sleep"
          value={sleepHours > 0 ? `${sleepHours}h ${sleepMins}m` : `${sleepMins}m`}
          subText="Total sleep time"
          color="info"
          onClick={() => onCardClick && onCardClick('sleep')}
        />
        {stats.temperature && (
          <StatCard
            icon="🌡️"
            label="Temperature"
            value={`${stats.temperature}°F`}
            subText={parseFloat(stats.temperature) <= 100.4 ? 'Normal' : 'Elevated'}
            color="warning"
            onClick={() => onCardClick && onCardClick('temperature')}
          />
        )}
        {stats.weight && (
          <StatCard
            icon="⚖️"
            label="Weight"
            value={`${stats.weight}lbs`}
            subText="Last recorded"
            color="success"
            onClick={() => onCardClick && onCardClick('weight')}
          />
        )}
      </div>
    </div>
  )
}

export default Dashboard
