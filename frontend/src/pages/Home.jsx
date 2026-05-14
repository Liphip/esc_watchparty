import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createRoom } from '../api'

const styles = {
  page: { minHeight: '100vh', background: '#1a1a2e', color: '#fff', fontFamily: 'Arial, sans-serif', padding: '20px' },
  card: { background: '#0f3460', borderRadius: '12px', padding: '20px', marginBottom: '16px' },
  button: { background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  buttonGold: { background: '#ffd700', color: '#1a1a2e', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  input: { background: '#16213e', color: '#fff', border: '1px solid #ffd700', borderRadius: '8px', padding: '12px', fontSize: '16px', width: '100%', boxSizing: 'border-box' },
  heading: { color: '#ffd700', marginBottom: '16px' },
}

export default function Home() {
  const navigate = useNavigate()
  const [roomCode, setRoomCode] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState(null)

  const handleCreateRoom = async () => {
    setCreating(true)
    setError(null)
    try {
      const data = await createRoom()
      if (data?.room_code && data?.admin_token) {
        localStorage.setItem(`adminToken_${data.room_code}`, data.admin_token)
        navigate(`/room/${data.room_code}/admin`)
      } else {
        setError('Failed to create room. Please try again.')
      }
    } catch (e) {
      setError('Network error. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  const handleJoin = () => {
    if (roomCode.trim()) {
      navigate(`/room/${roomCode.trim().toUpperCase()}/join`)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleJoin()
  }

  return (
    <div style={styles.page}>
      {/* Background decoration */}
      <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
        {['⭐', '🌟', '✨', '💫', '⭐', '🌟', '✨', '💫', '⭐', '🌟'].map((star, i) => (
          <div key={i} style={{
            position: 'absolute',
            fontSize: `${Math.random() * 20 + 16}px`,
            left: `${(i * 11) % 100}%`,
            top: `${(i * 17) % 100}%`,
            opacity: 0.15,
          }}>{star}</div>
        ))}
      </div>

      <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px', paddingTop: '20px' }}>
          <h1 style={{ fontSize: '2.5rem', color: '#ffd700', marginBottom: '8px' }}>🎤 ESC Watchparty</h1>
          <p style={{ color: '#e91e8c', fontSize: '1.1rem', fontWeight: 'bold' }}>★ Eurovision Song Contest Scoreboard ★</p>
        </div>

        {error && (
          <div style={{ background: '#c0392b', borderRadius: '8px', padding: '12px', marginBottom: '16px', textAlign: 'center' }}>
            {error}
          </div>
        )}

        {/* Two cards side by side on desktop */}
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          {/* Host a Party */}
          <div style={{ ...styles.card, flex: '1 1 300px' }}>
            <h2 style={styles.heading}>🏠 Host a Party</h2>
            <p style={{ marginBottom: '20px', color: '#ccc' }}>Create a room and invite your friends</p>
            <button
              style={{ ...styles.button, width: '100%', minHeight: '44px', opacity: creating ? 0.7 : 1 }}
              onClick={handleCreateRoom}
              disabled={creating}
            >
              {creating ? '⏳ Creating...' : '🎉 Create Room'}
            </button>
          </div>

          {/* Join a Party */}
          <div style={{ ...styles.card, flex: '1 1 300px' }}>
            <h2 style={styles.heading}>🎉 Join a Party</h2>
            <p style={{ marginBottom: '16px', color: '#ccc' }}>Enter your room code to join the fun</p>
            <input
              style={{ ...styles.input, marginBottom: '12px' }}
              type="text"
              placeholder="Room Code (e.g. ABC123)"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              maxLength={6}
            />
            <button
              style={{ ...styles.buttonGold, width: '100%', minHeight: '44px' }}
              onClick={handleJoin}
              disabled={!roomCode.trim()}
            >
              Join Party 🎉
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '40px', color: '#555', fontSize: '0.9rem' }}>
          ✨ Rate acts live, submit your Top 10, see the final leaderboard ✨
        </div>
      </div>
    </div>
  )
}
