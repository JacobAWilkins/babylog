/**
 * Supabase Storage Service - Handle photo uploads to Supabase Storage buckets
 */

import { supabase } from '../lib/supabaseClient'
import { getCachedImageUrl, setCachedImageUrl, clearCachedImage } from './imageCache'

const BUCKET_NAME = 'baby-photos'

/**
 * Initialize storage bucket (call this once during app setup)
 */
export const initializeStorageBucket = async () => {
  if (!supabase) return { success: false, error: 'Supabase not configured' }

  try {
    // Check if bucket exists
    const { data: buckets } = await supabase.storage.listBuckets()
    const bucketExists = buckets?.some(b => b.name === BUCKET_NAME)

    if (!bucketExists) {
      // Create bucket if it doesn't exist
      const { error } = await supabase.storage.createBucket(BUCKET_NAME, {
        public: false, // Private bucket - requires authentication
        fileSizeLimit: 10485760, // 10MB per file
        allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      })

      if (error) throw error
    }

    return { success: true }
  } catch (error) {
    console.error('Error initializing storage bucket:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Upload photo to Supabase Storage
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {File} file - Image file to upload
 * @returns {Promise<Object>} Upload result with URL
 */
export const uploadPhotoToStorage = async (userId, babyId, file) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    // Generate unique filename
    const fileExt = file.name.split('.').pop()
    const fileName = `${userId}/${babyId}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`

    // Upload file
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) throw error

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(fileName)

    return {
      success: true,
      path: data.path,
      url: publicUrl,
      fileName: file.name,
      size: file.size,
      type: file.type
    }
  } catch (error) {
    console.error('Error uploading photo:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Upload base64 image to Supabase Storage
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @param {string} base64Data - Base64 encoded image
 * @param {string} fileName - Original filename
 * @returns {Promise<Object>} Upload result with URL
 */
export const uploadBase64ToStorage = async (userId, babyId, base64Data, fileName = 'image.jpg') => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    // Convert base64 to blob
    const base64Response = await fetch(base64Data)
    const blob = await base64Response.blob()

    // Create file from blob
    const file = new File([blob], fileName, { type: blob.type })

    // Upload using the file upload function
    return await uploadPhotoToStorage(userId, babyId, file)
  } catch (error) {
    console.error('Error uploading base64 image:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Delete photo from Supabase Storage
 * Also clears from cache
 * @param {string} path - Storage path of the photo
 * @returns {Promise<Object>} Delete result
 */
export const deletePhotoFromStorage = async (path) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([path])

    if (error) throw error

    // Clear from cache
    clearCachedImage(path)

    return { success: true }
  } catch (error) {
    console.error('Error deleting photo:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get signed URL for private photo (valid for 1 hour)
 * Uses cache to avoid repeated requests
 * @param {string} path - Storage path of the photo
 * @returns {Promise<string|null>} Signed URL or null
 */
export const getSignedUrl = async (path) => {
  if (!supabase || !path) return null

  try {
    // Check cache first
    const cachedUrl = getCachedImageUrl(path)
    if (cachedUrl) {
      return cachedUrl
    }

    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(path, 3600) // 1 hour expiry

    if (error) throw error

    // Cache the URL
    if (data.signedUrl) {
      setCachedImageUrl(path, data.signedUrl)
    }

    return data.signedUrl
  } catch (error) {
    console.error('Error getting signed URL:', error)
    return null
  }
}

/**
 * List all photos for a baby
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @returns {Promise<Array>} List of photo files
 */
export const listBabyPhotos = async (userId, babyId) => {
  if (!supabase) return []

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(`${userId}/${babyId}`)

    if (error) throw error

    return data || []
  } catch (error) {
    console.error('Error listing photos:', error)
    return []
  }
}

/**
 * Delete all photos for a baby
 * @param {string} userId - User ID
 * @param {string} babyId - Baby ID
 * @returns {Promise<Object>} Delete result
 */
export const deleteBabyPhotos = async (userId, babyId) => {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' }
  }

  try {
    const photos = await listBabyPhotos(userId, babyId)
    const paths = photos.map(photo => `${userId}/${babyId}/${photo.name}`)

    if (paths.length === 0) {
      return { success: true }
    }

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove(paths)

    if (error) throw error

    return { success: true, deletedCount: paths.length }
  } catch (error) {
    console.error('Error deleting baby photos:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Calculate storage usage for a user
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Storage statistics
 */
export const getStorageUsage = async (userId) => {
  if (!supabase) return { totalSize: 0, fileCount: 0 }

  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(userId, {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })

    if (error) throw error

    const totalSize = data.reduce((sum, file) => sum + (file.metadata?.size || 0), 0)
    const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2)

    return {
      fileCount: data.length,
      totalSize,
      totalSizeMB
    }
  } catch (error) {
    console.error('Error getting storage usage:', error)
    return { totalSize: 0, fileCount: 0, totalSizeMB: '0' }
  }
}
