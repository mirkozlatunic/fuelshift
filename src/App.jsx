import './App.css'
import { useState, useCallback, useMemo, useEffect } from 'react'
import { Slider } from './components/ui/slider'
import { ThemeDropdown } from './components/ui/ThemeDropdown'
import { StateSelector } from './components/ui/StateSelector'
import STATE_ENERGY_PRICES from './data/stateEnergyPrices'
import {
  Area, ComposedChart, CartesianGrid, XAxis, YAxis, Tooltip,
  ReferenceDot, ResponsiveContainer
} from 'recharts'
import { Link, Copy, Check, Minus, Plus } from 'lucide-react'

// ─── Presets ─────────────────────────────────────────────────────────────────
const PRESETS = {
  custom: {
    label: 'Custom',
    gasMiles: 250, gasPpg: 3.50, gasMpg: 28, gasPayment: 0,
    evMiles: 250, evHomeRate: 0.13, evSuperRate: 0.35, evHomePct: 80, evMpkwh: 3.5, evPayment: 0,
  },
  camry_model3: {
    label: 'Camry vs Model 3',
    gasMiles: 250, gasPpg: 3.50, gasMpg: 32, gasPayment: 450,
    evMiles: 250, evHomeRate: 0.13, evSuperRate: 0.35, evHomePct: 80, evMpkwh: 4.0, evPayment: 450,
  },
  crv_modely: {
    label: 'CR-V vs Model Y',
    gasMiles: 280, gasPpg: 3.50, gasMpg: 30, gasPayment: 530,
    evMiles: 280, evHomeRate: 0.13, evSuperRate: 0.35, evHomePct: 75, evMpkwh: 3.8, evPayment: 570,
  },
  f150_lightning: {
    label: 'F-150 vs Lightning',
    gasMiles: 350, gasPpg: 3.80, gasMpg: 20, gasPayment: 620,
    evMiles: 350, evHomeRate: 0.13, evSuperRate: 0.35, evHomePct: 85, evMpkwh: 2.3, evPayment: 780,
  },
}

const PERIODS = [
  { label: '1 yr', months: 12 },
  { label: '3 yrs', months: 36 },
  { label: '5 yrs', months: 60 },
  { label: '10 yrs', months: 120 },
]

// ─── URL sharing keys ────────────────────────────────────────────────────────
const SHARE_KEYS = [
  'gasMiles','gasPpg','gasMpg','gasPayment','gasMaintCost',
  'evMiles','evHomeRate','evSuperRate','evHomePct','evMpkwh','evPayment','evMaintCost',
]

function encodeShareURL(inputs, periodIdx, maintOn, selectedState) {
  const params = new URLSearchParams()
  SHARE_KEYS.forEach(k => params.set(k, inputs[k]))
  params.set('period', periodIdx)
  if (maintOn) params.set('maint', '1')
  if (selectedState) params.set('state', selectedState)
  return window.location.origin + window.location.pathname + '?' + params.toString()
}

function decodeShareURL() {
  const params = new URLSearchParams(window.location.search)
  if (!params.has('gasMiles')) return null
  const inputs = {}
  SHARE_KEYS.forEach(k => {
    if (params.has(k)) inputs[k] = parseFloat(params.get(k))
  })
  return {
    inputs,
    periodIdx: params.has('period') ? parseInt(params.get('period'), 10) : 2,
    maintOn: params.get('maint') === '1',
    selectedState: params.get('state') || '',
  }
}

