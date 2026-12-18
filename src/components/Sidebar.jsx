/* eslint-disable react/prop-types */
import { FaChartLine, FaChevronDown, FaCog, FaFolderOpen, FaSignOutAlt, FaTachometerAlt, FaTimes, FaUsers } from 'react-icons/fa'
import './Sidebar.css'

const navGroups = [
  { label: 'Overview', items: [{ label: 'Dashboard', icon: FaTachometerAlt, active: true }] },
  { label: 'Management', items: [{ label: 'Customers', icon: FaUsers }, { label: 'Projects', icon: FaFolderOpen }, { label: 'Reports', icon: FaChartLine }] },
]

function Sidebar({ open, onClose }) {
  return <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
    <div className="sidebar-brand"><div className="brand-mark">N</div><div><strong>Northstar</strong><span>Business suite</span></div><button className="mobile-close" onClick={onClose} aria-label="Close navigation"><FaTimes /></button></div>
    <nav className="sidebar-nav" aria-label="Primary navigation">{navGroups.map((group) => <div className="nav-group" key={group.label}><p className="nav-label">{group.label}</p>{group.items.map(({ label, icon: Icon, active }) => <button className={`nav-item ${active ? 'nav-item--active' : ''}`} key={label}><Icon /><span>{label}</span>{label === 'Reports' && <FaChevronDown className="nav-chevron" />}</button>)}</div>)}<div className="nav-group nav-group--bottom"><button className="nav-item"><FaCog /><span>Settings</span></button><button className="nav-item"><FaSignOutAlt /><span>Sign out</span></button></div></nav>
    <div className="sidebar-help"><div className="help-icon">?</div><div><strong>Need help?</strong><span>Visit our support center</span></div><FaChevronDown className="help-chevron" /></div>
  </aside>
}

export default Sidebar
