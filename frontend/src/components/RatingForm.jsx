import { useState } from 'react'
import { submitRating } from '../api'

const CATEGORIES = [
  { key: 'song_score', label: '🎵 Song Quality' },
  { key: 'vocals_score', label: '🎤 Vocals' },
  { key: 'staging_score', label: '🎭 Staging' },
  { key: 'esc_factor_score', label: '⭐ ESC Factor' },
  { key: 'meme_potential_score', label: '😂 Meme Potential' },
]

function initScores(existingRating) {
  const defaults = {}
  CATEGORIES.forEach(c => {
    defaults[c.key] = existingRating?.[c.key] ?? 5
  })
  return defaults
}

function initTriggers(existingRating) {
  return new Set(existingRating?.triggers || [])
}

function formatTrigger(trigger) {
  return [trigger.emoji, trigger.label].filter(Boolean).join(' ')
}

export default function RatingForm({ roomCode, participantToken, actId, existingRating, triggers, onSubmitted }) {
  const [scores, setScores] = useState(() => initScores(existingRating))
  const [selectedTriggers, setSelectedTriggers] = useState(() => initTriggers(existingRating))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const handleSlider = (key) => (e) => {
    setScores(prev => ({ ...prev, [key]: parseInt(e.target.value, 10) }))
  }

  const handleTrigger = (trigger) => {
    setSelectedTriggers(prev => {
      const next = new Set(prev)
      if (next.has(trigger)) next.delete(trigger)
      else next.add(trigger)
      return next
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const payload = {
        act_id: actId,
        ...scores,
        triggers: Array.from(selectedTriggers),
      }
      const data = await submitRating(roomCode, participantToken, payload)
      if (data && !data.detail) {
        setSuccess(true)
        onSubmitted(data)
        setTimeout(() => setSuccess(false), 2000)
      } else {
        setError(data?.detail || 'Failed to submit rating.')
      }
    } catch (_) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ background: '#16213e', borderRadius: '10px', padding: '16px' }}>
      <h3 style={{ color: '#ffd700', marginBottom: '16px' }}>🗳️ Rate This Act</h3>

      {error && (
        <div style={{ background: '#c0392b', borderRadius: '6px', padding: '10px', marginBottom: '12px' }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{ background: '#2e7d32', borderRadius: '6px', padding: '10px', marginBottom: '12px' }}>
          ✅ Rating submitted!
        </div>
      )}

      {CATEGORIES.map(({ key, label }) => (
        <div key={key} style={{ marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <label style={{ color: '#ccc', fontSize: '14px' }}>{label}</label>
            <span style={{ color: '#ffd700', fontWeight: 'bold', minWidth: '20px', textAlign: 'right' }}>{scores[key]}</span>
          </div>
          <input
            type="range"
            min="1" max="10" step="1"
            value={scores[key]}
            onChange={handleSlider(key)}
            style={{ width: '100%' }}
          />
        </div>
      ))}

      <div style={{ marginBottom: '16px' }}>
        <p style={{ color: '#ffd700', fontSize: '14px', marginBottom: '8px' }}>🎭 Meme / Drinking Triggers:</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {triggers.length === 0 ? (
            <span style={{ color: '#888', fontSize: '13px' }}>No triggers configured.</span>
          ) : triggers.map(trigger => (
            <label key={trigger.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', color: '#ccc' }}>
              <input
                type="checkbox"
                checked={selectedTriggers.has(trigger.id)}
                onChange={() => handleTrigger(trigger.id)}
              />
              {formatTrigger(trigger)}
            </label>
          ))}
        </div>
      </div>

      <button
        type="submit"
        style={{
          background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '8px',
          padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold',
          width: '100%', minHeight: '44px', opacity: loading ? 0.7 : 1,
        }}
        disabled={loading}
      >
        {loading ? '⏳ Submitting...' : (existingRating ? '✅ Update Rating' : '📤 Submit Rating')}
      </button>
    </form>
  )
}
