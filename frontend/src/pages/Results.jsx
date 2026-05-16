import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getConfig, getResults } from '../api'
import { countryFlags } from '../components/ActList'

const styles = {
  page: { minHeight: '100vh', background: '#1a1a2e', color: '#fff', fontFamily: 'Arial, sans-serif', padding: '20px' },
  card: { background: '#0f3460', borderRadius: '12px', padding: '20px', marginBottom: '16px' },
  heading: { color: '#ffd700', marginBottom: '16px' },
  badge: { display: 'inline-block', borderRadius: '12px', padding: '2px 10px', fontSize: '12px', fontWeight: 'bold' },
}

const RANK_MEDALS = ['🥇', '🥈', '🥉']

const AWARD_LABELS = {
  most_chaotic_act: ['Most Chaotic Act', 'Meme potential plus polarization'],
  most_polarizing_act: ['Most Polarizing Act', 'Highest spread of ratings'],
  robbed_act: ['Robbed Act', 'Strong ratings, low ESC points'],
  most_meme_worthy_act: ['Most Meme-Worthy Act', 'Highest meme potential'],
  harshest_voter: ['Harshest Voter', 'Lowest average score'],
  kindest_voter: ['Kindest Voter', 'Highest average score'],
  most_contrarian_voter: ['Most Contrarian Voter', 'Furthest from the group'],
}

function PulsingDots() {
  return (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '20px' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: '12px', height: '12px', borderRadius: '50%', background: '#ffd700',
          animation: 'pulse 1.4s ease-in-out infinite',
          animationDelay: `${i * 0.2}s`,
        }} />
      ))}
    </div>
  )
}

