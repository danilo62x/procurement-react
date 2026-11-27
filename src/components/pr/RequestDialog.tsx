import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ModalBase from '@/components/ui/ModalBase'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import { useCartStore } from '@/stores/cart'
import { useProcureStore } from '@/stores/procure'
import { budgetState, categoryById, itemById, requiredRoles } from '@/data/query'
import { formatCurrency } from '@/lib/format'

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (submitForApproval: boolean) => void
}

/**
 * A requisição em digitação. Fica no store `pr-cart` — dá para fechar o modal,
 * navegar e voltar sem perder a lista. O valor estimado usa o preço de
 * referência do item, que é o mesmo número que decide a alçada.
 */
export default function RequestDialog({ open, onClose, onSubmit }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState(0)

  const items = useProcureStore((s) => s.items)
  const categories = useProcureStore((s) => s.categories)
  const costCenters = useProcureStore((s) => s.costCenters)
  const members = useProcureStore((s) => s.members)
  const requests = useProcureStore((s) => s.requests)
  const orders = useProcureStore((s) => s.orders)
  const quotes = useProcureStore((s) => s.quotes)

  const lines = useCartStore((s) => s.lines)
  const costCenterId = useCartStore((s) => s.costCenterId)
  const neededBy = useCartStore((s) => s.neededBy)
  const justification = useCartStore((s) => s.justification)
  const add = useCartStore((s) => s.add)
  const setQty = useCartStore((s) => s.setQty)
  const remove = useCartStore((s) => s.remove)
  const setCostCenter = useCartStore((s) => s.setCostCenter)
  const setNeededBy = useCartStore((s) => s.setNeededBy)
  const setJustification = useCartStore((s) => s.setJustification)

  const catalog = useMemo(() => {
    const term = search.trim().toLowerCase()
    return items
      .filter((i) => categoryId === 0 || i.categoryId === categoryId)
      .filter((i) => !term || i.name.toLowerCase().includes(term) || i.sku.toLowerCase().includes(term))
      .slice(0, 40)
  }, [items, categoryId, search])

  const value = useMemo(
    () => lines.reduce((s, l) => s + (itemById(items, l.itemId)?.refPrice ?? 0) * l.qty, 0),
    [lines, items]
  )

  const chain = useMemo(() => requiredRoles(value, members), [value, members])

  const costCenter = costCenters.find((c) => c.id === costCenterId)
  const budget = useMemo(
    () => (costCenter ? budgetState(costCenter, requests, orders, quotes, items) : null),
    [costCenter, requests, orders, quotes, items]
  )
  const willExceed = budget ? budget.committed + value > budget.budget : false

  const invalid = lines.length === 0 || !justification.trim()

  return (
    <ModalBase
      open={open}
      onClose={onClose}
      title={t('requests.dialogTitle')}
      subtitle={t('requests.dialogSubtitle')}
      size="xl"
      footer={() => (
        <>
          <button
            type="button"
            onClick={() => onSubmit(false)}
            disabled={invalid}
            className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-gray-800"
          >
            {t('requests.saveDraft')}
          </button>
          <button
            type="button"
            onClick={() => onSubmit(true)}
            disabled={invalid}
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IconBase name="send" size={16} />
            {t('requests.sendForApproval')}
          </button>
        </>
      )}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Catálogo */}
        <div>
          <p className="mb-3 text-sm font-semibold text-heading">{t('requests.catalog')}</p>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
                <IconBase name="search" size={16} />
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('requests.searchItem')}
                className="focus-ring w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"
              />
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
            >
              <option value={0}>{t('common.all')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {catalog.length === 0 ? (
            <EmptyState icon="package" title={t('requests.noItems')} description={t('requests.noItemsDesc')} />
          ) : (
            <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {catalog.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-heading">{item.name}</p>
                    <p className="text-xs text-muted">
                      {item.sku} · {formatCurrency(item.refPrice, lang)} / {t(`units.${item.unit}`, { count: 1 })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => add(item.id, 1)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white transition hover:bg-brand-600"
                    aria-label={t('requests.addItem')}
                  >
                    <IconBase name="plus" size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Requisição */}
        <div className="space-y-4">
          <div>
            <p className="mb-3 text-sm font-semibold text-heading">
              {t('requests.linesTitle', { count: lines.length })}
            </p>
            {lines.length === 0 ? (
              <p className="rounded-lg border border-dashed border-themed px-4 py-6 text-center text-xs text-muted">
                {t('requests.linesEmpty')}
              </p>
            ) : (
              <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {lines.map((l) => {
                  const item = itemById(items, l.itemId)
                  return (
                    <li key={l.itemId} className="flex items-center gap-2 rounded-lg border border-themed px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-heading">{item?.name ?? '—'}</p>
                        <p className="text-xs text-muted">
                          {formatCurrency((item?.refPrice ?? 0) * l.qty, lang)}
                        </p>
                      </div>
                      <input
                        type="number"
                        min={1}
                        value={l.qty}
                        onChange={(e) => setQty(l.itemId, Math.max(1, Number(e.target.value) || 1))}
                        className="focus-ring w-20 rounded-lg border border-themed bg-transparent px-2 py-1.5 text-right text-sm text-body"
                      />
                      <button
                        type="button"
                        onClick={() => remove(l.itemId)}
                        className="text-gray-400 transition hover:text-error-500"
                        aria-label={t('common.delete')}
                      >
                        <IconBase name="trash" size={16} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="rq-cc" className="block text-sm font-medium text-heading">
                {t('requests.costCenter')}
              </label>
              <select
                id="rq-cc"
                value={costCenterId}
                onChange={(e) => setCostCenter(Number(e.target.value))}
                className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body"
              >
                {costCenters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rq-date" className="block text-sm font-medium text-heading">
                {t('requests.neededBy')}
              </label>
              <input
                id="rq-date"
                type="date"
                value={neededBy.slice(0, 10)}
                onChange={(e) => setNeededBy(e.target.value)}
                className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rq-just" className="block text-sm font-medium text-heading">
              {t('requests.justification')}
            </label>
            <textarea
              id="rq-just"
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder={t('requests.justificationPlaceholder')}
              className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted"
            />
          </div>

          <div className="rounded-xl border border-themed p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm text-muted">{t('requests.estimated')}</span>
              <span className="text-lg font-bold text-heading">{formatCurrency(value, lang)}</span>
            </div>
            <p className="mt-2 text-xs text-muted">
              {t('requests.chainPreview', {
                roles: chain.map((r) => t(`roles.${r}`)).join(' → '),
              })}
            </p>
            {willExceed && budget && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2 text-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500">
                <IconBase name="alert-triangle" size={14} className="mt-px" />
                {t('requests.budgetWarning', {
                  code: costCenter?.code ?? '',
                  value: formatCurrency(budget.committed + value - budget.budget, lang),
                })}
              </p>
            )}
          </div>
        </div>
      </div>
    </ModalBase>
  )
}
