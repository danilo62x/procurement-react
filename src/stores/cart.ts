import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RequestLine } from '@/data/types'

/**
 * A requisição em digitação. Fica persistida para o comprador montar a lista
 * em várias sessões antes de enviar para aprovação.
 */
interface CartState {
  lines: RequestLine[]
  costCenterId: number
  neededBy: string
  justification: string

  add: (itemId: number, qty?: number) => void
  setQty: (itemId: number, qty: number) => void
  setNote: (itemId: number, note: string) => void
  remove: (itemId: number) => void
  clear: () => void
  setCostCenter: (id: number) => void
  setNeededBy: (iso: string) => void
  setJustification: (text: string) => void
  count: () => number
  qtyOf: (itemId: number) => number
}

function defaultNeededBy(): string {
  const d = new Date()
  d.setHours(9, 0, 0, 0)
  d.setDate(d.getDate() + 21)
  return d.toISOString().slice(0, 10)
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      costCenterId: 1,
      neededBy: defaultNeededBy(),
      justification: '',

      add(itemId, qty = 1) {
        const lines = get().lines
        const found = lines.find((l) => l.itemId === itemId)
        if (found) {
          set({ lines: lines.map((l) => (l.itemId === itemId ? { ...l, qty: l.qty + qty } : l)) })
          return
        }
        set({ lines: [...lines, { itemId, qty, note: '' }] })
      },
      setQty(itemId, qty) {
        if (qty <= 0) {
          get().remove(itemId)
          return
        }
        set({ lines: get().lines.map((l) => (l.itemId === itemId ? { ...l, qty } : l)) })
      },
      setNote(itemId, note) {
        set({ lines: get().lines.map((l) => (l.itemId === itemId ? { ...l, note } : l)) })
      },
      remove(itemId) {
        set({ lines: get().lines.filter((l) => l.itemId !== itemId) })
      },
      clear() {
        set({ lines: [], justification: '', neededBy: defaultNeededBy() })
      },
      setCostCenter(id) {
        set({ costCenterId: id })
      },
      setNeededBy(iso) {
        set({ neededBy: iso })
      },
      setJustification(text) {
        set({ justification: text })
      },
      count() {
        return get().lines.length
      },
      qtyOf(itemId) {
        return get().lines.find((l) => l.itemId === itemId)?.qty ?? 0
      },
    }),
    {
      name: 'pr-cart',
      partialize: (s) => ({
        lines: s.lines,
        costCenterId: s.costCenterId,
        neededBy: s.neededBy,
        justification: s.justification,
      }),
    }
  )
)
