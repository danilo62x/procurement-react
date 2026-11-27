import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import { SupplierStatusPill } from './StatusPill'
import RatingStars from './RatingStars'
import { inviteBlock, supplierRatedCount, supplierRating } from '@/data/query'
import type { Order, Quote, Supplier } from '@/data/types'

interface Props {
  quote: Quote
  suppliers: Supplier[]
  orders: Order[]
  onInvite: (supplierId: number) => void
  onRemove: (supplierId: number) => void
  disabled?: boolean
}

/**
 * Convite de fornecedores para a rodada. Fornecedor suspenso aparece na lista
 * com o botão travado e o motivo escrito — em vez de sumir sem explicação.
 */
export default function InvitePanel({ quote, suppliers, orders, onInvite, onRemove, disabled }: Props) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')

  const now = useMemo(() => new Date(), [])

  const invited = quote.supplierIds
    .map((id) => suppliers.find((s) => s.id === id))
    .filter((s): s is Supplier => Boolean(s))

  const candidates = useMemo(() => {
    const term = search.trim().toLowerCase()
    return suppliers
      .filter((s) => !quote.supplierIds.includes(s.id))
      .filter((s) => s.categories.includes(quote.categoryId) || s.status === 'suspenso')
      .filter((s) => !term || s.name.toLowerCase().includes(term) || s.cnpj.includes(term))
      .sort((a, b) => {
        if (a.status === 'suspenso' && b.status !== 'suspenso') return 1
        if (b.status === 'suspenso' && a.status !== 'suspenso') return -1
        return a.name.localeCompare(b.name)
      })
  }, [suppliers, quote.supplierIds, quote.categoryId, search])

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-3 text-sm font-semibold text-heading">
          {t('invite.invitedTitle', { count: invited.length })}
        </p>
        {invited.length === 0 ? (
          <p className="rounded-lg border border-dashed border-themed px-4 py-5 text-center text-xs text-muted">
            {t('invite.invitedEmpty')}
          </p>
        ) : (
          <ul className="space-y-2">
            {invited.map((s) => {
              const responded = quote.bids.some((b) => b.supplierId === s.id)
              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-heading">{s.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <SupplierStatusPill status={s.status} />
                      <span
                        className={
                          responded ? 'text-success-600 dark:text-success-500' : 'text-warning-600 dark:text-warning-500'
                        }
                      >
                        {responded ? t('invite.responded') : t('invite.waiting')}
                      </span>
                    </p>
                  </div>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => onRemove(s.id)}
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
                    >
                      <IconBase name="x" size={13} />
                      {t('invite.remove')}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {!disabled && (
        <div>
          <p className="mb-3 text-sm font-semibold text-heading">{t('invite.addTitle')}</p>
          <div className="relative mb-3">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
              <IconBase name="search" size={16} />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('invite.searchPlaceholder')}
              className="focus-ring w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"
            />
          </div>

          {candidates.length === 0 ? (
            <EmptyState icon="handshake" title={t('invite.emptyTitle')} description={t('invite.emptyDesc')} />
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {candidates.map((s) => {
                const block = inviteBlock(s, quote)
                return (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-heading">{s.name}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-2">
                        <SupplierStatusPill status={s.status} />
                        <RatingStars
                          value={supplierRating(s.id, orders, now)}
                          count={supplierRatedCount(s.id, orders, now)}
                          size={13}
                        />
                      </p>
                      {block && (
                        <p className="mt-1 text-xs font-medium text-error-600 dark:text-error-500">
                          {t(`invite.block.${block}`, { name: s.name })}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(block)}
                      onClick={() => onInvite(s.id)}
                      className="flex h-8 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <IconBase name="plus" size={13} />
                      {t('invite.add')}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
