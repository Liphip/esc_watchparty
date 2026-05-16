const API_BASE = import.meta.env.VITE_API_URL || ''

const parseJson = async (response) => {
  const data = await response.json().catch(() => ({}))
  if (!response.ok && !data.detail) {
    data.detail = `Request failed with status ${response.status}`
  }
  return data
}

// Config
export const getConfig = () => fetch(`${API_BASE}/api/config`).then(parseJson)

// Rooms
export const createRoom = () => fetch(`${API_BASE}/api/rooms`, {method: 'POST'}).then(parseJson)
export const getRoom = (code) => fetch(`${API_BASE}/api/rooms/${code}`).then(parseJson)
export const getRoomState = (code) => fetch(`${API_BASE}/api/rooms/${code}/state`).then(parseJson)
export const revealResults = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/reveal`, {method:'POST', headers:{'X-Admin-Token':token}}).then(parseJson)
export const openTop10 = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/top10/open`, {method:'POST', headers:{'X-Admin-Token':token}}).then(parseJson)
export const closeTop10 = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/top10/close`, {method:'POST', headers:{'X-Admin-Token':token}}).then(parseJson)

// Participants
export const joinRoom = (code, displayName) => fetch(`${API_BASE}/api/rooms/${code}/participants`, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({display_name: displayName})}).then(parseJson)
export const getParticipants = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/participants`, {headers:{'X-Admin-Token':token}}).then(parseJson)

// Acts
export const getActs = (code) => fetch(`${API_BASE}/api/rooms/${code}/acts`).then(parseJson)
export const createAct = (code, token, data) => fetch(`${API_BASE}/api/rooms/${code}/acts`, {method:'POST', headers:{'Content-Type':'application/json','X-Admin-Token':token}, body: JSON.stringify(data)}).then(parseJson)
export const updateAct = (code, token, actId, data) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}`, {method:'PUT', headers:{'Content-Type':'application/json','X-Admin-Token':token}, body: JSON.stringify(data)}).then(parseJson)
export const deleteAct = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}`, {method:'DELETE', headers:{'X-Admin-Token':token}}).then(parseJson)
export const setCurrentAct = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}/set-current`, {method:'POST', headers:{'X-Admin-Token':token}}).then(parseJson)
export const openVoting = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}/open-voting`, {method:'POST', headers:{'X-Admin-Token':token}}).then(parseJson)
export const lockVoting = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/acts/${actId}/lock-voting`, {method:'POST', headers:{'X-Admin-Token':token}}).then(parseJson)

// Voting
export const submitRating = (code, token, data) => fetch(`${API_BASE}/api/rooms/${code}/vote/rating`, {method:'POST', headers:{'Content-Type':'application/json','X-Participant-Token':token}, body: JSON.stringify(data)}).then(parseJson)
export const getRating = (code, token, actId) => fetch(`${API_BASE}/api/rooms/${code}/vote/rating/${actId}`, {headers:{'X-Participant-Token':token}}).then(parseJson)
export const submitTop10 = (code, token, rankings) => fetch(`${API_BASE}/api/rooms/${code}/vote/top10`, {method:'POST', headers:{'Content-Type':'application/json','X-Participant-Token':token}, body: JSON.stringify({rankings})}).then(parseJson)
export const getTop10 = (code, token) => fetch(`${API_BASE}/api/rooms/${code}/vote/top10`, {headers:{'X-Participant-Token':token}}).then(parseJson)

// Results
export const getResults = (code, adminToken) => {
  const headers = adminToken ? {'X-Admin-Token': adminToken} : {}
  return fetch(`${API_BASE}/api/rooms/${code}/results`, {headers}).then(r => {
    if (r.status === 403) return null
    return parseJson(r)
  })
}