export default function Results() {
  const { roomCode } = useParams()
  const adminToken = localStorage.getItem(`adminToken_${roomCode}`) || null

  const [results, setResults] = useState(undefined) // undefined = loading, null = forbidden
  const [config, setConfig] = useState({ acts: [], triggers: [] })
  const [loading, setLoading] = useState(true)

  const fetchResults = useCallback(async () => {
    try {
      const data = await getResults(roomCode, adminToken)
      setResults(data)
    } catch (_) {
      setResults(null)
    } finally {
      setLoading(false)
    }
  }, [roomCode, adminToken])

  useEffect(() => {
    fetchResults()
    const intervalId = setInterval(fetchResults, 10000)
    return () => clearInterval(intervalId)
  }, [fetchResults])

  useEffect(() => {
    getConfig()
      .then(data => {
        if (data && !data.detail) setConfig(data)
      })
      .catch(() => {})
  }, [])

  if (loading) {
    return (
      <div style={{ ...styles.page, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#ffd700', fontSize: '1.5rem' }}>⏳ Loading...</p>
        <PulsingDots />
      </div>
    )
  }

  if (results === null) {
    return (
      <div style={{ ...styles.page, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🔒</div>
          <h2 style={{ color: '#ffd700', marginBottom: '12px' }}>Results not available yet</h2>
          <p style={{ color: '#888', marginBottom: '24px' }}>The host hasn't revealed results yet. Stay tuned!</p>
          <PulsingDots />
          <div style={{ marginTop: '24px' }}>
            <Link to={`/room/${roomCode}`} style={{ color: '#e91e8c', textDecoration: 'none' }}>
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const leaderboard = (results?.leaderboard || []).slice().sort((a, b) => (b.total_points || 0) - (a.total_points || 0))
  const actStats = results?.per_act_stats || []
  const voterStats = results?.voter_stats || []
  const triggerLabels = Object.fromEntries(
    (config.triggers || []).map(trigger => [
      trigger.id,
      [trigger.emoji, trigger.label].filter(Boolean).join(' '),
    ])
  )
  const awards = Object.entries(results?.awards || {})
    .filter(([, winner]) => winner)
    .map(([key, winner]) => ({
      key,
      winner,
      label: AWARD_LABELS[key]?.[0] || key,
      desc: AWARD_LABELS[key]?.[1] || '',
    }))

  return (
    <div style={styles.page}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ color: '#ffd700', fontSize: '2.2rem', marginBottom: '8px' }}>
            🏆 Results: Room {roomCode}
          </h1>
          <p style={{ color: '#e91e8c' }}>✨ ⭐ ★ Eurovision Song Contest ★ ⭐ ✨</p>
        </div>

        {/* Leaderboard */}
        <div style={styles.card}>
          <h2 style={styles.heading}>🌟 Final Leaderboard</h2>
          {leaderboard.length === 0 ? (
            <p style={{ color: '#888' }}>No results yet.</p>
          ) : (
            leaderboard.map((entry, i) => (
              <div
                key={entry.act_id || i}
                className="fade-in-up"
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '12px', borderRadius: '8px',
                  background: i === 0 ? '#1a3a1a' : i === 1 ? '#1a2a3a' : i === 2 ? '#2a1a1a' : '#16213e',
                  marginBottom: '8px',
                  animationDelay: `${i * 0.1}s`,
                  opacity: 0,
                }}
              >
                <span style={{ fontSize: '1.5rem', minWidth: '36px', textAlign: 'center' }}>
                  {RANK_MEDALS[i] || `${i + 1}.`}
                </span>
                <span style={{ fontSize: '1.5rem' }}>{countryFlags[entry.country] || '🏳️'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 'bold', color: i === 0 ? '#ffd700' : '#fff' }}>{entry.country}</div>
                  {entry.artist && <div style={{ color: '#ccc', fontSize: '0.9rem' }}>{entry.artist}{entry.title ? ` — "${entry.title}"` : ''}</div>}
                </div>
                <span style={{ color: '#ffd700', fontWeight: 'bold', fontSize: '1.3rem' }}>
                  {entry.total_points ?? 0} pts
                </span>
              </div>
            ))
          )}
        </div>

        {/* Per-Act Statistics */}
        {actStats.length > 0 && (
          <div style={styles.card}>
            <h2 style={styles.heading}>📊 Per-Act Statistics</h2>
            {actStats.map(act => (
              <div key={act.act_id || act.id} style={{ background: '#16213e', borderRadius: '8px', padding: '12px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span>{countryFlags[act.country] || '🏳️'}</span>
                  <strong style={{ color: '#ffd700' }}>{act.country}</strong>
                  {act.artist && <span style={{ color: '#ccc', fontSize: '0.9rem' }}>— {act.artist}</span>}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {[
                    ['avg_overall', 'overall'],
                    ['avg_song', 'song'],
                    ['avg_vocals', 'vocals'],
                    ['avg_staging', 'staging'],
                    ['avg_esc_factor', 'ESC'],
                    ['avg_meme', 'meme'],
                    ['polarization', 'polarization'],
                  ].map(([key, label]) => (
                    <span key={key} style={{ ...styles.badge, background: '#0f3460', color: '#ffd700', border: '1px solid #ffd700' }}>
                      {label}: {Number(act[key] || 0).toFixed(1)}
                    </span>
                  ))}
                </div>
                {act.trigger_counts && Object.keys(act.trigger_counts).length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {Object.entries(act.trigger_counts).map(([trigger, count]) => (
                      <span key={trigger} style={{ ...styles.badge, background: '#e91e8c33', color: '#e91e8c', border: '1px solid #e91e8c' }}>
                        {triggerLabels[trigger] || trigger}: {count}×
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Voter Statistics */}
        {voterStats.length > 0 && (
          <div style={styles.card}>
            <h2 style={styles.heading}>👥 Voter Statistics</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: '#16213e' }}>
                    <th style={{ padding: '8px', textAlign: 'left', color: '#ffd700' }}>Participant</th>
                    <th style={{ padding: '8px', textAlign: 'center', color: '#ffd700' }}>Average</th>
                    <th style={{ padding: '8px', textAlign: 'center', color: '#ffd700' }}>Contrarian</th>
                  </tr>
                </thead>
                <tbody>
                  {voterStats.map((voter, i) => (
                    <tr key={voter.participant_id || i} style={{ borderTop: '1px solid #0f3460' }}>
                      <td style={{ padding: '8px' }}>{voter.display_name}</td>
                      <td style={{ padding: '8px', textAlign: 'center' }}>{Number(voter.harshness_score || 0).toFixed(1)}</td>
                      <td style={{ padding: '8px', textAlign: 'center' }}>{Number(voter.contrarian_score || 0).toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Awards */}
        {awards.length > 0 && (
          <div style={styles.card}>
            <h2 style={styles.heading}>🏅 Special Awards</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              {awards.map(award => (
                <div key={award.key} style={{
                  background: '#16213e', borderRadius: '10px', padding: '14px', flex: '1 1 200px',
                  border: '1px solid #ffd700',
                }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '4px' }}>{award.label}</div>
                  <div style={{ color: '#888', fontSize: '0.8rem', marginBottom: '8px' }}>{award.desc}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: '#ffd700', fontWeight: 'bold' }}>{award.winner}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginTop: '8px' }}>
          {adminToken && (
            <Link to={`/room/${roomCode}/admin`} style={{ color: '#e91e8c', textDecoration: 'none', fontWeight: 'bold' }}>
              ← Back to Admin
            </Link>
          )}
          <Link to={`/room/${roomCode}`} style={{ color: '#ffd700', textDecoration: 'none' }}>
            ← Back to Dashboard
          </Link>
        </div>

      </div>
    </div>
  )
}
