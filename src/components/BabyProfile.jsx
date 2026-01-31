/**
 * BabyProfile Component
 * 
 * Displays baby information including:
 * - Baby photo with upload/edit/delete functionality
 * - Baby name
 * - Current age (automatically calculated from birth date)
 * - Birth date
 * 
 * Features:
 * - Photo stored as base64 in localStorage
 * - Base64 encoding allows photos to persist without server
 * - Image size validation (max 5MB)
 */

import { useState, useEffect } from 'react'
import './BabyProfile.css'

function BabyProfile({ babyName, babyBirthDate, onImageUpdate }) {
  const [babyImage, setBabyImage] = useState(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [age, setAge] = useState('')

  // Load baby photo from localStorage on component mount
  useEffect(() => {
    const savedImage = localStorage.getItem('babyImage')
    if (savedImage) {
      setBabyImage(savedImage)
    }
  }, [])

  // Calculate age whenever birth date changes
  useEffect(() => {
    if (babyBirthDate) {
      setAge(calculateAge(babyBirthDate))
    }
  }, [babyBirthDate])

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Validate file size (limit to 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB')
        return
      }

      // Convert image to base64 for localStorage persistence
      const reader = new FileReader()
      reader.onload = (event) => {
        const imageData = event.target.result
        setBabyImage(imageData)
        localStorage.setItem('babyImage', imageData)
        onImageUpdate?.(imageData)
        setShowUploadModal(false)
      }
      reader.readAsDataURL(file)
    }
  }

  /**
   * Remove baby photo from display and localStorage
   */
  const handleRemoveImage = () => {
    if (confirm('Remove baby photo?')) {
      setBabyImage(null)
      localStorage.removeItem('babyImage')
      onImageUpdate?.(null)
    }
  }

  return (
    <div className="baby-profile">
      <div className="profile-container">
        <div className="profile-photo-container">
          {babyImage ? (
            <div className="profile-photo-wrapper">
              <img
                src={babyImage}
                alt={babyName}
                className="profile-photo"
              />
              <button
                className="btn-change-photo"
                onClick={() => setShowUploadModal(true)}
                title="Change photo"
              >
                📷
              </button>
              <button
                className="btn-remove-photo"
                onClick={handleRemoveImage}
                title="Remove photo"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              className="btn-upload-photo"
              onClick={() => setShowUploadModal(true)}
            >
              <div className="upload-icon">📸</div>
              <div className="upload-text">Add Photo</div>
            </button>
          )}
        </div>

        <div className="profile-info">
          <h2 className="baby-name">{babyName || 'Your Baby'}</h2>
          {age && (
            <div className="age-display">
              <div className="age-label">Age</div>
              <div className="age-value">{age}</div>
            </div>
          )}
          {babyBirthDate && (
            <div className="birth-date">
              Born: {parseDateString(babyBirthDate).toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </div>
          )}
        </div>
      </div>

      {showUploadModal && (
        <div className="upload-modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="upload-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Upload Baby Photo</h3>
            <p>Choose a photo to display</p>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="file-input"
              id="photo-input"
            />
            <label htmlFor="photo-input" className="btn btn-primary">
              Choose Photo
            </label>
            <button
              className="btn btn-secondary"
              onClick={() => setShowUploadModal(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Parse date string (YYYY-MM-DD format) in local timezone
 * Avoids timezone offset issues that occur with new Date(dateString)
 * @param {string} dateString - Date in format YYYY-MM-DD
 * @returns {Date} Date object in local timezone
 */
function parseDateString(dateString) {
  const [year, month, day] = dateString.split('-')
  return new Date(year, month - 1, day)
}

/**
 * Calculate baby's current age from birth date
 * Returns formatted string like "8 months, 15 days old" or "1 year, 3 months old"
 * @param {string} birthDate - Birth date in YYYY-MM-DD format
 * @returns {string} Formatted age string
 */
function calculateAge(birthDate) {
  const birth = parseDateString(birthDate)
  const today = new Date()
  let months = today.getMonth() - birth.getMonth()
  let years = today.getFullYear() - birth.getFullYear()
  const days = today.getDate() - birth.getDate()

  if (days < 0) {
    months--
  }

  if (months < 0) {
    years--
    months += 12
  }

  if (years === 0 && months === 0) {
    const daysDiff = Math.floor((today - birth) / (1000 * 60 * 60 * 24))
    if (daysDiff === 0) return 'Born today!'
    if (daysDiff === 1) return '1 day old'
    return `${daysDiff} days old`
  }

  if (years === 0) {
    if (months === 1) return '1 month old'
    return `${months} months old`
  }

  if (months === 0) {
    if (years === 1) return '1 year old'
    return `${years} years old`
  }

  const yearText = years === 1 ? 'year' : 'years'
  const monthText = months === 1 ? 'month' : 'months'
  return `${years} ${yearText}, ${months} ${monthText} old`
}

export default BabyProfile
