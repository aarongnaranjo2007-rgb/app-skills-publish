import { Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { RequireAuth } from './auth/RequireAuth.tsx'
import { Layout } from './components/Layout.tsx'
import EditorPage from './pages/EditorPage.tsx'
import HomePage from './pages/HomePage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import MySkillsPage from './pages/MySkillsPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import RegisterPage from './pages/RegisterPage.tsx'
import SkillPage from './pages/SkillPage.tsx'

const privateRoute = (element: React.ReactNode) => <RequireAuth>{element}</RequireAuth>

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="skills/:slug" element={<SkillPage />} />
          <Route path="skills/:slug/edit" element={privateRoute(<EditorPage />)} />
          <Route path="new" element={privateRoute(<EditorPage />)} />
          <Route path="me" element={privateRoute(<MySkillsPage />)} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
