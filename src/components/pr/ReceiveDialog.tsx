import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ModalBase from '@/components/ui/ModalBase'
import IconBase from '@/components/ui/IconBase'
import { itemById, orderProgress } from '@/data/query'
import { formatDate, formatNumber } from '@/lib/format'
import type { Item, Order } from '@/data/types'

interface Props {
  open: boolean
  onClose: () => void
  order: Order | null
  items: Item[]
  onConfirm: (entries: { itemId: number; qty: number }[]) => void
}

/**
 * Recebimento parcial: cada linha só aceita até o saldo em aberto, e o pedido
 * só vira `recebido` quando todas as linhas fecham a quantidade.
 */
export default function ReceiveDialog({ open, onClose, order, items, onConfirm }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [entries, setEntries] = useState<Record<number, number>>({})

  const progress = useMemo(() => (order ? orderProgress(order) : null), [order])

  useEffect(() => {
    if (open && progress) {
      // Sugere o saldo em aberto: o caso comum é receber o que falta.
      const seedEntries: Record<number, number> = {}
      progress.rows.forEach((r) => {
        seedEntries[r.itemId] = r.pending
      })
      setEntries(seedEntries)
    }
  }, [open, order?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!order || !progress) return null

  const total = Object.values(entries).reduce((s, v) => s + (v || 0), 0)

  function submit() {
    onConfirm(
      progress!.rows
        .map((r) => ({ itemId: r.itemId, qty: Math.min(entries[r.itemId] || 0, r.pending) }))
        .filter((e) => e.qty > 0)
    )
  }

  return (
    <ModalBase
      open={open}
      onClose={onClose}
      title={t('receive.title')}
      subtitle={t('receive.subtitle', { code: order.code, date: formatDate(order.dueAt, lang) })}
      size="lg"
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
            onClick={submit}
            disabled={total <= 0}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IconBase name="inbox" size={16} />
            {t('receive.confirm')}
          </button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
                <th className="px-2 py-2 text-left">{t('receive.item')}</th>
                <th className="px-2 py-2 text-right">{t('receive.ordered')}</th>
                <th className="px-2 py-2 text-right">{t('receive.already')}</th>
                <th className="px-2 py-2 text-right">{t('receive.pending')}</th>
                <th className="px-2 py-2 text-right">{t('receive.now')}</th>
              </tr>
            </thead>
            <tbody>
              {progress.rows.map((row) => {
                const item = itemById(items, row.itemId)
                return (
                  <tr key={row.itemId} className="border-b border-themed last:border-0">
                    <td className="px-2 py-2.5">
                      <span className="block font-medium text-heading">{item?.name ?? '—'}</span>
                      <span className="block text-xs text-muted">{item?.sku}</span>
                    </td>
                    <td className="px-2 py-2.5 text-right text-body">{formatNumber(row.ordered, lang)}</td>
                    <td className="px-2 py-2.5 text-right text-body">{formatNumber(row.received, lang)}</td>
                    <td
                      className={`px-2 py-2.5 text-right font-medium ${
                        row.pending > 0 ? 'text-warning-600 dark:text-warning-500' : 'text-success-600'
                      }`}
                    >
                      {formatNumber(row.pending, lang)}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        max={row.pending}
                        disabled={row.pending === 0}
                        value={entries[row.itemId] ?? 0}
                        onChange={(e) =>
                          setEntries((prev) => ({
                            ...prev,
                            [row.itemId]: Math.max(0, Math.min(row.pending, Number(e.target.value) || 0)),
                          }))
                        }
                        className="focus-ring w-24 rounded-lg border border-themed bg-transparent px-2 py-1.5 text-right text-sm text-body disabled:opacity-40"
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <p className="flex items-start gap-2 rounded-lg bg-brand-50 px-4 py-3 text-xs text-brand-700 dark:bg-brand-500/10 dark:text-brand-400">
          <IconBase name="info" size={14} className="mt-0.5" />
          {t('receive.hint')}
        </p>
      </div>
    </ModalBase>
  )
}
