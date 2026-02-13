/**
 * Data Storage and Validation Utilities
 * Functions for localStorage management and data validation
 */

import { syncActivitiesToCloud, syncBabiesToCloud, isOnline } from './cloudSync'

// LocalStorage key constants
export const STORAGE_KEYS = {
  BABIES: 'babyTrackerBabies',
  ACTIVITIES: 'babyTrackerActivities',
  PREFERENCES: 'babyTrackerPreferences',
  ACTIVE_BABY: 'babyTrackerActiveBaby',
  VOLUME_UNIT: 'babyTrackerVolumeUnit',
  TEMPERATURE_UNIT: 'babyTrackerTemperatureUnit',
  PINNED_ACTIVITIES: 'babyTrackerPinnedActivities',
  AUTH_USER: 'babyTrackerAuthUser',
  SYNC_ENABLED: 'babyTrackerSyncEnabled',
}

/**
 * Safely get an item from localStorage with JSON parsing
 * @param {string} key - Storage key
 * @param {*} defaultValue - Default value if key doesn't exist or parsing fails
 * @returns {*} Parsed value or default
 */
export const getStorageItem = (key, defaultValue = null) => {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.error(`Error reading from localStorage (${key}):`, error)
    return defaultValue
  }
}

/**
 * Safely set an item in localStorage with JSON stringification
 * @param {string} key - Storage key
 * @param {*} value - Value to store
 * @param {Object} options - Optional sync options
 * @returns {boolean} True if successful, false otherwise
 */
export const setStorageItem = (key, value, options = {}) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))

    // Auto-sync to cloud if enabled and premium
    if (options.sync && options.userId && options.isPremium) {
      if (key === STORAGE_KEYS.ACTIVITIES) {
        syncActivitiesToCloud(options.userId, value).catch(err =>
          console.error('Background sync failed:', err)
        )
      } else if (key === STORAGE_KEYS.BABIES) {
        syncBabiesToCloud(options.userId, value).catch(err =>
          console.error('Background sync failed:', err)
        )
      }
    }

    return true
  } catch (error) {
    console.error(`Error writing to localStorage (${key}):`, error)
    return false
  }
}

/**
 * Safely remove an item from localStorage
 * @param {string} key - Storage key
 * @returns {boolean} True if successful, false otherwise
 */
export const removeStorageItem = (key) => {
  try {
    localStorage.removeItem(key)
    return true
  } catch (error) {
    console.error(`Error removing from localStorage (${key}):`, error)
    return false
  }
}

/**
 * Clear all app data from localStorage
 * @param {Array} keysToKeep - Keys to preserve (e.g., auth tokens)
 * @returns {boolean} True if successful
 */
export const clearAllStorage = (keysToKeep = []) => {
  try {
    Object.values(STORAGE_KEYS).forEach(key => {
      if (!keysToKeep.includes(key)) {
        localStorage.removeItem(key)
      }
    })
    return true
  } catch (error) {
    console.error('Error clearing localStorage:', error)
    return false
  }
}

/**
 * Validate an activity object has required fields
 * @param {Object} activity - Activity to validate
 * @returns {boolean} True if valid
 */
export const isValidActivity = (activity) => {
  return (
    activity &&
    activity.type &&
    activity.date &&
    typeof activity.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(activity.date)
  )
}

/**
 * Validate a date string (YYYY-MM-DD format)
 * @param {string} dateString - Date to validate
 * @returns {boolean} True if valid date format and actual date
 */
export const isValidDateString = (dateString) => {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false
  }

  const date = new Date(dateString + 'T00:00:00')
  return date instanceof Date && !isNaN(date)
}

/**
 * Validate a time string (HH:MM format)
 * @param {string} timeString - Time to validate
 * @returns {boolean} True if valid time format
 */
export const isValidTimeString = (timeString) => {
  return timeString && /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(timeString)
}

/**
 * Validate an email address (basic validation)
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid email format
 */
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return email && emailRegex.test(email)
}
