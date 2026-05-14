import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import AdminRoom from './pages/AdminRoom'
import JoinRoom from './pages/JoinRoom'
import GuestDashboard from './pages/GuestDashboard'
import Results from './pages/Results'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:roomCode/admin" element={<AdminRoom />} />
        <Route path="/room/:roomCode/join" element={<JoinRoom />} />
        <Route path="/room/:roomCode/results" element={<Results />} />
        <Route path="/room/:roomCode" element={<GuestDashboard />} />
      </Routes>
    </BrowserRouter>
  )
}
