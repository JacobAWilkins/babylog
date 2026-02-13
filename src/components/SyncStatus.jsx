import React, { useState, useEffect } from 'react'
import './SyncStatus.css'
import { isOnline, getLastSyncTime, SYNC_STATUS } from '../utils/cloudSync'

function SyncStatus({ status = SYNC_STATUS.SYNCED, onManualSync }) {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [lastSync, setLastSync] = useState(null)

  useEffect(() => {
    // Update last sync time
    const syncTime = getLastSyncTime()
    setLastSync(syncTime)

    // Listen for online/offline events
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [status])

  const getStatusIcon = () => {
    if (isOffline) return '📴'

    switch (status) {
      case SYNC_STATUS.SYNCED:
        return '✓'
      case SYNC_STATUS.SYNCING:
        return '⟳'
      case SYNC_STATUS.ERROR:
        return '⚠'
      case SYNC_STATUS.CONFLICT:
        return '⚡'
      default:
        return '☁'
    }
  }

  const getStatusText = () => {
    if (isOffline) return 'Offline'

    switch (status) {
      case SYNC_STATUS.SYNCED:
        return 'Synced'
      case SYNC_STATUS.SYNCING:
        return 'Syncing...'
      case SYNC_STATUS.ERROR:
        return 'Sync Error'
      case SYNC_STATUS.CONFLICT:
        return 'Conflict'
      default:
        return 'Not Synced'
    }
  }

  const getLastSyncText = () => {
    if (!lastSync || status === SYNC_STATUS.SYNCING) return null

    const syncDate = new Date(lastSync)
    const now = new Date()
    const diffMs = now - syncDate
    const diffMins = Math.floor(diffMs / 60000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`

    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`

    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays}d ago`
  }

  return (
    <div className={`sync-status sync-status-${isOffline ? 'offline' : status}`}>
      <div className="sync-indicator">
        <span className={`sync-icon ${status === SYNC_STATUS.SYNCING ? 'spinning' : ''}`}>
          {getStatusIcon()}
        </span>
        <span className="sync-text">{getStatusText()}</span>
      </div>

      {onManualSync && !isOffline && status !== SYNC_STATUS.SYNCING && (
        <button
          className="btn-manual-sync"
          onClick={onManualSync}
          title="Sync now"
        >
          ⟳
        </button>
      )}

      {isOffline && (
        <div className="offline-indicator">
          <span className="offline-dot">●</span>
          Changes will sync when online
        </div>
      )}
    </div>
  )
}

export default SyncStatus
