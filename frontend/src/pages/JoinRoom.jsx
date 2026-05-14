import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { joinRoom } from '../api'

const styles = {
  page: { minHeight: '100vh', background: '#1a1a2e', color: '#fff', fontFamily: 'Arial, sans-serif', padding: '20px' },
  card: { background: '#0f3460', borderRadius: '12px', padding: '20px', marginBottom: '16px' },
  button: { background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  buttonGold: { background: '#ffd700', color: '#1a1a2e', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  input: { background: '#16213e', color: '#fff', border: '1px solid #ffd700', borderRadius: '8px', padding: '12px', fontSize: '16px', width: '100%', boxSizing: 'border-box' },
  heading: { color: '#ffd700', marginBottom: '16px' },
}

export default function JoinRoom() {
  const { roomCode } = useParams()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const existingToken = localStorage.getItem(`participantToken_${roomCode}`)
  const existingName = localStorage.getItem(`displayName_${roomCode}`)

  const handleJoin = async () => {
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await joinRoom(roomCode, displayName.trim())
      if (data?.token) {
        localStorage.setItem(`participantToken_${roomCode}`, data.token)
        localStorage.setItem(`participantId_${roomCode}`, data.participant_id)
        localStorage.setItem(`displayName_${roomCode}`, data.display_name)
        navigate(`/room/${roomCode}`)
      } else {
        setError(data?.detail || 'Failed to join room. Check the room code and try again.')
      }
    } catch (e) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleContinue = () => {
    navigate(`/room/${roomCode}`)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleJoin()
  }

  return (
    <div style={styles.page}>
      <div style={{ maxWidth: '500px', margin: '0 auto', paddingTop: '40px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ color: '#ffd700', fontSize: '2rem', marginBottom: '8px' }}>🎤 Join Room</h1>
          <p style={{ color: '#e91e8c', fontSize: '1.2rem', fontWeight: 'bold' }}>{roomCode}</p>
        </div>

        {existingToken && existingName && (
          <div style={styles.card}>
            <h3 style={{ color: '#ffd700', marginBottom: '12px' }}>👋 Welcome back!</h3>
            <p style={{ marginBottom: '16px', color: '#ccc' }}>Continue as <strong style={{ color: '#fff' }}>{existingName}</strong>?</p>
            <button style={{ ...styles.buttonGold, width: '100%', minHeight: '44px' }} onClick={handleContinue}>
              ▶️ Continue as {existingName}
            </button>
            <p style={{ textAlign: 'center', margin: '12px 0', color: '#888' }}>— or join with a new name —</p>
          </div>
        )}

        <div style={styles.card}>
          <h2 style={styles.heading}>🎉 Enter Your Name</h2>

          {error && (
            <div style={{ background: '#c0392b', borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
              {error}
            </div>
          )}

          <input
            style={{ ...styles.input, marginBottom: '16px' }}
            type="text"
            placeholder="Your display name"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={50}
            autoFocus
          />
          <button
            style={{ ...styles.button, width: '100%', minHeight: '44px', opacity: loading ? 0.7 : 1 }}
            onClick={handleJoin}
            disabled={loading || displayName.trim().length < 2}
          >
            {loading ? '⏳ Joining...' : 'Join the Party 🎉'}
          </button>
        </div>
      </div>
    </div>
  )
}
