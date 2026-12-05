import { useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Field } from '@/components/form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ORIGIN_COUNTRIES } from '@/lib/labels'
import { blankToNull } from '@/lib/text'
import { useUpdateRoaster, type RoasterSummary } from './api'

/** Edit a brand's name, where it's from and its website. */
export function EditBrandDialog({ brand, trigger }: { brand: RoasterSummary; trigger: ReactNode }) {
  const [open, setOpen] = useState(false)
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
      setOpen(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar marca</DialogTitle>
          <DialogDescription>Los cambios se ven en todas sus bolsas y visitas.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Field label="Nombre" htmlFor="brand-name" error={name.trim() ? undefined : 'Ponle un nombre'}>
            <Input id="brand-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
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
          <Button type="submit" disabled={updateRoaster.isPending || !name.trim()}>
            {updateRoaster.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
