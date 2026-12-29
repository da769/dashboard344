/* eslint-disable react/prop-types */
import { NavLink, useNavigate } from 'react-router-dom'
import { FaChevronDown, FaCog, FaFileInvoice, FaFolderOpen, FaSignOutAlt, FaTachometerAlt, FaTimes, FaUsers, FaUserCog } from 'react-icons/fa'
import { useAuth } from '../AuthContext'
import './Sidebar.css'

const navGroups = [
  { label: 'Overview', items: [{ label: 'Dashboard', to: '/', icon: FaTachometerAlt }] },
  { label: 'Management', items: [
    { label: 'Customers', to: '/customers', icon: FaUsers },
    { label: 'Projects', to: '/projects', icon: FaFolderOpen },
    { label: 'Invoices', to: '/invoices', icon: FaFileInvoice },
  ] },
]

function Sidebar({ open, onClose }) {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  async function signOut() {
    onClose()
    await logout().catch(() => {})
    navigate('/login', { replace: true })
  }

  return <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
    <div className="sidebar-brand"><div className="brand-mark">N</div><div><strong>Northstar</strong><span>Business suite</span></div><button className="mobile-close" onClick={onClose} aria-label="Close navigation"><FaTimes /></button></div>
    <nav className="sidebar-nav" aria-label="Primary navigation">
      {navGroups.map((group) => <div className="nav-group" key={group.label}><p className="nav-label">{group.label}</p>{group.items.map(({ label, to, icon: Icon }) => <NavLink end={to === '/'} to={to} className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`} key={label} onClick={onClose}><Icon /><span>{label}</span></NavLink>)}</div>)}
      {user?.role === 'Admin' && <div className="nav-group"><p className="nav-label">Administration</p><NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`} onClick={onClose}><FaUserCog /><span>Workspaces & staff</span></NavLink></div>}
      <div className="nav-group nav-group--bottom"><button className="nav-item" disabled><FaCog /><span>Settings</span></button><button className="nav-item" onClick={signOut}><FaSignOutAlt /><span>Sign out</span></button></div>
    </nav>
    <div className="sidebar-help"><div className="help-icon">?</div><div><strong>Need help?</strong><span>Visit our support center</span></div><FaChevronDown className="help-chevron" /></div>
  </aside>
}

export default Sidebar
