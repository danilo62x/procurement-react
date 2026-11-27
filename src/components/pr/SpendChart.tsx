import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import ApexChart from '@/components/ui/ApexChart'
import EmptyState from '@/components/ui/EmptyState'
import { formatCurrency } from '@/lib/format'
import type { CategorySpend } from '@/data/types'

interface Props {
  data: CategorySpend[]
  height?: number
}

/** Gasto por categoria dos pedidos emitidos. */
export default function SpendChart({ data, height = 320 }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const options = useMemo(
    () => ({
      chart: { type: 'bar' as const, stacked: false },
      colors: data.map((d) => d.color),
      plotOptions: {
        bar: { horizontal: true, borderRadius: 6, distributed: true, barHeight: '62%' },
      },
      xaxis: {
        categories: data.map((d) => d.label),
        labels: {
          formatter: (val: string) => formatCurrency(Number(val), lang),
        },
      },
      legend: { show: false },
      tooltip: {
        y: { formatter: (val: number) => formatCurrency(val, lang) },
      },
      grid: { xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
    }),
    [data, lang]
  )

  if (!data.length) {
    return <EmptyState icon="chart" title={t('dashboard.noSpend')} description={t('dashboard.noSpendDesc')} />
  }

  return (
    <ApexChart
      type="bar"
      height={height}
      series={[{ name: t('dashboard.spend'), data: data.map((d) => d.value) }]}
      options={options}
    />
  )
}
