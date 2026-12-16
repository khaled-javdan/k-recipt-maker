"use client"

import type { Ref } from "react"

import { formatAmount } from "@/lib/calc"
import { useT } from "@/components/i18n-provider"
import type { Settings } from "@/lib/types"
import type { SummaryRow } from "@/components/summary-table"

import {
  SheetFrame,
  SheetHeader,
  SheetTable,
  footerCell,
  formatSheetDate,
  type SheetColumn,
} from "./sheet"

// The summary table as a printable sheet: the same rows and columns as the
// on-screen table, drawn with the inline-styled primitives so it rasterises
// identically on every device. It is only ever rendered off-screen for export.
export function SummarySheet({
  ref,
  rows,
  settings,
}: {
  ref?: Ref<HTMLDivElement>
  rows: SummaryRow[]
  settings: Settings
}) {
  const t = useT()
  const { primaryColor, accentColor } = settings

  const totalCommission = rows.reduce((s, r) => s + r.commission, 0)
  const totalSum = rows.reduce((s, r) => s + r.sum, 0)

  // Rows arrive newest first, so the range reads oldest – newest.
  const range =
    rows.length > 0
      ? `${formatSheetDate(rows[rows.length - 1]!.date)} – ${formatSheetDate(rows[0]!.date)}`
      : ""

  const columns: SheetColumn<SummaryRow>[] = [
    {
      key: "type",
      label: t.summary.type,
      render: (r) =>
        r.kind === "PRICE" ? t.nav.priceLists : t.nav.manReceipts,
    },
    {
      key: "number",
      label: "#",
      cellStyle: { fontVariantNumeric: "tabular-nums" },
      render: (r) => <span dir="ltr">{r.number}</span>,
    },
    {
      key: "name",
      label: t.summary.name,
      strong: true,
      render: (r) => r.title,
    },
    {
      key: "commission",
      label: t.sheets.commission,
      numeric: true,
      render: (r) => <span dir="ltr">{formatAmount(r.commission)}</span>,
    },
    {
      key: "sum",
      label: t.summary.sum,
      numeric: true,
      render: (r) => <span dir="ltr">{formatAmount(r.sum)}</span>,
    },
    {
      key: "date",
      label: t.summary.date,
      numeric: true,
      render: (r) => <span dir="ltr">{formatSheetDate(r.date)}</span>,
    },
  ]

  return (
    <SheetFrame ref={ref} primaryColor={primaryColor}>
      <SheetHeader
        companyName={settings.companyName}
        logoUrl={settings.logoUrl}
        icon="ledger"
        primaryColor={primaryColor}
        accentColor={accentColor}
        label={t.nav.summary}
        value={range}
        valueWeight={600}
        tabularValue
        date=""
      />

      <SheetTable
        columns={columns}
        rows={rows}
        primaryColor={primaryColor}
        fontSize="13px"
        cellPadding="10px 14px"
        tightNumerics
        rowKey={(r) => `${r.kind}-${r.id}`}
        footer={
          <tr>
            <td
              colSpan={3}
              style={footerCell({ fontWeight: 700, padding: "12px 14px" })}
            >
              {t.summary.total} ({rows.length})
            </td>
            <td
              style={footerCell({
                numeric: true,
                nowrap: true,
                fontWeight: 700,
                accentColor,
                padding: "12px 14px",
              })}
            >
              <span dir="ltr">{formatAmount(totalCommission)}</span>
            </td>
            <td
              style={footerCell({
                numeric: true,
                nowrap: true,
                fontWeight: 700,
                accentColor,
                padding: "12px 14px",
              })}
            >
              <span dir="ltr">{formatAmount(totalSum)}</span>
            </td>
            <td style={footerCell({ padding: "12px 14px" })} />
          </tr>
        }
      />
    </SheetFrame>
  )
}
