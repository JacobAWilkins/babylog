import { useState } from 'react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ComposedChart
} from 'recharts'
import {
  aggregateByDate, getWeekDateRange, getMonthDateRange, getAllTimeeDateRange,
  getActivityLabel, getActivityIcon
} from '../utils/analytics'
import { ACTIVITY_CONFIG } from '../constants/activity'
import Header from './Header'
import './Analytics.css'

// Map of trackable activities with their metadata and metric types
const TRACKABLE_ACTIVITIES = [
  { id: 'feeding', label: ACTIVITY_CONFIG.feeding.label, icon: ACTIVITY_CONFIG.feeding.icon, metricType: 'amount' },
  { id: 'breastfeeding', label: ACTIVITY_CONFIG.breastfeeding.label, icon: ACTIVITY_CONFIG.breastfeeding.icon, metricType: 'duration' },
  { id: 'diaper', label: ACTIVITY_CONFIG.diaper.label, icon: ACTIVITY_CONFIG.diaper.icon, metricType: 'count' },
  { id: 'pumping', label: ACTIVITY_CONFIG.pumping.label, icon: ACTIVITY_CONFIG.pumping.icon, metricType: 'amount' },
  { id: 'sleep', label: ACTIVITY_CONFIG.sleep.label, icon: ACTIVITY_CONFIG.sleep.icon, metricType: 'duration' },
]

