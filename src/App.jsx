/*
 * Nneb.dev | Ben Timothy Portofolio V2
 * Designed by Ben Timothy — https://github.com/BenTimothyM | https://nneb.is-a.dev/
 */
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider } from './hooks/useTheme';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Portfolio } from './pages/Portfolio';
import { Login } from './pages/Login';
import { NotFound } from './pages/NotFound';
import { AdminLayout } from './layouts/AdminLayout';
import { Overview } from './pages/admin/Overview';
import { ProfilePage } from './pages/admin/ProfilePage';
import { EducationPage } from './pages/admin/EducationPage';
import { ExperiencePage } from './pages/admin/ExperiencePage';
import { SkillsPage } from './pages/admin/SkillsPage';
import { ProjectsPage } from './pages/admin/ProjectsPage';
import { CertificatesPage } from './pages/admin/CertificatesPage';
import { ContactPage } from './pages/admin/ContactPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Portfolio />} />
              <Route path="/login" element={<Login />} />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Overview />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="education" element={<EducationPage />} />
                <Route path="experience" element={<ExperiencePage />} />
                <Route path="skills" element={<SkillsPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="certificates" element={<CertificatesPage />} />
                <Route path="contact" element={<ContactPage />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>

          <Toaster position="bottom-right" toastOptions={{ duration: 3500 }} />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
