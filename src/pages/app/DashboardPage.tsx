import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import KpiCard from '@/components/pr/KpiCard'
import SpendChart from '@/components/pr/SpendChart'
import BudgetBar from '@/components/pr/BudgetBar'
import OrderProgressBar from '@/components/pr/OrderProgressBar'
import { useProcureStore } from '@/stores/procure'
import {
  approvalState,
  avgPurchaseDays,
  awaitingApproval,
  budgetStates,
  costCenterById,
  daysUntil,
  lateOrders,
  openQuotes,
  openRequests,
  orderProgress,
  respondedCount,
  savingsInWindow,
  spendByCategory,
  supplierById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('dashboard.title'))
  const lang = i18n.language

  const requests = useProcureStore((s) => s.requests)
  const quotes = useProcureStore((s) => s.quotes)
  const orders = useProcureStore((s) => s.orders)
  const suppliers = useProcureStore((s) => s.suppliers)
  const members = useProcureStore((s) => s.members)
  const items = useProcureStore((s) => s.items)
  const categories = useProcureStore((s) => s.categories)
  const costCenters = useProcureStore((s) => s.costCenters)

  // Uma única âncora de "agora": os KPIs, os atrasos e os prazos da tela
  // inteira caem no mesmo instante.
  const data = useMemo(() => {
    const now = new Date()
    return {
      open: openRequests(requests).length,
      pending: awaitingApproval(requests),
      running: openQuotes(quotes),
      savings: savingsInWindow(quotes, 30, now),
      cycle: avgPurchaseDays(orders, quotes, requests),
      late: lateOrders(orders, now),
      spend: spendByCategory(orders, items, categories),
      budgets: budgetStates(costCenters, requests, orders, quotes, items),
      now,
    }
  }, [requests, quotes, orders, items, categories, costCenters])

  const overBudget = data.budgets.filter((b) => b.over)

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        action={
          <Link
            to="/app/cotacoes"
            className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="scale" size={17} />
            {t('dashboard.goQuotes')}
          </Link>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={t('dashboard.kpi.openRequests')}
          value={data.open}
          icon="clipboard"
          accent="brand"
          hint={t('dashboard.kpi.openRequestsHint', { count: data.pending.length })}
        />
        <KpiCard
          title={t('dashboard.kpi.runningQuotes')}
          value={data.running.length}
          icon="scale"
          accent="info"
          hint={t('dashboard.kpi.runningQuotesHint', {
            count: data.running.reduce((s, q) => s + respondedCount(q), 0),
          })}
        />
        <KpiCard
          title={t('dashboard.kpi.savings')}
          value={formatCurrency(data.savings, lang)}
          icon="trending-down"
          accent="success"
          hint={t('dashboard.kpi.savingsHint')}
        />
        <KpiCard
          title={t('dashboard.kpi.cycle')}
          value={t('dashboard.kpi.cycleValue', { count: data.cycle })}
          icon="clock"
          accent="warning"
          hint={t('dashboard.kpi.cycleHint')}
        />
      </div>

      {overBudget.length > 0 && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-error-200 bg-error-50 px-4 py-3 dark:border-error-500/30 dark:bg-error-500/10">
          <IconBase name="alert-triangle" size={18} className="mt-0.5 shrink-0 text-error-500" />
          <div>
            <p className="text-sm font-semibold text-error-600 dark:text-error-500">
              {t('dashboard.budgetAlertTitle', { count: overBudget.length })}
            </p>
            <p className="mt-0.5 text-xs text-error-600/90 dark:text-error-500/90">
              {overBudget
                .map((b) => costCenterById(costCenters, b.costCenterId)?.code ?? '')
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="surface-card rounded-2xl border p-5 xl:col-span-2">
          <h2 className="text-base font-semibold text-heading">{t('dashboard.spendTitle')}</h2>
          <p className="mt-1 mb-4 text-xs text-muted">{t('dashboard.spendSubtitle')}</p>
          <SpendChart data={data.spend} />
        </div>

        <div className="surface-card rounded-2xl border p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.budgetTitle')}</h2>
            <Link to="/app/configuracoes" className="text-xs font-medium text-brand-600 dark:text-brand-400">
              {t('common.viewAll')}
            </Link>
          </div>
          <div className="mt-4 space-y-5">
            {data.budgets.map((b) => {
              const cc = costCenterById(costCenters, b.costCenterId)
              if (!cc) return null
              return <BudgetBar key={b.costCenterId} costCenter={cc} state={b} compact />
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="surface-card overflow-hidden rounded-2xl border">
          <div className="flex items-center justify-between gap-2 border-b border-themed px-5 py-4">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.awaitingTitle')}</h2>
            <Link to="/app/requisicoes" className="text-xs font-medium text-brand-600 dark:text-brand-400">
              {t('common.viewAll')}
            </Link>
          </div>
          {data.pending.length === 0 ? (
            <EmptyState
              icon="check-circle"
              title={t('dashboard.awaitingEmpty')}
              description={t('dashboard.awaitingEmptyDesc')}
            />
          ) : (
            <ul className="divide-y divide-themed">
              {data.pending.slice(0, 6).map((r) => {
                const state = approvalState(r, members, items)
                return (
                  <li key={r.id}>
                    <Link
                      to={`/app/requisicoes/${r.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-heading">{r.code}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">{r.justification}</p>
                        <p className="mt-1 text-xs text-warning-600 dark:text-warning-500">
                          {t('dashboard.awaitingRole', {
                            role: state.nextRole ? t(`roles.${state.nextRole}`) : '—',
                          })}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-heading">
                          {formatCurrency(state.value, lang)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {t('dashboard.neededBy', { date: formatDate(r.neededBy, lang) })}
                        </p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="surface-card overflow-hidden rounded-2xl border">
          <div className="flex items-center justify-between gap-2 border-b border-themed px-5 py-4">
            <h2 className="text-base font-semibold text-heading">{t('dashboard.lateTitle')}</h2>
            <Link to="/app/pedidos" className="text-xs font-medium text-brand-600 dark:text-brand-400">
              {t('common.viewAll')}
            </Link>
          </div>
          {data.late.length === 0 ? (
            <EmptyState
              icon="truck"
              title={t('dashboard.lateEmpty')}
              description={t('dashboard.lateEmptyDesc')}
            />
          ) : (
            <ul className="divide-y divide-themed">
              {data.late.slice(0, 6).map((o) => {
                const supplier = supplierById(suppliers, o.supplierId)
                const progress = orderProgress(o, data.now)
                return (
                  <li key={o.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-heading">{o.code}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">{supplier?.name ?? '—'}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-error-50 px-2.5 py-1 text-[11px] font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-500">
                        {t('dashboard.lateBy', { count: Math.abs(progress.daysLeft) })}
                      </span>
                    </div>
                    <div className="mt-2">
                      <OrderProgressBar progress={progress} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="surface-card mt-6 overflow-hidden rounded-2xl border">
        <div className="flex items-center justify-between gap-2 border-b border-themed px-5 py-4">
          <h2 className="text-base font-semibold text-heading">{t('dashboard.runningTitle')}</h2>
          <Link to="/app/cotacoes" className="text-xs font-medium text-brand-600 dark:text-brand-400">
            {t('common.viewAll')}
          </Link>
        </div>
        {data.running.length === 0 ? (
          <EmptyState icon="scale" title={t('dashboard.runningEmpty')} description={t('dashboard.runningEmptyDesc')} />
        ) : (
          <ul className="divide-y divide-themed">
            {data.running.slice(0, 5).map((q) => {
              const left = daysUntil(q.closesAt, data.now)
              return (
                <li key={q.id}>
                  <Link
                    to={`/app/cotacoes/${q.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-heading">{q.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {q.code} · {t('quotes.respondedOf', { responded: respondedCount(q), invited: q.supplierIds.length })}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        left <= 3
                          ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                          : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      }`}
                    >
                      {t('opportunities.daysLeft', { count: Math.max(0, left) })}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </>
  )
}
