import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'

interface Props {
  /** Média já calculada; `null` quando o fornecedor ainda não tem pedido avaliado. */
  value: number | null
  /** Quantos pedidos entraram na média. */
  count?: number
  size?: number
  /** Deixa as estrelas clicáveis (avaliação de um pedido recebido). */
  onPick?: (value: number) => void
}

/**
 * A nota do fornecedor nunca é digitada: chega aqui já como média das
 * avaliações dos pedidos recebidos. O modo clicável só aparece na avaliação
 * de um pedido específico.
 */
export default function RatingStars({ value, count, size = 16, onPick }: Props) {
  const { t } = useTranslation()

  if (value === null && !onPick) {
    return <span className="text-xs text-muted">{t('rating.none')}</span>
  }

  const rounded = Math.round(value ?? 0)

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) =>
          onPick ? (
            <button
              key={n}
              type="button"
              onClick={() => onPick(n)}
              aria-label={String(n)}
              className={n <= rounded ? 'text-warning-500' : 'text-gray-300 dark:text-gray-600'}
            >
              <IconBase name="star" size={size} strokeWidth={n <= rounded ? 2.4 : 1.8} />
            </button>
          ) : (
            <IconBase
              key={n}
              name="star"
              size={size}
              strokeWidth={n <= rounded ? 2.4 : 1.8}
              className={n <= rounded ? 'text-warning-500' : 'text-gray-300 dark:text-gray-600'}
            />
          )
        )}
      </span>
      {value !== null && <span className="text-xs font-semibold text-heading">{value.toFixed(1)}</span>}
      {count !== undefined && count > 0 && (
        <span className="text-xs text-muted">{t('rating.from', { count })}</span>
      )}
    </span>
  )
}
