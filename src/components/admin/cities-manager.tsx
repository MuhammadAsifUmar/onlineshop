'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, MapPin, Building2, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useCities, useSaveCity, useDeleteCity, useSaveArea, useDeleteArea } from '@/lib/queries'
import type { City } from '@/lib/types'

export function CitiesManager() {
  const { data: cities, isLoading } = useCities()
  const saveCity = useSaveCity()
  const deleteCity = useDeleteCity()
  const saveArea = useSaveArea()
  const deleteArea = useDeleteArea()

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', slug: '', areaNames: '' })
  const [deleteTarget, setDeleteTarget] = useState<City | null>(null)
  const [newArea, setNewArea] = useState<Record<string, string>>({})

  const openCreate = () => {
    setForm({ name: '', slug: '', areaNames: '' })
    setOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim()) {
      toast.error('City name is required')
      return
    }
    const areaNames = form.areaNames
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean)
    saveCity.mutate(
      { name: form.name, slug: form.slug, isActive: true, areaNames } as any,
      {
        onSuccess: () => {
          toast.success('City created')
          setOpen(false)
        },
        onError: (e) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const handleAddArea = (cityId: string) => {
    const name = (newArea[cityId] || '').trim()
    if (!name) return
    saveArea.mutate(
      { name, cityId } as any,
      {
        onSuccess: () => {
          toast.success('Area added')
          setNewArea((m) => ({ ...m, [cityId]: '' }))
        },
        onError: (e) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const handleDeleteCity = () => {
    if (!deleteTarget) return
    deleteCity.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`City "${deleteTarget.name}" deleted`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const handleDeleteArea = (areaId: string, name: string) => {
    deleteArea.mutate(areaId, {
      onSuccess: () => toast.success(`Area "${name}" deleted`),
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {cities ? `${cities.length} cit${cities.length === 1 ? 'y' : 'ies'}` : 'Loading…'}
        </p>
        <Button onClick={openCreate}><Plus className="size-4" /> New City</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : !cities || cities.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center"><MapPin className="size-6" /></div>
            <div>
              <div className="font-medium">No cities yet</div>
              <p className="text-sm text-muted-foreground">Cities power the "near you" feed and the area-wise filter.</p>
            </div>
            <Button onClick={openCreate}><Plus className="size-4" /> Create City</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {cities.map((c) => (
            <Collapsible key={c.id}>
              <Card className="py-0">
                <CollapsibleTrigger asChild>
                  <button className="w-full flex items-center gap-3 p-4 text-left">
                    <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Building2 className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{c.name}</span>
                        <Badge variant="secondary">{c.areas?.length ?? 0} areas</Badge>
                        {c.shopCount ? <Badge variant="secondary">{c.shopCount} shops</Badge> : null}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">{c.slug}</div>
                    </div>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="border-t p-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {c.areas?.map((a) => (
                        <div key={a.id} className="flex items-center gap-1 rounded-full border bg-card pl-3 pr-1 py-1 text-xs">
                          <MapPin className="size-3 text-muted-foreground" />
                          {a.name}
                          <button
                            onClick={() => handleDeleteArea(a.id, a.name)}
                            aria-label={`Delete ${a.name}`}
                            className="ml-1 rounded-full p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      ))}
                      {(!c.areas || c.areas.length === 0) && (
                        <span className="text-xs text-muted-foreground">No areas yet.</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        value={newArea[c.id] || ''}
                        onChange={(e) => setNewArea((m) => ({ ...m, [c.id]: e.target.value }))}
                        placeholder="Add an area (e.g. Saddar)"
                        className="h-8 text-sm"
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddArea(c.id) } }}
                      />
                      <Button size="sm" variant="outline" onClick={() => handleAddArea(c.id)} disabled={saveArea.isPending}>
                        <Plus className="size-3.5" /> Add
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(c)}>
                        <Trash2 className="size-3.5" /> Delete city
                      </Button>
                    </div>
                  </div>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New City</DialogTitle>
            <DialogDescription>Add a city and its areas. Shoppers use these for the area-wise filter and "near you" feed.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="city-name">City name</Label>
              <Input id="city-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Peshawar" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city-slug">Slug (optional)</Label>
              <Input id="city-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city-areas">Areas (comma separated)</Label>
              <Input id="city-areas" value={form.areaNames} onChange={(e) => setForm({ ...form, areaNames: e.target.value })} placeholder="Saddar, Cantt, Hayatabad" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saveCity.isPending}>{saveCity.isPending ? 'Saving…' : 'Create city'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete city?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes <strong>{deleteTarget?.name}</strong> and all its areas. Shops/products in this city will lose their city link.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCity} className="bg-destructive text-white hover:bg-destructive/90">
              {deleteCity.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
