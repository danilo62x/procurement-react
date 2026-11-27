import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import Tabs from '@/components/ui/Tabs'
import Avatar from '@/components/ui/Avatar'
import SwitchToggle from '@/components/ui/SwitchToggle'
import BudgetBar from '@/components/pr/BudgetBar'
import { useProcureStore } from '@/stores/procure'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { budgetStates, costCenterById } from '@/data/query'
import { LANGUAGES } from '@/i18n'
import { formatCurrency } from '@/lib/format'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('settings.title'))
  const lang = i18n.language

  const user = useAuthStore((s) => s.user)
  const updateProfile = useAuthStore((s) => s.updateProfile)

  const darkMode = useUiStore((s) => s.darkMode)
  const setDarkMode = useUiStore((s) => s.setDarkMode)
  const openCookieBanner = useUiStore((s) => s.openCookieBanner)
  const notifySuccess = useUiStore((s) => s.notifySuccess)

  const company = useProcureStore((s) => s.company)
  const updateCompany = useProcureStore((s) => s.updateCompany)
  const members = useProcureStore((s) => s.members)
  const setMemberLimit = useProcureStore((s) => s.setMemberLimit)
  const costCenters = useProcureStore((s) => s.costCenters)
  const updateCostCenter = useProcureStore((s) => s.updateCostCenter)
  const requests = useProcureStore((s) => s.requests)
  const orders = useProcureStore((s) => s.orders)
  const quotes = useProcureStore((s) => s.quotes)
  const items = useProcureStore((s) => s.items)
  const actingMemberId = useProcureStore((s) => s.actingMemberId)
  const setActingMember = useProcureStore((s) => s.setActingMember)
  const reset = useProcureStore((s) => s.reset)

  const [tab, setTab] = useState(0)
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [role, setRole] = useState(user?.role ?? '')

  const budgets = useMemo(
    () => budgetStates(costCenters, requests, orders, quotes, items),
    [costCenters, requests, orders, quotes, items]
  )

  const input =
    'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body placeholder:text-muted'

  const profileTab = (
    <div className="max-w-xl space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={user?.name} size="lg" />
        <div>
          <p className="text-sm font-medium text-heading">{user?.name || '—'}</p>
          <p className="text-xs text-muted">{user?.organization || company.name}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="p-name" className="block text-sm font-medium text-heading">
          {t('settings.name')}
        </label>
        <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="p-email" className="block text-sm font-medium text-heading">
          {t('settings.email')}
        </label>
        <input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="p-role" className="block text-sm font-medium text-heading">
          {t('settings.role')}
        </label>
        <input id="p-role" value={role} onChange={(e) => setRole(e.target.value)} className={input} />
      </div>
      <button
        type="button"
        onClick={() => {
          updateProfile({ name, email, role })
          notifySuccess(t('settings.saved'))
        }}
        className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
      >
        <IconBase name="check" size={16} />
        {t('common.save')}
      </button>
    </div>
  )

  const companyTab = (
    <div className="max-w-xl space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="c-name" className="block text-sm font-medium text-heading">
          {t('settings.legalName')}
        </label>
        <input
          id="c-name"
          value={company.legalName}
          onChange={(e) => updateCompany({ legalName: e.target.value })}
          className={input}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="c-cnpj" className="block text-sm font-medium text-heading">
            {t('settings.cnpj')}
          </label>
          <input
            id="c-cnpj"
            value={company.cnpj}
            onChange={(e) => updateCompany({ cnpj: e.target.value })}
            className={input}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="c-phone" className="block text-sm font-medium text-heading">
            {t('settings.phone')}
          </label>
          <input
            id="c-phone"
            value={company.phone}
            onChange={(e) => updateCompany({ phone: e.target.value })}
            className={input}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="c-address" className="block text-sm font-medium text-heading">
          {t('settings.address')}
        </label>
        <input
          id="c-address"
          value={company.address}
          onChange={(e) => updateCompany({ address: e.target.value })}
          className={input}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="c-days" className="block text-sm font-medium text-heading">
            {t('settings.quoteDays')}
          </label>
          <input
            id="c-days"
            type="number"
            min={1}
            max={60}
            value={company.quoteDays}
            onChange={(e) => updateCompany({ quoteDays: Math.max(1, Number(e.target.value) || 1) })}
            className={input}
          />
          <p className="text-xs text-muted">{t('settings.quoteDaysHint')}</p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="c-min" className="block text-sm font-medium text-heading">
            {t('settings.minBids')}
          </label>
          <input
            id="c-min"
            type="number"
            min={1}
            max={10}
            value={company.minBids}
            onChange={(e) => updateCompany({ minBids: Math.max(1, Number(e.target.value) || 1) })}
            className={input}
          />
          <p className="text-xs text-muted">{t('settings.minBidsHint')}</p>
        </div>
      </div>
    </div>
  )

  const limitsTab = (
    <div className="space-y-5">
      <p className="text-sm text-muted">{t('settings.limitsHint')}</p>

      <div className="rounded-xl border border-themed p-4">
        <label htmlFor="acting" className="block text-sm font-medium text-heading">
          {t('settings.actingMember')}
        </label>
        <select
          id="acting"
          value={actingMemberId}
          onChange={(e) => setActingMember(Number(e.target.value))}
          className="focus-ring mt-2 w-full max-w-md rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — {t(`roles.${m.role}`)}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-muted">{t('settings.actingHint')}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
              <th className="px-3 py-2.5 text-left">{t('settings.member')}</th>
              <th className="px-3 py-2.5 text-left">{t('settings.roleColumn')}</th>
              <th className="px-3 py-2.5 text-right">{t('settings.limit')}</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-b border-themed last:border-0">
                <td className="px-3 py-2.5">
                  <span className="flex items-center gap-2">
                    <Avatar src={m.avatar} name={m.name} size="xs" />
                    <span className="min-w-0">
                      <span className="block font-medium text-heading">{m.name}</span>
                      <span className="block text-xs text-muted">{m.email}</span>
                    </span>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-body">{t(`roles.${m.role}`)}</td>
                <td className="px-3 py-2.5 text-right">
                  {m.role === 'solicitante' ? (
                    <span className="text-xs text-muted">{t('settings.noLimit')}</span>
                  ) : (
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={m.limit}
                      onChange={(e) => setMemberLimit(m.id, Number(e.target.value) || 0)}
                      className="focus-ring w-36 rounded-lg border border-themed bg-transparent px-2 py-1.5 text-right text-sm text-body"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  const centersTab = (
    <div className="space-y-5">
      <p className="text-sm text-muted">{t('settings.centersHint')}</p>
      {budgets.map((b) => {
        const cc = costCenterById(costCenters, b.costCenterId)
        if (!cc) return null
        return (
          <div key={cc.id} className="rounded-xl border border-themed p-4">
            <BudgetBar costCenter={cc} state={b} compact />
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <label htmlFor={`cc-${cc.id}`} className="block text-xs font-medium text-heading">
                  {t('settings.budget')}
                </label>
                <input
                  id={`cc-${cc.id}`}
                  type="number"
                  min={0}
                  step={10000}
                  value={cc.budget}
                  onChange={(e) => updateCostCenter(cc.id, { budget: Number(e.target.value) || 0 })}
                  className="focus-ring w-44 rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
                />
              </div>
              <p className="text-xs text-muted">
                {t('settings.committedNow', { value: formatCurrency(b.committed, lang) })}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )

  const appearanceTab = (
    <div className="max-w-xl space-y-6">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-themed p-4">
        <div>
          <p className="text-sm font-medium text-heading">{t('settings.darkMode')}</p>
          <p className="text-xs text-muted">{t('settings.darkModeHint')}</p>
        </div>
        <SwitchToggle checked={darkMode} onChange={setDarkMode} />
      </div>

      <div className="rounded-xl border border-themed p-4">
        <p className="text-sm font-medium text-heading">{t('settings.language')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => i18n.changeLanguage(l.code)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                i18n.language === l.code
                  ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400'
                  : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              <span aria-hidden="true">{l.flag}</span>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-themed p-4">
        <p className="text-sm font-medium text-heading">{t('settings.privacy')}</p>
        <p className="mt-1 text-xs text-muted">{t('settings.privacyHint')}</p>
        <button
          type="button"
          onClick={openCookieBanner}
          className="mt-3 flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <IconBase name="cookie" size={16} />
          {t('settings.reviewCookies')}
        </button>
      </div>

      <div className="rounded-xl border border-error-200 p-4 dark:border-error-500/30">
        <p className="text-sm font-medium text-heading">{t('settings.resetTitle')}</p>
        <p className="mt-1 text-xs text-muted">{t('settings.resetHint')}</p>
        <button
          type="button"
          onClick={() => {
            reset()
            notifySuccess(t('settings.resetDone'))
          }}
          className="mt-3 flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
        >
          <IconBase name="refresh-cw" size={16} />
          {t('settings.reset')}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <div className="surface-card rounded-2xl border p-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { label: t('settings.tabProfile'), icon: 'user', content: profileTab },
            { label: t('settings.tabCompany'), icon: 'building', content: companyTab },
            { label: t('settings.tabLimits'), icon: 'shield-check', content: limitsTab },
            { label: t('settings.tabCenters'), icon: 'chart', content: centersTab },
            { label: t('settings.tabAppearance'), icon: 'sliders', content: appearanceTab },
          ]}
        />
      </div>
    </>
  )
}
