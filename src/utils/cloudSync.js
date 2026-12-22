/**
 * Cloud Sync Utility for Premium Users
 * Handles real-time synchronization with Supabase, offline mode, and conflict resolution
 */

import { supabase } from '../lib/supabaseClient'

// Sync status constants
export const SYNC_STATUS = {
  SYNCED: 'synced',
  SYNCING: 'syncing',
  OFFLINE: 'offline',
  ERROR: 'error',
  CONFLICT: 'conflict'
}

// Offline queue in localStorage
const OFFLINE_QUEUE_KEY = 'baby_tracker_offline_queue'
const LAST_SYNC_KEY = 'baby_tracker_last_sync'
const MAX_QUEUE_SIZE = 50 // Maximum number of items in offline queue

/**
 * Check if user is online
 */
export const isOnline = () => {
  return navigator.onLine
}

/**
 * Get offline queue
 */
const getOfflineQueue = () => {
  try {
    const queue = localStorage.getItem(OFFLINE_QUEUE_KEY)
    return queue ? JSON.parse(queue) : []
  } catch (error) {
    console.error('Error reading offline queue:', error)
    return []
  }
}

/**
 * Add to offline queue
 */
const addToOfflineQueue = (operation) => {
  try {
    let queue = getOfflineQueue()

    // Limit queue size to prevent storage quota issues
    if (queue.length >= MAX_QUEUE_SIZE) {
      console.warn(`Offline queue full (${MAX_QUEUE_SIZE} items). Removing oldest items.`)
      // Keep only the most recent items
      queue = queue.slice(-Math.floor(MAX_QUEUE_SIZE * 0.8))
    }

    queue.push({
      ...operation,
      timestamp: new Date().toISOString(),
      id: `offline_${Date.now()}_${Math.random()}`
    })

    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue))
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      console.error('Storage quota exceeded. Clearing offline queue.')
      // Clear the queue to free up space
      clearOfflineQueue()
      // Try adding just this one item
      try {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([{
          ...operation,
          timestamp: new Date().toISOString(),
          id: `offline_${Date.now()}_${Math.random()}`
        }]))
      } catch (retryError) {
        console.error('Failed to save even after clearing queue:', retryError)
      }
    } else {
      console.error('Error adding to offline queue:', error)
    }
  }
}

/**
 * Clear offline queue
 */
const clearOfflineQueue = () => {
  localStorage.removeItem(OFFLINE_QUEUE_KEY)
}

/**
 * Get last sync timestamp
 */
export const getLastSyncTime = () => {
  return localStorage.getItem(LAST_SYNC_KEY)
}

/**
 * Set last sync timestamp
 */
const setLastSyncTime = () => {
  localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString())
}

/**
 * Conflict resolution strategy
 * - 'server': Server data wins
 * - 'local': Local data wins
 * - 'newest': Most recent timestamp wins
 * - 'merge': Attempt to merge both
 */
export const resolveConflict = (localData, serverData, strategy = 'newest') => {
  switch (strategy) {
    case 'server':
      return serverData

    case 'local':
      return localData

    case 'newest': {
      const localTime = new Date(localData.updatedAt || localData.date)
      const serverTime = new Date(serverData.updated_at || serverData.date)
      return localTime > serverTime ? localData : serverData

    }
    case 'merge':
      // Merge strategy: combine arrays, use newest primitives
      if (Array.isArray(localData) && Array.isArray(serverData)) {
        // Merge arrays, dedup by id
        const merged = [...serverData]
        localData.forEach(localItem => {
          const existingIndex = merged.findIndex(item => item.id === localItem.id)
          if (existingIndex >= 0) {
            // Item exists, use newest
            merged[existingIndex] = resolveConflict(localItem, merged[existingIndex], 'newest')
          } else {
            merged.push(localItem)
          }
        })
        return merged
      }
      // For objects, merge properties
      return { ...serverData, ...localData }

    default:
      return serverData
  }
}

/**
 * Sync activities to cloud
 */
export const syncActivitiesToCloud = async (userId, activities) => {
  if (!supabase) {
    console.warn('Supabase not configured')
    return { success: false, error: 'Supabase not configured' }
  }

  if (!isOnline()) {
    addToOfflineQueue({ type: 'sync_activities', userId, data: activities })
    return { success: false, offline: true }
  }

  try {
    // Map activity structure to database columns
    const activitiesWithUser = activities.map(activity => {
      // Database columns: id, user_id, baby_id, type, date, time, duration, amount, notes, photos, logged_by, logged_at, data, created_at, updated_at
      // Store all extra activity-specific fields in the 'data' JSONB column
      const {
        id, baby_id, type, date, time, duration, amount, notes, photos,
        loggedBy, loggedAt, activities: _, timestamp, created_at, updated_at,
        ...extraData
      } = activity

      return {
        id,
        user_id: userId,
        baby_id,
        type,
        date,
        time,
        duration: duration || null,
        amount: amount || null,
        notes: notes || null,
        photos: photos || [],
        logged_by: loggedBy || null,
        logged_at: loggedAt || null,
        data: extraData, // Store diaperType, mood, temperature, etc. in JSONB
        updated_at: new Date().toISOString()
      }
    })

    const { data, error } = await supabase
      .from('activities')
      .upsert(activitiesWithUser, {
        onConflict: 'id',
        ignoreDuplicates: false
      })
      .select()

    if (error) throw error

    setLastSyncTime()
    return { success: true, data }
  } catch (error) {
    console.error('Error syncing activities:', error)
    addToOfflineQueue({ type: 'sync_activities', userId, data: activities })
    return { success: false, error: error.message }
  }
}

