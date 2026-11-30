'use client'

import { useRef, useState } from 'react'
import { Database, Download, Upload, Loader2, ShieldCheck, AlertTriangle, CheckCircle2, FileJson, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { useExportBackup, useImportBackup } from '@/lib/queries'

/**
 * BackupManager — super admin's data-safety panel.
 *   - Export: download a full JSON snapshot (every table, versioned).
 *   - Import: upload a previous snapshot to restore (upsert by ID — non-destructive).
 * Every action is audit-logged. Imports require a confirmation dialog.
 */
export function BackupManager() {
  const exportBackup = useExportBackup()
  const importBackup = useImportBackup()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirmFile, setConfirmFile] = useState<File | null>(null)
  const [importResult, setImportResult] = useState<any | null>(null)

  const handleExport = () => {
    exportBackup.mutate(undefined, {
      onSuccess: () => toast.success('Backup downloaded', { description: 'Save this JSON file somewhere safe — it contains your entire marketplace data.' }),
      onError: (e: any) => toast.error('Export failed', { description: e.message }),
    })
  }

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!f.name.endsWith('.json')) {
      toast.error('Please select a .json backup file')
      return
    }
    setConfirmFile(f)
    setImportResult(null)
  }

  const handleImport = () => {
    if (!confirmFile) return
    importBackup.mutate(confirmFile, {
      onSuccess: (data: any) => {
        setImportResult(data?.imported ?? {})
        toast.success('Backup imported', { description: 'Your marketplace data has been restored.' })
        setConfirmFile(null)
      },
      onError: (e: any) => {
        toast.error('Import failed', { description: e.message })
        setConfirmFile(null)
      },
    })
  }

  return (
    <div className="space-y-4">
      {/* Intro */}
      <Card className="border-primary/30 bg-primary/5 py-0">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><Database className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Data safety & migrations</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Export a full backup before any platform update. Import it back to restore your exact state — shops, products, orders, users, reviews, settings, everything. Imports are <strong>upserts by ID</strong> (non-destructive — existing data not in the backup is kept).
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Export */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Download className="size-4 text-emerald-600" /> Export backup</CardTitle>
            <CardDescription>Download a full JSON snapshot of your marketplace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="text-sm text-muted-foreground space-y-1.5">
              <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-emerald-600" /> All shops, products, orders, users, reviews</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-emerald-600" /> Settings, payment gateways, couriers, discounts</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-emerald-600" /> Brands, cities, tags, hero slides, blog articles</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-emerald-600" /> Visitor analytics + audit log (capped at 50k each)</li>
            </ul>
            <Button onClick={handleExport} disabled={exportBackup.isPending} className="w-full">
              {exportBackup.isPending ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {exportBackup.isPending ? 'Preparing backup…' : 'Download backup (JSON)'}
            </Button>
          </CardContent>
        </Card>

        {/* Import */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Upload className="size-4 text-amber-600" /> Restore / import</CardTitle>
            <CardDescription>Upload a backup JSON to restore your data.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border-2 border-dashed p-6 text-center">
              <FileJson className="size-8 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-2">Select a previously-exported .json file</p>
            </div>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFilePick} />
            <Button variant="outline" onClick={() => fileRef.current?.click()} className="w-full">
              <Upload className="size-4" /> Choose backup file
            </Button>
            {importResult && (
              <div className="rounded-lg border bg-emerald-50 p-3 text-sm">
                <div className="font-medium text-emerald-900 flex items-center gap-1.5"><CheckCircle2 className="size-4" /> Import complete</div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs text-emerald-800">
                  {Object.entries(importResult).map(([k, v]) => (
                    <div key={k} className="flex justify-between"><span className="capitalize">{k}:</span> <span className="font-medium tabular-nums">{v as number}</span></div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Best-practices card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="size-4 text-primary" /> Best practices</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p className="flex items-start gap-2"><Clock className="size-4 text-muted-foreground mt-0.5 shrink-0" /> Export a backup <strong>before</strong> every platform update or schema migration.</p>
          <p className="flex items-start gap-2"><ShieldCheck className="size-4 text-muted-foreground mt-0.5 shrink-0" /> Store backups in at least two places (your computer + cloud drive).</p>
          <p className="flex items-start gap-2"><AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" /> Importing a backup <strong>updates</strong> existing rows by ID — it won't delete data that isn't in the file, but it will overwrite changed fields. Review the file before importing.</p>
        </CardContent>
      </Card>

      {/* Import confirmation dialog */}
      <Dialog open={!!confirmFile} onOpenChange={(o) => !o && setConfirmFile(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="size-5 text-amber-600" /> Confirm import</DialogTitle>
            <DialogDescription>
              You&apos;re about to restore from <strong>{confirmFile?.name}</strong> ({confirmFile ? (confirmFile.size / 1024).toFixed(1) : 0} KB). This will upsert rows by ID — existing data with matching IDs will be overwritten. Continue?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmFile(null)}>Cancel</Button>
            <Button onClick={handleImport} disabled={importBackup.isPending} className="bg-amber-600 hover:bg-amber-700 text-white">
              {importBackup.isPending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {importBackup.isPending ? 'Importing…' : 'Import backup'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
