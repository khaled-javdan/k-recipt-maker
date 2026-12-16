import { PageHeader } from "@/components/page-header"
import { SummaryTable, type SummaryRow } from "@/components/summary-table"
import { deductionTotals, manReceiptTotals } from "@/lib/calc"
import { getSettings, listManReceipts, listPriceLists } from "@/lib/data"
import { getT } from "@/lib/i18n/server"

export async function generateMetadata() {
  const t = await getT()
  return { title: `${t.nav.summary} — ${t.appName}` }
}

// فیش مزاد and فیش من side by side in one table. The figures are derived with
// the same calc the sheets print with, so a row here always matches its sheet.
export default async function SummaryPage() {
  const t = await getT()

  const [priceLists, manReceipts, settings] = await Promise.all([
    listPriceLists(),
    listManReceipts(),
    getSettings(),
  ])

  const rows: SummaryRow[] = [
    ...priceLists.map((p): SummaryRow => {
      const totals = deductionTotals({
        lineAmounts: p.items.map((i) => i.price),
        commission: p.commission ?? undefined,
        commissionIsPercent: p.commissionIsPercent,
        expenses: p.expenses,
      })
      return {
        id: p.id,
        kind: "PRICE",
        href: `/pricelists/${p.id}`,
        number: p.number,
        title: p.title || t.sheets.priceListTitle,
        date: p.date,
        commission: totals.commission,
        sum: totals.subtotal,
      }
    }),
    ...manReceipts.map((m): SummaryRow => {
      const totals = manReceiptTotals({
        items: m.items,
        commission: m.commission ?? undefined,
        commissionIsPercent: m.commissionIsPercent,
        expenses: m.expenses,
      })
      return {
        id: m.id,
        kind: "MAN",
        href: `/manreceipts/${m.id}`,
        number: m.number,
        title: m.title || t.sheets.manReceiptTitle,
        date: m.date,
        commission: totals.commission,
        sum: totals.subtotal,
      }
    }),
  ]

  // Newest first across both types; ISO dates compare as strings.
  rows.sort((a, b) =>
    a.date === b.date ? b.number - a.number : a.date < b.date ? 1 : -1
  )

  return (
    <>
      <PageHeader title={t.nav.summary} description={t.summary.description} />
      <SummaryTable rows={rows} settings={settings} />
    </>
  )
}
