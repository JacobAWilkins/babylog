import { useState, useEffect, useRef } from 'react'
import { isSpeechRecognitionSupported, getSpeechRecognition, parseVoiceCommand, formatParsedCommand, getVoiceCommandExamples } from '../utils/voiceInput'
import './VoiceInput.css'

function VoiceInput({ onCommandParsed, onVoiceNote, mode = 'command' }) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [parsedCommand, setParsedCommand] = useState(null)
  const [error, setError] = useState(null)
  const [showExamples, setShowExamples] = useState(false)
  const recognitionRef = useRef(null)

  useEffect(() => {
    if (!isSpeechRecognitionSupported()) {
      setError('Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.')
      return
    }

    const SpeechRecognition = getSpeechRecognition()
    const recognition = new SpeechRecognition()
    
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => {
      setIsListening(true)
      setError(null)
      setTranscript('')
      setParsedCommand(null)
    }

    recognition.onresult = (event) => {
      const current = event.resultIndex
      const transcriptText = event.results[current][0].transcript
      setTranscript(transcriptText)

      // Only parse when result is final
      if (event.results[current].isFinal) {
        if (mode === 'command') {
          const parsed = parseVoiceCommand(transcriptText)
          setParsedCommand(parsed)
          
          // Auto-submit if we got a valid activity type
          if (parsed.activityType && onCommandParsed) {
            setTimeout(() => {
              onCommandParsed(parsed)
              setTranscript('')
              setParsedCommand(null)
            }, 500)
          }
        } else if (mode === 'note' && onVoiceNote) {
          onVoiceNote(transcriptText)
          setTranscript('')
        }
      }
    }

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error)
      setIsListening(false)
      
      if (event.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone access in your browser settings.')
      } else if (event.error === 'no-speech') {
        setError('No speech detected. Please try again.')
      } else {
        setError(`Error: ${event.error}`)
      }
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [mode, onCommandParsed, onVoiceNote])

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start()
      } catch (err) {
        console.error('Failed to start recognition:', err)
        setError('Failed to start voice input. Please try again.')
      }
    }
  }

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
  }

  if (!isSpeechRecognitionSupported()) {
    return (
      <div className="voice-input-error">
        <p>🎤 Voice input is not supported in this browser</p>
        <small>Please use Chrome, Edge, or Safari for voice features</small>
      </div>
    )
  }

  return (
    <div className="voice-input">
      <div className="voice-input-controls">
        <button
          type="button"
          className={`btn-voice ${isListening ? 'listening' : ''}`}
          onClick={isListening ? stopListening : startListening}
          title={mode === 'command' ? 'Voice command' : 'Voice note'}
        >
          {isListening ? (
            <>
              <span className="mic-icon pulse">🎤</span>
              <span>Listening...</span>
            </>
          ) : (
            <>
              <span className="mic-icon">🎤</span>
              <span>{mode === 'command' ? 'Voice Command' : 'Voice Note'}</span>
            </>
          )}
        </button>

        {mode === 'command' && (
          <button
            type="button"
            className="btn-examples"
            onClick={() => setShowExamples(!showExamples)}
            title="Show examples"
          >
            {showExamples ? '✕' : '💡'}
          </button>
        )}
      </div>

      {isListening && transcript && (
        <div className="voice-transcript">
          <div className="transcript-text">{transcript}</div>
          {mode === 'command' && parsedCommand && parsedCommand.activityType && (
            <div className="parsed-preview">
              ✓ {formatParsedCommand(parsedCommand)}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="voice-error">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {showExamples && mode === 'command' && (
        <div className="voice-examples">
          <div className="examples-header">
            <strong>Voice Command Examples:</strong>
          </div>
          <ul>
            {getVoiceCommandExamples().map((example, index) => (
              <li key={index}>"{example}"</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default VoiceInput
