import { Bug, Check, ChevronDown, Lightbulb, Loader2, NotebookPen, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { formatDate } from '@/lib/text'
import { cn } from '@/lib/utils'
import { useAddNote, useDeleteNote, useNotes, useSetNoteDone, type Note, type NoteKind } from './api'

const KINDS: { value: NoteKind; label: string; icon: typeof Bug }[] = [
  { value: 'idea', label: 'Mejora', icon: Lightbulb },
  { value: 'bug', label: 'Bug', icon: Bug },
]

/** "Mis notas": ideas and bugs to build or fix later (Claude reads them from the database). */
export function NotesSection() {
  const { data: notes, isPending } = useNotes()
  const add = useAddNote()
  const [body, setBody] = useState('')
  const [kind, setKind] = useState<NoteKind>('idea')
  const [showDone, setShowDone] = useState(false)

  const pending = (notes ?? []).filter((n) => !n.done_at)
  const done = (notes ?? []).filter((n) => n.done_at)

  function save() {
    const text = body.trim()
    if (!text) return
    add.mutate(
      { kind, body: text },
      {
        onSuccess: () => setBody(''),
        onError: () => toast.error('No se pudo guardar la nota.'),
      },
    )
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-2">
        <NotebookPen className="size-5 text-primary" />
        <h2 className="font-semibold">Mis notas</h2>
        {pending.length > 0 && (
          <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
            {pending.length} {pending.length === 1 ? 'pendiente' : 'pendientes'}
          </span>
        )}
      </div>
      <p className="-mt-1 text-sm text-muted-foreground">Ideas y bugs para hacer después.</p>

      <div className="flex gap-2">
        {KINDS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            aria-pressed={kind === value}
            className={cn(
              'flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition',
              kind === value ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={kind === 'bug' ? 'Qué pasó y dónde…' : 'Qué te gustaría que hiciera la app…'}
        rows={3}
        maxLength={4000}
        className="text-base md:text-sm"
      />
      <Button onClick={save} disabled={!body.trim() || add.isPending}>
        {add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Guardar nota
      </Button>

      {isPending && <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />}
      {pending.length > 0 && (
        <ul className="flex flex-col divide-y">
          {pending.map((n) => (
            <NoteRow key={n.id} note={n} />
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            className="flex items-center gap-1 self-start text-sm text-muted-foreground"
          >
            <ChevronDown className={cn('size-4 transition', showDone && 'rotate-180')} />
            {done.length === 1 ? '1 hecha' : `${done.length} hechas`}
          </button>
          {showDone && (
            <ul className="flex flex-col divide-y">
              {done.map((n) => (
                <NoteRow key={n.id} note={n} />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function NoteRow({ note }: { note: Note }) {
  const setDone = useSetNoteDone()
  const remove = useDeleteNote()
  const add = useAddNote()
  const isDone = note.done_at !== null
  const Icon = note.kind === 'bug' ? Bug : Lightbulb

  function del() {
    remove.mutate(note.id, {
      onSuccess: () =>
        toast('Nota borrada', {
          action: { label: 'Deshacer', onClick: () => add.mutate({ ...note }) },
        }),
    })
  }

  return (
    <li className="flex items-start gap-3 py-3">
      <button
        type="button"
        aria-label={isDone ? 'Marcar como pendiente' : 'Marcar como hecha'}
        onClick={() => setDone.mutate({ id: note.id, done: !isDone })}
        className={cn(
          'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition',
          isDone ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/40',
        )}
      >
        {isDone && <Check className="size-3.5" />}
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cn('text-sm break-words whitespace-pre-wrap', isDone && 'text-muted-foreground line-through')}>
          {note.body}
        </p>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Icon className="size-3" /> {note.kind === 'bug' ? 'Bug' : 'Mejora'} · {formatDate(note.created_at)}
        </span>
      </div>
      <button
        type="button"
        aria-label="Borrar nota"
        onClick={del}
        className="-mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
      >
        <Trash2 className="size-4" />
      </button>
    </li>
  )
}
