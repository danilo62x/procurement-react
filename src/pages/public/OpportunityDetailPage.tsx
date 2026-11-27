import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import Breadcrumb from '@/components/ui/Breadcrumb'
import BidForm from '@/components/pr/BidForm'
import { useProcureStore } from '@/stores/procure'
import { useUiStore } from '@/stores/ui'
import { categoryById, daysUntil, itemById, quoteBySlug, respondedCount } from '@/data/query'
import { COMPANY } from '@/data/mock'
import { formatDate, formatNumber } from '@/lib/format'

const CONDITIONS = ['freight', 'invoice', 'warranty', 'sample'] as const

export default function OpportunityDetailPage() {
  const { t, i18n } = useTranslation()
  const { slug = '' } = useParams()
  const lang = i18n.language

  const quotes = useProcureStore((s) => s.quotes)
  const items = useProcureStore((s) => s.items)
  const categories = useProcureStore((s) => s.categories)
  const suppliers = useProcureStore((s) => s.suppliers)
  const submitBid = useProcureStore((s) => s.submitBid)
  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const quote = useMemo(() => quoteBySlug(quotes, slug), [quotes, slug])
  const now = useMemo(() => new Date(), [])

  usePageTitle(quote ? quote.title : t('opportunities.notFound'))

  if (!quote || !quote.publicCall) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6 lg:px-8">
        <EmptyState
          icon="scale"
          title={t('opportunities.notFound')}
          description={t('opportunities.notFoundDesc')}
          action={
            <Link
              to="/oportunidades"
              className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('opportunities.backToList')}
            </Link>
          }
        />
      </div>
    )
  }

  const cat = categoryById(categories, quote.categoryId)
  const left = daysUntil(quote.closesAt, now)
  const closed = quote.status !== 'aberta' || left < 0
  const eligible = suppliers.filter((s) => s.categories.includes(quote.categoryId) && s.status !== 'suspenso')

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.home'), href: '/' },
          { label: t('nav.opportunities'), href: '/oportunidades' },
          { label: quote.code },
        ]}
      />

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {cat && <IconBase name={cat.icon} size={12} />}
            {cat?.name ?? '—'}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              closed
                ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                : left <= 3
                  ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
                  : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
            }`}
          >
            <IconBase name="clock" size={11} strokeWidth={2.4} />
            {closed ? t('opportunities.closed') : t('opportunities.daysLeft', { count: Math.max(0, left) })}
          </span>
        </div>
        <h1 className="mt-3 text-title-sm font-bold text-heading">{quote.title}</h1>
        <p className="mt-2 text-sm text-muted">
          {quote.code} · {t('opportunities.openedOn', { date: formatDate(quote.openedAt, lang) })} ·{' '}
          {t('opportunities.closesOn', { date: formatDate(quote.closesAt, lang) })}
        </p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="surface-card overflow-hidden rounded-2xl border">
            <h2 className="border-b border-themed px-5 py-4 text-sm font-semibold text-heading">
              {t('opportunities.itemsTitle', { count: quote.lines.length })}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
                    <th className="px-5 py-2.5 text-left">{t('opportunities.item')}</th>
                    <th className="px-5 py-2.5 text-left">{t('opportunities.sku')}</th>
                    <th className="px-5 py-2.5 text-right">{t('opportunities.qty')}</th>
                  </tr>
                </thead>
                <tbody>
                  {quote.lines.map((l) => {
                    const item = itemById(items, l.itemId)
                    return (
                      <tr key={l.itemId} className="border-b border-themed last:border-0">
                        <td className="px-5 py-3 font-medium text-heading">{item?.name ?? '—'}</td>
                        <td className="px-5 py-3 text-muted">{item?.sku ?? '—'}</td>
                        <td className="px-5 py-3 text-right text-body">
                          {formatNumber(l.qty, lang)}{' '}
                          <span className="text-xs text-muted">
                            {item ? t(`units.${item.unit}`, { count: l.qty }) : ''}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="surface-card mt-6 rounded-2xl border p-5">
            <h2 className="text-sm font-semibold text-heading">{t('opportunities.conditionsTitle')}</h2>
            <ul className="mt-4 space-y-3">
              {CONDITIONS.map((c) => (
                <li key={c} className="flex gap-3">
                  <IconBase name="check-circle" size={16} className="mt-0.5 shrink-0 text-success-500" />
                  <div>
                    <p className="text-sm font-medium text-heading">{t(`opportunities.conditions.${c}.title`)}</p>
                    <p className="text-xs text-muted">{t(`opportunities.conditions.${c}.desc`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="surface-card mt-6 rounded-2xl border p-5">
            <h2 className="text-sm font-semibold text-heading">{t('bid.formTitle')}</h2>
            <p className="mt-1 mb-5 text-xs text-muted">{t('bid.formSubtitle')}</p>

            {closed ? (
              <p className="rounded-lg bg-gray-100 px-4 py-3 text-sm text-muted dark:bg-gray-800">
                {t('bid.closed')}
              </p>
            ) : (
              <BidForm
                quote={quote}
                items={items}
                suppliers={eligible}
                onSubmit={(data) => {
                  const res = submitBid(quote.id, data)
                  if (res.ok) {
                    notifySuccess(t('bid.success'))
                    return
                  }
                  if (res.reason === 'suspenso') {
                    notifyError(t('invite.block.suspenso', { name: res.supplier }))
                    return
                  }
                  notifyError(t('bid.error'))
                }}
              />
            )}
          </div>
        </div>

        <aside className="space-y-6">
          <div className="surface-card rounded-2xl border p-5">
            <h2 className="text-sm font-semibold text-heading">{t('opportunities.summary')}</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">{t('opportunities.responded', { count: respondedCount(quote) })}</dt>
                <dd className="font-semibold text-heading">{respondedCount(quote)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">{t('opportunities.itemsCount')}</dt>
                <dd className="font-semibold text-heading">{quote.lines.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">{t('opportunities.deadline')}</dt>
                <dd className="font-semibold text-heading">{formatDate(quote.closesAt, lang)}</dd>
              </div>
            </dl>
          </div>

          <div className="surface-card rounded-2xl border p-5">
            <h2 className="text-sm font-semibold text-heading">{t('opportunities.buyerTitle')}</h2>
            <p className="mt-3 text-sm font-medium text-heading">{COMPANY.legalName}</p>
            <p className="mt-1 text-xs text-muted">CNPJ {COMPANY.cnpj}</p>
            <p className="mt-3 text-xs text-muted">{COMPANY.address}</p>
            <p className="mt-3 text-xs text-muted">{COMPANY.email}</p>
            <p className="text-xs text-muted">{COMPANY.phone}</p>
          </div>

          <div className="rounded-2xl border border-themed bg-brand-50 p-5 dark:bg-brand-500/10">
            <IconBase name="shield-check" size={20} className="text-brand-500" />
            <p className="mt-3 text-sm font-semibold text-heading">{t('opportunities.integrityTitle')}</p>
            <p className="mt-1 text-xs text-muted">{t('opportunities.integrityDesc')}</p>
            <Link
              to="/politica"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              {t('nav.policy')}
              <IconBase name="arrow-right" size={13} />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
