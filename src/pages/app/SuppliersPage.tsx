import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import Drawer from '@/components/ui/Drawer'
import SupplierCard from '@/components/pr/SupplierCard'
import RatingStars from '@/components/pr/RatingStars'
import { SupplierStatusPill, OrderStatusPill } from '@/components/pr/StatusPill'
import { useProcureStore } from '@/stores/procure'
import { useUiStore } from '@/stores/ui'
import {
  categoryById,
  daysUntil,
  effectiveOrderStatus,
  expiredDocs,
  orderTotal,
  supplierRatedCount,
  supplierRating,
  supplierVolume,
} from '@/data/query'
import { prImage } from '@/data/mock'
import { formatCurrency, formatDate } from '@/lib/format'
import type { SupplierStatus } from '@/data/types'

const STATUSES: SupplierStatus[] = ['homologado', 'pendente', 'suspenso']

export default function SuppliersPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('suppliers.title'))
  const lang = i18n.language

  const suppliers = useProcureStore((s) => s.suppliers)
  const orders = useProcureStore((s) => s.orders)
  const categories = useProcureStore((s) => s.categories)
  const setSupplierStatus = useProcureStore((s) => s.setSupplierStatus)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [categoryId, setCategoryId] = useState('all')
  const [openId, setOpenId] = useState<number | null>(null)

  const now = useMemo(() => new Date(), [orders])

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return suppliers
      .filter((s) => status === 'all' || s.status === status)
      .filter((s) => categoryId === 'all' || s.categories.includes(Number(categoryId)))
      .filter((s) => !term || s.name.toLowerCase().includes(term) || s.cnpj.includes(term))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [suppliers, status, categoryId, search])

  const filtered = search !== '' || status !== 'all' || categoryId !== 'all'
  const detail = openId !== null ? suppliers.find((s) => s.id === openId) : undefined
  const detailOrders = detail ? orders.filter((o) => o.supplierId === detail.id) : []

  return (
    <>
      <PageHeader title={t('suppliers.title')} subtitle={t('suppliers.subtitle')} />

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('suppliers.searchPlaceholder')}
        action={<span className="text-sm text-muted">{t('suppliers.showing', { count: rows.length })}</span>}
      >
        <FilterSelect value={status} onChange={setStatus} label={t('common.status')}>
          <option value="all">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`supplierStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={categoryId} onChange={setCategoryId} label={t('common.category')}>
          <option value="all">{t('common.all')}</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState
          icon="handshake"
          title={t('suppliers.emptyTitle')}
          description={filtered ? t('suppliers.emptyFiltered') : t('suppliers.emptyDesc')}
          action={
            filtered && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                  setCategoryId('all')
                }}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((s) => (
            <SupplierCard
              key={s.id}
              supplier={s}
              categories={categories}
              rating={supplierRating(s.id, orders, now)}
              ratedCount={supplierRatedCount(s.id, orders, now)}
              volume={supplierVolume(s.id, orders)}
              now={now}
              onOpen={() => setOpenId(s.id)}
            />
          ))}
        </div>
      )}

      <Drawer
        open={detail !== undefined}
        onClose={() => setOpenId(null)}
        title={detail?.name}
        subtitle={detail ? `CNPJ ${detail.cnpj}` : undefined}
        width="max-w-lg"
        footer={
          detail && (
            <div className="flex flex-wrap gap-2">
              {detail.status !== 'homologado' && (
                <button
                  type="button"
                  onClick={() => {
                    setSupplierStatus(detail.id, 'homologado')
                    notifySuccess(t('suppliers.approved', { name: detail.name }))
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-success-500 text-sm font-medium text-white transition hover:bg-success-600"
                >
                  <IconBase name="shield-check" size={16} />
                  {t('suppliers.approve')}
                </button>
              )}
              {detail.status !== 'suspenso' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSupplierStatus(detail.id, 'suspenso')
                    notifyWarning(t('suppliers.suspended', { name: detail.name }))
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
                >
                  <IconBase name="alert-triangle" size={16} />
                  {t('suppliers.suspend')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSupplierStatus(detail.id, 'pendente')
                    notifySuccess(t('suppliers.reinstated', { name: detail.name }))
                  }}
                  className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <IconBase name="refresh-cw" size={16} />
                  {t('suppliers.reinstate')}
                </button>
              )}
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-2">
              {detail.seeds.map((seed) => (
                <img
                  key={seed}
                  src={prImage(seed, 320, 220)}
                  alt=""
                  loading="lazy"
                  className="h-20 w-full rounded-lg object-cover"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SupplierStatusPill status={detail.status} />
              <RatingStars
                value={supplierRating(detail.id, orders, now)}
                count={supplierRatedCount(detail.id, orders, now)}
              />
            </div>

            {detail.status === 'suspenso' && (
              <p className="flex items-start gap-2 rounded-lg bg-error-50 px-4 py-3 text-xs font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500">
                <IconBase name="alert-triangle" size={14} className="mt-px" />
                {t('suppliers.suspendedNote')}
              </p>
            )}

            <div>
              <p className="text-sm font-semibold text-heading">{t('suppliers.contact')}</p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <IconBase name="user" size={15} className="text-muted" />
                  <dd className="text-body">{detail.contact.name}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <IconBase name="mail" size={15} className="text-muted" />
                  <dd className="break-all text-body">{detail.contact.email}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <IconBase name="phone" size={15} className="text-muted" />
                  <dd className="text-body">{detail.contact.phone}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <IconBase name="map-pin" size={15} className="text-muted" />
                  <dd className="text-body">
                    {detail.contact.city}/{detail.contact.state}
                  </dd>
                </div>
              </dl>
            </div>

            <div>
              <p className="text-sm font-semibold text-heading">{t('suppliers.categoriesTitle')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {detail.categories.map((cid) => {
                  const cat = categoryById(categories, cid)
                  if (!cat) return null
                  return (
                    <span
                      key={cid}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      <IconBase name={cat.icon} size={12} />
                      {cat.name}
                    </span>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-heading">{t('suppliers.docsTitle')}</p>
              {detail.docs.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-themed px-4 py-4 text-center text-xs text-muted">
                  {t('suppliers.noDocs')}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {detail.docs.map((d) => {
                    const left = daysUntil(d.until, now)
                    const expired = left < 0
                    return (
                      <li
                        key={d.key}
                        className="flex items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2.5"
                      >
                        <span className="flex items-center gap-2 text-sm text-body">
                          <IconBase
                            name={expired ? 'alert-triangle' : 'file-check'}
                            size={16}
                            className={expired ? 'text-error-500' : 'text-success-500'}
                          />
                          {t(`docs.${d.key}`)}
                        </span>
                        <span
                          className={`text-xs ${expired ? 'font-semibold text-error-600 dark:text-error-500' : 'text-muted'}`}
                        >
                          {expired
                            ? t('suppliers.docExpired', { count: Math.abs(left) })
                            : t('suppliers.docValid', { date: formatDate(d.until, lang) })}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
              {expiredDocs(detail, now).length > 0 && (
                <p className="mt-3 text-xs text-error-600 dark:text-error-500">{t('suppliers.docsWarning')}</p>
              )}
            </div>

            <div>
              <p className="text-sm font-semibold text-heading">
                {t('suppliers.ordersTitle', { count: detailOrders.length })}
              </p>
              <p className="mt-1 text-xs text-muted">
                {t('suppliers.volumeLine', { value: formatCurrency(supplierVolume(detail.id, orders), lang) })}
              </p>
              {detailOrders.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-themed px-4 py-4 text-center text-xs text-muted">
                  {t('suppliers.noOrders')}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {detailOrders.map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2.5"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-heading">{o.code}</span>
                        <span className="block text-xs text-muted">
                          {formatDate(o.issuedAt, lang)} · {formatCurrency(orderTotal(o), lang)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <OrderStatusPill status={effectiveOrderStatus(o, now)} />
                        {o.rating !== null && (
                          <span className="mt-1 block">
                            <RatingStars value={o.rating} size={11} />
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-xs text-muted">{t('suppliers.ratingExplain')}</p>
            </div>
          </div>
        )}
      </Drawer>
    </>
  )
}
