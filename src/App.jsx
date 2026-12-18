import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import './App.css'
import Sidebar from './components/Sidebar'
import DashboardView from './components/DashboardView'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return <div className="app-shell"><Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />{sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}<main className="main-shell"><DashboardView onMenuToggle={() => setSidebarOpen(true)} /><div className="page-content"><Outlet /></div></main></div>
}

export default App
