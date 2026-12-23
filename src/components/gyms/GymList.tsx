import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Screen } from '@/components/shell/Screen'
import { Row } from '@/components/ui/Row'
import { RowList } from '@/components/ui/RowList'
import { Tag } from '@/components/ui/Tag'
import { cn } from '@/lib/cn'
import type { GymRow } from '@/lib/gyms/gyms'

const chevron = <ChevronRight className="size-5 shrink-0 text-muted" strokeWidth={1.75} />

/**
 * The gym list (spec 4.2) and, titled Where do you train? without the back arrow and the mark, the first run (4.4). A
 * section per brand under its name, then gyms without a brand, then Other gym last on its own; the selected gym carries
 * SELECTED. Rows open the gym's view (`href`) or pick it (`onPick`). `children` go under the lists (an error line).
 */
export function GymList({ title, back, gyms, selected, href, onPick, children }: {
  title: string
  back?: string
  gyms: readonly GymRow[]
  selected: string | null
  href?: (slug: string) => string
  onPick?: (gym: GymRow) => void
  children?: ReactNode
}) {
  const real = gyms.filter((g) => g.kind === 'real')
  const brands = [...new Set(real.flatMap((g) => (g.brand ? [g.brand] : [])))]

  const row = (g: GymRow) => {
    const parts = {
      className: 'h-full',
      title: g.name,
      meta: g.rowLine ?? undefined,
      'aria-current': g.id === selected ? ('true' as const) : undefined,
      trailing: <>{g.id === selected && <Tag>Selected</Tag>}{chevron}</>,
    }
    return <li key={g.id}>{onPick ? <Row {...parts} onClick={() => onPick(g)} /> : <Row as="link" href={href!(g.slug)} {...parts} />}</li>
  }
  const list = (items: readonly GymRow[], className?: string) =>
    items.length > 0 && <RowList className={cn('lg:grid-cols-2', className)}>{items.map(row)}</RowList>

  return (
    <Screen title={title} back={back} className="grid content-start gap-6">
      {brands.map((b) => (
        <section key={b}>
          <h2 className="text-small font-bold text-muted">{b}</h2>
          {list(real.filter((g) => g.brand === b), 'mt-2')}
        </section>
      ))}
      {list(real.filter((g) => !g.brand))}
      {list(gyms.filter((g) => g.kind === 'generic'))}
      {children}
    </Screen>
  )
}
