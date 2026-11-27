import { useEffect, lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import PublicLayout from '@/components/layout/PublicLayout'
import AppLayout from '@/components/layout/AppLayout'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'

// Portal do fornecedor
const HomePage = lazy(() => import('@/pages/public/HomePage'))
const OpportunitiesPage = lazy(() => import('@/pages/public/OpportunitiesPage'))
const OpportunityDetailPage = lazy(() => import('@/pages/public/OpportunityDetailPage'))
const SupplierSignupPage = lazy(() => import('@/pages/public/SupplierSignupPage'))
const PolicyPage = lazy(() => import('@/pages/public/PolicyPage'))

// Autenticação (layout em branco)
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))

// Compras
const DashboardPage = lazy(() => import('@/pages/app/DashboardPage'))
const RequestsPage = lazy(() => import('@/pages/app/RequestsPage'))
const RequestDetailPage = lazy(() => import('@/pages/app/RequestDetailPage'))
const QuotesPage = lazy(() => import('@/pages/app/QuotesPage'))
const QuoteMapPage = lazy(() => import('@/pages/app/QuoteMapPage'))
const OrdersPage = lazy(() => import('@/pages/app/OrdersPage'))
const SuppliersPage = lazy(() => import('@/pages/app/SuppliersPage'))
const SettingsPage = lazy(() => import('@/pages/app/SettingsPage'))
const NotFoundPage = lazy(() => import('@/pages/app/NotFoundPage'))

function RequireAuth({ children }: { children: ReactNode }) {
  const isAuth = useAuthStore((s) => s.isAuthenticated())
  const location = useLocation()
  if (!isAuth) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }
  return <>{children}</>
}

function PageLoader() {
  return (
    <div
      className="flex h-screen w-full items-center justify-center"
      style={{ backgroundColor: 'var(--tx-body-bg)' }}
    >
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
    </div>
  )
}

export default function App() {
  const applyTheme = useUiStore((s) => s.applyTheme)

  useEffect(() => {
    applyTheme()
    document.title = 'Suprir — Compras & Suprimentos'
  }, [applyTheme])

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Portal do fornecedor */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/oportunidades" element={<OpportunitiesPage />} />
          <Route path="/oportunidade/:slug" element={<OpportunityDetailPage />} />
          <Route path="/cadastro-fornecedor" element={<SupplierSignupPage />} />
          <Route path="/politica" element={<PolicyPage />} />
        </Route>

        {/* Autenticação */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />

        {/* Compras */}
        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="requisicoes" element={<RequestsPage />} />
          <Route path="requisicoes/:id" element={<RequestDetailPage />} />
          <Route path="cotacoes" element={<QuotesPage />} />
          <Route path="cotacoes/:id" element={<QuoteMapPage />} />
          <Route path="pedidos" element={<OrdersPage />} />
          <Route path="fornecedores" element={<SuppliersPage />} />
          <Route path="configuracoes" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
