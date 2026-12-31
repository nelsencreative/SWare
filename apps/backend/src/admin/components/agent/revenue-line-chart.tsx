"use client"

import { useMemo } from "react"
import {
  formatCompactCurrency,
  formatCurrencyValue,
  type RevenuePoint,
} from "../../lib/agent-api"

type RevenueLineChartProps = {
  points: RevenuePoint[]
  currencyCode: string
  height?: number
}

const WIDTH = 760
const PADDING = { top: 18, right: 18, bottom: 34, left: 70 }

const smoothPath = (coords: Array<{ x: number; y: number }>): string => {
  if (!coords.length) return ""
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`
  let path = `M ${coords[0].x} ${coords[0].y}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] ?? coords[i]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[i + 2] ?? p2
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`
  }
  return path
}

const RevenueLineChart = ({
  points,
  currencyCode,
  height = 260,
}: RevenueLineChartProps) => {
  const chart = useMemo(() => {
    const safePoints = points.length
      ? points
      : [{ label: "-", date: "-", revenue: 0 }]
    const maxValue = Math.max(...safePoints.map((point) => point.revenue), 0)
    const topValue = maxValue > 0 ? maxValue * 1.15 : 1
    const innerWidth = WIDTH - PADDING.left - PADDING.right
    const innerHeight = height - PADDING.top - PADDING.bottom
    const step =
      safePoints.length > 1 ? innerWidth / (safePoints.length - 1) : 0

    const coords = safePoints.map((point, index) => ({
      x:
        safePoints.length > 1
          ? PADDING.left + step * index
          : PADDING.left + innerWidth / 2,
      y: PADDING.top + innerHeight - (point.revenue / topValue) * innerHeight,
    }))

    const line = smoothPath(coords)
    const area = `${line} L ${coords[coords.length - 1].x} ${
      PADDING.top + innerHeight
    } L ${coords[0].x} ${PADDING.top + innerHeight} Z`

    const gridValues = [0, 0.25, 0.5, 0.75, 1].map(
      (ratio) => topValue * ratio
    )

    const labelStep =
      safePoints.length > 12 ? Math.ceil(safePoints.length / 8) : 1
    const labelIndexes = safePoints
      .map((_, index) => index)
      .filter(
        (index) =>
          index % labelStep === 0 || index === safePoints.length - 1
      )

    return {
      safePoints,
      coords,
      line,
      area,
      gridValues,
      labelIndexes,
      innerHeight,
      baseline: PADDING.top + innerHeight,
    }
  }, [points, height])

  return (
    <div className="w-full" data-testid="revenue-line-chart">
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={`Grafik pendapatan ${currencyCode}`}
      >
        <defs>
          <linearGradient id="revenueGreenFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c55e" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {chart.gridValues.map((value, index) => {
          const ratio = index / (chart.gridValues.length - 1)
          const y =
            PADDING.top + chart.innerHeight - ratio * chart.innerHeight
          return (
            <g key={index}>
              <line
                x1={PADDING.left}
                x2={WIDTH - PADDING.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-ui-border-base"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={PADDING.left - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-ui-fg-subtle text-[10px]"
              >
                {formatCompactCurrency(value, currencyCode)}
              </text>
            </g>
          )
        })}

        <path d={chart.area} fill="url(#revenueGreenFill)" />
        <path
          d={chart.line}
          fill="none"
          stroke="#16a34a"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          data-testid="revenue-line-path"
        />

        {chart.coords.map((coord, index) => {
          const point = chart.safePoints[index]
          return (
            <g key={`${point.date}-${index}`}>
              <circle
                cx={coord.x}
                cy={coord.y}
                r={index === chart.coords.length - 1 ? 4.2 : 3}
                fill="#16a34a"
                stroke="#ffffff"
                strokeWidth="1.4"
              >
                <title>{`${point.label}: ${formatCurrencyValue(
                  point.revenue,
                  currencyCode
                )}`}</title>
              </circle>
            </g>
          )
        })}

        {chart.labelIndexes.map((index) => {
          const coord = chart.coords[index]
          const point = chart.safePoints[index]
          const anchor =
            index === 0
              ? "start"
              : index === chart.safePoints.length - 1
                ? "end"
                : "middle"
          return (
            <text
              key={`${point.date}-label-${index}`}
              x={coord.x}
              y={chart.baseline + 20}
              textAnchor={anchor}
              className="fill-ui-fg-subtle text-[10px]"
            >
              {point.label}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

export default RevenueLineChart
