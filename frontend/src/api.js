const API_BASE = import.meta.env.VITE_API_URL || '';

// Rooms
export const createRoom = () => fetch(`${API_BASE}/api/rooms`, {method: 'POST'}).then(r => r.json())
export const getRoom = (code) => fetch(`${API_BASE}/api/rooms/${code}`).then(r => r.json())
export const getRoomState = (code) => fetch(`${API_BASE}/api/rooms/${code}/state`).then(r => r.json())
export const revealResults = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/reveal`, {method:'POST', headers:{'X-Admin-Token':token}}).then(r => r.json())
export const openTop10 = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/top10/open`, {method:'POST', headers:{'X-Admin-Token':token}}).then(r => r.json())
export const closeTop10 = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/top10/close`, {method:'POST', headers:{'X-Admin-Token':token}}).then(r => r.json())

// Participants
export const joinRoom = (code, displayName) => fetch(`${API_BASE}/api/rooms/${code}/participants`, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({display_name: displayName})}).then(r => r.json())
export const getParticipants = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/participants`, {headers:{'X-Admin-Token':token}}).then(r => r.json())

// Acts
export const getActs = (code) => fetch(`${API_BASE}/api/rooms/${code}/acts`).then(r => r.json())
export const createAct = (code, token, data) => fetch(`${API_BASE}/api/rooms/${code}/acts`, {method:'POST', headers:{'Content-Type':'application/json','X-Admin-Token':token}, body: JSON.stringify(data)}).then(r => r.json())
export const updateAct = (code, token, actId, data) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}`, {method:'PUT', headers:{'Content-Type':'application/json','X-Admin-Token':token}, body: JSON.stringify(data)}).then(r => r.json())
export const deleteAct = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}`, {method:'DELETE', headers:{'X-Admin-Token':token}}).then(r => r.json())
export const setCurrentAct = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}/set-current`, {method:'POST', headers:{'X-Admin-Token':token}}).then(r => r.json())
export const openVoting = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}/open-voting`, {method:'POST', headers:{'X-Admin-Token':token}}).then(r => r.json())
export const lockVoting = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}/lock-voting`, {method:'POST', headers:{'X-Admin-Token':token}}).then(r => r.json())

// Voting
export const submitRating = (code, token, data) => fetch(`${API_BASE}/api/rooms/${code}/vote/rating`, {method:'POST', headers:{'Content-Type':'application/json','X-Participant-Token':token}, body: JSON.stringify(data)}).then(r => r.json())
export const getRating = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/vote/rating/${actId}`, {headers:{'X-Participant-Token':token}}).then(r => r.json())
export const submitTop10 = (code, token, rankings) => fetch(`${API_BASE}/api/rooms/${code}/vote/top10`, {method:'POST', headers:{'Content-Type':'application/json','X-Participant-Token':token}, body: JSON.stringify({rankings})}).then(r => r.json())
export const getTop10 = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/vote/top10`, {headers:{'X-Participant-Token':token}}).then(r => r.json())

// Results
export const getResults = (code, adminToken) => {
  const headers = adminToken ? {'X-Admin-Token': adminToken} : {}
  return fetch(`${API_BASE}/api/rooms/${code}/results`, {headers}).then(r => {
    if (r.status === 403) return null
    return r.json()
  })
}
