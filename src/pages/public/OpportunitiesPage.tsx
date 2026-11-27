import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import { useProcureStore } from '@/stores/procure'
import { categoryById, daysUntil, itemById, publicOpportunities, respondedCount } from '@/data/query'
import { formatDate, formatNumber } from '@/lib/format'

export default function OpportunitiesPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('opportunities.title'))
  const lang = i18n.language

  const quotes = useProcureStore((s) => s.quotes)
  const categories = useProcureStore((s) => s.categories)
  const items = useProcureStore((s) => s.items)

  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('0')

  // Uma âncora de "agora" para a lista inteira — o prazo de todos os cartões
  // é medido contra o mesmo instante.
  const now = useMemo(() => new Date(), [])

  const list = useMemo(() => {
    const term = search.trim().toLowerCase()
    return publicOpportunities(quotes, now)
      .filter((q) => categoryId === '0' || q.categoryId === Number(categoryId))
      .filter((q) => !term || q.title.toLowerCase().includes(term) || q.code.toLowerCase().includes(term))
  }, [quotes, categoryId, search, now])

  const cleared = search === '' && categoryId === '0'

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 to-brand-700">
        <div className="absolute inset-0 opacity-25">
          <div className="absolute -top-20 -right-16 h-80 w-80 rounded-full bg-white/25 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="text-title-sm font-bold text-white sm:text-title-md">{t('opportunities.title')}</h1>
          <p className="mt-3 max-w-2xl text-base text-white/85">{t('opportunities.subtitle')}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <FilterBar
          search={search}
          onSearch={setSearch}
          searchPlaceholder={t('opportunities.searchPlaceholder')}
          action={
            <span className="text-sm text-muted">{t('opportunities.showing', { count: list.length })}</span>
          }
        >
          <FilterSelect value={categoryId} onChange={setCategoryId} label={t('common.category')}>
            <option value="0">{t('common.all')}</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </FilterSelect>
        </FilterBar>

        {list.length === 0 ? (
          <EmptyState
            icon="scale"
            title={t('opportunities.emptyTitle')}
            description={cleared ? t('opportunities.emptyDesc') : t('opportunities.emptyFiltered')}
            action={
              !cleared && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setCategoryId('0')
                  }}
                  className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
                >
                  {t('common.clearFilters')}
                </button>
              )
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {list.map((q) => {
              const cat = categoryById(categories, q.categoryId)
              const left = daysUntil(q.closesAt, now)
              const urgent = left <= 3
              return (
                <article key={q.id} className="surface-card flex flex-col rounded-2xl border p-5 transition hover:shadow-theme-md">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {cat && <IconBase name={cat.icon} size={12} />}
                      {cat?.name ?? '—'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        urgent
                          ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                          : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      }`}
                    >
                      <IconBase name="clock" size={11} strokeWidth={2.4} />
                      {t('opportunities.daysLeft', { count: Math.max(0, left) })}
                    </span>
                  </div>

                  <h2 className="mt-4 text-base font-semibold text-heading">{q.title}</h2>
                  <p className="mt-1 text-xs text-muted">{q.code}</p>

                  <ul className="mt-4 space-y-1.5 text-xs text-muted">
                    {q.lines.slice(0, 3).map((l) => {
                      const item = itemById(items, l.itemId)
                      return (
                        <li key={l.itemId} className="flex items-start gap-2">
                          <IconBase name="package" size={13} className="mt-0.5 shrink-0" />
                          <span className="min-w-0">
                            {item?.name ?? '—'} — {formatNumber(l.qty, lang)}{' '}
                            {item ? t(`units.${item.unit}`, { count: l.qty }) : ''}
                          </span>
                        </li>
                      )
                    })}
                    {q.lines.length > 3 && (
                      <li className="pl-5 text-brand-600 dark:text-brand-400">
                        {t('opportunities.moreItems', { count: q.lines.length - 3 })}
                      </li>
                    )}
                  </ul>

                  <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-themed pt-4 text-xs text-muted">
                    <span>{t('opportunities.closesOn', { date: formatDate(q.closesAt, lang) })}</span>
                    <span>{t('opportunities.responded', { count: respondedCount(q) })}</span>
                  </div>

                  <Link
                    to={`/oportunidade/${q.slug}`}
                    className="mt-4 flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
                  >
                    {t('opportunities.open')}
                    <IconBase name="arrow-right" size={16} />
                  </Link>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
