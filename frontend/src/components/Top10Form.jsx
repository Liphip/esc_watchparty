import { useState } from 'react'
import { submitTop10 } from '../api'
import { countryFlags } from './ActList'

const ESC_POINTS = [12, 10, 8, 7, 6, 5, 4, 3, 2, 1]

export default function Top10Form({ roomCode, participantToken, acts, existingTop10, onSubmitted }) {
  const performedActs = acts.filter(a => a.status !== 'pending')
  const expectedCount = Math.min(10, performedActs.length)

  const [ranking, setRanking] = useState(() => {
    if (existingTop10 && Array.isArray(existingTop10)) {
      return existingTop10.filter(id => performedActs.some(a => a.id === id))
    }
    return []
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const availableActs = performedActs.filter(a => !ranking.includes(a.id))
  const rankedActs = ranking.map(id => performedActs.find(a => a.id === id)).filter(Boolean)

  const addToRanking = (act) => {
    if (ranking.length < expectedCount) {
      setRanking(prev => [...prev, act.id])
    }
  }

  const removeFromRanking = (actId) => {
    setRanking(prev => prev.filter(id => id !== actId))
  }

  const moveUp = (index) => {
    if (index === 0) return
    setRanking(prev => {
      const next = [...prev]
      ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
      return next
    })
  }

  const moveDown = (index) => {
    if (index === ranking.length - 1) return
    setRanking(prev => {
      const next = [...prev]
      ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
      return next
    })
  }

  const handleSubmit = async () => {
    if (ranking.length !== expectedCount) {
      setError(`Please complete your Top ${expectedCount}.`)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const data = await submitTop10(roomCode, participantToken, ranking)
      if (data && !data.detail) {
        onSubmitted(ranking)
      } else {
        setError(data?.detail || 'Failed to submit Top 10.')
      }
    } catch (_) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const colStyle = {
    flex: '1 1 280px', background: '#16213e', borderRadius: '10px', padding: '14px',
  }
  const actItemStyle = {
    display: 'flex', alignItems: 'center', gap: '8px', padding: '8px',
    borderRadius: '6px', background: '#0f3460', marginBottom: '6px', cursor: 'pointer',
  }
  const btnSmall = {
    border: 'none', borderRadius: '4px', padding: '4px 8px', fontSize: '13px', cursor: 'pointer', fontWeight: 'bold',
  }

  return (
    <div>
      {error && (
        <div style={{ background: '#c0392b', borderRadius: '6px', padding: '10px', marginBottom: '12px' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {/* Available Acts */}
        <div style={colStyle}>
          <h4 style={{ color: '#ffd700', marginBottom: '10px' }}>
            🎵 Available Acts ({availableActs.length})
          </h4>
          {availableActs.length === 0 ? (
            <p style={{ color: '#888', fontSize: '0.9rem' }}>All acts added to ranking!</p>
          ) : (
            availableActs.map(act => (
              <div
                key={act.id}
                style={{ ...actItemStyle, opacity: ranking.length >= expectedCount ? 0.5 : 1 }}
                onClick={() => addToRanking(act)}
                title={ranking.length >= expectedCount ? `Top ${expectedCount} is full` : 'Click to add'}
              >
                <span>{countryFlags[act.country] || '🏳️'}</span>
                <span style={{ flex: 1, fontSize: '0.9rem' }}>{act.country}</span>
                {ranking.length < expectedCount && <span style={{ color: '#4caf50', fontSize: '0.8rem' }}>+ Add</span>}
              </div>
            ))
          )}
        </div>

        {/* Your Top 10 */}
        <div style={colStyle}>
          <h4 style={{ color: '#ffd700', marginBottom: '10px' }}>
            🏆 Your Top {expectedCount} ({rankedActs.length}/{expectedCount})
          </h4>
          {rankedActs.length === 0 ? (
            <p style={{ color: '#888', fontSize: '0.9rem' }}>Click acts on the left to add them.</p>
          ) : (
            rankedActs.map((act, idx) => (
              <div key={act.id} style={{ ...actItemStyle, cursor: 'default' }}>
                <span style={{ color: '#ffd700', fontWeight: 'bold', minWidth: '22px', fontSize: '0.85rem' }}>{idx + 1}.</span>
                <span>{countryFlags[act.country] || '🏳️'}</span>
                <span style={{ flex: 1, fontSize: '0.85rem' }}>{act.country}</span>
                <span style={{ background: '#ffd700', color: '#1a1a2e', borderRadius: '8px', padding: '1px 6px', fontSize: '11px', fontWeight: 'bold' }}>
                  {ESC_POINTS[idx] || 0}pts
                </span>
                <div style={{ display: 'flex', gap: '3px' }}>
                  <button style={{ ...btnSmall, background: '#3a3a6a', color: '#fff' }} onClick={() => moveUp(idx)} disabled={idx === 0}>↑</button>
                  <button style={{ ...btnSmall, background: '#3a3a6a', color: '#fff' }} onClick={() => moveDown(idx)} disabled={idx === rankedActs.length - 1}>↓</button>
                  <button style={{ ...btnSmall, background: '#c0392b', color: '#fff' }} onClick={() => removeFromRanking(act.id)}>✕</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <button
        style={{
          background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '8px',
          padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold',
          minHeight: '44px', opacity: loading ? 0.7 : 1,
        }}
        onClick={handleSubmit}
        disabled={loading || ranking.length !== expectedCount}
      >
        {loading ? '⏳ Submitting...' : (existingTop10 ? '✅ Update Top 10' : '📤 Submit Top 10')}
      </button>
    </div>
  )
}
