import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getConfig, getRoomState, getActs, getRating, getTop10 } from '../api'
import RatingForm from '../components/RatingForm'
import Top10Form from '../components/Top10Form'
import { countryFlags } from '../components/ActList'

const styles = {
  page: { minHeight: '100vh', background: '#1a1a2e', color: '#fff', fontFamily: 'Arial, sans-serif', padding: '20px' },
  card: { background: '#0f3460', borderRadius: '12px', padding: '20px', marginBottom: '16px' },
  heading: { color: '#ffd700', marginBottom: '16px' },
  badge: { display: 'inline-block', borderRadius: '12px', padding: '2px 10px', fontSize: '12px', fontWeight: 'bold' },
}

export default function GuestDashboard() {
  const { roomCode } = useParams()
  const navigate = useNavigate()

  const participantToken = localStorage.getItem(`participantToken_${roomCode}`)
  const displayName = localStorage.getItem(`displayName_${roomCode}`)

  useEffect(() => {
    if (!participantToken) {
      navigate(`/room/${roomCode}/join`)
    }
  }, [participantToken, navigate, roomCode])

  const [roomState, setRoomState] = useState(null)
  const [acts, setActs] = useState([])
  const [myRatings, setMyRatings] = useState({})
  const [myTop10, setMyTop10] = useState(null)
  const [top10Submitted, setTop10Submitted] = useState(false)
  const [config, setConfig] = useState({ acts: [], triggers: [] })
  const [loading, setLoading] = useState(true)

  const loadRatingForAct = useCallback(async (actId) => {
    if (!participantToken || !actId) return
    try {
      const data = await getRating(roomCode, participantToken, actId)
      if (data && !data.detail) {
        setMyRatings(prev => ({ ...prev, [actId]: data }))
      }
    } catch (_) {}
  }, [roomCode, participantToken])

  const fetchState = useCallback(async () => {
    if (!participantToken) return
    try {
      const [stateData, actsData] = await Promise.all([
        getRoomState(roomCode),
        getActs(roomCode),
      ])
      setRoomState(stateData)
      setActs(Array.isArray(actsData) ? actsData : [])
    } catch (_) {}
    finally {
      setLoading(false)
    }
  }, [roomCode, participantToken])

  useEffect(() => {
    if (!participantToken) return
    fetchState()
    const intervalId = setInterval(fetchState, 5000)
    return () => clearInterval(intervalId)
  }, [fetchState, participantToken])

  useEffect(() => {
    getConfig()
      .then(data => {
        if (data && !data.detail) setConfig(data)
      })
      .catch(() => {})
  }, [])

  // Load top10 on mount
  useEffect(() => {
    if (!participantToken) return
    getTop10(roomCode, participantToken)
      .then(data => {
        if (data && Array.isArray(data.rankings) && data.rankings.length > 0) {
          setMyTop10(data.rankings)
          setTop10Submitted(true)
        }
      })
      .catch(() => {})
  }, [roomCode, participantToken])

  // Load rating when current act changes
  useEffect(() => {
    if (roomState?.current_act_id) {
      loadRatingForAct(roomState.current_act_id)
    }
  }, [roomState?.current_act_id, loadRatingForAct])

  const currentAct = roomState?.current_act || acts.find(a => a.id === roomState?.current_act_id)
  const performedActs = acts.filter(a => a.status !== 'pending')

  if (!participantToken) return null

  if (loading) {
    return (
      <div style={{ ...styles.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#ffd700', fontSize: '1.5rem' }}>⏳ Loading...</p>
      </div>
    )
  }

  return (
    <div style={styles.page}>
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>

        {/* Header */}
        <div style={styles.card}>
          <h1 style={{ color: '#ffd700', marginBottom: '4px' }}>Welcome, {displayName}! 🎉</h1>
          <p style={{ color: '#ccc' }}>Room: <strong style={{ color: '#e91e8c' }}>{roomCode}</strong></p>
        </div>

        {/* Current Act */}
        <div style={styles.card}>
          <h2 style={styles.heading}>🎵 Now Performing</h2>
          {!currentAct ? (
            <p style={{ color: '#888', fontSize: '1.1rem' }}>⏳ Waiting for the show to start...</p>
          ) : (
            <div>
              <div style={{ marginBottom: '16px' }}>
                <span style={{ fontSize: '2rem' }}>{countryFlags[currentAct.country] || '🏳️'}</span>
                <div style={{ marginTop: '8px' }}>
                  <div style={{ color: '#ffd700', fontSize: '1.3rem', fontWeight: 'bold' }}>
                    {currentAct.country}
                  </div>
                  {currentAct.artist && (
                    <div style={{ color: '#ccc', fontSize: '1rem' }}>{currentAct.artist}</div>
                  )}
                  {currentAct.title && (
                    <div style={{ color: '#fff', fontStyle: 'italic' }}>"{currentAct.title}"</div>
                  )}
                </div>
              </div>

              {currentAct.status === 'voting_open' && (
                <RatingForm
                  key={currentAct.id}
                  roomCode={roomCode}
                  participantToken={participantToken}
                  actId={currentAct.id}
                  existingRating={myRatings[currentAct.id] || null}
                  triggers={config.triggers || []}
                  onSubmitted={(rating) => {
                    setMyRatings(prev => ({ ...prev, [currentAct.id]: rating }))
                  }}
                />
              )}

              {currentAct.status === 'voting_locked' && (
                <div>
                  <div style={{ ...styles.badge, background: '#ff9800', color: '#fff', padding: '6px 14px', fontSize: '14px', marginBottom: '12px' }}>
                    🔒 Voting closed for this act
                  </div>
                  {myRatings[currentAct.id] && (
                    <div style={{ background: '#16213e', borderRadius: '8px', padding: '12px', marginTop: '8px' }}>
                      <strong style={{ color: '#ffd700' }}>Your rating submitted ✅</strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                        {[
                          ['song_score', 'song'],
                          ['vocals_score', 'vocals'],
                          ['staging_score', 'staging'],
                          ['esc_factor_score', 'ESC'],
                          ['meme_potential_score', 'meme'],
                        ].map(([cat, label]) => (
                          myRatings[currentAct.id][cat] !== undefined && (
                            <span key={cat} style={{ ...styles.badge, background: '#0f3460', color: '#ffd700', border: '1px solid #ffd700' }}>
                              {label}: {myRatings[currentAct.id][cat]}
                            </span>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top 10 Voting */}
        {roomState?.top10_open && (
          <div style={styles.card}>
            <h2 style={styles.heading}>🏆 Top 10 Voting</h2>
            {top10Submitted ? (
              <div>
                <p style={{ color: '#4caf50', fontWeight: 'bold', marginBottom: '12px' }}>✅ You've submitted your Top 10!</p>
                {myTop10 && (
                  <div>
                    {myTop10.map((actId, idx) => {
                      const act = acts.find(a => a.id === actId)
                      if (!act) return null
                      const points = [12, 10, 8, 7, 6, 5, 4, 3, 2, 1][idx] || 0
                      return (
                        <div key={actId} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 0', borderBottom: '1px solid #1a1a2e' }}>
                          <span style={{ color: '#ffd700', fontWeight: 'bold', minWidth: '20px' }}>{idx + 1}.</span>
                          <span>{countryFlags[act.country] || '🏳️'}</span>
                          <span style={{ flex: 1 }}>{act.country}{act.artist ? ` — ${act.artist}` : ''}</span>
                          <span style={{ ...styles.badge, background: '#ffd700', color: '#1a1a2e' }}>{points} pts</span>
                        </div>
                      )
                    })}
                  </div>
                )}
                <button
                  style={{ marginTop: '12px', background: 'none', border: '1px solid #888', color: '#888', borderRadius: '6px', padding: '8px 16px', cursor: 'pointer' }}
                  onClick={() => setTop10Submitted(false)}
                >
                  ✏️ Edit Top 10
                </button>
              </div>
            ) : (
              <Top10Form
                roomCode={roomCode}
                participantToken={participantToken}
                acts={acts}
                existingTop10={myTop10}
                onSubmitted={(rankings) => {
                  setMyTop10(rankings)
                  setTop10Submitted(true)
                }}
              />
            )}
          </div>
        )}

        {/* My Ratings Summary */}
        {performedActs.length > 0 && (
          <div style={styles.card}>
            <h2 style={styles.heading}>📋 My Ratings</h2>
            {performedActs.map(act => (
              <div key={act.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: '1px solid #1a1a2e' }}>
                <span>{countryFlags[act.country] || '🏳️'}</span>
                <span style={{ flex: 1, color: '#ccc' }}>{act.country}</span>
                {myRatings[act.id] ? (
                  <span style={{ ...styles.badge, background: '#4caf50', color: '#fff' }}>✅ Rated</span>
                ) : (
                  <span style={{ ...styles.badge, background: '#888', color: '#fff' }}>Not rated</span>
                )}
              </div>
            ))}
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <Link to={`/room/${roomCode}/results`} style={{ color: '#ffd700', textDecoration: 'none' }}>
            📊 View Results →
          </Link>
        </div>

      </div>
    </div>
  )
}
