import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import { QuoteStatusPill } from '@/components/pr/StatusPill'
import { useProcureStore } from '@/stores/procure'
import {
  categoryById,
  comparisonMap,
  daysUntil,
  respondedCount,
  supplierById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import type { QuoteStatus } from '@/data/types'

const STATUSES: QuoteStatus[] = ['aberta', 'encerrada', 'cancelada']

export default function QuotesPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('quotes.title'))
  const lang = i18n.language

  const quotes = useProcureStore((s) => s.quotes)
  const suppliers = useProcureStore((s) => s.suppliers)
  const categories = useProcureStore((s) => s.categories)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('aberta')
  const [categoryId, setCategoryId] = useState('all')

  const now = useMemo(() => new Date(), [])

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return quotes
      .filter((q) => status === 'all' || q.status === status)
      .filter((q) => categoryId === 'all' || q.categoryId === Number(categoryId))
      .filter((q) => !term || q.title.toLowerCase().includes(term) || q.code.toLowerCase().includes(term))
      .map((q) => ({ quote: q, map: comparisonMap(q) }))
      .sort((a, b) => new Date(b.quote.openedAt).getTime() - new Date(a.quote.openedAt).getTime())
  }, [quotes, status, categoryId, search])

  const filtered = search !== '' || status !== 'aberta' || categoryId !== 'all'

  return (
    <>
      <PageHeader
        title={t('quotes.title')}
        subtitle={t('quotes.subtitle')}
        action={
          <Link
            to="/app/requisicoes?status=aprovada"
            className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={17} />
            {t('quotes.newFromRequest')}
          </Link>
        }
      />

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('quotes.searchPlaceholder')}
        action={<span className="text-sm text-muted">{t('quotes.showing', { count: rows.length })}</span>}
      >
        <FilterSelect value={status} onChange={setStatus} label={t('common.status')}>
          <option value="all">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`quoteStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={categoryId} onChange={setCategoryId} label={t('common.category')}>
          <option value="all">{t('common.all')}</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState
          icon="scale"
          title={t('quotes.emptyTitle')}
          description={filtered ? t('quotes.emptyFiltered') : t('quotes.emptyDesc')}
          action={
            filtered && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setStatus('aberta')
                  setCategoryId('all')
                }}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {rows.map(({ quote: q, map }) => {
            const cat = categoryById(categories, q.categoryId)
            const left = daysUntil(q.closesAt, now)
            const winner = supplierById(suppliers, q.winnerId)
            const responded = respondedCount(q)
            return (
              <article key={q.id} className="surface-card flex flex-col rounded-2xl border p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <QuoteStatusPill status={q.status} />
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {cat && <IconBase name={cat.icon} size={11} />}
                        {cat?.name ?? '—'}
                      </span>
                      {q.publicCall && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-light-50 px-2.5 py-1 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500">
                          <IconBase name="globe" size={11} />
                          {t('quotes.publicCall')}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 text-base font-semibold text-heading">{q.title}</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {q.code} · {t('quotes.openedOn', { date: formatDate(q.openedAt, lang) })}
                    </p>
                  </div>

                  {q.status === 'aberta' && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        left <= 3
                          ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                          : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      }`}
                    >
                      {left < 0
                        ? t('quotes.expired')
                        : t('opportunities.daysLeft', { count: Math.max(0, left) })}
                    </span>
                  )}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted">{t('quotes.invited')}</p>
                    <p className="mt-0.5 text-sm font-semibold text-heading">{q.supplierIds.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">{t('quotes.responded2')}</p>
                    <p
                      className={`mt-0.5 text-sm font-semibold ${
                        responded === 0 ? 'text-warning-600 dark:text-warning-500' : 'text-heading'
                      }`}
                    >
                      {responded}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">{t('quotes.itemsCount')}</p>
                    <p className="mt-0.5 text-sm font-semibold text-heading">{q.lines.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">
                      {q.winnerId !== null ? t('quotes.savings') : t('quotes.potential')}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-success-600 dark:text-success-500">
                      {formatCurrency(map.savings, lang)}
                    </p>
                  </div>
                </div>

                {winner && (
                  <p className="mt-4 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700 dark:bg-brand-500/10 dark:text-brand-400">
                    <IconBase name="trophy" size={14} />
                    {t('quotes.winnerIs', { name: winner.name })}
                    {q.winnerNote && <span className="text-muted">· {t('quotes.hasNote')}</span>}
                  </p>
                )}

                <Link
                  to={`/app/cotacoes/${q.id}`}
                  className="mt-5 flex h-10 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <IconBase name="table" size={16} />
                  {t('quotes.openMap')}
                </Link>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
