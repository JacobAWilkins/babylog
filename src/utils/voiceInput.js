/**
 * Voice Input Utilities
 * Handles Web Speech API integration for voice commands and notes
 */

// Check if browser supports Web Speech API
export const isSpeechRecognitionSupported = () => {
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
}

// Get SpeechRecognition constructor
export const getSpeechRecognition = () => {
  return window.SpeechRecognition || window.webkitSpeechRecognition
}

/**
 * Parse voice command to extract activity details
 * Examples:
 * - "log a bottle feeding 4 ounces at 2pm"
 * - "add diaper change wet at 3:30"
 * - "record sleep from 1pm to 3pm"
 * - "log feeding 120 ml"
 */
export const parseVoiceCommand = (transcript) => {
  const text = transcript.toLowerCase().trim()
  
  // Activity type patterns
  const activityPatterns = {
    feeding: /(?:bottle|feeding|feed|formula)/i,
    breastfeeding: /(?:breastfeed|breast|nursing|nurse)/i,
    diaper: /(?:diaper|nappy)/i,
    sleep: /(?:sleep|nap|sleeping)/i,
    pumping: /(?:pump|pumping)/i,
    bath: /(?:bath|bathing)/i,
    'tummy-time': /(?:tummy time|tummy)/i,
    playtime: /(?:play|playtime)/i,
    medication: /(?:medicine|medication|med)/i,
    temperature: /(?:temperature|temp|fever)/i,
    growth: /(?:weight|growth|measure)/i,
    mood: /(?:mood|feeling|happy|sad|fussy|cranky)/i
  }

  let activityType = null
  for (const [type, pattern] of Object.entries(activityPatterns)) {
    if (pattern.test(text)) {
      activityType = type
      break
    }
  }

  // Extract amount/volume (oz, ml, ounces, milliliters)
  const amountMatch = text.match(/(\d+\.?\d*)\s*(?:oz|ounce|ounces|ml|milliliter|milliliters)/i)
  const amount = amountMatch ? parseFloat(amountMatch[1]) : null
  const unit = amountMatch ? (amountMatch[0].toLowerCase().includes('ml') ? 'ml' : 'oz') : null

  // Extract time (2pm, 14:30, 2:30pm, etc.)
  const timeMatch = text.match(/(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(?:(am|pm))?/i)
  let time = null
  if (timeMatch) {
    let hours = parseInt(timeMatch[1])
    const minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0
    const meridiem = timeMatch[3]?.toLowerCase()
    
    if (meridiem === 'pm' && hours < 12) hours += 12
    if (meridiem === 'am' && hours === 12) hours = 0
    
    time = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
  }

  // Extract duration (30 minutes, 1 hour, etc.)
  const durationMatch = text.match(/(\d+\.?\d*)\s*(?:minute|minutes|min|hour|hours|hr)/i)
  let duration = null
  if (durationMatch) {
    const value = parseFloat(durationMatch[1])
    const isHours = /hour|hr/i.test(durationMatch[0])
    duration = isHours ? value * 60 : value // Convert to minutes
  }

  // Extract diaper type
  let diaperType = null
  if (activityType === 'diaper') {
    if (/wet/i.test(text)) diaperType = 'wet'
    else if (/dirty|poop|bm|bowel/i.test(text)) diaperType = 'dirty'
    else if (/both|mixed/i.test(text)) diaperType = 'both'
  }

  // Extract mood
  let mood = null
  if (activityType === 'mood') {
    if (/happy|great|good|cheerful/i.test(text)) mood = 'happy'
    else if (/fussy|cranky|irritable/i.test(text)) mood = 'fussy'
    else if (/calm|peaceful|content/i.test(text)) mood = 'calm'
    else if (/sad|crying/i.test(text)) mood = 'sad'
  }

  // Extract temperature
  const tempMatch = text.match(/(\d+\.?\d*)\s*(?:degree|degrees|°)?(?:\s*f|fahrenheit)?/i)
  const temperature = tempMatch && activityType === 'temperature' ? parseFloat(tempMatch[1]) : null

  // Extract notes (everything after "note:" or "notes:")
  const notesMatch = text.match(/(?:note|notes):\s*(.+)/i)
  const notes = notesMatch ? notesMatch[1] : null

  return {
    activityType,
    amount,
    unit,
    time,
    duration,
    diaperType,
    mood,
    temperature,
    notes,
    rawTranscript: transcript
  }
}

/**
 * Format parsed command for display
 */
export const formatParsedCommand = (parsed) => {
  if (!parsed.activityType) return 'Command not recognized'
  
  let parts = [parsed.activityType.replace('-', ' ')]
  
  if (parsed.amount) {
    parts.push(`${parsed.amount}${parsed.unit || ''}`)
  }
  if (parsed.diaperType) {
    parts.push(parsed.diaperType)
  }
  if (parsed.mood) {
    parts.push(parsed.mood)
  }
  if (parsed.temperature) {
    parts.push(`${parsed.temperature}°F`)
  }
  if (parsed.time) {
    parts.push(`at ${parsed.time}`)
  }
  if (parsed.duration) {
    parts.push(`for ${parsed.duration} min`)
  }
  
  return parts.join(' ')
}

/**
 * Get voice command examples
 */
export const getVoiceCommandExamples = () => [
  "Log a bottle feeding 4 ounces at 2pm",
  "Add diaper change wet",
  "Record sleep for 2 hours",
  "Log breastfeeding left side 15 minutes",
  "Add bath time",
  "Record tummy time 10 minutes",
  "Log temperature 98.6 degrees",
  "Add medication note: gave tylenol",
  "Record mood happy"
]
