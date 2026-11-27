import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { CHANNEL, COMPANY } from '@/data/mock'

const LINKS = [
  { to: '/', key: 'nav.home' },
  { to: '/oportunidades', key: 'nav.opportunities' },
  { to: '/cadastro-fornecedor', key: 'nav.signup' },
  { to: '/politica', key: 'nav.policy' },
  { to: '/login', key: 'nav.login' },
]

export default function PublicFooter() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="surface-card border-t border-themed">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row">
          <div className="max-w-sm">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                <IconBase name="package" size={18} />
              </span>
              <span className="text-lg font-bold text-heading">{t('brand')}</span>
            </Link>
            <p className="mt-4 text-sm text-muted">{t('landing.footer.tagline')}</p>
            <p className="mt-4 text-xs text-muted">
              {COMPANY.legalName} · CNPJ {COMPANY.cnpj}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-10 gap-y-2 text-sm">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="text-muted transition hover:text-brand-600">
                {t(l.key)}
              </Link>
            ))}
          </div>
          <div className="text-sm">
            <p className="font-semibold text-heading">{t('landing.footer.channel')}</p>
            <p className="mt-2 text-muted">{CHANNEL.email}</p>
            <p className="text-muted">{CHANNEL.phone}</p>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
          <p className="text-xs text-muted">
            © {year} {t('brand')}. {t('landing.footer.rights')}
          </p>
          <div className="flex items-center gap-3">
            {['globe', 'mail', 'phone'].map((icon) => (
              <span
                key={icon}
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted"
              >
                <IconBase name={icon} size={16} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