// ─── Calc logic ───────────────────────────────────────────────────────────────
function calcMonthly(inputs, maintOn) {
  const { gasMiles, gasPpg, gasMpg, gasPayment, gasMaintCost,
          evMiles, evHomeRate, evSuperRate, evHomePct, evMpkwh, evPayment, evMaintCost } = inputs
  const milesPerMonth = gasMiles * 4.33
  const evMilesPerMonth = evMiles * 4.33
  const blendedRate = (evHomePct / 100) * evHomeRate + ((100 - evHomePct) / 100) * evSuperRate
  const gasFuel = (milesPerMonth / gasMpg) * gasPpg
  const gasMaint = maintOn ? gasMaintCost : 0
  const gasTotal = gasFuel + gasMaint + gasPayment
  const evCharging = (evMilesPerMonth / evMpkwh) * blendedRate
  const evMaint = maintOn ? evMaintCost : 0
  const evTotal = evCharging + evMaint + evPayment
  const costPerMileGas = gasPpg / gasMpg
  const costPerMileEv = blendedRate / evMpkwh
  return { gasFuel, gasMaint, gasTotal, evCharging, evMaint, evTotal, costPerMileGas, costPerMileEv }
}

function buildChartData(monthly, periodMonths) {
  const data = []
  let gasCum = 0, evCum = 0
  let crossoverMonth = null

  for (let m = 1; m <= periodMonths; m++) {
    const prevGasCum = gasCum, prevEvCum = evCum
    gasCum += monthly.gasTotal
    evCum += monthly.evTotal
    if (crossoverMonth === null) {
      if (prevEvCum > prevGasCum && evCum <= gasCum) crossoverMonth = m
    }
    data.push({ month: m, gas: Math.round(gasCum), ev: Math.round(evCum), diff: Math.round(gasCum - evCum) })
  }
  return { data, crossoverMonth }
}

// ─── SliderInput ──────────────────────────────────────────────────────────────
function StepperBtn({ onClick, dark, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 24, height: 24, borderRadius: 6, border: 'none',
        background: dark ? '#334155' : '#E2E8F0',
        color: dark ? '#94A3B8' : '#64748B',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', padding: 0, flexShrink: 0,
      }}
    >{children}</button>
  )
}

function SliderInput({ label, value, min, max, step = 1, prefix = '', suffix = '', onChange, dark }) {
  const bg = dark ? '#1E293B' : '#F1F5F9'
  const border = dark ? '#334155' : '#E2E8F0'
  const textColor = dark ? '#E2E8F0' : '#0F172A'
  const mutedColor = dark ? '#64748B' : '#94A3B8'

  const clamp = (v) => Math.min(max, Math.max(min, parseFloat(v.toFixed(10))))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {label && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: mutedColor, minWidth: 0 }}>{label}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: bg, borderRadius: 8, padding: '3px 6px', border: `1px solid ${border}`, flexShrink: 0 }}>
            <StepperBtn onClick={() => onChange(clamp(value - step))} dark={dark}><Minus size={12} /></StepperBtn>
            {prefix && <span style={{ fontSize: 12, color: mutedColor }}>{prefix}</span>}
            <input
              type="number" inputMode="decimal" value={value} min={min} max={max} step={step}
              onChange={e => onChange(clamp(parseFloat(e.target.value) || min))}
              style={{ width: 54, background: 'transparent', border: 'none', outline: 'none', fontSize: 13, fontWeight: 600, color: textColor, textAlign: 'right', fontFamily: 'DM Sans, sans-serif' }}
            />
            {suffix && <span style={{ fontSize: 12, color: mutedColor }}>{suffix}</span>}
            <StepperBtn onClick={() => onChange(clamp(value + step))} dark={dark}><Plus size={12} /></StepperBtn>
          </div>
        </div>
      )}
      {label && (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: mutedColor }}>{prefix}{min}{suffix}</span>
          <span style={{ fontSize: 11, fontWeight: 500, color: mutedColor }}>{prefix}{max}{suffix}</span>
        </div>
      )}
      <Slider
        min={min} max={max} step={step}
        value={[value]}
        onValueChange={([v]) => onChange(v)}
      />
    </div>
  )
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label, dark }) => {
  if (!active || !payload?.length) return null
  const gas = payload.find(p => p.dataKey === 'gas')
  const ev = payload.find(p => p.dataKey === 'ev')
  const diff = gas && ev ? gas.value - ev.value : 0
  return (
    <div style={{
      background: dark ? '#1E293B' : 'white',
      border: `1px solid ${dark ? '#334155' : '#E2E8F0'}`,
      borderRadius: 12, padding: '12px 16px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.15)', fontSize: 13,
    }}>
      <div style={{ fontWeight: 700, marginBottom: 8, color: dark ? '#F8FAFC' : '#0F172A', fontFamily: 'Syne, sans-serif' }}>Month {label}</div>
      {gas && <div style={{ color: '#F59E0B', marginBottom: 4 }}>⛽ Gas: ${gas.value.toLocaleString()}</div>}
      {ev && <div style={{ color: '#2563EB', marginBottom: 4 }}>⚡ EV: ${ev.value.toLocaleString()}</div>}
      <div style={{ borderTop: `1px solid ${dark ? '#334155' : '#F1F5F9'}`, paddingTop: 6, marginTop: 4 }}>
        <span style={{ color: diff >= 0 ? '#10B981' : '#EF4444', fontWeight: 600 }}>
          {diff >= 0 ? '▼ EV saves' : '▲ EV costs extra'} ${Math.abs(diff).toLocaleString()}
        </span>
      </div>
    </div>
  )
}

