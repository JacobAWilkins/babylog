import { useState } from 'react'
import VoiceInput from './VoiceInput'
import './FloatingVoiceButton.css'

function FloatingVoiceButton({ onVoiceCommand }) {
  const [isOpen, setIsOpen] = useState(false)

  const handleCommand = (parsed) => {
    if (onVoiceCommand) {
      onVoiceCommand(parsed)
    }
    setIsOpen(false)
  }

  return (
    <>
      <button
        className="floating-voice-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Quick voice command"
      >
        <span className="voice-icon">🎤</span>
      </button>

      {isOpen && (
        <div className="floating-voice-modal">
          <div className="floating-voice-content">
            <div className="modal-header">
              <h3>🎤 Quick Voice Command</h3>
              <button
                className="btn-close-modal"
                onClick={() => setIsOpen(false)}
              >
                ✕
              </button>
            </div>
            <VoiceInput
              mode="command"
              onCommandParsed={handleCommand}
            />
          </div>
          <div
            className="modal-backdrop"
            onClick={() => setIsOpen(false)}
          />
        </div>
      )}
    </>
  )
}

export default FloatingVoiceButton
