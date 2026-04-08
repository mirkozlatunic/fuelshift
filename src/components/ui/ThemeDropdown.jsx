import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sun, Moon, Check, ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from './dropdown-menu'

const themes = [
  { key: 'light', label: 'Light', Icon: Sun },
  { key: 'dark',  label: 'Dark',  Icon: Moon },
]

export function ThemeDropdown({ dark, setDark }) {
  const current = dark ? 'dark' : 'light'
  const { Icon } = themes.find(t => t.key === current)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 12px',
            borderRadius: 10,
            border: `1.5px solid ${dark ? '#1E293B' : '#E2E8F0'}`,
            background: dark ? '#111827' : 'white',
            color: dark ? '#E2E8F0' : '#0F172A',
            fontSize: 13,
            fontWeight: 500,
            fontFamily: 'DM Sans, sans-serif',
            cursor: 'pointer',
            outline: 'none',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}
        >
          <motion.span
            key={current}
            initial={{ rotate: -30, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            style={{ display: 'flex', alignItems: 'center' }}
          >
            <Icon size={15} />
          </motion.span>
          <span>{current === 'light' ? 'Light' : 'Dark'}</span>
          <ChevronDown size={13} style={{ opacity: 0.5 }} />
        </motion.button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        style={{
          background: dark ? '#111827' : 'white',
          border: `1px solid ${dark ? '#1E293B' : '#E2E8F0'}`,
          borderRadius: 10,
          padding: 4,
          minWidth: 120,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        }}
      >
        {themes.map(({ key, label, Icon: TIcon }) => {
          const selected = current === key
          return (
            <DropdownMenuItem
              key={key}
              onClick={() => setDark(key === 'dark')}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 7,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: selected ? 600 : 400,
                fontFamily: 'DM Sans, sans-serif',
                color: selected
                  ? 'white'
                  : dark ? '#E2E8F0' : '#0F172A',
                background: selected ? '#2563EB' : 'transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <TIcon size={14} />
                <span>{label}</span>
              </div>
              {selected && <Check size={13} />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
