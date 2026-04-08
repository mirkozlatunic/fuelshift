import * as React from 'react'
import { MapPin } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from './select'

export function StateSelector({ value, onValueChange, states, dark }) {
  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      indicatorPosition="right"
    >
      <SelectTrigger
        size="md"
        className="state-select-trigger"
        style={{
          width: 190,
          background: dark ? '#111827' : 'white',
          border: `1.5px solid ${dark ? '#1E293B' : '#E2E8F0'}`,
          borderRadius: 10,
          color: dark ? '#E2E8F0' : '#0F172A',
          fontSize: 13,
          fontWeight: 500,
          fontFamily: 'DM Sans, sans-serif',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          cursor: 'pointer',
          padding: '7px 12px',
          height: 'auto',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MapPin size={14} style={{ opacity: 0.5 }} />
          <SelectValue placeholder="Select state" />
        </div>
      </SelectTrigger>
      <SelectContent
        position="popper"
        style={{
          background: dark ? '#111827' : 'white',
          border: `1px solid ${dark ? '#1E293B' : '#E2E8F0'}`,
          borderRadius: 10,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          maxHeight: 280,
        }}
      >
        <SelectGroup>
          <SelectLabel
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: dark ? '#64748B' : '#94A3B8',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              padding: '8px 12px 4px',
              fontFamily: 'DM Sans, sans-serif',
            }}
          >
            US States
          </SelectLabel>
          {states.map((s) => (
            <SelectItem
              key={s.code}
              value={s.code}
              style={{
                fontSize: 13,
                fontFamily: 'DM Sans, sans-serif',
                color: dark ? '#E2E8F0' : '#0F172A',
                padding: '6px 12px',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 600, width: 24, fontSize: 11, color: dark ? '#64748B' : '#94A3B8' }}>{s.code}</span>
                <span>{s.name}</span>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: dark ? '#475569' : '#CBD5E1' }}>
                  ${s.gas.toFixed(2)} · {(s.elec * 100).toFixed(0)}¢
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
