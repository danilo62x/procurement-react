import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/format'
import type { OrderProgress } from '@/data/types'

interface Props {
  progress: OrderProgress
  showNumbers?: boolean
}

/** Quanto do pedido já entrou — a soma dos recebimentos, item por item. */
export default function OrderProgressBar({ progress, showNumbers = true }: Props) {
  const { t, i18n } = useTranslation()
  const pct = Math.round(progress.ratio * 100)
  const color = progress.complete ? 'bg-success-500' : progress.late ? 'bg-error-500' : 'bg-warning-500'

  return (
    <div className="min-w-[120px]">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      {showNumbers && (
        <p className="mt-1 text-xs text-muted">
          {t('orders.receivedOf', {
            received: formatNumber(progress.received, i18n.language),
            ordered: formatNumber(progress.ordered, i18n.language),
          })}
        </p>
      )}
    </div>
  )
}
