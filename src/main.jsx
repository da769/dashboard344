import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
// import { Router } from 'react-router-dom'
import Router from './router/Router.jsx'
import { AuthProvider } from './AuthContext.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider><Router /></AuthProvider>
  </React.StrictMode>,
)
