import { Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatPaise } from '@/lib/money'
import { EXAMPLE_BY_CATEGORY, EXAMPLE_BY_DAY, EXAMPLE_TOTAL_PAISE } from '../data/exampleTrip'

const SURFACE = '#080D20'
const BAR_COLOR = '#548BFF'

const tooltipStyle = {
  contentStyle: {
    background: '#101A36',
    border: '1px solid rgb(255 255 255 / 0.1)',
    borderRadius: 8,
    fontFamily: 'Geist Mono, monospace',
    fontSize: 12,
    color: '#F8FAFF',
  },
  itemStyle: { color: '#F8FAFF' },
  labelStyle: { color: '#A6B1CB' },
}

const formatValue = (value: unknown) => formatPaise(Number(value))

/**
 * Example-trip charts (default export so Recharts loads in its own chunk).
 * Colours validated for the dark surface; identity is never colour-only: the legend
 * names every slice with its amount, and screen readers get tables.
 */
export default function AnalyticsCharts() {
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      {/* By category */}
      <figure className="rounded-xl border border-white/[0.08] bg-void-900 p-6 shadow-panel">
        <figcaption className="font-mono text-[0.7rem] tracking-[0.18em] text-ink-400 uppercase">Spend by category</figcaption>
        <div className="mt-4 grid items-center gap-6 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="relative mx-auto size-52" aria-hidden>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={EXAMPLE_BY_CATEGORY}
                  dataKey="amountPaise"
                  nameKey="category"
                  innerRadius="68%"
                  outerRadius="100%"
                  startAngle={90}
                  endAngle={-270}
                  stroke={SURFACE}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {EXAMPLE_BY_CATEGORY.map((slice) => (
                    <Cell key={slice.category} fill={slice.color} />
                  ))}
                </Pie>
                <Tooltip formatter={formatValue} {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-mono text-[0.6rem] tracking-[0.18em] text-ink-400 uppercase">Total</p>
              <p className="tabular mt-1 font-mono text-lg text-ink-50">{formatPaise(EXAMPLE_TOTAL_PAISE)}</p>
            </div>
          </div>

          <ul className="space-y-3" aria-hidden>
            {EXAMPLE_BY_CATEGORY.map((slice) => (
              <li key={slice.category} className="flex items-center gap-3 text-sm">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: slice.color }} />
                <span className="flex-1 text-ink-200">{slice.category}</span>
                <span className="tabular font-mono text-xs text-ink-400">{slice.percent}</span>
                <span className="tabular w-20 text-right font-mono text-ink-50">{formatPaise(slice.amountPaise)}</span>
              </li>
            ))}
          </ul>
        </div>

        <table className="sr-only">
          <caption>Example trip spending by category</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Amount</th>
              <th scope="col">Share of total</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_BY_CATEGORY.map((slice) => (
              <tr key={slice.category}>
                <th scope="row">{slice.category}</th>
                <td>{formatPaise(slice.amountPaise)}</td>
                <td>{slice.percent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>

      {/* By day */}
      <figure className="rounded-xl border border-white/[0.08] bg-void-900 p-6 shadow-panel">
        <figcaption className="font-mono text-[0.7rem] tracking-[0.18em] text-ink-400 uppercase">Spend by day</figcaption>
        <div className="mt-4 h-64" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={EXAMPLE_BY_DAY} margin={{ top: 28, right: 8, bottom: 0, left: 8 }}>
              <CartesianGrid vertical={false} stroke="rgb(255 255 255 / 0.06)" />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={{ stroke: 'rgb(255 255 255 / 0.12)' }}
                tick={{ fill: '#A6B1CB', fontSize: 12, fontFamily: 'Geist Mono, monospace' }}
              />
              <YAxis hide />
              <Tooltip
                cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
                formatter={(value) => [formatValue(value), 'Spent']}
                {...tooltipStyle}
              />
              <Bar dataKey="amountPaise" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                <LabelList
                  dataKey="amountPaise"
                  position="top"
                  formatter={formatValue}
                  style={{ fill: '#C8D0E4', fontSize: 12, fontFamily: 'Geist Mono, monospace' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-4 text-sm text-ink-400">12 Dec carries the villa booking, so it dominates the trip.</p>

        <table className="sr-only">
          <caption>Example trip spending by day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_BY_DAY.map((day) => (
              <tr key={day.day}>
                <th scope="row">{day.day}</th>
                <td>{formatPaise(day.amountPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </div>
  )
}
