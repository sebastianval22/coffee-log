import { useNavigate } from 'react-router'
import { Tabs } from '@/components/Tabs'

export type CafesTab = 'all' | 'open' | 'brands'

/** The "Cafés" section's switch: every bag, the open ones, or the brands. */
export function CafesTabs({ value, onChange }: { value: CafesTab; onChange?: (tab: CafesTab) => boolean | void }) {
  const navigate = useNavigate()
  return (
    <Tabs
      value={value}
      onChange={(tab) => {
        if (onChange?.(tab)) return // handled in place
        navigate(tab === 'brands' ? '/bags/brands' : tab === 'open' ? '/bags?tab=open' : '/bags')
      }}
      options={[
        ['all', 'Todas'],
        ['open', 'Abiertas'],
        ['brands', 'Marcas'],
      ]}
    />
  )
}
