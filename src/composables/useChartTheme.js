import { computed } from 'vue'
import { useTheme } from 'vuetify'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from 'chart.js'

let registered = false

const alpha = (hex, opacity) => {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${opacity})`
}

const registerCharts = () => {
  if (registered) return
  Chart.register(
    BarElement,
    LineElement,
    PointElement,
    ArcElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
    Filler
  )
  Chart.defaults.font.family = "'Product Sans', Roboto, sans-serif"
  registered = true
}

export const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(Number(value) || 0)

export const formatRupiahCompact = (value) =>
  `Rp${new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(Number(value) || 0)}`

export function useChartTheme() {
  registerCharts()

  const theme = useTheme()

  const colors = computed(() => {
    const { colors: palette, dark } = theme.current.value
    return {
      dark,
      primary: palette.primary,
      secondary: palette.secondary,
      surface: palette.surface,
      text: dark ? '#c5c7cb' : '#3b4256',
      grid: dark ? alpha('#ffffff', 0.12) : alpha('#000000', 0.08),
      bar: alpha(palette.primary, 0.85),
      barHover: palette.primary,
      series: [
        palette.primary,
        dark ? '#4f9dff' : '#4f9dff',
        '#29c770',
        '#ffa726',
        '#ff4081',
        '#9067c6',
        '#26c6da',
        '#8d6e63'
      ]
    }
  })

  const baseOptions = computed(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: false,
        labels: {
          color: colors.value.text,
          usePointStyle: true,
          boxWidth: 8
        }
      },
      tooltip: {
        backgroundColor: colors.value.surface,
        titleColor: colors.value.text,
        bodyColor: colors.value.text,
        borderColor: colors.value.grid,
        borderWidth: 1,
        padding: 10,
        displayColors: false,
        callbacks: {
          label: (context) => {
            const parsed = context.parsed
            const value = typeof parsed === 'number' ? parsed : parsed.y ?? parsed.x ?? 0
            return formatRupiah(value)
          }
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: colors.value.text, maxRotation: 0, autoSkipPadding: 12 },
        border: { color: colors.value.grid }
      },
      y: {
        beginAtZero: true,
        grid: { color: colors.value.grid },
        ticks: {
          color: colors.value.text,
          callback: (value) => formatRupiahCompact(value)
        },
        border: { display: false }
      }
    }
  }))

  return { colors, baseOptions }
}
