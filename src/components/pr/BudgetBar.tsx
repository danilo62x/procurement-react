import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatCurrency } from '@/lib/format'
import type { BudgetState, CostCenter } from '@/data/types'

interface Props {
  costCenter: CostCenter
  state: BudgetState
  compact?: boolean
}

/**
 * Orçamento do centro de custo contra o comprometido — requisições aprovadas
 * ou em cotação mais os pedidos emitidos. Passou do teto, a barra avisa.
 */
export default function BudgetBar({ costCenter, state, compact = false }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const pct = Math.min(100, Math.round(state.ratio * 100))
  const over = state.over

  const barColor = over ? 'bg-error-500' : state.ratio > 0.85 ? 'bg-warning-500' : 'bg-brand-500'

  return (
    <div className={compact ? '' : 'rounded-xl border border-themed p-4'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-medium text-heading">
          {costCenter.code} · {costCenter.name}
        </p>
        <p className={`text-sm font-semibold ${over ? 'text-error-600 dark:text-error-500' : 'text-heading'}`}>
          {formatCurrency(state.committed, lang)}
          <span className="text-xs font-normal text-muted"> / {formatCurrency(state.budget, lang)}</span>
        </p>
      </div>

      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted">
        <span>{t('budget.split', {
          requested: formatCurrency(state.requested, lang),
          ordered: formatCurrency(state.ordered, lang),
        })}</span>
        <span className={over ? 'font-semibold text-error-600 dark:text-error-500' : ''}>
          {over
            ? t('budget.overBy', { value: formatCurrency(state.committed - state.budget, lang) })
            : t('budget.available', { value: formatCurrency(state.available, lang) })}
        </span>
      </div>

      {over && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-error-50 px-3 py-2 text-xs font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500">
          <IconBase name="alert-triangle" size={14} className="mt-px" />
          {t('budget.alert', { code: costCenter.code })}
        </p>
      )}
    </div>
  )
}
