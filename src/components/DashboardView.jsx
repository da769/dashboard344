/* eslint-disable react/prop-types */
import { useState } from 'react'
import { FaBars, FaBell, FaChevronDown, FaSearch } from 'react-icons/fa'
import profile from '../assets/profile.png'

function DashboardView({ onMenuToggle }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <header className="topbar"><button className="menu-toggle" onClick={onMenuToggle} aria-label="Open navigation"><FaBars /></button><div className="search-box"><FaSearch /><input type="search" placeholder="Search anything..." aria-label="Search" /><kbd>⌘ K</kbd></div><div className="topbar-actions"><button className="icon-button notification-button" aria-label="Notifications"><FaBell /><span /></button><div className="profile-wrap"><button className="profile-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}><img src={profile} alt="" /><span><strong>Douglas Gee</strong><small>Administrator</small></span><FaChevronDown /></button>{menuOpen && <div className="profile-menu"><button>My profile</button><button>Account settings</button><button>Sign out</button></div>}</div></div></header>
}

export default DashboardView
