# Voice Input Feature Documentation

## Overview
The Voice Input feature allows hands-free logging of baby activities using natural voice commands. This is particularly useful when you're holding your baby and can't easily type.

## Features

### 1. **Quick Voice Commands** (Floating Button)
A floating voice button appears in the bottom-right corner of the app for instant voice logging.

**How to use:**
1. Tap the purple microphone button (🎤)
2. Speak your command when you see "Listening..."
3. The app will automatically parse and log your activity

### 2. **Voice Commands in Activity Form**
When adding activities manually, you can use the "Use Voice Input" button to populate form fields.

**How to use:**
1. Open the activity form
2. Click "Use Voice Input"
3. Speak your command
4. The form will auto-fill with recognized values

### 3. **Voice Notes**
Instead of typing notes, use voice dictation in the notes field.

**How to use:**
1. In the notes section, click the voice button
2. Speak your notes
3. The transcribed text will appear in the notes field

## Supported Voice Commands

### Feeding Activities
- "Log a bottle feeding 4 ounces at 2pm"
- "Add feeding 120 ml"
- "Record formula 5 oz at 3:30"

### Breastfeeding
- "Log breastfeeding left side 15 minutes"
- "Add nursing for 20 minutes"

### Diaper Changes
- "Add diaper change wet"
- "Log diaper dirty"
- "Record diaper both"

### Sleep
- "Log sleep for 2 hours"
- "Add nap 45 minutes"
- "Record sleep from 1pm to 3pm"

### Bath & Care
- "Add bath time"
- "Log tummy time 10 minutes"
- "Record playtime"

### Health Tracking
- "Log temperature 98.6 degrees"
- "Add medication note: gave tylenol"
- "Record mood happy"
- "Log mood fussy"

## Voice Command Patterns

### Activity Types
The app recognizes these keywords:
- **Feeding**: bottle, feeding, feed, formula
- **Breastfeeding**: breastfeed, breast, nursing, nurse
- **Diaper**: diaper, nappy
- **Sleep**: sleep, nap, sleeping
- **Pumping**: pump, pumping
- **Bath**: bath, bathing
- **Tummy Time**: tummy time, tummy
- **Playtime**: play, playtime
- **Medication**: medicine, medication, med
- **Temperature**: temperature, temp, fever
- **Growth**: weight, growth, measure
- **Mood**: mood, feeling, happy, sad, fussy, cranky

### Amounts & Units
- **Ounces**: "4 oz", "4 ounces"
- **Milliliters**: "120 ml", "120 milliliters"
- **Temperature**: "98.6 degrees", "37 degrees"

### Time
- **Specific times**: "at 2pm", "at 14:30", "at 2:30pm"
- **Duration**: "for 30 minutes", "for 2 hours"

### Diaper Types
- "wet" - Wet diaper
- "dirty", "poop", "bm" - Dirty diaper  
- "both", "mixed" - Both wet and dirty

### Mood Types
- "happy", "cheerful", "good" - Happy mood
- "fussy", "cranky", "irritable" - Fussy mood
- "calm", "peaceful", "content" - Calm mood
- "sad", "crying" - Sad mood

### Notes
Add notes with: "note: [your note text]" or "notes: [your note text]"

Example: "Log feeding 4 oz note: baby was very hungry"

## Browser Compatibility

Voice input uses the Web Speech API and works best in:
- ✅ Chrome (desktop & mobile)
- ✅ Edge (desktop & mobile)
- ✅ Safari (desktop & mobile)
- ❌ Firefox (limited support)

## Permissions

The app will request microphone access when you first use voice features. You must allow microphone access for voice commands to work.

## Tips for Best Results

1. **Speak clearly** in a quiet environment
2. **Use natural language** - the app understands conversational commands
3. **Include units** - "4 ounces" instead of just "4"
4. **Specify time** if different from current time
5. **Review parsed command** - check the green preview before auto-submission
6. **Try again** if not recognized - voice recognition isn't perfect

## Privacy & Security

- **No data is sent to servers** - Voice recognition happens in your browser
- **Microphone access is temporary** - Only active when you press the voice button
- **You can revoke permissions** anytime in browser settings

## Troubleshooting

### "Voice input is not supported"
- Use a supported browser (Chrome, Edge, or Safari)
- Update your browser to the latest version

### "Microphone access denied"
- Check browser permissions for microphone access
- Click the lock icon in the address bar
- Allow microphone access and reload the page

### "No speech detected"
- Ensure your microphone is working
- Check microphone is not muted
- Speak closer to the device
- Try in a quieter environment

### Commands not recognized
- Speak more clearly
- Use supported command patterns (see examples above)
- Include activity type and key details
- Review voice command examples in the app

## Example Voice Workflows

### Morning Feeding
1. Tap floating voice button
2. Say: "Log bottle feeding 6 ounces at 7am"
3. Activity is automatically logged

### Quick Diaper Change
1. Tap floating voice button
2. Say: "Add diaper change wet"
3. Activity is logged with current time

### Nap Time with Notes
1. Tap floating voice button
2. Say: "Log sleep 90 minutes note: slept peacefully in crib"
3. Activity logged with notes

### Temperature Check
1. Tap floating voice button
2. Say: "Log temperature 99.2 degrees note: baby seems warm"
3. Temperature and notes recorded

## Future Enhancements

Planned improvements:
- Multi-language support
- Custom voice commands
- Voice confirmation before saving
- Voice command history
- Offline voice recognition
