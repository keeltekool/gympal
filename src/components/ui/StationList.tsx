import { Tile } from './Tile'

/**
 * What a gym has (spec 4.3, Equipment): a tile with its heading, each group's name small and grey over its stations
 * joined by ·, then the grey `Not here:` line with what it lacks. A group with nothing draws nothing; nothing missing,
 * no line.
 */
export function StationList({ title, groups, missing }: {
  title: string
  groups: readonly { name: string; items: readonly string[] }[]
  missing: readonly string[]
}) {
  return (
    <Tile>
      <h2 className="text-small font-bold text-muted">{title}</h2>
      <dl className="mt-2 grid gap-3">
        {groups.filter((g) => g.items.length > 0).map((g) => (
          <div key={g.name}>
            <dt className="text-small text-muted">{g.name}</dt>
            <dd className="text-body">{g.items.join(' · ')}</dd>
          </div>
        ))}
      </dl>
      {missing.length > 0 && (
        <p className="mt-3 text-body text-muted"><span className="font-bold text-ink">Not here:</span> {missing.join(' · ')}</p>
      )}
    </Tile>
  )
}
