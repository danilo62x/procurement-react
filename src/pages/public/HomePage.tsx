import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import IconBase from '@/components/ui/IconBase'
import { useProcureStore } from '@/stores/procure'
import { HOW_STEPS, INTEGRITY_TOPICS, prImage } from '@/data/mock'
import { avgPurchaseDays, daysUntil, publicOpportunities, savingsInWindow } from '@/data/query'
import { formatCurrency, formatNumber } from '@/lib/format'

const STEP_ICONS: Record<string, string> = {
  cadastro: 'file-text',
  homologacao: 'shield-check',
  convite: 'mail',
  proposta: 'send',
}

const TOPIC_ICONS: Record<string, string> = {
  isonomia: 'scale',
  sigilo: 'lock',
  conflito: 'users',
  canal: 'phone',
}

export default function HomePage() {
  const { t, i18n } = useTranslation()
  usePageTitle()
  const lang = i18n.language

  const categories = useProcureStore((s) => s.categories)
  const suppliers = useProcureStore((s) => s.suppliers)
  const quotes = useProcureStore((s) => s.quotes)
  const orders = useProcureStore((s) => s.orders)
  const requests = useProcureStore((s) => s.requests)
  const items = useProcureStore((s) => s.items)

  // Uma âncora de "agora" para toda a página.
  const stats = useMemo(() => {
    const now = new Date()
    return {
      open: publicOpportunities(quotes, now),
      homologated: suppliers.filter((s) => s.status === 'homologado').length,
      savings: savingsInWindow(quotes, 180, now),
      cycle: avgPurchaseDays(orders, quotes, requests),
      itemCount: items.length,
    }
  }, [quotes, suppliers, orders, requests, items])

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-500 to-brand-700">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-brand-900/40 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                <IconBase name="handshake" size={14} />
                {t('home.hero.badge')}
              </span>
              <h1 className="mt-5 text-3xl leading-tight font-bold text-white sm:text-title-md lg:text-title-lg">
                {t('home.hero.title')}
              </h1>
              <p className="mt-5 max-w-xl text-base text-white/85 sm:text-lg">{t('home.hero.subtitle')}</p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/cadastro-fornecedor"
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
                >
                  <IconBase name="file-text" size={18} />
                  {t('home.hero.register')}
                </Link>
                <Link
                  to="/oportunidades"
                  className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/40 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  {t('home.hero.opportunities')}
                  <IconBase name="arrow-right" size={18} />
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-white/85">
                <span className="inline-flex items-center gap-2">
                  <IconBase name="check-circle" size={16} />
                  {t('home.hero.free')}
                </span>
                <span className="inline-flex items-center gap-2">
                  <IconBase name="shield-check" size={16} />
                  {t('home.hero.integrity')}
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="overflow-hidden rounded-3xl border border-white/20 shadow-theme-xl">
                <img
                  src={prImage('hero-sede', 960, 640)}
                  alt=""
                  className="h-72 w-full object-cover sm:h-96"
                  loading="eager"
                />
              </div>
              <div className="surface-card absolute -bottom-6 left-4 right-4 rounded-2xl border p-4 shadow-theme-lg sm:left-8 sm:right-8">
                <p className="text-xs text-muted">{t('home.hero.openNow')}</p>
                <p className="mt-1 text-2xl font-bold text-heading">
                  {t('home.hero.openCount', { count: stats.open.length })}
                </p>
                {stats.open[0] && (
                  <p className="mt-1 truncate text-xs text-muted">
                    {t('home.hero.nextClosing', {
                      title: stats.open[0].title,
                      count: Math.max(0, daysUntil(stats.open[0].closesAt)),
                    })}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Números */}
      <section className="mx-auto max-w-7xl px-4 pt-20 pb-6 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'suppliers', value: formatNumber(stats.homologated, lang), icon: 'handshake' },
            { key: 'items', value: formatNumber(stats.itemCount, lang), icon: 'package' },
            { key: 'savings', value: formatCurrency(stats.savings, lang), icon: 'trending-down' },
            { key: 'cycle', value: t('home.numbers.days', { count: stats.cycle }), icon: 'clock' },
          ].map((n) => (
            <div key={n.key} className="surface-card rounded-2xl border p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <IconBase name={n.icon} size={20} />
              </span>
              <p className="mt-4 text-2xl font-bold break-words text-heading">{n.value}</p>
              <p className="mt-1 text-sm text-muted">{t(`home.numbers.${n.key}`)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Como fornecer */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-title-sm font-bold text-heading">{t('home.how.title')}</h2>
          <p className="mt-3 text-base text-muted">{t('home.how.subtitle')}</p>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {HOW_STEPS.map((step, i) => (
            <li key={step} className="surface-card relative rounded-2xl border p-6">
              <span className="absolute top-6 right-6 text-3xl font-bold text-gray-100 dark:text-gray-800">
                {i + 1}
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <IconBase name={STEP_ICONS[step]} size={22} />
              </span>
              <h3 className="mt-5 text-base font-semibold text-heading">{t(`home.how.${step}.title`)}</h3>
              <p className="mt-2 text-sm text-muted">{t(`home.how.${step}.desc`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Categorias */}
      <section className="border-y border-themed surface-card">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-title-sm font-bold text-heading">{t('home.categories.title')}</h2>
              <p className="mt-3 text-base text-muted">{t('home.categories.subtitle')}</p>
            </div>
            <Link
              to="/oportunidades"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('home.categories.cta')}
              <IconBase name="arrow-right" size={16} />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => {
              const count = suppliers.filter((s) => s.categories.includes(c.id) && s.status === 'homologado').length
              return (
                <div key={c.id} className="rounded-2xl border border-themed p-5">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: c.color }}
                  >
                    <IconBase name={c.icon} size={20} />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-heading">{c.name}</h3>
                  <p className="mt-1 text-xs text-muted">{t('home.categories.count', { count })}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Integridade */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="text-title-sm font-bold text-heading">{t('home.integrity.title')}</h2>
            <p className="mt-3 text-base text-muted">{t('home.integrity.subtitle')}</p>

            <ul className="mt-8 space-y-5">
              {INTEGRITY_TOPICS.map((topic) => (
                <li key={topic} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/15">
                    <IconBase name={TOPIC_ICONS[topic]} size={18} />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-heading">{t(`home.integrity.${topic}.title`)}</h3>
                    <p className="mt-1 text-sm text-muted">{t(`home.integrity.${topic}.desc`)}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              to="/politica"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('home.integrity.cta')}
              <IconBase name="arrow-right" size={16} />
            </Link>
          </div>

          <div className="overflow-hidden rounded-3xl border border-themed">
            <img src={prImage('integridade-cidade', 960, 720)} alt="" loading="lazy" className="h-80 w-full object-cover" />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 px-6 py-14 text-center sm:px-12">
          <div className="absolute inset-0 opacity-25">
            <div className="absolute -top-20 left-1/3 h-72 w-72 rounded-full bg-white/30 blur-3xl" />
          </div>
          <div className="relative">
            <h2 className="text-title-sm font-bold text-white">{t('home.cta.title')}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-base text-white/85">{t('home.cta.subtitle')}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/cadastro-fornecedor"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
              >
                {t('home.cta.register')}
              </Link>
              <Link
                to="/oportunidades"
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-white/40 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('home.cta.browse')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
