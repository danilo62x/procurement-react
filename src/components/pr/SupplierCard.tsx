import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { SupplierStatusPill } from './StatusPill'
import RatingStars from './RatingStars'
import { categoryById, expiredDocs } from '@/data/query'
import { prImage } from '@/data/mock'
import { formatCurrency, formatDate } from '@/lib/format'
import type { Category, Supplier } from '@/data/types'

interface Props {
  supplier: Supplier
  categories: Category[]
  rating: number | null
  ratedCount: number
  volume: number
  now: Date
  onOpen?: () => void
}

export default function SupplierCard({
  supplier,
  categories,
  rating,
  ratedCount,
  volume,
  now,
  onOpen,
}: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const expired = expiredDocs(supplier, now)

  return (
    <article className="surface-card flex flex-col overflow-hidden rounded-2xl border transition hover:shadow-theme-md">
      <div className="relative h-28 w-full">
        <img
          src={prImage(supplier.seeds[0], 640, 240)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <span className="absolute top-3 right-3">
          <SupplierStatusPill status={supplier.status} />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-semibold text-heading">{supplier.name}</h3>
        <p className="mt-0.5 text-xs text-muted">
          CNPJ {supplier.cnpj} · {supplier.contact.city}/{supplier.contact.state}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {supplier.categories.map((id) => {
            const cat = categoryById(categories, id)
            if (!cat) return null
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
              >
                <IconBase name={cat.icon} size={11} />
                {cat.name}
              </span>
            )
          })}
        </div>

        <div className="mt-4 space-y-2 text-xs text-muted">
          <p className="flex items-center justify-between gap-2">
            <span>{t('suppliers.rating')}</span>
            <RatingStars value={rating} count={ratedCount} size={14} />
          </p>
          <p className="flex items-center justify-between gap-2">
            <span>{t('suppliers.volume')}</span>
            <span className="font-semibold text-heading">{formatCurrency(volume, lang)}</span>
          </p>
          <p className="flex items-center justify-between gap-2">
            <span>{t('suppliers.since')}</span>
            <span className="text-body">{formatDate(supplier.since, lang)}</span>
          </p>
        </div>

        {expired.length > 0 && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-error-50 px-3 py-2 text-[11px] font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500">
            <IconBase name="alert-triangle" size={13} className="mt-px" />
            {t('suppliers.expiredDocs', {
              count: expired.length,
              list: expired.map((k) => t(`docs.${k}`)).join(', '),
            })}
          </p>
        )}

        {onOpen && (
          <button
            type="button"
            onClick={onOpen}
            className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <IconBase name="eye" size={16} />
            {t('suppliers.open')}
          </button>
        )}
      </div>
    </article>
  )
}
