import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { errorMessage } from '@/lib/errors'
import { formatDate } from '@/lib/text'
import { useBag, useCreateBag, usePatchBag, type BagSummary } from './api'
import { BagForm } from './BagForm'
import { anotherBagValues, emptyBagValues } from './bagFormValues'

/** "Abrí una bolsa". With ?again=<bag id>, another bag of that bag's coffee, pre-filled. */
export function NewBagPage() {
  const [params] = useSearchParams()
  const againId = params.get('again')
  const source = useBag(againId ?? '')

  if (!againId) return <NewBag />
  if (source.isPending) return <div className="mx-auto h-96 max-w-md animate-pulse rounded-2xl bg-muted" />
  if (!source.data) {
    return (
      <p className="text-muted-foreground">
        No encontramos esa bolsa.{' '}
        <Link to="/new/bag" className="underline">
          Registrar una nueva
        </Link>
      </p>
    )
  }
  return <NewBag key={againId} source={source.data} />
}

function NewBag({ source }: { source?: BagSummary }) {
  const navigate = useNavigate()
  const createBag = useCreateBag()
  const patchBag = usePatchBag()
  // Opening the next bag usually means the previous one is done.
  const [finishSource, setFinishSource] = useState(Boolean(source && !source.finished_at))

  return (
    <section className="mx-auto flex max-w-md flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{source ? 'Otra bolsa de este café' : 'Abrí una bolsa'}</h1>
        {source && (
          <p className="text-sm text-muted-foreground">
            Llenamos todo con tu bolsa anterior y su foto. Cambia lo que sea distinto o toma una foto nueva.
          </p>
        )}
      </header>

      {source && !source.finished_at && (
        <label className="flex items-start gap-3 rounded-xl border bg-card p-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-5 accent-primary"
            checked={finishSource}
            onChange={(e) => setFinishSource(e.target.checked)}
          />
          <span>
            Marcar como terminada la bolsa anterior
            <span className="block text-muted-foreground">Abierta desde el {formatDate(source.opened_at!)}</span>
          </span>
        </label>
      )}

      <BagForm
        defaultValues={source ? anotherBagValues(source) : emptyBagValues()}
        storedPhotoPath={source?.photo_path ?? undefined}
        submitLabel="Guardar bolsa"
        onSubmit={async (fields, photo) => {
          try {
            const id = await createBag.mutateAsync({ fields, photo: photo ?? { copyOf: source!.photo_path! } })
            if (source && finishSource) {
              // The new bag is saved either way; finishing the old one is a convenience.
              await patchBag
                .mutateAsync({ id: source.id!, fields: { finished_at: new Date().toISOString() } })
                .catch(() => toast.error('No se pudo marcar como terminada la bolsa anterior'))
            }
            toast.success('Bolsa guardada')
            navigate(`/bags/${id}`, { replace: true })
          } catch (e) {
            toast.error(errorMessage(e))
          }
        }}
      />
    </section>
  )
}
