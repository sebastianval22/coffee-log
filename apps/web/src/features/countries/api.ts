import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Tables } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type Country = Tables<'countries'>

/** Every country (ISO 3166-1), coffee producers first, then alphabetical. Fixed data: fetched once. */
export function useCountries() {
  return useQuery({
    queryKey: ['countries'],
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('countries').select('*')
      if (error) throw error
      return data.sort((a, b) => Number(b.coffee) - Number(a.coffee) || a.name.localeCompare(b.name, 'es'))
    },
  })
}

/** Code → country, for showing names of stored codes. */
export function useCountryIndex() {
  const { data } = useCountries()
  return useMemo(() => new Map((data ?? []).map((c) => [c.code, c])), [data])
}

/** 🇧🇷 from "BR" (regional indicator letters). */
export function flag(code: string) {
  return String.fromCodePoint(...[...code.toUpperCase()].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65))
}

/** "Brasil, Colombia" for a list of codes (codes not loaded yet are shown as is). */
export function countryNames(codes: readonly string[] | null | undefined, index: Map<string, Country>) {
  return (codes ?? []).map((c) => index.get(c)?.name ?? c).join(', ')
}
