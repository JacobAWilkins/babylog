# Supabase Storage Migration Guide

This guide explains how to migrate from base64 photo storage to Supabase Storage buckets to dramatically reduce egress costs.

## What Changed

### Before
- Photos stored as base64 strings in the `photos` JSONB column
- ~33% larger file sizes due to base64 encoding
- Every sync transferred all photo data
- Photos included in real-time subscription payloads

### After
- Photos stored in Supabase Storage buckets as actual image files
- Only URLs stored in the `photos` JSONB column
- Significantly reduced database size and egress
- Real-time subscriptions only send change notifications, not full payloads
- Image URLs cached for 50 minutes to minimize repeated requests

## Benefits

- **80-90% reduction in egress** - Only URLs transferred, not image data
- **Faster sync times** - Smaller database payloads
- **CDN delivery** - Images served efficiently from Supabase CDN
- **Better scalability** - No database size bloat from images
- **Improved performance** - Cached URLs reduce API calls

## Required Supabase Setup

### 1. Create Storage Bucket

The app will automatically attempt to create the bucket, but you can also do it manually:

1. Go to Supabase Dashboard → Storage
2. Create a new bucket named `baby-photos`
3. Settings:
   - Public: **No** (private bucket, requires authentication)
   - File size limit: **10MB**
   - Allowed MIME types: `image/jpeg`, `image/jpg`, `image/png`, `image/webp`

### 2. Set Up Storage Policies

Add RLS policies for the `baby-photos` bucket:

```sql
-- Allow authenticated users to upload to their own folder
CREATE POLICY "Users can upload to own folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'baby-photos' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow users to read their own photos
CREATE POLICY "Users can read own photos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'baby-photos' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow users to delete their own photos
CREATE POLICY "Users can delete own photos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'baby-photos' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow caregivers to access photos for babies they have access to
-- This requires joining with the caregivers table
CREATE POLICY "Caregivers can access baby photos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'baby-photos'
  AND EXISTS (
    SELECT 1 FROM caregivers
    WHERE caregivers.baby_id = (storage.foldername(name))[2]
    AND caregivers.email = auth.jwt()->>'email'
    AND caregivers.status = 'accepted'
  )
);
```

## Photo Object Structure

### Old Format (Base64)
```javascript
{
  id: "photo_123",
  image: "data:image/jpeg;base64,/9j/4AAQSkZJRg...", // Large base64 string
  thumbnail: "data:image/jpeg;base64,/9j/4AAQSkZ...", // Another base64 string
  caption: "First smile!",
  timestamp: "2024-01-01T12:00:00Z",
  fileName: "photo.jpg"
}
```

### New Format (Storage URLs)
```javascript
{
  id: "photo_123",
  url: "https://xxx.supabase.co/storage/v1/object/public/baby-photos/user_id/baby_id/123456.jpg",
  storagePath: "user_id/baby_id/123456.jpg", // For deletion
  thumbnail: "data:image/jpeg;base64,/9j/4AAQSkZ...", // Small thumbnail for preview
  caption: "First smile!",
  timestamp: "2024-01-01T12:00:00Z",
  fileName: "photo.jpg",
  size: 245678,
  type: "image/jpeg"
}
```

**Note:** Thumbnails still use base64 for instant preview, but they're much smaller (~5-10KB vs 500KB-2MB for full images).

## Migration Strategy

### For New Users
- All photo uploads automatically use Supabase Storage
- No action required

### For Existing Users with Base64 Photos
You have two options:

#### Option 1: Gradual Migration (Recommended)
- Existing base64 photos continue to work
- New photos use Storage
- Old photos are migrated when edited or when user manually re-uploads

#### Option 2: Bulk Migration Script
Run this migration to convert all existing base64 photos to Storage:

