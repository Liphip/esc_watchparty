import { useState } from 'react'
import { createAct, updateAct } from '../api'

const styles = {
  input: { background: '#16213e', color: '#fff', border: '1px solid #ffd700', borderRadius: '8px', padding: '12px', fontSize: '16px', width: '100%', boxSizing: 'border-box' },
  label: { display: 'block', color: '#ffd700', marginBottom: '4px', fontSize: '14px' },
  button: { background: '#e91e8c', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer', fontWeight: 'bold' },
  buttonSecondary: { background: '#333', color: '#fff', border: 'none', borderRadius: '8px', padding: '12px 24px', fontSize: '16px', cursor: 'pointer' },
}

export default function ActForm({ roomCode, adminToken, act, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    running_order: act?.running_order ?? '',
    country: act?.country ?? '',
    artist: act?.artist ?? '',
    title: act?.title ?? '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.running_order || !formData.country.trim()) {
      setError('Running order and country are required.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const payload = {
        running_order: parseInt(formData.running_order, 10),
        country: formData.country.trim(),
        artist: formData.artist.trim() || null,
        title: formData.title.trim() || null,
      }
      if (act) {
        await updateAct(roomCode, adminToken, act.id, payload)
      } else {
        await createAct(roomCode, adminToken, payload)
      }
      onSave()
    } catch (e) {
      setError('Failed to save act. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ background: '#16213e', borderRadius: '10px', padding: '16px' }}>
      <h3 style={{ color: '#ffd700', marginBottom: '16px' }}>{act ? '✏️ Edit Act' : '➕ New Act'}</h3>

      {error && (
        <div style={{ background: '#c0392b', borderRadius: '6px', padding: '10px', marginBottom: '12px' }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: '12px' }}>
        <label style={styles.label}>Running Order *</label>
        <input
          style={styles.input}
          type="number"
          min="1"
          max="99"
          value={formData.running_order}
          onChange={handleChange('running_order')}
          required
        />
      </div>

      <div style={{ marginBottom: '12px' }}>
        <label style={styles.label}>Country *</label>
        <input
          style={styles.input}
          type="text"
          placeholder="e.g. Sweden"
          value={formData.country}
          onChange={handleChange('country')}
          required
        />
      </div>

      <div style={{ marginBottom: '12px' }}>
        <label style={styles.label}>Artist</label>
        <input
          style={styles.input}
          type="text"
          placeholder="Artist name (optional)"
          value={formData.artist}
          onChange={handleChange('artist')}
        />
      </div>

      <div style={{ marginBottom: '16px' }}>
        <label style={styles.label}>Title</label>
        <input
          style={styles.input}
          type="text"
          placeholder="Song title (optional)"
          value={formData.title}
          onChange={handleChange('title')}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <button type="submit" style={{ ...styles.button, opacity: loading ? 0.7 : 1, minHeight: '44px' }} disabled={loading}>
          {loading ? '⏳ Saving...' : (act ? '💾 Save Changes' : '➕ Add Act')}
        </button>
        <button type="button" style={{ ...styles.buttonSecondary, minHeight: '44px' }} onClick={onCancel} disabled={loading}>
          Cancel
        </button>
      </div>
    </form>
  )
}