const CrossoverDot = (props) => {
  const { cx, cy } = props
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill="#10B981" fillOpacity={0.15} />
      <circle cx={cx} cy={cy} r={7} fill="#10B981" />
      <circle cx={cx} cy={cy} r={3} fill="white" />
    </g>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const shared = useMemo(() => decodeShareURL(), [])
  const [dark, setDark] = useState(false)
  const [activePreset, setActivePreset] = useState('custom')
  const [periodIdx, setPeriodIdx] = useState(shared?.periodIdx ?? 2)
  const [maintOn, setMaintOn] = useState(shared?.maintOn ?? false)
  const [tableOpen, setTableOpen] = useState(false)
  const [selectedState, setSelectedState] = useState(shared?.selectedState ?? '')
  const [inputs, setInputs] = useState({ ...PRESETS.custom, gasMaintCost: 100, evMaintCost: 50, ...(shared?.inputs ?? {}) })
  const [linkCopied, setLinkCopied] = useState(false)
  const [summaryCopied, setSummaryCopied] = useState(false)

  useEffect(() => {
    if (shared) {
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [shared])

  useEffect(() => {
    document.body.classList.toggle('dark', dark)
  }, [dark])

  const set = useCallback((key) => (val) => {
    setInputs(prev => {
      const next = { ...prev, [key]: val }
      if (key === 'gasMiles') next.evMiles = val
      return next
    })
    if (!['gasMaintCost', 'evMaintCost'].includes(key)) setActivePreset('custom')
  }, [])

  const applyPreset = (key) => {
    setInputs(prev => ({ ...prev, ...PRESETS[key] }))
    setActivePreset(key)
  }

  const handleStateChange = (code) => {
    setSelectedState(code)
    const state = STATE_ENERGY_PRICES.find(s => s.code === code)
    if (state) {
      setInputs(prev => ({
        ...prev,
        gasPpg: state.gas,
        evHomeRate: state.elec,
      }))
      setActivePreset('custom')
    }
  }

  const months = PERIODS[periodIdx].months
  const monthly = useMemo(() => calcMonthly(inputs, maintOn), [inputs, maintOn])
  const { data: chartData, crossoverMonth } = useMemo(() => buildChartData(monthly, months), [monthly, months])

  const totalGas = monthly.gasTotal * months
  const totalEv = monthly.evTotal * months
  const savings = totalGas - totalEv
  const freeMths = savings > 0 ? (savings / monthly.evTotal).toFixed(1) : null

  // Break-even: EV has higher payment but lower running costs
  const breakEven = useMemo(() => {
    const evRunning = monthly.evCharging + (maintOn ? inputs.evMaintCost : 0)
    const gasRunning = monthly.gasFuel + (maintOn ? inputs.gasMaintCost : 0)
    const evPaymentVal = inputs.evPayment
    const gasPaymentVal = inputs.gasPayment
    const evMonthly = evRunning + evPaymentVal
    const gasMonthly = gasRunning + gasPaymentVal
    if (evPaymentVal <= gasPaymentVal && evRunning <= gasRunning) return null // EV is just cheaper, no break-even needed
    if (evMonthly >= gasMonthly) {
      return { breaksEven: false }
    }
    // EV has higher payment but lower total — find cumulative crossover
    // We already have crossoverMonth from the chart
    if (crossoverMonth) {
      const monthlySaving = gasMonthly - evMonthly
      return { breaksEven: true, month: crossoverMonth, monthlySaving }
    }
    // No crossover in the period but EV is cheaper monthly — saves from month 1
    const monthlySaving = gasMonthly - evMonthly
    if (monthlySaving > 0) return { breaksEven: true, month: 1, monthlySaving }
    return { breaksEven: false }
  }, [monthly, inputs, maintOn, crossoverMonth])

  const handleShareLink = async () => {
    const url = encodeShareURL(inputs, periodIdx, maintOn, selectedState)
    await navigator.clipboard.writeText(url)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const handleCopySummary = async () => {
    const stateName = selectedState
      ? STATE_ENERGY_PRICES.find(s => s.code === selectedState)?.name
      : null
    const locationPart = stateName ? ` in ${stateName}` : ''
    const summary = `Over ${PERIODS[periodIdx].label}, driving ${inputs.gasMiles} miles/week${locationPart}: EV costs $${Math.round(totalEv).toLocaleString()} vs Gas costs $${Math.round(totalGas).toLocaleString()}. ${savings >= 0 ? `You'd save $${Math.round(savings).toLocaleString()} with an EV.` : `Gas would save you $${Math.round(Math.abs(savings)).toLocaleString()}.`}`
    await navigator.clipboard.writeText(summary)
    setSummaryCopied(true)
    setTimeout(() => setSummaryCopied(false), 2000)
  }

  const fmt = (n) => '$' + Math.round(n).toLocaleString()
  const fmtPer = (n) => '$' + n.toFixed(4)

  const visibleData = useMemo(() => {
    if (months <= 36) return chartData
    const step = Math.ceil(months / 60)
    return chartData.filter((_, i) => i % step === 0 || i === chartData.length - 1)
  }, [chartData, months])

  const text = dark ? '#E2E8F0' : '#0F172A'
  const muted = dark ? '#64748B' : '#94A3B8'
  const border = dark ? '#1E293B' : '#F1F5F9'
  const cardBg = dark ? '#111827' : 'white'
  const inputBg = dark ? '#1E293B' : '#F1F5F9'
  const inputBorder = dark ? '#334155' : '#E2E8F0'

  const cardStyle = {
    background: cardBg,
    borderRadius: 16,
    boxShadow: dark
      ? '0 1px 3px rgba(0,0,0,0.4), 0 4px 16px rgba(0,0,0,0.25)'
      : '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.05)',
    transition: 'background 0.3s ease',
  }

  const btnBase = {
    fontFamily: 'DM Sans, sans-serif',
    cursor: 'pointer',
    transition: 'all 0.18s ease',
    border: '1.5px solid',
  }

  return (
    <div style={{ minHeight: '100vh', transition: 'background 0.3s, color 0.3s' }}>
      {/* Header */}
      <header style={{
        background: dark ? '#0D1424' : 'white',
        borderBottom: `1px solid ${border}`,
        position: 'sticky', top: 0, zIndex: 50,
        boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
        transition: 'background 0.3s ease',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 11,
              background: 'linear-gradient(135deg, #2563EB 0%, #10B981 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
              boxShadow: '0 2px 8px rgba(37,99,235,0.35)',
            }}>⚡</div>
            <div>
              <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 20, fontWeight: 800, letterSpacing: '-0.5px', lineHeight: 1, color: text }}>FuelShift</div>
              <div style={{ fontSize: 11, color: muted, lineHeight: 1.3 }}>EV vs Gas Cost Calculator</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StateSelector
              value={selectedState}
              onValueChange={handleStateChange}
              states={STATE_ENERGY_PRICES}
              dark={dark}
            />
            <ThemeDropdown dark={dark} setDark={setDark} />
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '28px 16px 72px' }}>

        {/* Presets */}
        <section style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: muted, textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 10 }}>Quick Compare</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {Object.entries(PRESETS).map(([key, p]) => {
              const active = activePreset === key
              return (
                <button key={key} onClick={() => applyPreset(key)} style={{
                  ...btnBase,
                  padding: '8px 16px', borderRadius: 10,
                  borderColor: active ? '#2563EB' : border,
                  background: active ? '#2563EB' : cardBg,
                  color: active ? 'white' : text,
                  fontSize: 13, fontWeight: 500,
                  boxShadow: active ? '0 2px 8px rgba(37,99,235,0.3)' : 'none',
                }}>{p.label}</button>
              )
            })}
          </div>
        </section>

        {/* Period + Maintenance */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 24, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: muted, textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 8 }}>Time Period</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {PERIODS.map((p, i) => {
                const active = i === periodIdx
                return (
                  <button key={i} onClick={() => setPeriodIdx(i)} style={{
                    ...btnBase,
                    padding: '7px 14px', borderRadius: 9,
                    borderColor: active ? '#2563EB' : border,
                    background: active ? '#2563EB' : cardBg,
                    color: active ? 'white' : text,
                    fontSize: 13, fontWeight: 500,
                  }}>{p.label}</button>
                )
              })}
            </div>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: text }}>Include Maintenance</span>
            <label className="toggle-switch">
              <input type="checkbox" checked={maintOn} onChange={e => setMaintOn(e.target.checked)} />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>

        {/* Input cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 24 }}>
          {/* Gas card */}
          <div style={{ ...cardStyle, padding: 24, border: `1.5px solid ${border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#F59E0B20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⛽</div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: text, fontFamily: 'Syne, sans-serif' }}>Gas Vehicle</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <SliderInput label="Miles per week" value={inputs.gasMiles} min={50} max={1000} step={10} suffix=" mi" onChange={set('gasMiles')} dark={dark} />
              <SliderInput label="Gas price per gallon" value={inputs.gasPpg} min={2} max={8} step={0.05} prefix="$" onChange={set('gasPpg')} dark={dark} />
              <SliderInput label="Fuel efficiency" value={inputs.gasMpg} min={10} max={60} step={1} suffix=" MPG" onChange={set('gasMpg')} dark={dark} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: muted }}>Monthly car payment</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: inputBg, borderRadius: 8, padding: '8px 12px', border: `1px solid ${inputBorder}` }}>
                  <span style={{ color: muted, fontSize: 14 }}>$</span>
                  <input type="number" inputMode="decimal" value={inputs.gasPayment} min={0} max={3000}
                    onChange={e => set('gasPayment')(parseFloat(e.target.value) || 0)}
                    style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%', fontSize: 14, fontWeight: 600, color: text, fontFamily: 'DM Sans, sans-serif' }} />
                </div>
              </div>
              {maintOn && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: muted }}>Maintenance / month</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: inputBg, borderRadius: 8, padding: '8px 12px', border: `1px solid ${inputBorder}` }}>
                    <span style={{ color: muted, fontSize: 14 }}>$</span>
                    <input type="number" inputMode="decimal" value={inputs.gasMaintCost} min={0} max={1000}
                      onChange={e => set('gasMaintCost')(parseFloat(e.target.value) || 0)}
                      style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%', fontSize: 14, fontWeight: 600, color: text, fontFamily: 'DM Sans, sans-serif' }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* EV card */}
          <div style={{ ...cardStyle, padding: 24, border: `1.5px solid ${border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#2563EB20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>⚡</div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: text, fontFamily: 'Syne, sans-serif' }}>Electric Vehicle</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <SliderInput label="Miles per week" value={inputs.evMiles} min={50} max={1000} step={10} suffix=" mi" onChange={set('evMiles')} dark={dark} />
              <SliderInput label="Home charging rate" value={inputs.evHomeRate} min={0.05} max={0.50} step={0.01} prefix="$" suffix="/kWh" onChange={set('evHomeRate')} dark={dark} />
              <SliderInput label="Public / Supercharger rate" value={inputs.evSuperRate} min={0.10} max={1.00} step={0.01} prefix="$" suffix="/kWh" onChange={set('evSuperRate')} dark={dark} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: muted }}>Home: {inputs.evHomePct}%</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: muted }}>Public: {100 - inputs.evHomePct}%</span>
                </div>
                <SliderInput value={inputs.evHomePct} min={0} max={100} step={5} suffix="%" onChange={set('evHomePct')} dark={dark} />
              </div>
              <SliderInput label="Vehicle efficiency" value={inputs.evMpkwh} min={1} max={6} step={0.1} suffix=" mi/kWh" onChange={set('evMpkwh')} dark={dark} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: muted }}>Monthly car payment</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: inputBg, borderRadius: 8, padding: '8px 12px', border: `1px solid ${inputBorder}` }}>
                  <span style={{ color: muted, fontSize: 14 }}>$</span>
                  <input type="number" inputMode="decimal" value={inputs.evPayment} min={0} max={3000}
                    onChange={e => set('evPayment')(parseFloat(e.target.value) || 0)}
                    style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%', fontSize: 14, fontWeight: 600, color: text, fontFamily: 'DM Sans, sans-serif' }} />
                </div>
              </div>
              {maintOn && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: muted }}>Maintenance / month</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: inputBg, borderRadius: 8, padding: '8px 12px', border: `1px solid ${inputBorder}` }}>
                    <span style={{ color: muted, fontSize: 14 }}>$</span>
                    <input type="number" inputMode="decimal" value={inputs.evMaintCost} min={0} max={1000}
                      onChange={e => set('evMaintCost')(parseFloat(e.target.value) || 0)}
                      style={{ background: 'transparent', border: 'none', outline: 'none', width: '100%', fontSize: 14, fontWeight: 600, color: text, fontFamily: 'DM Sans, sans-serif' }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div style={{ ...cardStyle, padding: 24, marginBottom: 24, border: `1.5px solid ${border}` }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', marginBottom: 20 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: text, fontFamily: 'Syne, sans-serif' }}>
                Cumulative Cost Over Time
              </h2>
              <div style={{ fontSize: 13, color: muted, marginTop: 5 }}>
                {crossoverMonth
                  ? `⚡ EV breaks even at month ${crossoverMonth} (${Math.floor(crossoverMonth / 12)}y ${crossoverMonth % 12}m)`
                  : savings > 0
                    ? '⚡ EV is cheaper throughout this entire period'
                    : '⛽ Gas is cheaper throughout this entire period'
                }
              </div>
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 16, alignItems: 'center', fontSize: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 24, height: 3, borderRadius: 2, background: '#F59E0B' }} />
                <span style={{ color: muted }}>Gas</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 24, height: 3, borderRadius: 2, background: '#2563EB' }} />
                <span style={{ color: muted }}>EV</span>
              </div>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: 320 }}>
              <ResponsiveContainer width="100%" height={320}>
                <ComposedChart data={visibleData} margin={{ top: 12, right: 16, bottom: 0, left: 10 }}>
                  <defs>
                    <linearGradient id="gasGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="evGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1E293B' : '#F1F5F9'} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: muted }}
                    tickLine={false}
                    axisLine={{ stroke: dark ? '#1E293B' : '#E2E8F0' }}
                    tickFormatter={v => `M${v}`}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: muted }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={v => `$${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
                    width={52}
                  />
                  <Tooltip content={<CustomTooltip dark={dark} />} />
                  <Area type="monotone" dataKey="gas" stroke="#F59E0B" strokeWidth={2.5}
                    fill="url(#gasGrad)" dot={false} activeDot={{ r: 5, fill: '#F59E0B', strokeWidth: 0 }} />
                  <Area type="monotone" dataKey="ev" stroke="#2563EB" strokeWidth={2.5}
                    fill="url(#evGrad)" dot={false} activeDot={{ r: 5, fill: '#2563EB', strokeWidth: 0 }} />
                  {crossoverMonth && chartData.find(d => d.month === crossoverMonth) && (
                    <ReferenceDot
                      x={crossoverMonth}
                      y={chartData.find(d => d.month === crossoverMonth).ev}
                      shape={<CrossoverDot />}
                      label={{ value: 'Breakeven', position: 'top', fontSize: 11, fill: '#10B981', fontWeight: 600, fontFamily: 'Syne, sans-serif' }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Summary */}
        <section style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16, color: text, fontFamily: 'Syne, sans-serif' }}>
            Summary — {PERIODS[periodIdx].label}
          </h2>

          {/* Hero savings */}
          <div style={{
            ...cardStyle,
            padding: '22px 28px', marginBottom: 14,
            border: `2px solid ${savings >= 0 ? '#10B98140' : '#EF444440'}`,
            background: dark
              ? (savings >= 0 ? '#071810' : '#180707')
              : (savings >= 0 ? '#F0FDF4' : '#FFF5F5'),
          }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: muted, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
              {savings >= 0 ? 'EV Saves You' : 'EV Costs Extra'}
            </div>
            <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 42, fontWeight: 800, color: savings >= 0 ? '#10B981' : '#EF4444', lineHeight: 1, letterSpacing: '-1px' }}>
              {fmt(Math.abs(savings))}
            </div>
            <div style={{ fontSize: 13, color: muted, marginTop: 8 }}>
              over {PERIODS[periodIdx].label}
              {freeMths && ` · equivalent to ${freeMths} free months of EV driving`}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              <button onClick={handleShareLink} style={{
                ...btnBase, padding: '7px 14px', borderRadius: 9, fontSize: 13, fontWeight: 500,
                borderColor: dark ? '#334155' : '#E2E8F0', background: cardBg, color: text,
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {linkCopied ? <Check size={14} color="#10B981" /> : <Link size={14} />}
                {linkCopied ? 'Link Copied!' : 'Share Results'}
              </button>
              <button onClick={handleCopySummary} style={{
                ...btnBase, padding: '7px 14px', borderRadius: 9, fontSize: 13, fontWeight: 500,
                borderColor: dark ? '#334155' : '#E2E8F0', background: cardBg, color: text,
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {summaryCopied ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                {summaryCopied ? 'Copied!' : 'Copy Summary'}
              </button>
            </div>
          </div>

          {/* Break-Even Timeline */}
          {breakEven && (
            <div style={{
              ...cardStyle,
              padding: '16px 22px', marginBottom: 14,
              border: `1.5px solid ${breakEven.breaksEven ? '#2563EB40' : '#F59E0B40'}`,
              background: dark
                ? (breakEven.breaksEven ? '#0B1628' : '#1A1308')
                : (breakEven.breaksEven ? '#EFF6FF' : '#FFFBEB'),
              display: 'flex', alignItems: 'center', gap: 12,
            }}>
              <span style={{ fontSize: 22 }}>{breakEven.breaksEven ? '⏱' : '⚠'}</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: text }}>
                  {breakEven.breaksEven
                    ? `Your EV breaks even after ${breakEven.month} month${breakEven.month !== 1 ? 's' : ''}, then saves you ${fmt(breakEven.monthlySaving)}/month after that`
                    : `EV doesn't break even within ${PERIODS[periodIdx].label} — gas stays cheaper over this period`
                  }
                </div>
                {breakEven.breaksEven && (
                  <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>
                    Total savings after {months} months: {fmt(Math.abs(savings))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            {[
              { label: 'Total Gas Cost', value: fmt(totalGas), color: '#F59E0B' },
              { label: 'Total EV Cost', value: fmt(totalEv), color: '#2563EB' },
              { label: 'Monthly Gas Avg', value: fmt(monthly.gasTotal), sub: '/ month', color: '#F59E0B' },
              { label: 'Monthly EV Avg', value: fmt(monthly.evTotal), sub: '/ month', color: '#2563EB' },
              { label: 'Gas Cost / Mile', value: fmtPer(monthly.costPerMileGas), color: '#94A3B8' },
              { label: 'EV Cost / Mile', value: fmtPer(monthly.costPerMileEv), color: '#94A3B8' },
              ...(freeMths ? [{ label: 'Free Months', value: freeMths + ' mo', color: '#10B981' }] : []),
            ].map(({ label, value, sub, color }) => (
              <div key={label} style={{
                ...cardStyle,
                padding: '14px 18px',
                border: `1.5px solid ${color}28`,
              }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{label}</div>
                <div style={{ fontFamily: 'Syne, sans-serif', fontSize: 20, fontWeight: 700, color, lineHeight: 1.1 }}>{value}</div>
                {sub && <div style={{ fontSize: 11, color: muted, marginTop: 3 }}>{sub}</div>}
              </div>
            ))}
          </div>
        </section>

        {/* Breakdown table */}
        <div style={{ ...cardStyle, border: `1.5px solid ${border}`, overflow: 'hidden' }}>
          <button
            onClick={() => setTableOpen(o => !o)}
            style={{
              width: '100%', padding: '16px 24px',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'transparent', border: 'none',
              cursor: 'pointer', color: text, fontFamily: 'DM Sans, sans-serif',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 16 }}>📊</span>
              <span style={{ fontSize: 16, fontWeight: 700, fontFamily: 'Syne, sans-serif', color: text }}>Monthly Breakdown</span>
              <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: dark ? '#1E293B' : '#F1F5F9', color: muted }}>
                {months} rows
              </span>
            </div>
            <span style={{
              fontSize: 12, color: muted,
              transition: 'transform 0.25s ease',
              display: 'inline-block',
              transform: tableOpen ? 'rotate(180deg)' : 'none',
            }}>▼</span>
          </button>

          {tableOpen && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, minWidth: 680 }}>
                <thead>
                  <tr style={{ background: dark ? '#1E293B' : '#F8FAFC' }}>
                    {['Month', 'Gas Fuel', 'Gas Maint.', 'Gas Total', 'EV Charging', 'EV Maint.', 'EV Total', 'Cum. Diff'].map(h => (
                      <th key={h} style={{
                        padding: '10px 14px', textAlign: 'right',
                        fontWeight: 600, color: muted,
                        textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: 10,
                        borderBottom: `1px solid ${border}`,
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((row, i) => {
                    const isCrossover = crossoverMonth === row.month
                    return (
                      <tr key={i} style={{
                        background: isCrossover
                          ? (dark ? '#071810' : '#F0FDF4')
                          : i % 2 === 0 ? 'transparent' : (dark ? '#0D1424' : '#FAFBFC'),
                        borderBottom: `1px solid ${dark ? '#1E293B' : '#F8FAFC'}`,
                      }}>
                        <td style={{ padding: '7px 14px', textAlign: 'right', fontWeight: 600, color: isCrossover ? '#10B981' : muted }}>
                          {isCrossover ? '⚡ ' : ''}{row.month}
                        </td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', color: '#F59E0B' }}>{fmt(monthly.gasFuel)}</td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', color: muted }}>{fmt(maintOn ? inputs.gasMaintCost : 0)}</td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', fontWeight: 600, color: '#F59E0B' }}>{fmt(monthly.gasTotal)}</td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', color: '#2563EB' }}>{fmt(monthly.evCharging)}</td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', color: muted }}>{fmt(maintOn ? inputs.evMaintCost : 0)}</td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', fontWeight: 600, color: '#2563EB' }}>{fmt(monthly.evTotal)}</td>
                        <td style={{ padding: '7px 14px', textAlign: 'right', fontWeight: 700, color: row.diff >= 0 ? '#10B981' : '#EF4444' }}>
                          {row.diff >= 0 ? '+' : ''}{fmt(row.diff)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ marginTop: 40, textAlign: 'center', fontSize: 12, color: muted }}>
          All calculations are estimates. Actual costs vary by location, driving habits, and vehicle.
        </div>
      </main>
    </div>
  )
}
