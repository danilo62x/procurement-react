import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { itemById } from '@/data/query'
import { TERMS } from '@/data/mock'
import { formatCurrency, formatNumber } from '@/lib/format'
import type { Item, Quote, Supplier } from '@/data/types'

interface Props {
  quote: Quote
  items: Item[]
  /** Fornecedores que podem enviar proposta — suspensos não entram. */
  suppliers: Supplier[]
  onSubmit: (data: {
    supplierId: number
    leadDays: number
    terms: string
    prices: { itemId: number; unitPrice: number }[]
  }) => void
}

/**
 * O formulário do portal do fornecedor. A proposta enviada aqui entra na
 * cotação e aparece no mapa comparativo da área de compras.
 */
export default function BidForm({ quote, items, suppliers, onSubmit }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const eligible = useMemo(() => suppliers.filter((s) => s.status !== 'suspenso'), [suppliers])

  const [supplierId, setSupplierId] = useState(() => eligible[0]?.id ?? 0)
  const [leadDays, setLeadDays] = useState(15)
  const [terms, setTerms] = useState<string>('d28')
  const [prices, setPrices] = useState<Record<number, string>>({})
  const [touched, setTouched] = useState(false)

  const parsed = quote.lines
    .map((l) => ({ itemId: l.itemId, unitPrice: Number(String(prices[l.itemId] ?? '').replace(',', '.')) || 0 }))
    .filter((p) => p.unitPrice > 0)

  const total = parsed.reduce((s, p) => {
    const line = quote.lines.find((l) => l.itemId === p.itemId)
    return s + p.unitPrice * (line?.qty ?? 0)
  }, 0)

  const invalid = parsed.length === 0 || supplierId === 0

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (invalid) return
    onSubmit({ supplierId, leadDays, terms, prices: parsed })
    setPrices({})
    setTouched(false)
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="bid-supplier" className="block text-sm font-medium text-heading">
            {t('bid.supplier')}
          </label>
          <select
            id="bid-supplier"
            value={supplierId}
            onChange={(e) => setSupplierId(Number(e.target.value))}
            className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body"
          >
            {eligible.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted">{t('bid.supplierHint')}</p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="bid-lead" className="block text-sm font-medium text-heading">
            {t('bid.leadDays')}
          </label>
          <input
            id="bid-lead"
            type="number"
            min={1}
            max={180}
            value={leadDays}
            onChange={(e) => setLeadDays(Math.max(1, Number(e.target.value) || 1))}
            className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="bid-terms" className="block text-sm font-medium text-heading">
            {t('bid.terms')}
          </label>
          <select
            id="bid-terms"
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body"
          >
            {TERMS.map((term) => (
              <option key={term} value={term}>
                {t(`terms.${term}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-themed">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
              <th className="px-4 py-2.5 text-left">{t('bid.item')}</th>
              <th className="px-4 py-2.5 text-right">{t('bid.qty')}</th>
              <th className="px-4 py-2.5 text-right">{t('bid.unitPrice')}</th>
              <th className="px-4 py-2.5 text-right">{t('bid.lineTotal')}</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line) => {
              const item = itemById(items, line.itemId)
              const raw = Number(String(prices[line.itemId] ?? '').replace(',', '.')) || 0
              return (
                <tr key={line.itemId} className="border-b border-themed last:border-0">
                  <td className="px-4 py-3">
                    <span className="block font-medium text-heading">{item?.name ?? '—'}</span>
                    <span className="block text-xs text-muted">{item?.sku}</span>
                  </td>
                  <td className="px-4 py-3 text-right text-body">
                    {formatNumber(line.qty, lang)}{' '}
                    <span className="text-xs text-muted">
                      {item ? t(`units.${item.unit}`, { count: line.qty }) : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={prices[line.itemId] ?? ''}
                      onChange={(e) => setPrices((prev) => ({ ...prev, [line.itemId]: e.target.value }))}
                      placeholder="0,00"
                      className="focus-ring w-28 rounded-lg border border-themed bg-transparent px-2 py-1.5 text-right text-sm text-body placeholder:text-muted"
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-heading">
                    {raw > 0 ? formatCurrency(raw * line.qty, lang) : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-themed bg-gray-50 dark:bg-gray-900/40">
              <td colSpan={3} className="px-4 py-3 text-right text-sm font-semibold text-heading">
                {t('bid.total')}
              </td>
              <td className="px-4 py-3 text-right text-base font-bold text-heading">
                {formatCurrency(total, lang)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {touched && invalid && (
        <p className="rounded-lg bg-error-50 px-4 py-2.5 text-sm text-error-600 dark:bg-error-500/15 dark:text-error-500">
          {t('bid.error')}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          {t('bid.partialHint', { covered: parsed.length, total: quote.lines.length })}
        </p>
        <button
          type="submit"
          className="flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          <IconBase name="send" size={16} />
          {t('bid.submit')}
        </button>
      </div>
    </form>
  )
}
