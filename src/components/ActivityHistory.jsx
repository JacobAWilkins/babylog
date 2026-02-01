import { mlToOz } from '../utils/analytics'
import './ActivityHistory.css'

const ACTIVITY_ICONS = {
  feeding: '🍼',
  breastfeeding: '🤱',
  diaper: '💩',
  pumping: '💪',
  sleep: '😴',
  temperature: '🌡️',
  weight: '⚖️',
  mood: '😊',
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
        if (!activity.amount) return 'Completed'
        const feedingAmount = volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount
        return `${feedingAmount}${volumeUnit}`
      case 'breastfeeding':
        const parts = []
        if (activity.leftDuration) {
          parts.push(`L: ${activity.leftDuration}min`)
        }
        if (activity.rightDuration) {
          parts.push(`R: ${activity.rightDuration}min`)
        }
        if (parts.length > 0) {
          return parts.join(' | ')
        }
        return 'Completed'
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
        const pumpParts = []
        if (activity.leftDuration || activity.leftAmount) {
          const leftAmt = activity.leftAmount ? (volumeUnit === 'oz' ? mlToOz(activity.leftAmount) : activity.leftAmount) : ''
          const leftDur = activity.leftDuration ? `${activity.leftDuration}min` : ''
          pumpParts.push(`L: ${[leftDur, leftAmt && `${leftAmt}${volumeUnit}`].filter(Boolean).join(', ')}`)
        }
        if (activity.rightDuration || activity.rightAmount) {
          const rightAmt = activity.rightAmount ? (volumeUnit === 'oz' ? mlToOz(activity.rightAmount) : activity.rightAmount) : ''
          const rightDur = activity.rightDuration ? `${activity.rightDuration}min` : ''
          pumpParts.push(`R: ${[rightDur, rightAmt && `${rightAmt}${volumeUnit}`].filter(Boolean).join(', ')}`)
        }
        if (pumpParts.length > 0) {
          const total = activity.amount ? (volumeUnit === 'oz' ? mlToOz(activity.amount) : activity.amount) : null
          return pumpParts.join(' | ') + (total ? ` (Total: ${total}${volumeUnit})` : '')
        }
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
                <span className="activity-item-icon">
                  {ACTIVITY_ICONS[activity.type]}
                </span>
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
