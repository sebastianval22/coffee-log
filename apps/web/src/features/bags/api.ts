import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { dateRange, type Filters } from '@/features/search/filters'
import type { Enums, Tables, TablesInsert, TablesUpdate } from '@/lib/database.types'
import type { ProcessedPhoto } from '@/lib/image'
import { createWithPhoto, deletePhoto, updateWithPhoto, type NewPhoto } from '@/lib/photos'
import { supabase } from '@/lib/supabase'

export type BagSummary = Tables<'bag_summary'>
export type BagFields = Omit<TablesInsert<'bags'>, 'id' | 'user_id' | 'photo_path' | 'search' | 'search_text' | 'coffee_id'> & {
  /** Omitted on insert: the bag starts a coffee of its own. */
  coffee_id?: string
}

export const bagKeys = {
  all: ['bags'] as const,
  search: (filters: Filters, onlyOpen: boolean) => [...bagKeys.all, 'search', filters, onlyOpen] as const,
  open: () => [...bagKeys.all, 'open'] as const,
  detail: (id: string) => [...bagKeys.all, 'detail', id] as const,
  coffee: (coffeeId: string) => [...bagKeys.all, 'coffee', coffeeId] as const,
  byRoaster: (roasterId: string) => [...bagKeys.all, 'roaster', roasterId] as const,
  everything: () => [...bagKeys.all, 'everything'] as const,
}

/** Bags changed: refresh every bag list, and the brand counts built from them. */
function invalidateBags(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: bagKeys.all }),
    queryClient.invalidateQueries({ queryKey: ['roasters'] }),
  ])
}

/** "Cafés": text search (accent/typo tolerant, server side) plus filters and sorting. */
export function useBagSearch(filters: Filters, onlyOpen: boolean) {
  return useQuery({
    queryKey: bagKeys.search(filters, onlyOpen),
    placeholderData: (previous) => previous, // keep the grid while a new search loads
    queryFn: async () => {
      let query = supabase.rpc('search_bags', { q: filters.q }).select('*')
      if (onlyOpen) query = query.is('finished_at', null)
      if (filters.process) query = query.eq('process', filters.process as Enums<'process_t'>)
      if (filters.roast) query = query.eq('roast_level', filters.roast as Enums<'roast_t'>)
      if (filters.min) query = query.gte('rating', Number(filters.min))
      const { start, end } = dateRange(filters)
      if (start) query = query.gte('opened_at', start)
      if (end) query = query.lt('opened_at', end)
      if (filters.sort === 'rating') query = query.order('rating', { ascending: false, nullsFirst: false })
      const { data, error } = await query.order('opened_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

/** Bags not finished yet, most recently opened first ("Abiertas ahora"). */
export function useOpenBags() {
  return useQuery({
    queryKey: bagKeys.open(),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bag_summary')
        .select('*')
        .is('finished_at', null)
        .order('opened_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useBag(id: string) {
  return useQuery({
    queryKey: bagKeys.detail(id),
    enabled: Boolean(id),
    queryFn: async () => {
      const { data, error } = await supabase.from('bag_summary').select('*').eq('id', id).maybeSingle()
      if (error) throw error
      return data
    },
  })
}

/** Every bag, latest first: what "¿Ya tomaste este café?" compares a new bag against. */
export function useAllBags() {
  return useQuery({
    queryKey: bagKeys.everything(),
    queryFn: async () => {
      const { data, error } = await supabase.from('bag_summary').select('*').order('opened_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

/** The bags of one coffee, first opened first. */
export function useCoffeeBags(coffeeId: string | null | undefined) {
  return useQuery({
    queryKey: bagKeys.coffee(coffeeId ?? ''),
    enabled: Boolean(coffeeId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bag_summary')
        .select('*')
        .eq('coffee_id', coffeeId!)
        .order('opened_at', { ascending: true })
      if (error) throw error
      return data
    },
  })
}

/** A brand's bags, latest first. */
export function useRoasterBags(roasterId: string) {
  return useQuery({
    queryKey: bagKeys.byRoaster(roasterId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bag_summary')
        .select('*')
        .eq('roaster_id', roasterId)
        .order('opened_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useCreateBag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ fields, photo }: { fields: BagFields; photo: NewPhoto }) =>
      createWithPhoto('bags', photo, (id, photo_path) =>
        supabase.from('bags').insert({ ...fields, id, photo_path, coffee_id: fields.coffee_id ?? id }),
      ),
    onSuccess: () => invalidateBags(queryClient),
  })
}

export function useUpdateBag(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      fields,
      photo,
      currentPhotoPath,
    }: {
      fields: TablesUpdate<'bags'>
      photo: ProcessedPhoto | null
      currentPhotoPath: string
    }) =>
      updateWithPhoto('bags', id, currentPhotoPath, photo, (photo_path) =>
        supabase
          .from('bags')
          .update(photo_path ? { ...fields, photo_path } : fields)
          .eq('id', id),
      ),
    onSuccess: () => invalidateBags(queryClient),
  })
}

/** Small field updates without touching the photo: finish, reopen, snooze the finish prompt. */
export function usePatchBag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, fields }: { id: string; fields: TablesUpdate<'bags'> }) => {
      const { error } = await supabase.from('bags').update(fields).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => invalidateBags(queryClient),
  })
}

export function useDeleteBag() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (bag: { id: string; photo_path: string }) => {
      // Cups go with the row (on delete cascade). The photo goes after, so a failure there
      // leaves at worst an orphan file, never a row pointing at a missing photo.
      const { error } = await supabase.from('bags').delete().eq('id', bag.id)
      if (error) throw error
      await deletePhoto(bag.photo_path).catch(() => {})
    },
    onSuccess: (_data, bag) => {
      queryClient.removeQueries({ queryKey: bagKeys.detail(bag.id) })
      return invalidateBags(queryClient)
    },
  })
}
