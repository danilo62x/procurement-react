import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ModalBase from '@/components/ui/ModalBase'
import IconBase from '@/components/ui/IconBase'
import { comparisonMap, supplierById } from '@/data/query'
import { formatCurrency } from '@/lib/format'
import type { Quote, Supplier } from '@/data/types'

interface Props {
  open: boolean
  onClose: () => void
  quote: Quote
  suppliers: Supplier[]
  supplierId: number | null
  onConfirm: (supplierId: number, note: string) => void
}

/**
 * Escolha do vencedor. A justificativa só é obrigatória quando o escolhido
 * não é o de menor total — a validação segue a mesma regra da store.
 */
export default function WinnerDialog({ open, onClose, quote, suppliers, supplierId, onConfirm }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [note, setNote] = useState('')
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (open) {
      setNote('')
      setTouched(false)
    }
  }, [open, supplierId])

  const map = useMemo(() => comparisonMap(quote), [quote])
  const column = map.columns.find((c) => c.supplierId === supplierId)
  const supplier = supplierById(suppliers, supplierId)
  const cheapest = supplierById(suppliers, map.cheapestSupplierId)

  const isCheapest = map.cheapestSupplierId !== null && map.cheapestSupplierId === supplierId
  const needsNote = !isCheapest
  const missing = needsNote && !note.trim()
  const extra =
    column && map.cheapestTotal !== null && column.complete ? column.total - map.cheapestTotal : null

  function submit() {
    setTouched(true)
    if (missing || supplierId === null) return
    onConfirm(supplierId, note)
  }

  return (
    <ModalBase
      open={open}
      onClose={onClose}
      title={t('winner.title')}
      subtitle={supplier?.name}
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
            className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="trophy" size={16} />
            {t('winner.confirm')}
          </button>
        </>
      )}
    >
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-themed p-3">
            <p className="text-xs text-muted">{t('winner.chosenTotal')}</p>
            <p className="mt-1 text-lg font-bold text-heading">
              {column?.complete ? formatCurrency(column.total, lang) : t('map.incompleteTotal')}
            </p>
          </div>
          <div className="rounded-xl border border-themed p-3">
            <p className="text-xs text-muted">{t('winner.cheapestTotal')}</p>
            <p className="mt-1 text-lg font-bold text-heading">
              {map.cheapestTotal !== null ? formatCurrency(map.cheapestTotal, lang) : '—'}
            </p>
            <p className="mt-0.5 text-xs text-muted">{cheapest?.name ?? '—'}</p>
          </div>
          <div className="rounded-xl border border-themed p-3">
            <p className="text-xs text-muted">{t('winner.leadTerms')}</p>
            <p className="mt-1 text-sm font-semibold text-heading">
              {t('map.lead', { count: column?.leadDays ?? 0 })}
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {column?.terms ? t(`terms.${column.terms}`) : t('map.noTerms')}
            </p>
          </div>
        </div>

        {isCheapest ? (
          <p className="flex items-start gap-2 rounded-lg bg-success-50 px-4 py-3 text-sm text-success-700 dark:bg-success-500/15 dark:text-success-500">
            <IconBase name="check-circle" size={16} className="mt-0.5" />
            {t('winner.cheapestHint')}
          </p>
        ) : (
          <p className="flex items-start gap-2 rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-700 dark:bg-warning-500/15 dark:text-warning-500">
            <IconBase name="alert-triangle" size={16} className="mt-0.5" />
            {extra !== null
              ? t('winner.notCheapestHint', { value: formatCurrency(extra, lang) })
              : t('winner.notCheapestHintPlain')}
          </p>
        )}

        <div className="space-y-1.5">
          <label htmlFor="winner-note" className="block text-sm font-medium text-heading">
            {needsNote ? t('winner.noteRequired') : t('winner.noteOptional')}
          </label>
          <textarea
            id="winner-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={t('winner.notePlaceholder')}
            className={`focus-ring w-full rounded-lg border bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted ${
              touched && missing ? 'border-error-500' : 'border-themed'
            }`}
          />
          {touched && missing && <p className="text-xs text-error-500">{t('winner.noteError')}</p>}
        </div>
      </div>
    </ModalBase>
  )
}
