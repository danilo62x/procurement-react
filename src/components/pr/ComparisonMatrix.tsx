import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { SupplierStatusPill } from './StatusPill'
import { comparisonMap, itemById, supplierById } from '@/data/query'
import { formatCurrency, formatNumber } from '@/lib/format'
import type { Item, Quote, Supplier } from '@/data/types'

interface Props {
  quote: Quote
  suppliers: Supplier[]
  items: Item[]
  /** Sem callback a matriz fica só de leitura (cotação encerrada/cancelada). */
  onChoose?: (supplierId: number) => void
}

/**
 * O mapa comparativo: uma linha por item da cotação, uma coluna por
 * fornecedor. O menor preço de cada linha fica marcado, o total de cada coluna
 * é somado aqui e a economia sai de `comparisonMap()` — nada disso é guardado.
 */
export default function ComparisonMatrix({ quote, suppliers, items, onChoose }: Props) {
  const { t, i18n } = useTranslation()
  const map = useMemo(() => comparisonMap(quote), [quote])
  const lang = i18n.language

  if (!map.columns.length) {
    return (
      <div className="surface-card rounded-xl border p-8 text-center">
        <IconBase name="table" size={28} className="mx-auto text-gray-400" />
        <p className="mt-3 text-sm text-muted">{t('map.noSuppliers')}</p>
      </div>
    )
  }

  const colCount = map.columns.length

  return (
    <div className="surface-card overflow-hidden rounded-xl border">
      <div className="flex flex-col gap-2 border-b border-themed px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-heading">{t('map.title')}</h3>
          <p className="text-xs text-muted">{t('map.subtitle', { count: colCount })}</p>
        </div>
        <p className="text-xs text-muted">
          <IconBase name="chevron-right" size={12} className="mr-1 inline" />
          {t('map.scrollHint')}
        </p>
      </div>

      {/* O mapa é largo de propósito: ele rola dentro deste contêiner e nunca
          empurra a página no celular. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="border-b border-themed">
              <th className="sticky left-0 z-10 min-w-[220px] px-4 py-3 text-left align-bottom text-xs font-semibold tracking-wide text-muted uppercase surface-card">
                {t('map.item')}
              </th>
              {map.columns.map((col) => {
                const supplier = supplierById(suppliers, col.supplierId)
                return (
                  <th
                    key={col.supplierId}
                    className={`min-w-[190px] border-l border-themed px-4 py-3 text-left align-bottom ${
                      col.supplierId === quote.winnerId ? 'bg-brand-50 dark:bg-brand-500/10' : ''
                    }`}
                  >
                    <span className="block text-sm font-semibold text-heading">{supplier?.name ?? '—'}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {supplier && <SupplierStatusPill status={supplier.status} />}
                      {col.supplierId === quote.winnerId && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2 py-1 text-[11px] font-semibold text-white">
                          <IconBase name="trophy" size={11} strokeWidth={2.4} />
                          {t('map.winner')}
                        </span>
                      )}
                    </span>
                    <span className="mt-2 block text-xs font-normal text-muted">
                      {t('map.lead', { count: col.leadDays })} ·{' '}
                      {col.terms ? t(`terms.${col.terms}`) : t('map.noTerms')}
                    </span>
                    <span
                      className={`mt-1 block text-xs font-normal ${
                        col.complete ? 'text-muted' : 'text-warning-600 dark:text-warning-500'
                      }`}
                    >
                      {col.complete
                        ? t('map.coverageFull')
                        : t('map.coveragePartial', { covered: col.covered, total: quote.lines.length })}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>

          <tbody>
            {map.rows.map((row) => {
              const item = itemById(items, row.itemId)
              return (
                <tr key={row.itemId} className="border-b border-themed last:border-0">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 min-w-[220px] px-4 py-3 text-left align-top font-normal surface-card"
                  >
                    <span className="block text-sm font-medium text-heading">{item?.name ?? '—'}</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      {item?.sku} · {formatNumber(row.qty, lang)}{' '}
                      {item ? t(`units.${item.unit}`, { count: row.qty }) : ''}
                    </span>
                  </th>

                  {map.columns.map((col) => {
                    const bid = row.cells[col.supplierId]
                    const best = bid && row.bestSupplierId === col.supplierId
                    return (
                      <td
                        key={col.supplierId}
                        className={`border-l border-themed px-4 py-3 align-top ${
                          best ? 'bg-success-50 dark:bg-success-500/10' : ''
                        }`}
                      >
                        {bid ? (
                          <>
                            <span
                              className={`flex items-center gap-1.5 text-sm font-semibold ${
                                best ? 'text-success-700 dark:text-success-500' : 'text-heading'
                              }`}
                            >
                              {best && <IconBase name="award" size={14} strokeWidth={2.4} />}
                              {formatCurrency(bid.unitPrice, lang)}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {t('map.lineTotal', { value: formatCurrency(bid.unitPrice * row.qty, lang) })}
                            </span>
                            {best && (
                              <span className="mt-1 inline-block text-[11px] font-medium text-success-700 dark:text-success-500">
                                {t('map.bestPrice')}
                              </span>
                            )}
                            {!best && row.bestUnitPrice !== null && row.bestUnitPrice > 0 && (
                              <span className="mt-1 inline-block text-[11px] text-muted">
                                {t('map.overBest', {
                                  pct: Math.round(((bid.unitPrice - row.bestUnitPrice) / row.bestUnitPrice) * 1000) / 10,
                                })}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-sm text-gray-400">{t('map.noBid')}</span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>

          <tfoot>
            <tr className="border-t-2 border-themed bg-gray-50 dark:bg-gray-900/40">
              <th
                scope="row"
                className="sticky left-0 z-10 px-4 py-4 text-left text-sm font-semibold text-heading bg-gray-50 dark:bg-gray-900/40"
              >
                {t('map.total')}
              </th>
              {map.columns.map((col) => (
                <td key={col.supplierId} className="border-l border-themed px-4 py-4 align-top">
                  {col.complete ? (
                    <>
                      <span
                        className={`block text-base font-bold ${
                          col.cheapest ? 'text-success-700 dark:text-success-500' : 'text-heading'
                        }`}
                      >
                        {formatCurrency(col.total, lang)}
                      </span>
                      {col.cheapest && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[11px] font-semibold text-success-700 dark:bg-success-500/15 dark:text-success-500">
                          <IconBase name="trending-down" size={11} strokeWidth={2.4} />
                          {t('map.cheapest')}
                        </span>
                      )}
                      {!col.cheapest && map.cheapestTotal !== null && (
                        <span className="mt-1 block text-[11px] text-muted">
                          {t('map.diffToCheapest', {
                            value: formatCurrency(col.total - map.cheapestTotal, lang),
                          })}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="block text-xs text-warning-600 dark:text-warning-500">
                      {t('map.incompleteTotal')}
                    </span>
                  )}

                  {onChoose && (
                    <button
                      type="button"
                      onClick={() => onChoose(col.supplierId)}
                      disabled={col.covered === 0}
                      className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <IconBase name="trophy" size={14} />
                      {t('map.choose')}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-themed px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-success-100 dark:bg-success-500/25" />
            {t('map.legendBest')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-brand-100 dark:bg-brand-500/25" />
            {t('map.legendWinner')}
          </span>
        </div>
        <div className="rounded-xl bg-success-50 px-4 py-3 dark:bg-success-500/10">
          <p className="text-xs font-medium text-success-700 dark:text-success-500">
            {quote.winnerId !== null ? t('map.savingsFinal') : t('map.savingsPreview')}
          </p>
          <p className="text-lg font-bold text-success-700 dark:text-success-500">
            {formatCurrency(map.savings, lang)}
          </p>
          {map.highestTotal !== null && (
            <p className="mt-0.5 text-[11px] text-muted">
              {t('map.savingsFormula', {
                high: formatCurrency(map.highestTotal, lang),
                chosen: formatCurrency(map.chosenTotal ?? map.cheapestTotal ?? 0, lang),
              })}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
