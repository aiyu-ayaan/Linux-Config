import type { ReactNode } from 'react'
import type { MdTable } from '../lib/mdTables'

/** `code` and **bold** inside table cells and quiz text */
export function inline(s: string): ReactNode {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith('**') ? <b key={i}>{part.slice(2, -2)}</b> : part,
  )
}

export const matches = (r: string[], f: string) => r.join(' ').toLowerCase().includes(f)

export default function RefTable({ t, filter = '' }: { t: MdTable; filter?: string }) {
  const rows = filter ? t.rows.filter((r) => matches(r, filter)) : t.rows
  return (
    <table className="ref">
      <thead>
        <tr>
          {t.head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j}>{inline(c)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
