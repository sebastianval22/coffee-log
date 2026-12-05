import { Check, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { normalizeName } from '@/lib/text'
import { cn } from '@/lib/utils'
import { flag, useCountries, useCountryIndex, type Country } from './api'

type Props = {
  id?: string
  /** ISO codes, e.g. ["BR", "CO"] for a blend. */
  value: string[]
  onChange: (codes: string[]) => void
}

/**
 * Origin countries, picked from the real list (no free text), one or several for a blend.
 * Coffee-producing countries come first.
 */
export function CountryPicker({ id, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const { data: countries } = useCountries()
  const index = useCountryIndex()
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code])
  const pick = (code: string) => {
    toggle(code)
    setOpen(false)
  }

  const coffee = (countries ?? []).filter((c) => c.coffee)
  const others = (countries ?? []).filter((c) => !c.coffee)
  const item = (c: Country) => (
    <CommandItem key={c.code} value={`${c.name} ${c.code}`} onSelect={() => pick(c.code)}>
      <span className="text-base leading-none">{flag(c.code)}</span>
      <span className="truncate">{c.name}</span>
      <Check className={cn('ml-auto', value.includes(c.code) ? 'opacity-100' : 'opacity-0')} />
    </CommandItem>
  )

  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((code) => (
        <span key={code} className="flex h-9 items-center gap-1.5 rounded-full border bg-secondary pr-1 pl-3 text-sm">
          <span className="text-base leading-none">{flag(code)}</span>
          {index.get(code)?.name ?? code}
          <button
            type="button"
            aria-label={`Quitar ${index.get(code)?.name ?? code}`}
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-background"
            onClick={() => toggle(code)}
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" className={cn('h-9 rounded-full', value.length === 0 && 'h-11 w-full justify-start rounded-md md:h-9')}>
            <Plus /> {value.length === 0 ? 'Elegir país' : 'Otro país (mezcla)'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-0" align="start">
          <Command filter={(itemValue, query) => (normalizeName(itemValue).includes(normalizeName(query)) ? 1 : 0)}>
            <CommandInput placeholder="Buscar país…" />
            <CommandList>
              <CommandEmpty>Ningún país con ese nombre.</CommandEmpty>
              <CommandGroup heading="Países cafeteros">{coffee.map(item)}</CommandGroup>
              <CommandGroup heading="Otros países">{others.map(item)}</CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}
