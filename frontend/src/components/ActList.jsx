import { deleteAct, setCurrentAct, openVoting, lockVoting } from '../api'

export const countryFlags = {
  'Albania': '🇦🇱', 'Armenia': '🇦🇲', 'Australia': '🇦🇺', 'Austria': '🇦🇹',
  'Azerbaijan': '🇦🇿', 'Belgium': '🇧🇪', 'Croatia': '🇭🇷', 'Cyprus': '🇨🇾',
  'Czech Republic': '🇨🇿', 'Denmark': '🇩🇰', 'Estonia': '🇪🇪', 'Finland': '🇫🇮',
  'France': '🇫🇷', 'Georgia': '🇬🇪', 'Germany': '🇩🇪', 'Greece': '🇬🇷',
  'Iceland': '🇮🇸', 'Ireland': '🇮🇪', 'Israel': '🇮🇱', 'Italy': '🇮🇹',
  'Latvia': '🇱🇻', 'Lithuania': '🇱🇹', 'Luxembourg': '🇱🇺', 'Malta': '🇲🇹',
  'Moldova': '🇲🇩', 'Montenegro': '🇲🇪', 'Netherlands': '🇳🇱', 'North Macedonia': '🇲🇰',
  'Norway': '🇳🇴', 'Poland': '🇵🇱', 'Portugal': '🇵🇹', 'Romania': '🇷🇴',
  'San Marino': '🇸🇲', 'Serbia': '🇷🇸', 'Slovenia': '🇸🇮', 'Spain': '🇪🇸',
  'Sweden': '🇸🇪', 'Switzerland': '🇨🇭', 'Ukraine': '🇺🇦', 'United Kingdom': '🇬🇧',
  'UK': '🇬🇧',
}

const STATUS_COLORS = {
  pending: '#888',
  voting_open: '#4caf50',
  voting_locked: '#ff9800',
  done: '#2196f3',
}

const btnBase = {
  border: 'none', borderRadius: '6px', padding: '6px 10px', fontSize: '13px', cursor: 'pointer', fontWeight: 'bold',
}

export default function ActList({ roomCode, adminToken, acts, onRefresh, onEdit }) {
  const sorted = [...acts].sort((a, b) => a.running_order - b.running_order)

  const handle = (fn) => async (...args) => {
    try {
      await fn(...args)
      onRefresh()
    } catch (_) {}
  }

  const handleDelete = handle((actId) => deleteAct(roomCode, adminToken, actId))
  const handleSetCurrent = handle((actId) => setCurrentAct(roomCode, adminToken, actId))
  const handleOpenVoting = handle((actId) => openVoting(roomCode, adminToken, actId))
  const handleLockVoting = handle((actId) => lockVoting(roomCode, adminToken, actId))

  if (sorted.length === 0) {
    return <p style={{ color: '#888' }}>No acts yet. Add the first act below!</p>
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      {sorted.map(act => (
        <div key={act.id} style={{
          background: act.is_current ? '#1a3a1a' : '#16213e',
          borderRadius: '8px', padding: '10px 12px', marginBottom: '8px',
          border: act.is_current ? '1px solid #4caf50' : '1px solid transparent',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ color: '#888', minWidth: '24px', fontWeight: 'bold' }}>#{act.running_order}</span>
            <span style={{ fontSize: '1.2rem' }}>{countryFlags[act.country] || '🏳️'}</span>
            <div style={{ flex: 1, minWidth: '120px' }}>
              <span style={{ fontWeight: 'bold', color: '#fff' }}>{act.country}</span>
              {(act.artist || act.title) && (
                <div style={{ color: '#ccc', fontSize: '0.85rem' }}>
                  {act.artist || 'TBA'}{act.title ? ` — "${act.title}"` : ''}
                </div>
              )}
            </div>
            <span style={{
              display: 'inline-block', borderRadius: '10px', padding: '2px 10px', fontSize: '11px', fontWeight: 'bold',
              background: STATUS_COLORS[act.status] || '#888', color: '#fff',
            }}>
              {act.status}
            </span>
            {act.is_current && <span style={{ fontSize: '12px', color: '#4caf50' }}>▶ CURRENT</span>}
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
            <button style={{ ...btnBase, background: '#3a3a6a', color: '#ffd700' }} onClick={() => onEdit(act)}>
              ✏️ Edit
            </button>
            <button style={{ ...btnBase, background: '#c0392b', color: '#fff' }} onClick={() => handleDelete(act.id)}>
              🗑️ Delete
            </button>
            {!act.is_current && (
              <button style={{ ...btnBase, background: '#2196f3', color: '#fff' }} onClick={() => handleSetCurrent(act.id)}>
                ▶️ Set Current
              </button>
            )}
            {(act.status === 'pending' || act.status === 'done' || act.is_current) && act.status !== 'voting_open' && (
              <button style={{ ...btnBase, background: '#4caf50', color: '#fff' }} onClick={() => handleOpenVoting(act.id)}>
                🗳️ Open Voting
              </button>
            )}
            {act.status === 'voting_open' && (
              <button style={{ ...btnBase, background: '#ff9800', color: '#fff' }} onClick={() => handleLockVoting(act.id)}>
                🔒 Lock Voting
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
