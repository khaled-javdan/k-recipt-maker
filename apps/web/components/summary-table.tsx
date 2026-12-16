"use client"

import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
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
import type { CatalogKind } from "@/lib/types"
import { useT } from "@/components/i18n-provider"
import { formatSheetDate } from "./sheets/sheet"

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

export function SummaryTable({ rows }: { rows: SummaryRow[] }) {
  const t = useT()

  const totalCommission = rows.reduce((s, r) => s + r.commission, 0)
  const totalSum = rows.reduce((s, r) => s + r.sum, 0)

  if (rows.length === 0) {
    return (
      <div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center">
        {t.common.empty}
      </div>
    )
  }

  return (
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
              <TableCell className="text-muted-foreground text-end tabular-nums">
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
  )
}
