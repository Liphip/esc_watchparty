import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getResults } from '../api'
import { countryFlags } from '../components/ActList'

const styles = {
  page: { minHeight: '100vh', background: '#1a1a2e', color: '#fff', fontFamily: 'Arial, sans-serif', padding: '20px' },
  card: { background: '#0f3460', borderRadius: '12px', padding: '20px', marginBottom: '16px' },
  heading: { color: '#ffd700', marginBottom: '16px' },
  badge: { display: 'inline-block', borderRadius: '12px', padding: '2px 10px', fontSize: '12px', fontWeight: 'bold' },
}

const RANK_MEDALS = ['🥇', '🥈', '🥉']

const AWARD_DEFS = [
  { key: 'staging', label: '🎭 Most Dramatic Entry', desc: 'Highest Staging Score' },
  { key: 'vocals', label: '🎤 Best Vocals', desc: 'Highest Vocals Score' },
  { key: 'meme_potential', label: '😂 Biggest Meme', desc: 'Highest Meme Potential' },
  { key: 'esc_factor', label: '⭐ Most Eurovision', desc: 'Highest ESC Factor' },
  { key: 'song_quality', label: '🎵 Best Song', desc: 'Highest Song Quality Score' },
]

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
  const actStats = results?.act_stats || []
  const voterStats = results?.voter_stats || []

  // Compute awards
  const awards = AWARD_DEFS.map(award => {
    const best = actStats.reduce((best, act) => {
      const score = act.avg_scores?.[award.key] ?? act[award.key] ?? 0
      const bestScore = best ? (best.avg_scores?.[award.key] ?? best[award.key] ?? 0) : -1
      return score > bestScore ? act : best
    }, null)
    return best ? { ...award, winner: best } : null
  }).filter(Boolean)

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
                {act.avg_scores && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {Object.entries(act.avg_scores).map(([cat, score]) => (
                      <span key={cat} style={{ ...styles.badge, background: '#0f3460', color: '#ffd700', border: '1px solid #ffd700' }}>
                        {cat.replace(/_/g, ' ')}: {typeof score === 'number' ? score.toFixed(1) : score}
                      </span>
                    ))}
                  </div>
                )}
                {act.trigger_counts && Object.keys(act.trigger_counts).length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {Object.entries(act.trigger_counts).map(([trigger, count]) => (
                      <span key={trigger} style={{ ...styles.badge, background: '#e91e8c33', color: '#e91e8c', border: '1px solid #e91e8c' }}>
                        {trigger}: {count}×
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
                    <th style={{ padding: '8px', textAlign: 'center', color: '#ffd700' }}>Acts Rated</th>
                    <th style={{ padding: '8px', textAlign: 'center', color: '#ffd700' }}>Top 10 Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {voterStats.map((voter, i) => (
                    <tr key={voter.participant_id || i} style={{ borderTop: '1px solid #0f3460' }}>
                      <td style={{ padding: '8px' }}>{voter.display_name}</td>
                      <td style={{ padding: '8px', textAlign: 'center' }}>{voter.acts_rated ?? '—'}</td>
                      <td style={{ padding: '8px', textAlign: 'center' }}>{voter.top10_submitted ? '✅' : '❌'}</td>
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
                    <span>{countryFlags[award.winner.country] || '🏳️'}</span>
                    <span style={{ color: '#ffd700', fontWeight: 'bold' }}>{award.winner.country}</span>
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
