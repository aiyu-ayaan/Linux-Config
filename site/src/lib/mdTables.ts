/** A "## Heading" from a markdown file and the rows of the first table under it. */
export type MdTable = { title: string; intro: string; head: string[]; rows: string[][] }

/** Split a table row on | that is not escaped as \| */
function cells(line: string) {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'))
}

/** Read every heading-plus-table section of a markdown document (enough for nvim/*.md). */
export function mdTables(md: string, level = 2): MdTable[] {
  const out: MdTable[] = []
  const mark = '#'.repeat(level) + ' '
  let cur: MdTable | null = null
  for (const line of md.split('\n')) {
    if (line.startsWith(mark)) {
      cur = { title: line.slice(mark.length).trim(), intro: '', head: [], rows: [] }
      out.push(cur)
    } else if (cur && line.startsWith('|')) {
      if (/^\|[\s|:-]+\|$/.test(line.trim())) continue
      if (!cur.head.length) cur.head = cells(line)
      else cur.rows.push(cells(line))
    } else if (cur && !cur.head.length && line.trim()) cur.intro += (cur.intro ? ' ' : '') + line.trim()
  }
  return out.filter((t) => t.rows.length)
}