```javascript
// migration-script.js
import { supabase } from './src/lib/supabaseClient.js'
import { uploadBase64ToStorage } from './src/utils/storageService.js'

async function migratePhotos() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    console.error('Not authenticated')
    return
  }

  // Fetch all activities with photos
  const { data: activities, error } = await supabase
    .from('activities')
    .select('id, baby_id, photos')
    .eq('user_id', user.id)
    .not('photos', 'is', null)

  if (error) {
    console.error('Error fetching activities:', error)
    return
  }

  let migrated = 0
  let failed = 0

  for (const activity of activities) {
    if (!activity.photos || activity.photos.length === 0) continue

    const newPhotos = []
    
    for (const photo of activity.photos) {
      // Skip if already migrated (has url property)
      if (photo.url) {
        newPhotos.push(photo)
        continue
      }

      // Skip if no base64 image data
      if (!photo.image) {
        newPhotos.push(photo)
        continue
      }

      try {
        // Upload base64 image to storage
        const result = await uploadBase64ToStorage(
          user.id,
          activity.baby_id,
          photo.image,
          photo.fileName || 'photo.jpg'
        )

        if (result.success) {
          // Update photo object
          newPhotos.push({
            id: photo.id,
            url: result.url,
            storagePath: result.path,
            thumbnail: photo.thumbnail, // Keep existing thumbnail
            caption: photo.caption,
            timestamp: photo.timestamp,
            fileName: photo.fileName,
            size: result.size,
            type: result.type
          })
          migrated++
        } else {
          console.error(`Failed to migrate photo ${photo.id}:`, result.error)
          newPhotos.push(photo) // Keep old format
          failed++
        }
      } catch (err) {
        console.error(`Error migrating photo ${photo.id}:`, err)
        newPhotos.push(photo) // Keep old format
        failed++
      }
    }

    // Update activity with new photo URLs
    const { error: updateError } = await supabase
      .from('activities')
      .update({ photos: newPhotos })
      .eq('id', activity.id)

    if (updateError) {
      console.error(`Error updating activity ${activity.id}:`, updateError)
    }
  }

  console.log(`Migration complete: ${migrated} photos migrated, ${failed} failed`)
}

// Run migration
migratePhotos()
```

## Performance Improvements

### Reduced Egress Example

**Before (Base64):**
- 100 photos × 500KB each = 50MB in database
- Every sync = 50MB transferred
- 10 syncs/day = 500MB/day = 15GB/month

**After (Storage URLs):**
- 100 photos × 150 bytes (URL) = 15KB in database
- Every sync = 15KB transferred
- 10 syncs/day = 150KB/day = 4.5MB/month
- **99.97% reduction in sync data!**

### Real-Time Subscription Improvements

**Before:**
- Every change sent full record including photos
- 10 activities with photos = ~5MB per notification

**After:**
- Only sends change notification (event type + ID)
- 10 activities = ~1KB per notification
- **99.98% reduction!**

### Caching Benefits

- Signed URLs cached for 50 minutes
- Repeated views don't generate new requests
- Automatic cleanup of expired cache entries
- No egress for cached images

## Monitoring

Track your egress usage in Supabase Dashboard:

1. Go to Settings → Usage
2. Check "Egress" metric
3. Should see dramatic decrease after migration

## Troubleshooting

### Photos not displaying
- Check bucket name is correct: `baby-photos`
- Verify RLS policies are set up
- Check browser console for errors
- Verify user is authenticated

### Upload failures
- Check file size (max 10MB)
- Verify file type (JPEG, PNG, WebP)
- Check storage quota
- Verify user has permissions

### High egress still occurring
- Clear image cache: `clearAllCachedImages()`
- Check for pagination implementation
- Verify real-time subscriptions are debounced
- Review query patterns

## Additional Optimizations

### Pagination
Use the new pagination utilities for large datasets:

```javascript
import { fetchActivitiesPaginated } from './utils/paginationUtils'

const result = await fetchActivitiesPaginated(userId, babyId, {
  page: 0,
  pageSize: 50,
  startDate: '2024-01-01',
  endDate: '2024-01-31'
})
```

### Selective Queries
Only fetch what you need:

```javascript
import { fetchRecentActivities } from './utils/paginationUtils'

// Only last 7 days
const recent = await fetchRecentActivities(userId, babyId, 100)
```

### Query Caching
Enable caching for repeated queries:

```javascript
const result = await fetchActivitiesPaginated(userId, babyId, {
  useCache: true // Default: true
})
```

## Support

If you encounter issues:
1. Check browser console for errors
2. Verify Supabase configuration
3. Review storage policies
4. Check file in GitHub issues
