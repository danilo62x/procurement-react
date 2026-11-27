import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { useProcureStore } from '@/stores/procure'
import { useCartStore } from '@/stores/cart'
import {
  approvalState,
  awaitingApproval,
  daysUntil,
  lateOrders,
  memberById,
  openQuotes,
  supplierById,
} from '@/data/query'
import IconBase from '@/components/ui/IconBase'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher'
import { formatCurrency } from '@/lib/format'

interface Alert {
  id: string
  icon: string
  tone: 'error' | 'warning' | 'brand'
  title: string
  detail: string
  to: string
}

export default function AppHeader() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const darkMode = useUiStore((s) => s.darkMode)
  const toggleDarkMode = useUiStore((s) => s.toggleDarkMode)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)
  const toggleSidebarMobile = useUiStore((s) => s.toggleSidebarMobile)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const requests = useProcureStore((s) => s.requests)
  const quotes = useProcureStore((s) => s.quotes)
  const orders = useProcureStore((s) => s.orders)
  const suppliers = useProcureStore((s) => s.suppliers)
  const members = useProcureStore((s) => s.members)
  const items = useProcureStore((s) => s.items)
  const actingMemberId = useProcureStore((s) => s.actingMemberId)
  const cartLines = useCartStore((s) => s.lines)

  const acting = memberById(members, actingMemberId)

  // As notificações são as pendências reais — aprovação, prazo de cotação e
  // pedido atrasado —, resolvidas com uma única âncora de "agora".
  const alerts = useMemo<Alert[]>(() => {
    const now = new Date()
    const out: Alert[] = []

    lateOrders(orders, now)
      .slice(0, 4)
      .forEach((o) => {
        const supplier = supplierById(suppliers, o.supplierId)
        out.push({
          id: `order-${o.id}`,
          icon: 'alert-triangle',
          tone: 'error',
          title: t('alerts.lateOrder', { code: o.code }),
          detail: t('alerts.lateOrderDetail', {
            supplier: supplier?.name ?? '—',
            count: Math.abs(daysUntil(o.dueAt, now)),
          }),
          to: '/app/pedidos',
        })
      })

    awaitingApproval(requests)
      .slice(0, 4)
      .forEach((r) => {
        const state = approvalState(r, members, items)
        out.push({
          id: `req-${r.id}`,
          icon: 'clipboard-check',
          tone: 'brand',
          title: t('alerts.needsApproval', { code: r.code }),
          detail: t('alerts.needsApprovalDetail', {
            role: state.nextRole ? t(`roles.${state.nextRole}`) : '—',
            value: formatCurrency(state.value, i18n.language),
          }),
          to: `/app/requisicoes/${r.id}`,
        })
      })

    openQuotes(quotes)
      .filter((q) => daysUntil(q.closesAt, now) <= 3)
      .slice(0, 3)
      .forEach((q) => {
        out.push({
          id: `quote-${q.id}`,
          icon: 'clock',
          tone: 'warning',
          title: t('alerts.quoteClosing', { code: q.code }),
          detail: t('alerts.quoteClosingDetail', { count: Math.max(0, daysUntil(q.closesAt, now)) }),
          to: `/app/cotacoes/${q.id}`,
        })
      })

    return out
  }, [orders, requests, quotes, suppliers, members, items, t, i18n.language])

  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)
  const notifRef = useRef<HTMLDivElement | null>(null)

  const initials = useMemo(() => {
    if (!user) return '?'
    return user.name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('')
  }, [user])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false)
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  const onToggleSidebar = () => {
    if (window.innerWidth < 1024) toggleSidebarMobile()
    else toggleSidebar()
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
    setDropdownOpen(false)
  }

  const TONE: Record<Alert['tone'], string> = {
    error: 'text-error-500',
    warning: 'text-warning-500',
    brand: 'text-brand-500',
  }

  return (
    <header className="surface-header sticky top-0 z-30 flex w-full border-b">
      <div className="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={onToggleSidebar}
            aria-label={t('appNav.toggleSidebar')}
          >
            <IconBase name="menu" size={20} />
          </button>

          <Link
            to="/app/requisicoes?nova=1"
            className="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex"
          >
            <IconBase name="plus" size={18} />
            {t('requests.new')}
            {cartLines.length > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 text-[11px] font-semibold">{cartLines.length}</span>
            )}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {acting && (
            <span className="hidden items-center gap-2 rounded-lg border border-themed px-3 py-2 text-xs text-muted xl:flex">
              <IconBase name="shield-check" size={14} />
              {t('appNav.actingAs', { name: acting.name })}
            </span>
          )}
          <LanguageSwitcher />
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800"
            onClick={toggleDarkMode}
            aria-label={t('common.theme')}
          >
            <IconBase name={darkMode ? 'sun' : 'moon'} size={18} />
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800"
              aria-label={t('appNav.notifications')}
              onClick={() => setNotifOpen((s) => !s)}
            >
              <IconBase name="bell" size={18} />
              {alerts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-error-500" />
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="surface-card absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-xl border shadow-theme-lg">
                <div className="flex items-center justify-between gap-2 border-b border-themed px-4 py-3">
                  <p className="text-sm font-semibold text-heading">{t('appNav.notifications')}</p>
                  <span className="text-xs text-muted">{t('alerts.count', { count: alerts.length })}</span>
                </div>
                {alerts.length === 0 ? (
                  <p className="px-4 py-6 text-sm text-muted">{t('alerts.empty')}</p>
                ) : (
                  <ul className="max-h-80 divide-y divide-themed overflow-y-auto">
                    {alerts.slice(0, 8).map((a) => (
                      <li key={a.id}>
                        <Link
                          to={a.to}
                          className="flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"
                          onClick={() => setNotifOpen(false)}
                        >
                          <IconBase name={a.icon} size={18} className={TONE[a.tone]} />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-heading">{a.title}</span>
                            <span className="block text-xs text-muted">{a.detail}</span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="relative" ref={dropdownRef}>
            <button type="button" className="ml-1 flex items-center gap-3" onClick={() => setDropdownOpen((s) => !s)}>
              <span className="hidden text-right lg:block">
                <span className="block text-sm font-medium text-heading">{user?.name || t('common.guest')}</span>
                <span className="block text-xs text-muted">{user?.role || '—'}</span>
              </span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 font-semibold text-white">
                {initials}
              </span>
              <IconBase name="chevron-down" size={16} className="text-muted" />
            </button>

            {dropdownOpen && (
              <div className="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg">
                <div className="border-b border-themed px-4 py-3">
                  <p className="truncate text-sm font-medium text-heading">{user?.name || t('common.guest')}</p>
                  <p className="truncate text-xs text-muted">{user?.email || ''}</p>
                </div>
                <ul className="py-1">
                  <li>
                    <Link
                      to="/app/configuracoes"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <IconBase name="settings" size={16} /> {t('appNav.settings')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <IconBase name="globe" size={16} /> {t('appNav.viewSite')}
                    </Link>
                  </li>
                </ul>
                <div className="border-t border-themed py-1">
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10"
                    onClick={handleLogout}
                  >
                    <IconBase name="logout" size={16} /> {t('appNav.logout')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
