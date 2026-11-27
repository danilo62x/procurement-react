import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import IconBase from '@/components/ui/IconBase'
import { useProcureStore } from '@/stores/procure'
import { useUiStore } from '@/stores/ui'
import { SIGNUP_DOCS } from '@/data/mock'

const STEPS = ['data', 'categories', 'docs'] as const

interface FormState {
  name: string
  cnpj: string
  contactName: string
  email: string
  phone: string
  city: string
  state: string
  categories: number[]
  docs: string[]
  accepted: boolean
}

const EMPTY: FormState = {
  name: '',
  cnpj: '',
  contactName: '',
  email: '',
  phone: '',
  city: '',
  state: '',
  categories: [],
  docs: [],
  accepted: false,
}

export default function SupplierSignupPage() {
  const { t } = useTranslation()
  usePageTitle(t('signup.title'))
  const navigate = useNavigate()

  const categories = useProcureStore((s) => s.categories)
  const addSupplier = useProcureStore((s) => s.addSupplier)
  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)

  const [step, setStep] = useState(0)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [touched, setTouched] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const errors: Partial<Record<keyof FormState, string>> = {}
  if (step === 0) {
    if (!form.name.trim()) errors.name = t('signup.errors.required')
    if (form.cnpj.replace(/\D/g, '').length !== 14) errors.cnpj = t('signup.errors.cnpj')
    if (!form.contactName.trim()) errors.contactName = t('signup.errors.required')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = t('signup.errors.email')
    if (!form.phone.trim()) errors.phone = t('signup.errors.required')
    if (!form.city.trim()) errors.city = t('signup.errors.required')
    if (form.state.trim().length !== 2) errors.state = t('signup.errors.state')
  }
  if (step === 1 && form.categories.length === 0) errors.categories = t('signup.errors.categories')
  if (step === 2) {
    if (form.docs.length < SIGNUP_DOCS.length) errors.docs = t('signup.errors.docs')
    if (!form.accepted) errors.accepted = t('signup.errors.accept')
  }

  const invalid = Object.keys(errors).length > 0
  const input = (bad?: string) =>
    `h-11 w-full rounded-lg border bg-transparent px-3.5 text-sm text-body placeholder:text-muted focus-ring ${
      touched && bad ? 'border-error-500' : 'border-themed'
    }`

  function next() {
    setTouched(true)
    if (invalid) return
    setTouched(false)
    setStep((s) => Math.min(STEPS.length - 1, s + 1))
  }

  function submit() {
    setTouched(true)
    if (invalid) return
    const supplier = addSupplier({
      name: form.name.trim(),
      cnpj: form.cnpj.trim(),
      categories: form.categories,
      contactName: form.contactName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      state: form.state.trim().toUpperCase(),
    })
    if (!supplier) {
      notifyError(t('common.error'))
      return
    }
    notifySuccess(t('signup.success'))
    setDone(supplier.name)
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success-600 dark:bg-success-500/15">
          <IconBase name="check-circle" size={30} />
        </span>
        <h1 className="mt-6 text-title-sm font-bold text-heading">{t('signup.doneTitle')}</h1>
        <p className="mt-3 text-base text-muted">{t('signup.doneDesc', { name: done })}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/oportunidades"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {t('signup.seeOpportunities')}
          </Link>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY)
              setStep(0)
              setDone(null)
            }}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            {t('signup.another')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="text-center">
        <h1 className="text-title-sm font-bold text-heading">{t('signup.title')}</h1>
        <p className="mt-3 text-base text-muted">{t('signup.subtitle')}</p>
      </header>

      <ol className="mt-10 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                i < step
                  ? 'bg-success-500 text-white'
                  : i === step
                    ? 'bg-brand-500 text-white'
                    : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              {i < step ? <IconBase name="check" size={15} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`hidden text-xs font-medium sm:block ${i === step ? 'text-heading' : 'text-muted'}`}>
              {t(`signup.steps.${s}`)}
            </span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />}
          </li>
        ))}
      </ol>

      <div className="surface-card mt-8 rounded-2xl border p-6 md:p-8">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="s-name" className="block text-sm font-medium text-heading">
                {t('signup.fields.name')}
              </label>
              <input
                id="s-name"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className={input(errors.name)}
                placeholder={t('signup.fields.namePlaceholder')}
              />
              {touched && errors.name && <p className="text-xs text-error-500">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-cnpj" className="block text-sm font-medium text-heading">
                {t('signup.fields.cnpj')}
              </label>
              <input
                id="s-cnpj"
                value={form.cnpj}
                onChange={(e) => set('cnpj', e.target.value)}
                className={input(errors.cnpj)}
                placeholder="00.000.000/0000-00"
              />
              {touched && errors.cnpj && <p className="text-xs text-error-500">{errors.cnpj}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-contact" className="block text-sm font-medium text-heading">
                {t('signup.fields.contactName')}
              </label>
              <input
                id="s-contact"
                value={form.contactName}
                onChange={(e) => set('contactName', e.target.value)}
                className={input(errors.contactName)}
              />
              {touched && errors.contactName && <p className="text-xs text-error-500">{errors.contactName}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-email" className="block text-sm font-medium text-heading">
                {t('signup.fields.email')}
              </label>
              <input
                id="s-email"
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                className={input(errors.email)}
                placeholder="comercial@fornecedor.com.br"
              />
              {touched && errors.email && <p className="text-xs text-error-500">{errors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-phone" className="block text-sm font-medium text-heading">
                {t('signup.fields.phone')}
              </label>
              <input
                id="s-phone"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                className={input(errors.phone)}
                placeholder="(11) 0000-0000"
              />
              {touched && errors.phone && <p className="text-xs text-error-500">{errors.phone}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-city" className="block text-sm font-medium text-heading">
                {t('signup.fields.city')}
              </label>
              <input
                id="s-city"
                value={form.city}
                onChange={(e) => set('city', e.target.value)}
                className={input(errors.city)}
              />
              {touched && errors.city && <p className="text-xs text-error-500">{errors.city}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="s-state" className="block text-sm font-medium text-heading">
                {t('signup.fields.state')}
              </label>
              <input
                id="s-state"
                maxLength={2}
                value={form.state}
                onChange={(e) => set('state', e.target.value.toUpperCase())}
                className={input(errors.state)}
                placeholder="SP"
              />
              {touched && errors.state && <p className="text-xs text-error-500">{errors.state}</p>}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <p className="text-sm text-muted">{t('signup.categoriesHint')}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {categories.map((c) => {
                const on = form.categories.includes(c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      set(
                        'categories',
                        on ? form.categories.filter((id) => id !== c.id) : [...form.categories, c.id]
                      )
                    }
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                      on
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                        : 'border-themed hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: c.color }}
                    >
                      <IconBase name={c.icon} size={18} />
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-medium text-heading">{c.name}</span>
                    {on && <IconBase name="check-circle" size={18} className="text-brand-500" />}
                  </button>
                )
              })}
            </div>
            {touched && errors.categories && (
              <p className="mt-3 text-xs text-error-500">{errors.categories}</p>
            )}
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="text-sm text-muted">{t('signup.docsHint')}</p>
            <ul className="mt-5 space-y-3">
              {SIGNUP_DOCS.map((doc) => {
                const on = form.docs.includes(doc)
                return (
                  <li key={doc}>
                    <button
                      type="button"
                      onClick={() =>
                        set('docs', on ? form.docs.filter((d) => d !== doc) : [...form.docs, doc])
                      }
                      className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition ${
                        on
                          ? 'border-success-500 bg-success-50 dark:bg-success-500/10'
                          : 'border-dashed border-themed hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      <IconBase
                        name={on ? 'file-check' : 'upload'}
                        size={20}
                        className={on ? 'text-success-600' : 'text-muted'}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-heading">{t(`docs.${doc}`)}</span>
                        <span className="block text-xs text-muted">
                          {on ? t('signup.docAttached') : t('signup.docAttach')}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            {touched && errors.docs && <p className="mt-3 text-xs text-error-500">{errors.docs}</p>}

            <label className="mt-6 flex items-start gap-3 text-sm text-body">
              <input
                type="checkbox"
                checked={form.accepted}
                onChange={(e) => set('accepted', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-themed accent-brand-500"
              />
              <span>
                {t('signup.acceptPrefix')}{' '}
                <Link to="/politica" className="font-medium text-brand-500 hover:text-brand-600">
                  {t('nav.policy')}
                </Link>
              </span>
            </label>
            {touched && errors.accepted && <p className="mt-2 text-xs text-error-500">{errors.accepted}</p>}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-themed pt-6">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setTouched(false)
              setStep((s) => Math.max(0, s - 1))
            }}
            className="rounded-lg border border-themed px-4 py-2.5 text-sm font-medium text-body transition hover:bg-gray-50 disabled:opacity-40 dark:hover:bg-gray-800"
          >
            {t('signup.back')}
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={next}
              className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('signup.next')}
              <IconBase name="arrow-right" size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              className="flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="send" size={16} />
              {t('signup.submit')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
