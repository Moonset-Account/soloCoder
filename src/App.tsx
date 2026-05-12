import { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { QueuePage } from './pages/QueuePage'
import { DashboardPage } from './pages/DashboardPage'

export default function App() {
  const [isAdmin, setIsAdmin] = useState(true)

  return (
    <BrowserRouter>
      <Layout isAdmin={isAdmin}>
        <div className="mb-4 flex items-center justify-end">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={isAdmin}
              onChange={(e) => setIsAdmin(e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            管理员模式
          </label>
        </div>
        <Routes>
          <Route path="/" element={<QueuePage isAdmin={isAdmin} />} />
          <Route path="/dashboard" element={<DashboardPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
