import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import Pagination from '@/components/ui/Pagination'
import ModalBase from '@/components/ui/ModalBase'
import { OrderStatusPill } from '@/components/pr/StatusPill'
import OrderProgressBar from '@/components/pr/OrderProgressBar'
import ReceiveDialog from '@/components/pr/ReceiveDialog'
import RatingStars from '@/components/pr/RatingStars'
import { useProcureStore } from '@/stores/procure'
import { useUiStore } from '@/stores/ui'
import {
  effectiveOrderStatus,
  itemById,
  orderProgress,
  quoteById,
  supplierById,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import type { OrderStatus } from '@/data/types'

const STATUSES: OrderStatus[] = ['emitido', 'parcial', 'recebido', 'atrasado', 'cancelado']
const PAGE_SIZE = 8

/** Data do ultimo recebimento — e o que fecha o pedido, nao o `dueAt`. */
function lastReceipt(order: { receipts: { at: string }[] }): string | null {
  if (!order.receipts.length) return null
  return order.receipts.reduce((a, b) => (new Date(b.at) > new Date(a.at) ? b : a)).at
}

export default function OrdersPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('orders.title'))
  const lang = i18n.language

  const orders = useProcureStore((s) => s.orders)
  const suppliers = useProcureStore((s) => s.suppliers)
  const quotes = useProcureStore((s) => s.quotes)
  const items = useProcureStore((s) => s.items)
  const receiveOrder = useProcureStore((s) => s.receiveOrder)
  const rateOrder = useProcureStore((s) => s.rateOrder)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [supplier, setSupplier] = useState('all')
  const [page, setPage] = useState(1)
  const [receiveId, setReceiveId] = useState<number | null>(null)
  const [rateId, setRateId] = useState<number | null>(null)
  const [rating, setRating] = useState(5)

  // Âncora única: o `atrasado` de cada linha é medido contra o mesmo instante.
  const now = useMemo(() => new Date(), [orders])

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return orders
      .map((o) => ({
        order: o,
        status: effectiveOrderStatus(o, now),
        progress: orderProgress(o, now),
        supplier: supplierById(suppliers, o.supplierId),
      }))
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => supplier === 'all' || r.order.supplierId === Number(supplier))
      .filter(
        (r) =>
          !term ||
          r.order.code.toLowerCase().includes(term) ||
          (r.supplier?.name.toLowerCase().includes(term) ?? false)
      )
      .sort((a, b) => new Date(b.order.issuedAt).getTime() - new Date(a.order.issuedAt).getTime())
  }, [orders, suppliers, status, supplier, search, now])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const filtered = search !== '' || status !== 'all' || supplier !== 'all'

  useEffect(() => {
    setPage(1)
  }, [search, status, supplier])

  const receiving = receiveId !== null ? (orders.find((o) => o.id === receiveId) ?? null) : null
  const rateTarget = rateId !== null ? (orders.find((o) => o.id === rateId) ?? null) : null

  const usedSuppliers = useMemo(
    () =>
      [...new Set(orders.map((o) => o.supplierId))]
        .map((sid) => supplierById(suppliers, sid))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [orders, suppliers]
  )

  return (
    <>
      <PageHeader title={t('orders.title')} subtitle={t('orders.subtitle')} />

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('orders.searchPlaceholder')}
        action={<span className="text-sm text-muted">{t('orders.showing', { count: rows.length })}</span>}
      >
        <FilterSelect value={status} onChange={setStatus} label={t('common.status')}>
          <option value="all">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`orderStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={supplier} onChange={setSupplier} label={t('orders.supplier')}>
          <option value="all">{t('common.all')}</option>
          {usedSuppliers.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState
          icon="truck"
          title={t('orders.emptyTitle')}
          description={filtered ? t('orders.emptyFiltered') : t('orders.emptyDesc')}
          action={
            filtered && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                  setSupplier('all')
                }}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
                    <th className="px-4 py-3 text-left">{t('orders.code')}</th>
                    <th className="px-4 py-3 text-left">{t('orders.supplier')}</th>
                    <th className="px-4 py-3 text-right">{t('orders.value')}</th>
                    <th className="px-4 py-3 text-left">{t('orders.due')}</th>
                    <th className="px-4 py-3 text-left">{t('orders.receipt')}</th>
                    <th className="px-4 py-3 text-left">{t('common.status')}</th>
                    <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {current.map(({ order: o, status: st, progress, supplier: sup }) => {
                    const quote = quoteById(quotes, o.quoteId)
                    return (
                      <tr key={o.id} className="border-b border-themed last:border-0">
                        <td className="px-4 py-3">
                          <span className="block font-medium text-heading">{o.code}</span>
                          {quote && (
                            <Link
                              to={`/app/cotacoes/${quote.id}`}
                              className="mt-0.5 block text-xs text-brand-600 hover:underline dark:text-brand-400"
                            >
                              {quote.code}
                            </Link>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="block text-body">{sup?.name ?? '—'}</span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {t('orders.issuedOn', { date: formatDate(o.issuedAt, lang) })}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-heading">
                          {formatCurrency(progress.total, lang)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="block text-body">{formatDate(o.dueAt, lang)}</span>
                          <span
                            className={`mt-0.5 block text-xs ${
                              st === 'atrasado' ? 'text-error-600 dark:text-error-500' : 'text-muted'
                            }`}
                          >
                            {/* Pedido fechado nao fala de atraso: o prazo ja
                                deixou de contar quando a entrega terminou. */}
                            {st === 'recebido'
                              ? lastReceipt(o)
                                ? t('orders.receivedOn', { date: formatDate(lastReceipt(o)!, lang) })
                                : t('orderStatus.recebido')
                              : st === 'cancelado'
                                ? t('orders.cancelledLine')
                                : progress.daysLeft < 0
                                  ? t('orders.lateBy', { count: Math.abs(progress.daysLeft) })
                                  : t('orders.dueIn', { count: progress.daysLeft })}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <OrderProgressBar progress={progress} />
                        </td>
                        <td className="px-4 py-3">
                          <OrderStatusPill status={st} />
                          {o.rating !== null && (
                            <span className="mt-1.5 block">
                              <RatingStars value={o.rating} size={12} />
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {st !== 'recebido' && st !== 'cancelado' && (
                              <button
                                type="button"
                                onClick={() => setReceiveId(o.id)}
                                className="flex h-8 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600"
                              >
                                <IconBase name="inbox" size={13} />
                                {t('orders.receive')}
                              </button>
                            )}
                            {st === 'recebido' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRateId(o.id)
                                  setRating(o.rating ?? 5)
                                }}
                                className="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                              >
                                <IconBase name="star" size={13} />
                                {o.rating === null ? t('orders.rate') : t('orders.rerate')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5">
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        </>
      )}

      <ReceiveDialog
        open={receiving !== null}
        onClose={() => setReceiveId(null)}
        order={receiving}
        items={items}
        onConfirm={(entries) => {
          if (!receiving) return
          const res = receiveOrder(receiving.id, entries)
          if (res.ok) {
            notifySuccess(t('receive.success'))
            setReceiveId(null)
            return
          }
          if (res.reason === 'quantidade') {
            const item = itemById(items, res.itemId)
            notifyError(
              t('receive.overPending', { item: item?.name ?? '—', pending: res.pending, given: res.given })
            )
            return
          }
          notifyError(t('common.error'))
        }}
      />

      <ModalBase
        open={rateTarget !== null}
        onClose={() => setRateId(null)}
        title={t('orders.rateTitle')}
        subtitle={rateTarget?.code}
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!rateTarget) return
                const res = rateOrder(rateTarget.id, rating)
                if (res.ok) {
                  notifySuccess(t('orders.rated'))
                  setRateId(null)
                  return
                }
                notifyError(t('orders.rateOnlyReceived'))
              }}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">{t('orders.rateHint')}</p>
          <div className="flex items-center justify-center gap-3 py-2">
            <RatingStars value={rating} size={30} onPick={setRating} />
          </div>
          <p className="text-center text-xs text-muted">{t(`orders.ratingLabel.${rating}`)}</p>
        </div>
      </ModalBase>
    </>
  )
}
