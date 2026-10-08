"use client"

import { useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Delete02Icon,
  Download01Icon,
  Edit02Icon,
  Image01Icon,
  PrinterIcon,
} from "@hugeicons/core-free-icons"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
import { Button } from "@workspace/ui/components/button"

import { canPrint, exportAsImage, exportAsPdf, exportAsPrintPdf } from "@/lib/export"
import { BackLink } from "@/components/back-link"
import { useT } from "@/components/i18n-provider"

// One toolbar for all four document types: print, the two exports, edit and
// delete. The sheet itself is passed in as children so this stays unaware of
// which document it is showing.
export function DocumentView({
  filename,
  backHref,
  editHref,
  onDelete,
  children,
}: {
  filename: string
  backHref: string
  editHref: string
  onDelete: () => Promise<void>
  children: ReactNode
}) {
  const t = useT()

  const sheetRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const runExport = async (fn: (node: HTMLElement, name: string) => Promise<void>) => {
    if (!sheetRef.current) return
    setBusy(true)
    try {
      await fn(sheetRef.current, filename)
    } catch {
      toast.error(t.common.exportFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <BackLink href={backHref} />
      </div>

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => (canPrint() ? window.print() : runExport(exportAsPrintPdf))}
        >
          <HugeiconsIcon icon={PrinterIcon} />
          {t.actions.print}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => runExport(exportAsImage)}
        >
          <HugeiconsIcon icon={Image01Icon} />
          {t.actions.exportImage}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => runExport(exportAsPdf)}
        >
          <HugeiconsIcon icon={Download01Icon} />
          {t.actions.exportPdf}
        </Button>

        <div className="ms-auto flex items-center gap-2">
          <Button size="sm" render={<Link href={editHref} />} nativeButton={false}>
            <HugeiconsIcon icon={Edit02Icon} />
            {t.actions.edit}
          </Button>

          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
              <HugeiconsIcon icon={Delete02Icon} />
              {t.actions.delete}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t.actions.deleteConfirmTitle}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t.actions.deleteConfirmBody}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t.actions.cancel}</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={async () => {
                    await onDelete()
                    toast.success(t.common.deleted)
                    router.refresh()
                  }}
                >
                  {t.actions.delete}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* The sheet is fixed-width; on a narrow screen it scrolls rather than
          reflowing, so what is exported matches what is shown. */}
      <div data-sheet-scroll className="overflow-x-auto">
        <div ref={sheetRef} className="mx-auto w-fit shadow-sm print:shadow-none">
          {children}
        </div>
      </div>
    </div>
  )
}
