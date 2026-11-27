import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import Avatar from '@/components/ui/Avatar'
import { memberById } from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import type { ApprovalState, Member, PurchaseRequest } from '@/data/types'

interface Props {
  request: PurchaseRequest
  members: Member[]
  state: ApprovalState
}

/**
 * A escada de alçada: os níveis que precisam assinar por causa do valor, quem
 * já assinou e quem falta. O nível é escolhido em `requiredRoles()` — nunca
 * fica gravado na requisição.
 */
export default function ApprovalTrail({ request, members, state }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-themed p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-semibold text-heading">{t('approval.ladderTitle')}</p>
          <p className="text-sm font-bold text-heading">{formatCurrency(state.value, lang)}</p>
        </div>
        <p className="mt-1 text-xs text-muted">
          {t('approval.ladderHint', { count: state.requiredRoles.length })}
        </p>

        <ol className="mt-4 space-y-3">
          {state.requiredRoles.map((role, i) => {
            const signed = state.approvedRoles.includes(role)
            const isNext = state.nextRole === role && !state.rejected
            const cap = Math.max(0, ...members.filter((m) => m.role === role).map((m) => m.limit))
            return (
              <li key={role} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    signed
                      ? 'bg-success-500 text-white'
                      : isNext
                        ? 'bg-warning-500 text-white'
                        : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                  }`}
                >
                  {signed ? <IconBase name="check" size={14} strokeWidth={3} /> : i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-heading">
                    {t(`roles.${role}`)}
                    <span className="ml-2 text-xs font-normal text-muted">
                      {t('approval.limitUpTo', { value: formatCurrency(cap, lang) })}
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    {signed
                      ? t('approval.signed')
                      : isNext
                        ? t('approval.waitingOn', {
                            names: state.nextApprovers.map((m) => m.name).join(', ') || '—',
                          })
                        : t('approval.notReached')}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>

        <div
          className={`mt-4 rounded-lg px-3 py-2.5 text-xs font-medium ${
            state.rejected
              ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
              : state.done
                ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
          }`}
        >
          {state.rejected
            ? t('approval.rejectedBy', { name: state.rejectedBy?.name ?? '—' })
            : state.done
              ? t('approval.complete')
              : t('approval.missing', {
                  role: state.nextRole ? t(`roles.${state.nextRole}`) : '—',
                })}
        </div>
      </div>

      <div>
        <p className="mb-3 text-sm font-semibold text-heading">{t('approval.historyTitle')}</p>
        {request.approvals.length === 0 ? (
          <p className="rounded-lg border border-dashed border-themed px-4 py-6 text-center text-xs text-muted">
            {t('approval.historyEmpty')}
          </p>
        ) : (
          <ul className="space-y-3">
            {request.approvals.map((a, i) => {
              const member = memberById(members, a.memberId)
              return (
                <li key={`${a.memberId}-${i}`} className="flex items-start gap-3">
                  <Avatar src={member?.avatar} name={member?.name ?? '—'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-heading">
                      {member?.name ?? '—'}
                      <span
                        className={`ml-2 text-xs font-semibold ${
                          a.ok ? 'text-success-600 dark:text-success-500' : 'text-error-600 dark:text-error-500'
                        }`}
                      >
                        {a.ok ? t('approval.approvedTag') : t('approval.rejectedTag')}
                      </span>
                    </p>
                    <p className="text-xs text-muted">
                      {member ? t(`roles.${member.role}`) : '—'} · {formatDate(a.at, lang)}
                    </p>
                    {a.note && <p className="mt-1 text-xs text-body">{a.note}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