/**
 * Sync babies to cloud
 */
export const syncBabiesToCloud = async (userId, babies) => {
  if (!supabase) {
    console.warn('Supabase not configured')
    return { success: false, error: 'Supabase not configured' }
  }

  if (!isOnline()) {
    addToOfflineQueue({ type: 'sync_babies', userId, data: babies })
    return { success: false, offline: true }
  }

  try {
    // Map baby structure to database columns
    const babiesWithUser = babies.map(baby => ({
      id: baby.id,
      user_id: userId,
      name: baby.name,
      birth_date: baby.birthDate || null,
      gender: baby.gender || null,
      photo_url: baby.photoUrl || null,
      pinned_activities: baby.pinnedActivities || ['feeding', 'diaper', 'pumping', 'sleep'],
      health_data: baby.healthData || { medications: [], allergies: [], conditions: [], symptoms: [], vaccines: [] },
      milestone_data: baby.milestoneData || { completed: {}, notes: {}, customMilestones: [] },
      updated_at: new Date().toISOString()
    }))

    const { data, error } = await supabase
      .from('babies')
      .upsert(babiesWithUser, {
        onConflict: 'id',
        ignoreDuplicates: false
      })
      .select()

    if (error) throw error

    setLastSyncTime()
    return { success: true, data }
  } catch (error) {
    console.error('Error syncing babies:', error)
    addToOfflineQueue({ type: 'sync_babies', userId, data: babies })
    return { success: false, error: error.message }
  }
}

/**
 * Delete activity from cloud
 */
export const deleteActivityFromCloud = async (activityId) => {
  if (!supabase) {
    console.warn('Supabase not configured')
    return { success: false, error: 'Supabase not configured' }
  }

  if (!isOnline()) {
    addToOfflineQueue({ type: 'delete_activity', activityId })
    return { success: false, offline: true }
  }

  try {
    const { error } = await supabase
      .from('activities')
      .delete()
      .eq('id', activityId)

    if (error) throw error

    return { success: true }
  } catch (error) {
    console.error('Error deleting activity:', error)
    addToOfflineQueue({ type: 'delete_activity', activityId })
    return { success: false, error: error.message }
  }
}

/**
 * Delete all activities for a baby from cloud
 */