function Analytics({ activities, volumeUnit = 'oz', onBack, onNavigateHealth, onSettings, onLogout, babies, activeBabyId, onSelectBaby, onAddBaby }) {
  const [viewType, setViewType] = useState('week')
  const [selectedActivity, setSelectedActivity] = useState('feeding')
  const [baseDate, setBaseDate] = useState(new Date().toISOString().split('T')[0])

  const volumeUnitLabel = volumeUnit === 'ml' ? 'ml' : 'oz'

  const convertVolume = (ml) => {
    if (volumeUnit === 'ml') return Math.round(ml)
    return Math.round(ml / 29.5735)  // Convert ml to oz
  }

  const dateRange = viewType === 'week'
    ? getWeekDateRange(baseDate)
    : viewType === 'month'
      ? getMonthDateRange(baseDate)
      : getAllTimeeDateRange(activities)

  const chartData = aggregateByDate(activities, selectedActivity, dateRange)
  const activityInfo = TRACKABLE_ACTIVITIES.find(a => a.id === selectedActivity)

  // Convert chart data for display based on volumeUnit
  const displayChartData = chartData.map(item => ({
    ...item,
    total: activityInfo?.metricType === 'amount' ? convertVolume(item.total) : item.total
  }))

  const handlePrevious = () => {
    const d = new Date(baseDate)
    if (viewType === 'week') {
      d.setDate(d.getDate() - 7)
    } else {
      d.setMonth(d.getMonth() - 1)
    }
    setBaseDate(d.toISOString().split('T')[0])
  }

  const handleNext = () => {
    const d = new Date(baseDate)
    if (viewType === 'week') {
      d.setDate(d.getDate() + 7)
    } else {
      d.setMonth(d.getMonth() + 1)
    }
    setBaseDate(d.toISOString().split('T')[0])
  }

  const handleToday = () => {
    setBaseDate(new Date().toISOString().split('T')[0])
  }

  // Format date for chart display (MM/DD)
  const formatChartDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-')
    return `${month}/${day}`
  }

  const getChartLabel = () => {
    if (viewType === 'all') {
      return 'All Time'
    }
    if (viewType === 'week') {
      const { startDate, endDate } = getWeekDateRange(baseDate)
      const [startYear, startMonth, startDay] = startDate.split('-')
      const [endYear, endMonth, endDay] = endDate.split('-')
      const startFormatted = new Date(parseInt(startYear), parseInt(startMonth) - 1, parseInt(startDay)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      const endFormatted = new Date(parseInt(endYear), parseInt(endMonth) - 1, parseInt(endDay)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      return `Week of ${startFormatted} - ${endFormatted}`
    } else {
      const [year, month] = baseDate.split('-')
      const d = new Date(parseInt(year), parseInt(month) - 1, 1)
      return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(d)
    }
  }

  const stats = {
    total: chartData.reduce((sum, d) => sum + d.count, 0),
    average: chartData.length > 0 ? (chartData.reduce((sum, d) => sum + d.count, 0) / chartData.length).toFixed(1) : 0,
    maxDaily: chartData.length > 0 ? Math.max(...chartData.map(d => d.count)) : 0,
    minDaily: chartData.filter(d => d.count > 0).length > 0 ? Math.min(...chartData.filter(d => d.count > 0).map(d => d.count)) : 0,
    totalAmount: chartData.reduce((sum, d) => sum + d.total, 0),
    maxAmount: chartData.length > 0 ? Math.max(...chartData.map(d => d.total)) : 0,
    minAmount: chartData.filter(d => d.total > 0).length > 0 ? Math.min(...chartData.filter(d => d.total > 0).map(d => d.total)) : 0,
    averageAmount: chartData.filter(d => d.total > 0).length > 0 ? (chartData.filter(d => d.total > 0).reduce((sum, d) => sum + d.total, 0) / chartData.filter(d => d.total > 0).length).toFixed(1) : 0,
  }

  return (
    <div className="analytics">
      <Header
        title="📊 Analytics"
        babies={babies}
        activeBabyId={activeBabyId}
        onSelectBaby={onSelectBaby}
        onAddBaby={onAddBaby}
        showBabySelector={true}
        actions={[
          { icon: '🏠', title: 'Home', onClick: onBack },
          { icon: '💊', title: 'Health Tracker', onClick: onNavigateHealth, className: 'health-btn' },
          { icon: '⚙️', title: 'Settings', onClick: onSettings, className: 'settings-btn' },
          { icon: '🚪', title: 'Sign out', onClick: onLogout, className: 'logout-btn' }
        ]}
      />

      <main className="analytics-main">
        <div className="analytics-container">
          {/* Activity Selection & Time Period */}
          <section className="analytics-section">
            <div className="controls-grid">
              <div className="control-group">
                <h3>Activity</h3>
                <div className="activity-selector">
                  {TRACKABLE_ACTIVITIES.map(activity => (
                    <button
                      key={activity.id}
                      className={`activity-select-btn ${selectedActivity === activity.id ? 'active' : ''}`}
                      onClick={() => setSelectedActivity(activity.id)}
                    >
                      <span className="icon">{activity.icon}</span>
                      <span className="label">{activity.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="control-group">
                <h3>Time Period</h3>
                <div className="date-controls">
                  <div className="view-type-selector">
                    <button
                      className={`view-btn ${viewType === 'week' ? 'active' : ''}`}
                      onClick={() => setViewType('week')}
                    >
                      Weekly
                    </button>
                    <button
                      className={`view-btn ${viewType === 'month' ? 'active' : ''}`}
                      onClick={() => setViewType('month')}
                    >
                      Monthly
                    </button>
                    <button
                      className={`view-btn ${viewType === 'all' ? 'active' : ''}`}
                      onClick={() => setViewType('all')}
                    >
                      All Time
                    </button>
                  </div>
                  {viewType !== 'all' && (
                    <div className="date-nav">
                      <button className="btn-nav" onClick={handlePrevious}>← Prev</button>
                      <span className="date-label">{getChartLabel()}</span>
                      <button className="btn-nav" onClick={handleNext}>Next →</button>
                      <button className="btn-today" onClick={handleToday}>Today</button>
                    </div>
                  )}
                  {viewType === 'all' && (
                    <div className="date-nav">
                      <span className="date-label">{getChartLabel()}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Summary & Chart Grid */}
          <div className="summary-chart-grid">
            {/* Stats Cards */}
            <section className="analytics-section">
              <h3>Summary</h3>
              <div className="stats-cards">
                <div className="stat-card-item">
                  <div className="stat-label">Total Activities</div>
                  <div className="stat-value">{stats.total}</div>
                </div>
                <div className="stat-card-item">
                  <div className="stat-label">Daily Average</div>
                  <div className="stat-value">{stats.average}</div>
                </div>
                {selectedActivity === 'diaper' && (
                  <>
                    <div className="stat-card-item">
                      <div className="stat-label">Max Daily Total</div>
                      <div className="stat-value">{stats.maxDaily}</div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Min Daily Total</div>
                      <div className="stat-value">{stats.minDaily}</div>
                    </div>
                  </>
                )}
                {activityInfo?.metricType !== 'count' && (
                  <>
                    <div className="stat-card-item">
                      <div className="stat-label">Total Amount</div>
                      <div className="stat-value">
                        {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.totalAmount)}${volumeUnitLabel}` : `${Math.floor(stats.totalAmount)}m`}
                      </div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Max Daily Amount</div>
                      <div className="stat-value">
                        {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.maxAmount)}${volumeUnitLabel}` : `${Math.floor(stats.maxAmount)}m`}
                      </div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Min Daily Amount</div>
                      <div className="stat-value">
                        {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.minAmount)}${volumeUnitLabel}` : `${Math.floor(stats.minAmount)}m`}
                      </div>
                    </div>
                    <div className="stat-card-item">
                      <div className="stat-label">Avg Daily Amount</div>
                      <div className="stat-value">
                        {activityInfo?.metricType === 'amount' ? `${convertVolume(stats.averageAmount)}${volumeUnitLabel}` : `${Math.floor(stats.averageAmount)}m`}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* Chart */}
            <section className="analytics-section chart-section">
              <h3>
                {activityInfo?.icon} Over Time
              </h3>

              {chartData.length === 0 ? (
                <div className="empty-chart">
                  <p>No data available for this period</p>
                </div>
              ) : (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={300}>
                    {activityInfo?.metricType === 'count' ? (
                      <BarChart data={displayChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                        <XAxis
                          dataKey="date"
                          stroke="#7f8c8d"
                          tick={{ fontSize: 12 }}
                          tickFormatter={formatChartDate}
                        />
                        <YAxis stroke="#7f8c8d" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #e0e6ed',
                            borderRadius: '8px',
                          }}
                        />
                        <Bar dataKey="count" fill="#ff6b9d" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    ) : (
                      <ComposedChart data={displayChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0e6ed" />
                        <XAxis
                          dataKey="date"
                          stroke="#7f8c8d"
                          tick={{ fontSize: 12 }}
                          tickFormatter={formatChartDate}
                        />
                        <YAxis stroke="#7f8c8d" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #e0e6ed',
                            borderRadius: '8px',
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="count"
                          stroke="#ff6b9d"
                          name="Count"
                          strokeWidth={2}
                          dot={{ fill: '#ff6b9d', r: 4 }}
                        />
                        <Bar
                          dataKey="total"
                          fill="#c06c84"
                          name={activityInfo?.metricType === 'amount' ? `Amount (${volumeUnitLabel})` : 'Duration (min)'}
                          radius={[8, 8, 0, 0]}
                        />
                      </ComposedChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {/* Diaper Breakdown - Only show for diaper activity */}
          {selectedActivity === 'diaper' && (
            <section className="analytics-section">
              <h2>Diaper Type Breakdown</h2>
              <div className="diaper-breakdown">
                {(() => {
                  const filtered = activities.filter(a =>
                    a.type === 'diaper' &&
                    a.date >= dateRange.startDate &&
                    a.date <= dateRange.endDate
                  )

                  // Calculate daily stats for each diaper type
                  const getDailyStats = (diaperType) => {
                    const dailyCount = {}
                    filtered.filter(a => a.diaperType === diaperType).forEach(a => {
                      if (!dailyCount[a.date]) {
                        dailyCount[a.date] = 0
                      }
                      dailyCount[a.date]++
                    })
                    const counts = Object.values(dailyCount)
                    return {
                      total: counts.reduce((sum, c) => sum + c, 0),
                      average: counts.length > 0 ? (counts.reduce((sum, c) => sum + c, 0) / counts.length).toFixed(1) : 0,
                      max: counts.length > 0 ? Math.max(...counts) : 0,
                      min: counts.length > 0 ? Math.min(...counts) : 0,
                    }
                  }

                  const counts = {
                    wet: filtered.filter(a => a.diaperType === 'wet').length,
                    dirty: filtered.filter(a => a.diaperType === 'dirty').length,
                    mixed: filtered.filter(a => a.diaperType === 'mixed').length,
                    dry: filtered.filter(a => a.diaperType === 'dry').length,
                  }
                  const total = filtered.length

                  return (
                    <div className="breakdown-items">
                      {[
                        { type: 'wet', label: 'Wet', emoji: '💧', color: '#4ecdc4' },
                        { type: 'dirty', label: 'Dirty', emoji: '💩', color: '#ff9999' },
                        { type: 'mixed', label: 'Mixed', emoji: '💧💩', color: '#ffb366' },
                        { type: 'dry', label: 'Dry', emoji: '✨', color: '#b3d9ff' },
                      ].map(item => {
                        const stats = getDailyStats(item.type)
                        return (
                          <div key={item.type} className="breakdown-item">
                            <div className="breakdown-header">
                              <span className="breakdown-emoji">{item.emoji}</span>
                              <span className="breakdown-label">{item.label}</span>
                            </div>
                            <div className="breakdown-stats">
                              <div className="breakdown-count">{counts[item.type]}</div>
                              <div className="breakdown-bar">
                                <div
                                  className="breakdown-fill"
                                  style={{
                                    width: total > 0 ? `${(counts[item.type] / total) * 100}%` : '0%',
                                    backgroundColor: item.color,
                                  }}
                                />
                              </div>
                              <div className="breakdown-percent">
                                {total > 0 ? `${((counts[item.type] / total) * 100).toFixed(1)}%` : '0%'}
                              </div>
                            </div>
                            {counts[item.type] > 0 && (
                              <div className="diaper-stats-mini">
                                <span className="stat-mini">Avg: {stats.average}</span>
                                <span className="stat-mini">Max: {stats.max}</span>
                                <span className="stat-mini">Min: {stats.min}</span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}
              </div>
            </section>
          )}

          {/* Detailed Table */}
          <section className="analytics-section">
            <h2>Detailed View</h2>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Count</th>
                    {activityInfo?.metricType !== 'count' && (
                      <th>{activityInfo?.metricType === 'amount' ? `Total (${volumeUnitLabel})` : 'Duration (min)'}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {chartData.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="empty-cell">No data available</td>
                    </tr>
                  ) : (
                    chartData.map((row, idx) => (
                      <tr key={idx} className={row.count === 0 ? 'empty-row' : ''}>
                        <td className="date-cell">
                          {new Date(row.date + 'T00:00:00').toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="count-cell">{row.count}</td>
                        {activityInfo?.metricType !== 'count' && (
                          <td className="amount-cell">
                            {row.total > 0 ? convertVolume(row.total) : '-'}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export default Analytics
