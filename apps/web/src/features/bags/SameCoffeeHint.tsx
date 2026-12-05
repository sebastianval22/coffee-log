import { Check, Repeat, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { RatingStars } from '@/components/RatingInput'
import { StoredPhoto } from '@/components/StoredPhoto'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/text'
import { useAllBags, type BagSummary } from './api'
import { copyCoffeeDetails, type BagFormValues } from './bagFormValues'
import { findSameCoffee, type PastBag } from './sameCoffee'

type Props = {
  form: UseFormReturn<BagFormValues>
  /** The bag being edited: never suggest it to itself. */
  ownBagId?: string
  /** The coffee the edited bag already heads; suggesting it would mean nothing. */
  ownCoffeeId?: string
}

/**
 * While you fill in a bag: "¿Ya tomaste este café?" with past bags that look like the same
 * coffee (not only by name), and a way to say yes. Once linked, it shows which coffee it is.
 */
export function SameCoffeeHint({ form, ownBagId, ownCoffeeId }: Props) {
  const { data: bags } = useAllBags()
  const [dismissed, setDismissed] = useState<string[]>([])
  const [coffeeId, name, roasterId, originCountries, originRegion, farm, process, varieties] = useWatch({
    control: form.control,
    name: ['coffeeId', 'name', 'roasterId', 'originCountries', 'originRegion', 'farm', 'process', 'varieties'],
  })

  const pastBags = useMemo(() => (bags ?? []).filter((b) => b.id !== ownBagId), [bags, ownBagId])
  const candidates = useMemo(() => {
    const past: PastBag[] = pastBags.map((b) => ({
      id: b.id!,
      coffeeId: b.coffee_id!,
      openedAt: b.opened_at!,
      name: b.name,
      roasterId: b.roaster_id,
      originCountries: b.origin_countries,
      originRegion: b.origin_region,
      farm: b.farm,
      process: b.process,
      varieties: b.varieties,
    }))
    const draft = { name, roasterId, originCountries, originRegion, farm, process, varieties }
    return findSameCoffee(draft, past, { exclude: ownCoffeeId })
      .filter((c) => !dismissed.includes(c.coffeeId))
      .map((c) => pastBags.find((b) => b.id === c.id)!)
  }, [name, roasterId, originCountries, originRegion, farm, process, varieties, pastBags, ownCoffeeId, dismissed])

  if (coffeeId) {
    const sameCoffee = pastBags.filter((b) => b.coffee_id === coffeeId)
    const latest = sameCoffee[0] // bags come latest first
    if (!latest) return null
    return (
      <Card>
        <div className="flex items-center gap-3">
          <Thumb bag={latest} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <Repeat className="size-4 shrink-0" /> Otra bolsa de este café
            </span>
            <span className="truncate text-sm">{latest.name}</span>
            <span className="text-xs text-muted-foreground">
              {sameCoffee.length === 1 ? 'Ya tomaste 1 bolsa' : `Ya tomaste ${sameCoffee.length} bolsas`} · la última el{' '}
              {formatDate(latest.opened_at!)}
            </span>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-end text-muted-foreground"
          onClick={() => {
            setDismissed((d) => [...d, coffeeId])
            form.setValue('coffeeId', null, { shouldDirty: true })
          }}
        >
          <X /> No es el mismo café
        </Button>
      </Card>
    )
  }

  if (candidates.length === 0) return null

  function link(bag: BagSummary) {
    form.setValue('coffeeId', bag.coffee_id, { shouldDirty: true })
    // Fill in what's still empty with what you wrote last time.
    const current = form.getValues()
    for (const [key, value] of Object.entries(copyCoffeeDetails(bag)) as [keyof BagFormValues, unknown][]) {
      const now = current[key]
      const empty = now === null || now === '' || (Array.isArray(now) && now.length === 0)
      if (empty) form.setValue(key, value as never, { shouldDirty: true })
    }
  }

  return (
    <Card>
      <p className="text-sm font-medium">¿Ya tomaste este café?</p>
      {candidates.map((bag) => (
        <div key={bag.id} className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <Thumb bag={bag} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{bag.name}</span>
              {bag.roaster_name && <span className="truncate text-sm text-muted-foreground">{bag.roaster_name}</span>}
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                Abierta el {formatDate(bag.opened_at!)}
                {bag.rating !== null && <RatingStars value={bag.rating} />}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" className="flex-1" onClick={() => link(bag)}>
              <Check /> Sí, es este
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => setDismissed((d) => [...d, bag.coffee_id!])}
            >
              No, es otro
            </Button>
          </div>
        </div>
      ))}
    </Card>
  )
}

function Card({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-3">{children}</div>
}

function Thumb({ bag }: { bag: BagSummary }) {
  return <StoredPhoto path={bag.photo_path} variant="thumb" alt="" className="size-14 shrink-0 rounded-lg" />
}
