import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ORIGIN_COUNTRIES } from '@/lib/labels'
import { blankToNull } from '@/lib/text'
import { useRoaster, useUpdateRoaster, type RoasterSummary } from './api'

/**
 * Edit a brand's name, where it's from and its website. A page, not a bottom sheet: on the
 * iPhone the keyboard covers a sheet pinned to the bottom of the screen.
 */
export function EditBrandPage() {
  const { id = '' } = useParams()
  const { data: brand, isPending } = useRoaster(id)

  if (isPending) return <div className="mx-auto h-64 max-w-md animate-pulse rounded-2xl bg-muted" />
  if (!brand) return <p className="text-muted-foreground">No encontramos esta marca.</p>
  return <EditBrand brand={brand} />
}

function EditBrand({ brand }: { brand: RoasterSummary }) {
  const navigate = useNavigate()
  const updateRoaster = useUpdateRoaster(brand.id!)
  const [name, setName] = useState(brand.name ?? '')
  const [country, setCountry] = useState(brand.country ?? '')
  const [city, setCity] = useState(brand.city ?? '')
  const [website, setWebsite] = useState(brand.website ?? '')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    try {
      await updateRoaster.mutateAsync({
        name: name.trim(),
        country: blankToNull(country),
        city: blankToNull(city),
        website: blankToNull(website),
      })
      toast.success('Marca guardada')
      navigate(`/bags/brands/${brand.id}`, { replace: true })
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <section className="mx-auto flex max-w-md flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">Editar marca</h1>
        <p className="text-sm text-muted-foreground">Los cambios se ven en todas sus bolsas y visitas.</p>
      </header>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Marca" htmlFor="brand" error={name.trim() ? undefined : 'Ponle un nombre'}>
          <Input id="brand" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="País" htmlFor="brand-country">
            <Input
              id="brand-country"
              list="brand-countries"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              autoComplete="off"
            />
            <datalist id="brand-countries">
              {['Chile', ...ORIGIN_COUNTRIES].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Field>
          <Field label="Ciudad" htmlFor="brand-city">
            <Input id="brand-city" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="off" />
          </Field>
        </div>
        <Field label="Sitio web o Instagram" htmlFor="brand-website">
          <Input
            id="brand-website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
          />
        </Field>
        <Button type="submit" size="lg" className="h-12 text-base" disabled={updateRoaster.isPending || !name.trim()}>
          {updateRoaster.isPending ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </form>
    </section>
  )
}
