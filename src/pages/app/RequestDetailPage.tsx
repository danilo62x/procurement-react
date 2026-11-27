import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import EmptyState from '@/components/ui/EmptyState'
import ModalBase from '@/components/ui/ModalBase'
import Avatar from '@/components/ui/Avatar'
import Tabs from '@/components/ui/Tabs'
import { RequestStatusPill } from '@/components/pr/StatusPill'
import ApprovalTrail from '@/components/pr/ApprovalTrail'
import BudgetBar from '@/components/pr/BudgetBar'
import { useProcureStore } from '@/stores/procure'
import { useUiStore } from '@/stores/ui'
import {
  approvalState,
  budgetState,
  canApprove,
  categoryById,
  costCenterById,
  itemById,
  memberById,
  requestById,
  resolveLines,
} from '@/data/query'
import { formatCurrency, formatDate, formatNumber } from '@/lib/format'

export default function RequestDetailPage() {
  const { t, i18n } = useTranslation()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const lang = i18n.language

  const requests = useProcureStore((s) => s.requests)
  const quotes = useProcureStore((s) => s.quotes)
  const orders = useProcureStore((s) => s.orders)
  const members = useProcureStore((s) => s.members)
  const items = useProcureStore((s) => s.items)
  const suppliers = useProcureStore((s) => s.suppliers)
  const costCenters = useProcureStore((s) => s.costCenters)
  const categories = useProcureStore((s) => s.categories)
  const actingMemberId = useProcureStore((s) => s.actingMemberId)
  const approveRequest = useProcureStore((s) => s.approveRequest)
  const rejectRequest = useProcureStore((s) => s.rejectRequest)
  const submitRequest = useProcureStore((s) => s.submitRequest)
  const openQuote = useProcureStore((s) => s.openQuote)

  const notifySuccess = useUiStore((s) => s.notifySuccess)
  const notifyError = useUiStore((s) => s.notifyError)
  const notifyWarning = useUiStore((s) => s.notifyWarning)

  const [tab, setTab] = useState(0)
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null)
  const [note, setNote] = useState('')
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quoteTitle, setQuoteTitle] = useState('')
  const [quoteDays, setQuoteDays] = useState(7)
  const [picked, setPicked] = useState<number[]>([])

  const request = useMemo(() => requestById(requests, Number(id)), [requests, id])
  const acting = memberById(members, actingMemberId)

  usePageTitle(request ? request.code : t('requests.notFound'))

  if (!request) {
    return (
      <EmptyState
        icon="clipboard"
        title={t('requests.notFound')}
        description={t('requests.notFoundDesc')}
        action={
          <Link
            to="/app/requisicoes"
            className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            {t('requests.backToList')}
          </Link>
        }
      />
    )
  }

  const state = approvalState(request, members, items)
  const requester = memberById(members, request.requesterId)
  const costCenter = costCenterById(costCenters, request.costCenterId)
  const lines = resolveLines(request.lines, items)
  const budget = costCenter ? budgetState(costCenter, requests, orders, quotes, items) : null
  const canAct = request.status === 'aguardando-aprovacao' && acting !== undefined && canApprove(acting, state)
  const linkedQuote = quotes.find((q) => q.requestIds.includes(request.id))

  // Categoria dominante das linhas — sugestão para a cotação.
  const mainCategoryId = useMemo(() => {
    const tally = new Map<number, number>()
    request.lines.forEach((l) => {
      const cat = itemById(items, l.itemId)?.categoryId
      if (cat) tally.set(cat, (tally.get(cat) ?? 0) + 1)
    })
    return [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? categories[0]?.id ?? 1
  }, [request.lines, items, categories])

  const suggested = suppliers.filter(
    (s) => s.categories.includes(mainCategoryId) && s.status !== 'suspenso'
  )

  function confirmDecision() {
    if (!acting || !decision) return
    const res =
      decision === 'approve'
        ? approveRequest(request!.id, acting.id, note.trim())
        : rejectRequest(request!.id, acting.id, note.trim())
    if (res.ok) {
      notifySuccess(decision === 'approve' ? t('requests.approved') : t('requests.rejected'))
      setDecision(null)
      setNote('')
      return
    }
    if (res.reason === 'alcada') {
      notifyWarning(t('requests.notYourLevel', { role: res.role ? t(`roles.${res.role}`) : '—' }))
      return
    }
    notifyError(t('common.error'))
  }

  function confirmQuote() {
    const res = openQuote({
      title: quoteTitle.trim() || request!.justification,
      categoryId: mainCategoryId,
      requestIds: [request!.id],
      supplierIds: picked,
      days: quoteDays,
    })
    if (res.ok) {
      notifySuccess(t('quotes.opened'))
      setQuoteOpen(false)
      navigate(`/app/cotacoes/${res.id}`)
      return
    }
    if (res.reason === 'suspenso') {
      notifyError(t('invite.block.suspenso', { name: res.supplier }))
      return
    }
    notifyError(t('common.error'))
  }

  const itemsTab = (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-sm">
        <thead>
          <tr className="border-b border-themed text-xs tracking-wide text-muted uppercase">
            <th className="px-4 py-2.5 text-left">{t('requests.item')}</th>
            <th className="px-4 py-2.5 text-left">{t('opportunities.sku')}</th>
            <th className="px-4 py-2.5 text-right">{t('requests.qty')}</th>
            <th className="px-4 py-2.5 text-right">{t('requests.refPrice')}</th>
            <th className="px-4 py-2.5 text-right">{t('requests.lineTotal')}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.itemId} className="border-b border-themed last:border-0">
              <td className="px-4 py-3">
                <span className="block font-medium text-heading">{l.item?.name ?? '—'}</span>
                {l.item && (
                  <span className="block text-xs text-muted">
                    {categoryById(categories, l.item.categoryId)?.name ?? ''}
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-muted">{l.item?.sku ?? '—'}</td>
              <td className="px-4 py-3 text-right text-body">
                {formatNumber(l.qty, lang)}{' '}
                <span className="text-xs text-muted">
                  {l.item ? t(`units.${l.item.unit}`, { count: l.qty }) : ''}
                </span>
              </td>
              <td className="px-4 py-3 text-right text-body">{formatCurrency(l.refPrice, lang)}</td>
              <td className="px-4 py-3 text-right font-semibold text-heading">
                {formatCurrency(l.total, lang)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-themed bg-gray-50 dark:bg-gray-900/40">
            <td colSpan={4} className="px-4 py-3 text-right text-sm font-semibold text-heading">
              {t('requests.estimated')}
            </td>
            <td className="px-4 py-3 text-right text-base font-bold text-heading">
              {formatCurrency(state.value, lang)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )

  return (
    <>
      <PageHeader
        title={request.code}
        subtitle={request.justification}
        crumbs={[
          { label: t('appNav.dashboard'), href: '/app' },
          { label: t('appNav.requests'), href: '/app/requisicoes' },
          { label: request.code },
        ]}
        action={
          <div className="flex flex-wrap gap-2">
            {request.status === 'rascunho' && (
              <button
                type="button"
                onClick={() => {
                  const res = submitRequest(request.id)
                  if (res.ok) notifySuccess(t('requests.sent'))
                  else notifyError(t('common.error'))
                }}
                className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="send" size={16} />
                {t('requests.sendForApproval')}
              </button>
            )}
            {request.status === 'aprovada' && (
              <button
                type="button"
                onClick={() => {
                  setQuoteTitle(request.justification)
                  setPicked(suggested.slice(0, 3).map((s) => s.id))
                  setQuoteOpen(true)
                }}
                className="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="scale" size={16} />
                {t('requests.openQuote')}
              </button>
            )}
            {linkedQuote && (
              <Link
                to={`/app/cotacoes/${linkedQuote.id}`}
                className="flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <IconBase name="table" size={16} />
                {t('requests.seeQuote')}
              </Link>
            )}
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="surface-card rounded-2xl border p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <RequestStatusPill status={request.status} />
              <p className="text-sm text-muted">
                {t('requests.createdOn', { date: formatDate(request.createdAt, lang) })} ·{' '}
                {t('requests.neededBy', { date: formatDate(request.neededBy, lang) })}
              </p>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted">{t('requests.requester')}</dt>
                <dd className="mt-1.5 flex items-center gap-2">
                  <Avatar src={requester?.avatar} name={requester?.name} size="sm" />
                  <span className="text-sm font-medium text-heading">{requester?.name ?? '—'}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t('requests.costCenter')}</dt>
                <dd className="mt-1.5 text-sm font-medium text-heading">
                  {costCenter ? `${costCenter.code} · ${costCenter.name}` : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{t('requests.value')}</dt>
                <dd className="mt-1.5 text-sm font-bold text-heading">{formatCurrency(state.value, lang)}</dd>
              </div>
            </dl>

            <div className="mt-5 rounded-xl border border-themed p-4">
              <p className="text-xs text-muted">{t('requests.justification')}</p>
              <p className="mt-1.5 text-sm text-body">{request.justification}</p>
            </div>
          </div>

          <div className="surface-card overflow-hidden rounded-2xl border">
            <div className="px-5 pt-5">
              <Tabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { label: t('requests.tabItems'), icon: 'package', content: itemsTab },
                  {
                    label: t('requests.tabBudget'),
                    icon: 'chart',
                    content:
                      costCenter && budget ? (
                        <div className="space-y-4">
                          <BudgetBar costCenter={costCenter} state={budget} />
                          <p className="text-xs text-muted">{t('requests.budgetExplain')}</p>
                        </div>
                      ) : (
                        <p className="text-sm text-muted">{t('requests.noBudget')}</p>
                      ),
                  },
                ]}
              />
            </div>
            <div className="h-5" />
          </div>
        </div>

        <aside className="space-y-6">
          <div className="surface-card rounded-2xl border p-5">
            <ApprovalTrail request={request} members={members} state={state} />

            {request.status === 'aguardando-aprovacao' && (
              <div className="mt-5 border-t border-themed pt-5">
                {canAct ? (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        setDecision('approve')
                        setNote('')
                      }}
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-success-500 text-sm font-medium text-white transition hover:bg-success-600"
                    >
                      <IconBase name="check" size={16} strokeWidth={2.6} />
                      {t('requests.approve')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDecision('reject')
                        setNote('')
                      }}
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-error-600 transition hover:bg-error-50 dark:hover:bg-error-500/10"
                    >
                      <IconBase name="x" size={16} strokeWidth={2.6} />
                      {t('requests.reject')}
                    </button>
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-lg bg-warning-50 px-4 py-3 text-xs font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500">
                    <IconBase name="info" size={14} className="mt-px" />
                    {t('requests.cannotApprove', {
                      acting: acting?.name ?? '—',
                      role: state.nextRole ? t(`roles.${state.nextRole}`) : '—',
                    })}
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Aprovar / recusar */}
      <ModalBase
        open={decision !== null}
        onClose={() => setDecision(null)}
        title={decision === 'reject' ? t('requests.rejectTitle') : t('requests.approveTitle')}
        subtitle={request.code}
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={confirmDecision}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition ${
                decision === 'reject' ? 'bg-error-500 hover:bg-error-600' : 'bg-success-500 hover:bg-success-600'
              }`}
            >
              {decision === 'reject' ? t('requests.reject') : t('requests.approve')}
            </button>
          </>
        )}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            {t('requests.decisionAs', {
              name: acting?.name ?? '—',
              role: acting ? t(`roles.${acting.role}`) : '—',
            })}
          </p>
          <div className="space-y-1.5">
            <label htmlFor="dec-note" className="block text-sm font-medium text-heading">
              {t('requests.decisionNote')}
            </label>
            <textarea
              id="dec-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('requests.decisionNotePlaceholder')}
              className="focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted"
            />
          </div>
        </div>
      </ModalBase>

      {/* Gerar cotação */}
      <ModalBase
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        title={t('quotes.openTitle')}
        subtitle={request.code}
        size="lg"
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={confirmQuote}
              disabled={picked.length === 0}
              className="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <IconBase name="scale" size={16} />
              {t('quotes.openConfirm')}
            </button>
          </>
        )}
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="q-title" className="block text-sm font-medium text-heading">
              {t('quotes.objectLabel')}
            </label>
            <input
              id="q-title"
              value={quoteTitle}
              onChange={(e) => setQuoteTitle(e.target.value)}
              className="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="q-days" className="block text-sm font-medium text-heading">
              {t('quotes.daysLabel')}
            </label>
            <input
              id="q-days"
              type="number"
              min={1}
              max={60}
              value={quoteDays}
              onChange={(e) => setQuoteDays(Math.max(1, Number(e.target.value) || 1))}
              className="focus-ring h-11 w-32 rounded-lg border border-themed bg-transparent px-3.5 text-sm text-body"
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-heading">{t('quotes.pickSuppliers')}</p>
            <p className="mb-3 text-xs text-muted">{t('quotes.pickSuppliersHint')}</p>
            {suggested.length === 0 ? (
              <p className="rounded-lg border border-dashed border-themed px-4 py-5 text-center text-xs text-muted">
                {t('quotes.noSuppliers')}
              </p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {suggested.map((s) => {
                  const on = picked.includes(s.id)
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setPicked(on ? picked.filter((id) => id !== s.id) : [...picked, s.id])
                        }
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                          on
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                            : 'border-themed hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-heading">{s.name}</span>
                          <span className="block text-xs text-muted">
                            {t(`supplierStatus.${s.status}`)} · {s.contact.city}/{s.contact.state}
                          </span>
                        </span>
                        {on && <IconBase name="check-circle" size={17} className="text-brand-500" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </ModalBase>
    </>
  )
}
