// Entry point. Just mounts <App /> into the #root div from index.html.
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* BrowserRouter gives us URL-based routing (e.g. /login, /matches/:id) */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)
