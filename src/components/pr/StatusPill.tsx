import { useTranslation } from 'react-i18next'
import Badge from '@/components/ui/Badge'
import type { OrderStatus, QuoteStatus, ReqStatus, SupplierStatus } from '@/data/types'

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray'

const REQ: Record<ReqStatus, { color: Color; icon: string }> = {
  rascunho: { color: 'gray', icon: 'edit' },
  'aguardando-aprovacao': { color: 'warning', icon: 'clock' },
  aprovada: { color: 'success', icon: 'check-circle' },
  recusada: { color: 'error', icon: 'x-circle' },
  'em-cotacao': { color: 'brand', icon: 'scale' },
  atendida: { color: 'success', icon: 'package' },
}

const QUOTE: Record<QuoteStatus, { color: Color; icon: string }> = {
  aberta: { color: 'brand', icon: 'clock' },
  encerrada: { color: 'success', icon: 'trophy' },
  cancelada: { color: 'gray', icon: 'x-circle' },
}

const ORDER: Record<OrderStatus, { color: Color; icon: string }> = {
  emitido: { color: 'brand', icon: 'file-text' },
  parcial: { color: 'warning', icon: 'inbox' },
  recebido: { color: 'success', icon: 'check-circle' },
  atrasado: { color: 'error', icon: 'alert-triangle' },
  cancelado: { color: 'gray', icon: 'x-circle' },
}

const SUPPLIER: Record<SupplierStatus, { color: Color; icon: string }> = {
  pendente: { color: 'warning', icon: 'clock' },
  homologado: { color: 'success', icon: 'shield-check' },
  suspenso: { color: 'error', icon: 'alert-triangle' },
}

export function RequestStatusPill({ status }: { status: ReqStatus }) {
  const { t } = useTranslation()
  const cfg = REQ[status]
  return (
    <Badge color={cfg.color} icon={cfg.icon}>
      {t(`reqStatus.${status}`)}
    </Badge>
  )
}

export function QuoteStatusPill({ status }: { status: QuoteStatus }) {
  const { t } = useTranslation()
  const cfg = QUOTE[status]
  return (
    <Badge color={cfg.color} icon={cfg.icon}>
      {t(`quoteStatus.${status}`)}
    </Badge>
  )
}

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const { t } = useTranslation()
  const cfg = ORDER[status]
  return (
    <Badge color={cfg.color} icon={cfg.icon}>
      {t(`orderStatus.${status}`)}
    </Badge>
  )
}

export function SupplierStatusPill({ status }: { status: SupplierStatus }) {
  const { t } = useTranslation()
  const cfg = SUPPLIER[status]
  return (
    <Badge color={cfg.color} icon={cfg.icon}>
      {t(`supplierStatus.${status}`)}
    </Badge>
  )
}

export const CATEGORY_FALLBACK_ICON = 'package'
