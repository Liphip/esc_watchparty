import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getActs, getParticipants, getRoomState, revealResults, openTop10, closeTop10 } from '../api'
import QRCodeDisplay from '../components/QRCodeDisplay'
import ActList from '../components/ActList'
import ActForm from '../components/ActForm'

const styles = {
  page: { minHeight: '100vh', background: '#1a1a2e', color: '#fff', fontFamily: 'Arial, sans-serif', padding: '20px' },
  card: { background: '#0f3460', borderRadius: '12px', padding: '20px', marginBottom: '16px' },
  button: { background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  buttonGold: { background: '#ffd700', color: '#1a1a2e', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  buttonSmall: { background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '14px', cursor: 'pointer' },
  input: { background: '#16213e', color: '#fff', border: '1px solid #ffd700', borderRadius: '8px', padding: '12px', fontSize: '16px', width: '100%', boxSizing: 'border-box' },
  heading: { color: '#ffd700', marginBottom: '16px' },
  badge: { display: 'inline-block', borderRadius: '12px', padding: '2px 10px', fontSize: '12px', fontWeight: 'bold' },
}

export default function AdminRoom() {
  const { roomCode } = useParams()
  const navigate = useNavigate()

  const adminToken = localStorage.getItem(`adminToken_${roomCode}`)

  useEffect(() => {
    if (!adminToken) {
      navigate(`/room/${roomCode}/join`)
    }
  }, [adminToken, navigate, roomCode])

  const [acts, setActs] = useState([])
  const [participants, setParticipants] = useState([])
  const [showActForm, setShowActForm] = useState(false)
  const [editingAct, setEditingAct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [top10Open, setTop10Open] = useState(false)
  const [resultsRevealed, setResultsRevealed] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  const joinUrl = `${window.location.origin}/room/${roomCode}/join`

  const fetchData = useCallback(async () => {
    if (!adminToken) return
    try {
      const [actsData, participantsData, stateData] = await Promise.all([
        getActs(roomCode),
        getParticipants(roomCode, adminToken),
        getRoomState(roomCode),
      ])
      setActs(Array.isArray(actsData) ? actsData : [])
      setParticipants(Array.isArray(participantsData) ? participantsData : [])
      if (stateData && !stateData.detail) {
        setTop10Open(Boolean(stateData.top10_open))
        setResultsRevealed(Boolean(stateData.reveal_results))
      }
    } catch (e) {
      setError('Failed to load room data.')
    } finally {
      setLoading(false)
    }
  }, [roomCode, adminToken])

  useEffect(() => {
    fetchData()
    const intervalId = setInterval(fetchData, 5000)
    return () => clearInterval(intervalId)
  }, [fetchData])

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleRevealResults = async () => {
    setActionLoading(true)
    try {
      const data = await revealResults(roomCode, adminToken)
      if (data && !data.detail) setResultsRevealed(Boolean(data.reveal_results))
    } catch (e) {
      setError('Failed to update results visibility.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleOpenTop10 = async () => {
    setActionLoading(true)
    try {
      const data = await openTop10(roomCode, adminToken)
      if (data && !data.detail) setTop10Open(Boolean(data.top10_open))
    } catch (e) {
      setError('Failed to open Top 10 voting.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleCloseTop10 = async () => {
    setActionLoading(true)
    try {
      const data = await closeTop10(roomCode, adminToken)
      if (data && !data.detail) setTop10Open(Boolean(data.top10_open))
    } catch (e) {
      setError('Failed to close Top 10 voting.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleEditAct = (act) => {
    setEditingAct(act)
    setShowActForm(true)
  }

  const handleFormSave = () => {
    setShowActForm(false)
    setEditingAct(null)
    fetchData()
  }

  const handleFormCancel = () => {
    setShowActForm(false)
    setEditingAct(null)
  }

  const currentAct = acts.find(a => a.is_current)

  if (!adminToken) return null

  if (loading) {
    return (
      <div style={{ ...styles.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#ffd700', fontSize: '1.5rem' }}>⏳ Loading...</p>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* Header */}
        <div style={styles.card}>
          <h1 style={{ color: '#ffd700', marginBottom: '8px' }}>🎤 ESC Watchparty Admin</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '2rem', color: '#fff', fontWeight: 'bold', letterSpacing: '4px' }}>{roomCode}</span>
            <button style={styles.buttonSmall} onClick={handleCopyCode}>
              {copied ? '✅ Copied!' : '📋 Copy Code'}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background: '#c0392b', borderRadius: '8px', padding: '12px', marginBottom: '16px' }}>
            {error} <button style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }} onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {/* QR Code */}
        <div style={styles.card}>
          <h2 style={styles.heading}>📱 Invite Guests</h2>
          <QRCodeDisplay url={joinUrl} />
        </div>

        {/* Participants */}
        <div style={styles.card}>
          <h2 style={styles.heading}>👥 Participants ({participants.length})</h2>
          {participants.length === 0 ? (
            <p style={{ color: '#888' }}>No participants yet. Share the room code!</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {participants.map(p => (
                <span key={p.id} style={{
                  ...styles.badge,
                  background: '#16213e',
                  color: '#ffd700',
                  border: '1px solid #ffd700',
                  padding: '6px 14px',
                  fontSize: '14px',
                }}>
                  {p.display_name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Act Management */}
        <div style={styles.card}>
          <h2 style={styles.heading}>🎵 Acts</h2>
          <ActList
            roomCode={roomCode}
            adminToken={adminToken}
            acts={acts}
            onRefresh={fetchData}
            onEdit={handleEditAct}
          />

          {!showActForm && (
            <button
              style={{ ...styles.button, marginTop: '16px', minHeight: '44px' }}
              onClick={() => { setEditingAct(null); setShowActForm(true) }}
            >
              ➕ Add New Act
            </button>
          )}

          {showActForm && (
            <div style={{ marginTop: '16px' }}>
              <ActForm
                roomCode={roomCode}
                adminToken={adminToken}
                act={editingAct}
                onSave={handleFormSave}
                onCancel={handleFormCancel}
              />
            </div>
          )}
        </div>

        {/* Voting Controls */}
        <div style={styles.card}>
          <h2 style={styles.heading}>🗳️ Voting Controls</h2>

          <div style={{ marginBottom: '16px' }}>
            <strong style={{ color: '#ccc' }}>Current Act: </strong>
            {currentAct ? (
              <span style={{ color: '#ffd700' }}>
                #{currentAct.running_order} {currentAct.country}
                {currentAct.artist ? ` — ${currentAct.artist}` : ''}
                {currentAct.title ? ` — "${currentAct.title}"` : ''}
              </span>
            ) : (
              <span style={{ color: '#888' }}>None selected</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              style={{ ...styles.buttonGold, minHeight: '44px', opacity: actionLoading ? 0.7 : 1 }}
              onClick={handleOpenTop10}
              disabled={actionLoading || top10Open}
            >
              🔓 Open Top 10 Voting
            </button>
            <button
              style={{ ...styles.buttonSmall, minHeight: '44px', background: '#ff9800', opacity: actionLoading ? 0.7 : 1 }}
              onClick={handleCloseTop10}
              disabled={actionLoading || !top10Open}
            >
              🔒 Close Top 10 Voting
            </button>
            <button
              style={{ ...styles.button, minHeight: '44px', opacity: actionLoading ? 0.7 : 1 }}
              onClick={handleRevealResults}
              disabled={actionLoading}
            >
              {resultsRevealed ? '🙈 Hide Results' : '📊 Reveal Results'}
            </button>
          </div>

          <div style={{ marginTop: '16px' }}>
            <Link
              to={`/room/${roomCode}/results`}
              style={{ color: '#ffd700', textDecoration: 'none', fontWeight: 'bold', fontSize: '16px' }}
            >
              📊 View Results →
            </Link>
          </div>
        </div>

      </div>
    </div>
  )
}
