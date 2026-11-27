import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import Tabs from '@/components/ui/Tabs'
import ComparisonMatrix from '@/components/pr/ComparisonMatrix'
import InvitePanel from '@/components/pr/InvitePanel'
import WinnerDialog from '@/components/pr/WinnerDialog'
import { QuoteStatusPill } from '@/components/pr/StatusPill'
import { useProcureStore } from '@/stores/procure'
import { useUiStore } from '@/stores/ui'
import {
  categoryById,
  comparisonMap,
  daysUntil,
  quoteBySlug,
  requestById,
  respondedCount,
  supplierById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'

export default function QuoteMapPage() {
  const { t, i18n } = useTranslation()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const lang = i18n.language

  const quotes = useProcureStore((s) => s.quotes)
  const suppliers = useProcureStore((s) => s.suppliers)
  const orders = useProcureStore((s) => s.orders)
  const items = useProcureStore((s) => s.items)
  const requests = useProcureStore((s) => s.requests)
  const categories = useProcureStore((s) => s.categories)
  const chooseWinner = useProcureStore((s) => s.chooseWinner)
  const inviteSupplier = useProcureStore((s) => s.inviteSupplier)
  const uninviteSupplier = useProcureStore((s) => s.uninviteSupplier)
  const issueOrder = useProcureStore((s) => s.issueOrder)
  const cancelQuote = useProcureStore((s) => s.cancelQuote)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const [tab, setTab] = useState(0)
  const [candidate, setCandidate] = useState<number | null>(null)

  const quote = useMemo(() => quoteBySlug(quotes, id), [quotes, id])
  const now = useMemo(() => new Date(), [])

  usePageTitle(quote ? quote.code : t('quotes.notFound'))

  if (!quote) {
    return (
      <EmptyState
        icon="scale"
        title={t('quotes.notFound')}
        description={t('quotes.notFoundDesc')}
        action={
          <Link
            to="/app/cotacoes"
            className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {t('quotes.backToList')}
          </Link>
        }
      />
    )
  }

  const map = comparisonMap(quote)
  const cat = categoryById(categories, quote.categoryId)
  const winner = supplierById(suppliers, quote.winnerId)
  const left = daysUntil(quote.closesAt, now)
  const editable = quote.status === 'aberta'
  const relatedOrders = orders.filter((o) => o.quoteId === quote.id)

  function handleChoose(supplierId: number, note: string) {
    const res = chooseWinner(quote!.id, supplierId, note)
    if (res.ok) {
      notifySuccess(t('winner.success'))
      setCandidate(null)
      return
    }
    if (res.reason === 'justificativa') {
      const cheapest = supplierById(suppliers, res.cheapestId)
      notifyWarning(t('winner.noteRequiredToast', { name: cheapest?.name ?? '—' }))
      return
    }
    if (res.reason === 'semProposta') {
      notifyError(t('winner.noBidToast'))
      return
    }
    notifyError(t('common.error'))
  }

  const matrixTab = (
    <ComparisonMatrix
      quote={quote}
      suppliers={suppliers}
      items={items}
      onChoose={quote.status === 'cancelada' ? undefined : (sid) => setCandidate(sid)}
    />
  )

  const inviteTab = (
    <InvitePanel
      quote={quote}
      suppliers={suppliers}
      orders={orders}
      disabled={!editable}
      onInvite={(sid) => {
        const res = inviteSupplier(quote.id, sid)
        if (res.ok) {
          notifySuccess(t('invite.added'))
          return
        }
        const supplier = supplierById(suppliers, sid)
        if (res.reason === 'suspenso' || res.reason === 'ja-convidado' || res.reason === 'categoria') {
          notifyWarning(t(`invite.block.${res.reason}`, { name: supplier?.name ?? '—' }))
          return
        }
        notifyError(t('common.error'))
      }}
      onRemove={(sid) => {
        uninviteSupplier(quote.id, sid)
        notifySuccess(t('invite.removed'))
      }}
    />
  )

  const requestsTab = (
    <ul className="space-y-3">
      {quote.requestIds.map((rid) => {
        const req = requestById(requests, rid)
        if (!req) return null
        return (
          <li key={rid}>
            <Link
              to={`/app/requisicoes/${rid}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-themed px-4 py-3 transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-heading">{req.code}</span>
                <span className="block truncate text-xs text-muted">{req.justification}</span>
              </span>
              <IconBase name="chevron-right" size={16} className="shrink-0 text-muted" />
            </Link>
          </li>
        )
      })}
      {relatedOrders.length > 0 && (
        <li className="pt-3">
          <p className="mb-2 text-sm font-semibold text-heading">{t('quotes.ordersTitle')}</p>
          <ul className="space-y-2">
            {relatedOrders.map((o) => (
              <li key={o.id}>
                <Link
                  to="/app/pedidos"
                  className="flex items-center justify-between gap-3 rounded-lg border border-themed px-4 py-2.5 text-sm transition hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <span className="font-medium text-heading">{o.code}</span>
                  <span className="text-xs text-muted">{formatDate(o.issuedAt, lang)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </li>
      )}
    </ul>
  )

  return (
    <>
      <PageHeader
        title={quote.title}
        subtitle={`${quote.code} · ${t('quotes.openedOn', { date: formatDate(quote.openedAt, lang) })}`}
        crumbs={[
          { label: t('appNav.dashboard'), href: '/app' },
          { label: t('appNav.quotes'), href: '/app/cotacoes' },
          { label: quote.code },
        ]}
        action={
          <div className="flex flex-wrap gap-2">
            {quote.publicCall && (
              <Link
                to={`/oportunidade/${quote.slug}`}
                className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <IconBase name="external-link" size={16} />
                {t('quotes.viewPublic')}
              </Link>
            )}
            {quote.status === 'encerrada' && quote.winnerId !== null && (
              <button
                type="button"
                onClick={() => {
                  const res = issueOrder(quote.id)
                  if (res.ok) {
                    notifySuccess(t('quotes.orderIssued'))
                    navigate('/app/pedidos')
                    return
                  }
                  notifyError(t('common.error'))
                }}
                className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="truck" size={16} />
                {t('quotes.issueOrder')}
              </button>
            )}
            {editable && (
              <button
                type="button"
                onClick={() => {
                  cancelQuote(quote.id)
                  notifyWarning(t('quotes.cancelled'))
                }}
                className="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
              >
                <IconBase name="x-circle" size={16} />
                {t('quotes.cancel')}
              </button>
            )}
          </div>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card rounded-2xl border p-4">
          <p className="text-xs text-muted">{t('common.status')}</p>
          <div className="mt-2">
            <QuoteStatusPill status={quote.status} />
          </div>
          {quote.status === 'aberta' && (
            <p className="mt-2 text-xs text-muted">
              {left < 0
                ? t('quotes.expired')
                : t('quotes.closesIn', { count: Math.max(0, left), date: formatDate(quote.closesAt, lang) })}
            </p>
          )}
        </div>
        <div className="surface-card rounded-2xl border p-4">
          <p className="text-xs text-muted">{t('quotes.category')}</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-heading">
            {cat && <IconBase name={cat.icon} size={16} />}
            {cat?.name ?? '—'}
          </p>
          <p className="mt-2 text-xs text-muted">{t('quotes.itemsLine', { count: quote.lines.length })}</p>
        </div>
        <div className="surface-card rounded-2xl border p-4">
          <p className="text-xs text-muted">{t('quotes.responded2')}</p>
          <p className="mt-2 text-xl font-bold text-heading">
            {respondedCount(quote)}
            <span className="text-sm font-normal text-muted"> / {quote.supplierIds.length}</span>
          </p>
          <p className="mt-1 text-xs text-muted">{t('quotes.respondedHint')}</p>
        </div>
        <div className="surface-card rounded-2xl border p-4">
          <p className="text-xs text-muted">
            {quote.winnerId !== null ? t('quotes.savings') : t('quotes.potential')}
          </p>
          <p className="mt-2 text-xl font-bold text-success-600 dark:text-success-500">
            {formatCurrency(map.savings, lang)}
          </p>
          <p className="mt-1 text-xs text-muted">{t('quotes.savingsHint')}</p>
        </div>
      </div>

      {winner && (
        <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50 p-5 dark:border-brand-500/30 dark:bg-brand-500/10">
          <div className="flex flex-wrap items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white">
              <IconBase name="trophy" size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-heading">{t('quotes.winnerIs', { name: winner.name })}</p>
              <p className="mt-1 text-xs text-muted">
                {map.chosenTotal !== null
                  ? t('quotes.winnerTotal', { value: formatCurrency(map.chosenTotal, lang) })
                  : t('map.incompleteTotal')}
                {map.cheapestSupplierId !== null &&
                  map.cheapestSupplierId !== winner.id &&
                  ` · ${t('quotes.notCheapest')}`}
              </p>
              {quote.winnerNote && (
                <p className="mt-3 rounded-lg border border-themed bg-white/70 px-3 py-2 text-sm text-body dark:bg-gray-900/40">
                  <span className="block text-xs font-medium text-muted">{t('quotes.winnerNoteLabel')}</span>
                  {quote.winnerNote}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { label: t('quotes.tabMap'), icon: 'table', content: matrixTab },
            {
              label: t('quotes.tabSuppliers', { count: quote.supplierIds.length }),
              icon: 'handshake',
              content: inviteTab,
            },
            { label: t('quotes.tabOrigin'), icon: 'clipboard', content: requestsTab },
          ]}
        />
      </div>

      <WinnerDialog
        open={candidate !== null}
        onClose={() => setCandidate(null)}
        quote={quote}
        suppliers={suppliers}
        supplierId={candidate}
        onConfirm={handleChoose}
      />
    </>
  )
}
