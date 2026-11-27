import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import Pagination from '@/components/ui/Pagination'
import Avatar from '@/components/ui/Avatar'
import { RequestStatusPill } from '@/components/pr/StatusPill'
import RequestDialog from '@/components/pr/RequestDialog'
import { useProcureStore } from '@/stores/procure'
import { useCartStore } from '@/stores/cart'
import { useUiStore } from '@/stores/ui'
import { approvalState, canApprove, costCenterById, memberById } from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import type { ReqStatus } from '@/data/types'

const STATUSES: ReqStatus[] = [
  'rascunho',
  'aguardando-aprovacao',
  'aprovada',
  'recusada',
  'em-cotacao',
  'atendida',
]

const PAGE_SIZE = 8

export default function RequestsPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('requests.title'))
  const lang = i18n.language
  const [params, setParams] = useSearchParams()

  const requests = useProcureStore((s) => s.requests)
  const members = useProcureStore((s) => s.members)
  const items = useProcureStore((s) => s.items)
  const costCenters = useProcureStore((s) => s.costCenters)
  const actingMemberId = useProcureStore((s) => s.actingMemberId)
  const setActingMember = useProcureStore((s) => s.setActingMember)
  const approveRequest = useProcureStore((s) => s.approveRequest)
  const rejectRequest = useProcureStore((s) => s.rejectRequest)
  const addRequest = useProcureStore((s) => s.addRequest)

  const cart = useCartStore()
  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [costCenter, setCostCenter] = useState('all')
  const [requester, setRequester] = useState('all')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(params.get('nova') === '1')

  useEffect(() => {
    if (params.get('nova') === '1') {
      setDialogOpen(true)
      params.delete('nova')
      setParams(params, { replace: true })
    }
  }, [params, setParams])

  const acting = memberById(members, actingMemberId)

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return requests
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => costCenter === 'all' || r.costCenterId === Number(costCenter))
      .filter((r) => requester === 'all' || r.requesterId === Number(requester))
      .filter(
        (r) =>
          !term || r.code.toLowerCase().includes(term) || r.justification.toLowerCase().includes(term)
      )
      .map((r) => ({ request: r, state: approvalState(r, members, items) }))
      .sort((a, b) => new Date(b.request.createdAt).getTime() - new Date(a.request.createdAt).getTime())
  }, [requests, status, costCenter, requester, search, members, items])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const filtered = status !== 'all' || costCenter !== 'all' || requester !== 'all' || search !== ''

  useEffect(() => {
    setPage(1)
  }, [search, status, costCenter, requester])

  function handleDecision(id: number, ok: boolean) {
    if (!acting) return
    const note = ok ? t('requests.defaultApproveNote') : t('requests.defaultRejectNote')
    const res = ok ? approveRequest(id, acting.id, note) : rejectRequest(id, acting.id, note)
    if (res.ok) {
      notifySuccess(ok ? t('requests.approved') : t('requests.rejected'))
      return
    }
    if (res.reason === 'alcada') {
      notifyWarning(
        t('requests.notYourLevel', { role: res.role ? t(`roles.${res.role}`) : '—' })
      )
      return
    }
    notifyError(t('common.error'))
  }

  function createRequest(submit: boolean) {
    if (!cart.lines.length || !cart.justification.trim()) {
      notifyError(t('requests.dialogInvalid'))
      return
    }
    const created = addRequest({
      requesterId: actingMemberId,
      costCenterId: cart.costCenterId,
      neededBy: new Date(`${cart.neededBy.slice(0, 10)}T09:00:00`).toISOString(),
      justification: cart.justification.trim(),
      lines: cart.lines.map((l) => ({ ...l })),
      submit,
    })
    cart.clear()
    setDialogOpen(false)
    notifySuccess(submit ? t('requests.createdSent', { code: created.code }) : t('requests.createdDraft', { code: created.code }))
  }

  return (
    <>
      <PageHeader
        title={t('requests.title')}
        subtitle={t('requests.subtitle')}
        action={
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={17} />
            {t('requests.new')}
          </button>
        }
      />

      <div className="surface-card mb-5 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-sm text-muted">
          <IconBase name="shield-check" size={16} />
          {t('requests.actingLabel')}
        </div>
        <select
          value={actingMemberId}
          onChange={(e) => setActingMember(Number(e.target.value))}
          className="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} — {t(`roles.${m.role}`)}
              {m.limit > 0 ? ` (${formatCurrency(m.limit, lang)})` : ''}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted sm:ml-auto">{t('requests.actingHint')}</p>
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('requests.searchPlaceholder')}
        action={<span className="text-sm text-muted">{t('requests.showing', { count: rows.length })}</span>}
      >
        <FilterSelect value={status} onChange={setStatus} label={t('common.status')}>
          <option value="all">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`reqStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={costCenter} onChange={setCostCenter} label={t('requests.costCenter')}>
          <option value="all">{t('common.all')}</option>
          {costCenters.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.code}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={requester} onChange={setRequester} label={t('requests.requester')}>
          <option value="all">{t('common.all')}</option>
          {members.map((m) => (
            <option key={m.id} value={String(m.id)}>
              {m.name}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState
          icon="clipboard"
          title={t('requests.emptyTitle')}
          description={filtered ? t('requests.emptyFiltered') : t('requests.emptyDesc')}
          action={
            filtered && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setStatus('all')
                  setCostCenter('all')
                  setRequester('all')
                }}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('common.clearFilters')}
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="surface-card overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
                    <th className="px-4 py-3 text-left">{t('requests.code')}</th>
                    <th className="px-4 py-3 text-left">{t('requests.requester')}</th>
                    <th className="px-4 py-3 text-left">{t('requests.costCenter')}</th>
                    <th className="px-4 py-3 text-right">{t('requests.value')}</th>
                    <th className="px-4 py-3 text-left">{t('common.status')}</th>
                    <th className="px-4 py-3 text-left">{t('requests.waitingOn')}</th>
                    <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {current.map(({ request: r, state }) => {
                    const member = memberById(members, r.requesterId)
                    const cc = costCenterById(costCenters, r.costCenterId)
                    const actionable =
                      r.status === 'aguardando-aprovacao' && acting !== undefined && canApprove(acting, state)
                    return (
                      <tr key={r.id} className="border-b border-themed last:border-0">
                        <td className="px-4 py-3">
                          <Link
                            to={`/app/requisicoes/${r.id}`}
                            className="font-medium text-brand-600 hover:underline dark:text-brand-400"
                          >
                            {r.code}
                          </Link>
                          <p className="mt-0.5 max-w-[240px] truncate text-xs text-muted">{r.justification}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-2">
                            <Avatar src={member?.avatar} name={member?.name} size="xs" />
                            <span className="text-body">{member?.name ?? '—'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-body">
                          {cc?.code ?? '—'}
                          <span className="block text-xs text-muted">{cc?.name}</span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-heading">
                          {formatCurrency(state.value, lang)}
                        </td>
                        <td className="px-4 py-3">
                          <RequestStatusPill status={r.status} />
                        </td>
                        <td className="px-4 py-3">
                          {r.status === 'aguardando-aprovacao' ? (
                            <span className="text-xs text-warning-600 dark:text-warning-500">
                              {t('requests.waitingRole', {
                                role: state.nextRole ? t(`roles.${state.nextRole}`) : '—',
                              })}
                            </span>
                          ) : (
                            <span className="text-xs text-muted">
                              {t('requests.neededBy', { date: formatDate(r.neededBy, lang) })}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {r.status === 'aguardando-aprovacao' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDecision(r.id, true)}
                                  disabled={!actionable}
                                  title={actionable ? undefined : t('requests.notYourLevelShort')}
                                  className="flex h-8 items-center gap-1.5 rounded-lg bg-success-500 px-3 text-xs font-medium text-white transition hover:bg-success-600 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <IconBase name="check" size={13} strokeWidth={2.6} />
                                  {t('requests.approve')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDecision(r.id, false)}
                                  disabled={!actionable}
                                  title={actionable ? undefined : t('requests.notYourLevelShort')}
                                  className="flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-error-600 transition hover:bg-error-50 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-error-500/10"
                                >
                                  <IconBase name="x" size={13} strokeWidth={2.6} />
                                  {t('requests.reject')}
                                </button>
                              </>
                            )}
                            <Link
                              to={`/app/requisicoes/${r.id}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-heading"
                              aria-label={t('common.open')}
                            >
                              <IconBase name="chevron-right" size={15} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5">
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          </div>
        </>
      )}

      <RequestDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSubmit={createRequest} />
    </>
  )
}
