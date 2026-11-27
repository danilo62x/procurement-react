import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import IconBase from '@/components/ui/IconBase'
import { CHANNEL, COMPANY, POLICY_FAQ } from '@/data/mock'

const RULES = ['competition', 'documents', 'confidential', 'deadline', 'payment', 'audit'] as const
const RULE_ICONS: Record<string, string> = {
  competition: 'scale',
  documents: 'file-text',
  confidential: 'lock',
  deadline: 'clock',
  payment: 'banknote',
  audit: 'shield-check',
}

export default function PolicyPage() {
  const { t } = useTranslation()
  usePageTitle(t('policy.title'))
  const [open, setOpen] = useState<string | null>(POLICY_FAQ[0])

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 to-brand-900">
        <div className="absolute inset-0 opacity-40">
          <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-brand-500/40 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="text-title-sm font-bold text-white sm:text-title-md">{t('policy.title')}</h1>
          <p className="mt-3 max-w-2xl text-base text-white/80">{t('policy.subtitle')}</p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-title-sm font-bold text-heading">{t('policy.rulesTitle')}</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {RULES.map((r) => (
            <div key={r} className="surface-card rounded-2xl border p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <IconBase name={RULE_ICONS[r]} size={20} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-heading">{t(`policy.rules.${r}.title`)}</h3>
              <p className="mt-2 text-sm text-muted">{t(`policy.rules.${r}.desc`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-themed surface-card">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2 md:items-start">
            <div>
              <h2 className="text-title-sm font-bold text-heading">{t('policy.conflictTitle')}</h2>
              <p className="mt-3 text-sm text-muted">{t('policy.conflictDesc')}</p>
              <ul className="mt-5 space-y-3">
                {['relative', 'gift', 'partner', 'former'].map((k) => (
                  <li key={k} className="flex gap-3 text-sm">
                    <IconBase name="alert-triangle" size={16} className="mt-0.5 shrink-0 text-warning-500" />
                    <span className="text-body">{t(`policy.conflict.${k}`)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-themed bg-brand-50 p-6 dark:bg-brand-500/10">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-white">
                <IconBase name="phone" size={20} />
              </span>
              <h2 className="mt-4 text-base font-semibold text-heading">{t('policy.channelTitle')}</h2>
              <p className="mt-2 text-sm text-muted">{t('policy.channelDesc')}</p>
              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <IconBase name="mail" size={15} className="text-muted" />
                  <dd className="font-medium text-heading">{CHANNEL.email}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <IconBase name="phone" size={15} className="text-muted" />
                  <dd className="font-medium text-heading">{CHANNEL.phone}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-muted">{t('policy.channelAnonymous')}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-title-sm font-bold text-heading">{t('policy.faqTitle')}</h2>
        <ul className="mt-8 space-y-3">
          {POLICY_FAQ.map((q) => {
            const isOpen = open === q
            return (
              <li key={q} className="surface-card overflow-hidden rounded-xl border">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : q)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                >
                  <span className="text-sm font-medium text-heading">{t(`policy.faq.${q}.q`)}</span>
                  <IconBase
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    className="shrink-0 text-muted"
                  />
                </button>
                {isOpen && <p className="border-t border-themed px-5 py-4 text-sm text-muted">{t(`policy.faq.${q}.a`)}</p>}
              </li>
            )
          })}
        </ul>

        <div className="mt-10 rounded-2xl border border-themed p-6 text-center">
          <p className="text-sm text-muted">{t('policy.footerNote', { company: COMPANY.legalName })}</p>
          <Link
            to="/cadastro-fornecedor"
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {t('policy.footerCta')}
            <IconBase name="arrow-right" size={16} />
          </Link>
        </div>
      </section>
    </>
  )
}
