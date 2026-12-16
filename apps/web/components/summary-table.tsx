"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import { Share08Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { formatAmount } from "@/lib/calc"
import { buildPdfFile, shareFile } from "@/lib/export"
import type { CatalogKind, Settings } from "@/lib/types"
import { useT } from "@/components/i18n-provider"
import { formatSheetDate } from "./sheets/sheet"
import { SummarySheet } from "./sheets/summary-sheet"

export type SummaryRow = {
  id: string
  kind: CatalogKind
  href: string
  number: number
  title: string
  date: string
  commission: number
  sum: number
}

export function SummaryTable({
  rows,
  settings,
}: {
  rows: SummaryRow[]
  settings: Settings
}) {
  const t = useT()

  const sheetRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  // The PDF is prepared once the page is idle, so a tap can open the share
  // sheet immediately: Safari refuses a share that follows a slow render.
  // Kept with the rows it was drawn from, so a refreshed list never sends a
  // stale file.
  const [prepared, setPrepared] = useState<{ rows: SummaryRow[]; file: File } | null>(null)
  const file = prepared?.rows === rows ? prepared.file : null

  useEffect(() => {
    if (rows.length === 0) return
    let cancelled = false
    const build = () => {
      if (!sheetRef.current) return
      buildPdfFile(sheetRef.current, "summary")
        .then((f) => {
          if (!cancelled) setPrepared({ rows, file: f })
        })
        .catch(() => {})
    }
    const id = window.setTimeout(build, 300)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [rows, settings])

  const onShare = async () => {
    setBusy(true)
    try {
      if (file) {
        await shareFile(file)
      } else if (sheetRef.current) {
        await shareFile(await buildPdfFile(sheetRef.current, "summary"))
      }
    } catch {
      toast.error(t.common.exportFailed)
    } finally {
      setBusy(false)
    }
  }

  const totalCommission = rows.reduce((s, r) => s + r.commission, 0)
  const totalSum = rows.reduce((s, r) => s + r.sum, 0)

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center text-muted-foreground">
        {t.common.empty}
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <div className="flex print:hidden">
        <Button variant="outline" size="sm" disabled={busy} onClick={onShare}>
          <HugeiconsIcon icon={Share08Icon} />
          {busy ? t.actions.exporting : t.actions.sharePdf}
        </Button>
      </div>

      {/* The export renders this print sheet, not the table below: the table
          follows the theme and the screen width, the sheet is fixed. */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          top: 0,
          left: "-10000px",
          pointerEvents: "none",
        }}
      >
        <SummarySheet ref={sheetRef} rows={rows} settings={settings} />
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.summary.type}</TableHead>
              <TableHead>#</TableHead>
              <TableHead>{t.summary.name}</TableHead>
              <TableHead className="text-end">{t.sheets.commission}</TableHead>
              <TableHead className="text-end">{t.summary.sum}</TableHead>
              <TableHead className="text-end">{t.summary.date}</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map((r) => (
              <TableRow key={`${r.kind}-${r.id}`}>
                <TableCell>
                  <Badge variant={r.kind === "PRICE" ? "secondary" : "outline"}>
                    {r.kind === "PRICE" ? t.nav.priceLists : t.nav.manReceipts}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums" dir="ltr">
                  {r.number}
                </TableCell>
                <TableCell className="max-w-56 truncate font-medium">
                  <Link href={r.href} className="hover:underline">
                    {r.title}
                  </Link>
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  <span dir="ltr">{formatAmount(r.commission)}</span>
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  <span dir="ltr">{formatAmount(r.sum)}</span>
                </TableCell>
                <TableCell className="text-end text-muted-foreground tabular-nums">
                  <span dir="ltr">{formatSheetDate(r.date)}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>

          <TableFooter>
            <TableRow className="font-semibold">
              <TableCell colSpan={3}>
                {t.summary.total} ({rows.length})
              </TableCell>
              <TableCell className="text-end tabular-nums">
                <span dir="ltr">{formatAmount(totalCommission)}</span>
              </TableCell>
              <TableCell className="text-end tabular-nums">
                <span dir="ltr">{formatAmount(totalSum)}</span>
              </TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </div>
  )
}
