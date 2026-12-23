/* eslint-disable react/prop-types */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaBars, FaBell, FaChevronDown, FaSearch } from 'react-icons/fa'
import profile from '../assets/profile.png'
import { useAuth } from '../AuthContext'

function DashboardView({ onMenuToggle }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function signOut() {
    setMenuOpen(false)
    await logout().catch(() => {})
    navigate('/login', { replace: true })
  }

  return <header className="topbar">
    <button className="menu-toggle" onClick={onMenuToggle} aria-label="Open navigation"><FaBars /></button>
    <div className="search-box"><FaSearch /><input type="search" placeholder="Search customers, projects, and invoices" aria-label="Search" disabled /><kbd>⌘ K</kbd></div>
    <div className="topbar-actions">
      <button className="icon-button notification-button" aria-label="Notifications" disabled><FaBell /></button>
      <div className="profile-wrap">
        <button className="profile-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
          <img src={profile} alt="" /><span><strong>{user.name}</strong><small>{user.role}</small></span><FaChevronDown />
        </button>
        {menuOpen && <div className="profile-menu"><button onClick={() => { setMenuOpen(false); navigate('/') }}>Dashboard</button><button onClick={signOut}>Sign out</button></div>}
      </div>
    </div>
  </header>
}

export default DashboardView
