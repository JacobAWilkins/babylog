import { mlToOz } from '../utils/analytics'
import './ActivityHistory.css'
import { FiDroplet, FiHeart, FiActivity, FiZap, FiMoon, FiThermometer, FiTrendingUp, FiSmile } from 'react-icons/fi'

const ACTIVITY_ICONS = {
  feeding: FiDroplet,
  breastfeeding: FiHeart,
  diaper: FiActivity,
  pumping: FiZap,
  sleep: FiMoon,
  temperature: FiThermometer,
  weight: FiTrendingUp,
  mood: FiSmile,
}

const ACTIVITY_LABELS = {
  feeding: 'Feeding (Bottle)',
  breastfeeding: 'Breastfeeding',
  diaper: 'Diaper Change',
  pumping: 'Milk Pumping',
  sleep: 'Sleep',
  temperature: 'Temperature',
  weight: 'Weight',
  mood: 'Mood',
}

function ActivityHistory({ activities, selectedDate, onDeleteActivity, volumeUnit = 'oz' }) {
  const todayActivities = activities
    .filter(activity => activity.date === selectedDate)
    .sort((a, b) => {
      const timeA = a.time || '00:00'
      const timeB = b.time || '00:00'
      return timeB.localeCompare(timeA)
    })

  const getActivityDetails = (activity) => {
    switch (activity.type) {
      case 'feeding':
      case 'breastfeeding':
        if (!activity.amount) return 'Completed'
        const feedingAmount = volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount
        return `${feedingAmount}${volumeUnit}`
      case 'diaper':
        const diaperEmojis = {
          wet: '💧',
          dirty: '💩',
          mixed: '🟫',
          dry: '🏜️',
        }
        const diaperLabels = {
          wet: 'Wet',
          dirty: 'Dirty',
          mixed: 'Mixed',
          dry: 'Dry',
        }
        const type = activity.diaperType || 'mixed'
        return `${diaperEmojis[type]} ${diaperLabels[type]}`
      case 'pumping':
        const pumpAmount = volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount
        return `${pumpAmount}${volumeUnit}`
      case 'sleep':
        const hours = Math.floor(activity.duration / 60)
        const mins = activity.duration % 60
        return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
      case 'temperature':
        return `${activity.temperature}°F`
      case 'weight':
        return `${activity.weight}lbs`
      case 'mood':
        const moods = { happy: '😊', calm: '😌', fussy: '😤', sleeping: '😴' }
        return moods[activity.mood] || activity.mood
      default:
        return 'Recorded'
    }
  }

  return (
    <div className="activity-history">
      <h3>Activity Log</h3>
      {todayActivities.length === 0 ? (
        <div className="empty-state">
          <p>No activities recorded for this date yet.</p>
          <p className="empty-hint">Add your first activity to get started!</p>
        </div>
      ) : (
        <div className="activities-list">
          {todayActivities.map(activity => (
            <div key={activity.id} className="activity-item">
              <div className="activity-item-left">
                {(() => {
                  const IconComponent = ACTIVITY_ICONS[activity.type]
                  return IconComponent ? <IconComponent size={20} className="activity-item-icon" /> : null
                })()}
                <div className="activity-item-details">
                  <div className="activity-item-title">
                    {ACTIVITY_LABELS[activity.type]}
                  </div>
                  <div className="activity-item-meta">
                    <span className="time">{activity.time}</span>
                    {activity.notes && <span className="notes">{activity.notes}</span>}
                  </div>
                </div>
              </div>
              <div className="activity-item-right">
                <span className="activity-item-value">
                  {getActivityDetails(activity)}
                </span>
                <button
                  className="btn-delete"
                  onClick={() => {
                    if (confirm('Delete this activity?')) {
                      onDeleteActivity(activity.id)
                    }
                  }}
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ActivityHistory
