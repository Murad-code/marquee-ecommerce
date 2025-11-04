'use client'

import React from 'react'
import { useField, FieldLabel } from '@payloadcms/ui'
import type { NumberFieldClientProps } from 'payload'

export const PricePerDayField: React.FC<NumberFieldClientProps> = ({ field, path }) => {
  const { label, required, admin } = field
  const { value, setValue } = useField<number>({ path: path || field.name })
  const fieldPath = path || field.name

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value
    if (inputValue === '' || inputValue === '.') {
      setValue(null as any)
      return
    }
    const numValue = parseFloat(inputValue)
    if (!isNaN(numValue)) {
      setValue(numValue)
    }
  }

  return (
    <div className="field-type number">
      <FieldLabel htmlFor={`field-${fieldPath}`} label={label} required={required} />
      {admin?.description && (
        <div className="field-description" style={{ marginBottom: '8px', fontSize: '14px', color: '#666' }}>
          {admin.description}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
        <span style={{ fontWeight: 500, color: '#1a1a1a', fontSize: '14px' }}>£</span>
        <div style={{ flex: 1 }}>
          <input
            id={`field-${fieldPath}`}
            type="number"
            value={value ?? ''}
            onChange={handleChange}
            min={admin?.min ?? 0}
            step={admin?.step ?? 0.01}
            placeholder={admin?.placeholder || '0.00'}
            required={required}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          />
        </div>
        <span style={{ color: '#666', fontSize: '14px' }}>per day</span>
      </div>
    </div>
  )
}