export const deleteAllActivitiesForBaby = async (babyId) => {
  if (!supabase) {
    console.warn('Supabase not configured')
    return { success: false, error: 'Supabase not configured' }
  }

  if (!isOnline()) {
    return { success: false, offline: true }
  }

  try {
    const { error } = await supabase
      .from('activities')
      .delete()
      .eq('baby_id', babyId)

    if (error) throw error

    return { success: true }
  } catch (error) {
    console.error('Error deleting all activities:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Fetch activities from cloud
 */
export const fetchActivitiesFromCloud = async (userId, includePhotos = false) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  if (!isOnline()) {
    return { success: false, offline: true }
  }

  try {
    // CRITICAL: Exclude photos by default to reduce egress by 90%+
    // Photos column can be 500KB-2MB per activity if base64 is used
    const columns = includePhotos
      ? '*'
      : 'id,user_id,baby_id,type,date,time,duration,amount,notes,logged_by,logged_at,data,created_at,updated_at'

    const { data, error } = await supabase
      .from('activities')
      .select(columns)
      .eq('user_id', userId)
      .order('date', { ascending: false })

    if (error) throw error

    // Add empty photos array if not included
    const processedData = includePhotos ? data : data.map(a => ({ ...a, photos: [] }))

    return { success: true, data: processedData }
  } catch (error) {
    console.error('Error fetching activities:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Fetch babies from cloud
 */
export const fetchBabiesFromCloud = async (userId) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  if (!isOnline()) {
    return { success: false, offline: true }
  }

  try {
    // Select all columns - babies table doesn't have heavy photo data in columns
    const { data, error } = await supabase
      .from('babies')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (error) throw error

    return { success: true, data }
  } catch (error) {
    console.error('Error fetching babies:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Subscribe to real-time changes for activities
 * Optimized: Only receives change notifications, not full payloads
 * Note: RLS policies will filter to only show activities user has access to
 */
export const subscribeToActivities = (callback) => {
  if (!supabase) {
    console.warn('Supabase not configured')
    return null
  }

  // Debounce callback to prevent excessive updates
  let debounceTimer = null
  const debouncedCallback = (payload) => {
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      // Only pass the event type and record ID, not the full payload
      // This drastically reduces data transfer
      callback({
        eventType: payload.eventType,
        id: payload.new?.id || payload.old?.id,
        table: 'activities'
      })
    }, 500) // 500ms debounce
  }

  const subscription = supabase
    .channel('activities_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'activities'
        // No filter - RLS handles permissions for multi-caregiver access
      },
      debouncedCallback
    )
    .subscribe()

  return subscription
}

/**
 * Subscribe to real-time changes for babies
 * Optimized: Only receives change notifications, not full payloads
 * Note: RLS policies will filter to only show babies user has access to
 */
export const subscribeToBabies = (callback) => {
  if (!supabase) {
    console.warn('Supabase not configured')
    return null
  }

  // Debounce callback to prevent excessive updates
  let debounceTimer = null
  const debouncedCallback = (payload) => {
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => {
      // Only pass the event type and record ID, not the full payload
      callback({
        eventType: payload.eventType,
        id: payload.new?.id || payload.old?.id,
        table: 'babies'
      })
    }, 500) // 500ms debounce
  }

  const subscription = supabase
    .channel('babies_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'babies'
        // No filter - RLS handles permissions for multi-caregiver access
      },
      debouncedCallback
    )
    .subscribe()

  return subscription
}

/**
 * Unsubscribe from real-time changes
 */
export const unsubscribe = async (subscription) => {
  if (subscription && supabase) {
    await supabase.removeChannel(subscription)
  }
}

/**
 * Process offline queue when coming back online
 */
export const processOfflineQueue = async (userId) => {
  if (!isOnline() || !supabase) {
    return { success: false, processed: 0 }
  }

  const queue = getOfflineQueue()
  if (queue.length === 0) {
    return { success: true, processed: 0 }
  }

  let processed = 0
  const errors = []

  for (const operation of queue) {
    try {
      if (operation.type === 'sync_activities') {
        await syncActivitiesToCloud(userId, operation.data)
        processed++
      } else if (operation.type === 'sync_babies') {
        await syncBabiesToCloud(userId, operation.data)
        processed++
      } else if (operation.type === 'delete_activity') {
        await deleteActivityFromCloud(operation.activityId)
        processed++
      }
    } catch (error) {
      errors.push({ operation, error: error.message })
    }
  }

  if (errors.length === 0) {
    clearOfflineQueue()
  }

  return { success: errors.length === 0, processed, errors }
}

/**
 * Full sync: merge local and cloud data
 */
export const fullSync = async (userId, localActivities, localBabies, conflictStrategy = 'newest') => {
  if (!supabase || !isOnline()) {
    return {
      success: false,
      offline: !isOnline(),
      error: !supabase ? 'Supabase not configured' : 'Offline'
    }
  }

  try {
    // Fetch from cloud
    const [activitiesResult, babiesResult] = await Promise.all([
      fetchActivitiesFromCloud(userId),
      fetchBabiesFromCloud(userId)
    ])

    if (!activitiesResult.success || !babiesResult.success) {
      throw new Error('Failed to fetch from cloud')
    }

    const cloudActivities = activitiesResult.data || []
    const cloudBabies = babiesResult.data || []

    // Resolve conflicts
    const mergedActivities = resolveConflict(localActivities, cloudActivities, conflictStrategy)
    const mergedBabies = resolveConflict(localBabies, cloudBabies, conflictStrategy)

    // Sync back to cloud
    await Promise.all([
      syncActivitiesToCloud(userId, mergedActivities),
      syncBabiesToCloud(userId, mergedBabies)
    ])

    setLastSyncTime()

    return {
      success: true,
      activities: mergedActivities,
      babies: mergedBabies,
      conflicts: {
        activities: cloudActivities.length !== mergedActivities.length,
        babies: cloudBabies.length !== mergedBabies.length
      }
    }
  } catch (error) {
    console.error('Full sync error:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Initialize sync for a user
 */
export const initializeSync = async (userId, localActivities, localBabies) => {
  // Process any pending offline operations
  await processOfflineQueue(userId)

  // Perform full sync
  return await fullSync(userId, localActivities, localBabies)
}

/**
 * Auto-sync on interval (for premium users)
 */
export const startAutoSync = (userId, localActivities, localBabies, interval = 60000, callback) => {
  const syncInterval = setInterval(async () => {
    if (isOnline()) {
      const result = await fullSync(userId, localActivities, localBabies)
      if (callback) callback(result)
    }
  }, interval)

  return () => clearInterval(syncInterval)
}
