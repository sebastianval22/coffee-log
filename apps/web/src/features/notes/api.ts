import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from '@/lib/database.types'
import { supabase } from '@/lib/supabase'

export type Note = Tables<'notes'>
export type NoteKind = 'idea' | 'bug'

const KEY = ['notes']

/** All notes, newest first. */
export function useNotes() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from('notes').select('*').order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

function useNoteMutation<T>(run: (input: T) => PromiseLike<{ error: unknown }>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (input: T) => {
      const { error } = await run(input)
      if (error) throw error
    },
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  })
}

export const useAddNote = () =>
  useNoteMutation((note: Pick<TablesInsert<'notes'>, 'kind' | 'body'> & Partial<TablesInsert<'notes'>>) =>
    supabase.from('notes').insert(note),
  )

export const useSetNoteDone = () =>
  useNoteMutation(({ id, done }: { id: string; done: boolean }) =>
    supabase.from('notes').update({ done_at: done ? new Date().toISOString() : null }).eq('id', id),
  )

export const useDeleteNote = () => useNoteMutation((id: string) => supabase.from('notes').delete().eq('id', id))
