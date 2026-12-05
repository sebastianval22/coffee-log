import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesUpdate } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'
import { normalizeName } from '@/lib/text'

// Brands ("marcas") are stored as roasters.
export type RoasterSummary = Tables<'roaster_summary'>

const roastersKey = ['roasters'] as const
const summariesKey = [...roastersKey, 'summary'] as const
const detailKey = (id: string) => [...roastersKey, 'detail', id] as const

export function useRoasters() {
  return useQuery({
    queryKey: roastersKey,
    queryFn: async () => {
      const { data, error } = await supabase.from('roasters').select('id, name, country').order('name')
      if (error) throw error
      return data
    },
  })
}

/** Every brand with its counts, alphabetical. */
export function useRoasterSummaries() {
  return useQuery({
    queryKey: summariesKey,
    queryFn: async () => {
      const { data, error } = await supabase.from('roaster_summary').select('*').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useRoaster(id: string) {
  return useQuery({
    queryKey: detailKey(id),
    queryFn: async () => {
      const { data, error } = await supabase.from('roaster_summary').select('*').eq('id', id).maybeSingle()
      if (error) throw error
      return data
    },
  })
}

/** Returns the id of the roaster with this name (ignoring case/accents), creating it if needed. */
export function useFindOrCreateRoaster() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const findExisting = async () => {
        const { data, error } = await supabase.from('roasters').select('id, name')
        if (error) throw error
        return data.find((r) => normalizeName(r.name) === normalizeName(name))?.id
      }

      const existing = await findExisting()
      if (existing) return existing

      const { data, error } = await supabase.from('roasters').insert({ name: name.trim() }).select('id').single()
      if (error?.code === '23505') {
        // Created meanwhile (or differs only by accents/case from one we didn't have cached).
        const id = await findExisting()
        if (id) return id
      }
      if (error) throw error
      return data.id
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roastersKey }),
  })
}

export function useUpdateRoaster(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (fields: TablesUpdate<'roasters'>) => {
      const { error } = await supabase.from('roasters').update(fields).eq('id', id)
      if (error?.code === '23505') throw new Error('Ya tienes otra marca con ese nombre.')
      if (error) throw error
    },
    // Bags and visits show the brand's name.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: roastersKey }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
        queryClient.invalidateQueries({ queryKey: ['visits'] }),
        queryClient.invalidateQueries({ queryKey: ['history'] }),
      ]),
  })
}

/** Deletes a brand. Its bags and visits stay, without a brand. */
export function useDeleteRoaster() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('roasters').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: detailKey(id) })
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: roastersKey }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
        queryClient.invalidateQueries({ queryKey: ['visits'] }),
        queryClient.invalidateQueries({ queryKey: ['history'] }),
      ])
    },
  })
}
