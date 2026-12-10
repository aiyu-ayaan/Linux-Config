import { useEffect, useState } from 'react'

export const PAGES = [
  { key: '1', path: 'home', label: 'home' },
  { key: '2', path: 'learn', label: 'learn' },
  { key: '3', path: 'nvim', label: 'nvim' },
] as const

export type Path = (typeof PAGES)[number]['path']

// "#/learn/vim" -> ["learn", "vim"]
function parse(): string[] {
  return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

export function useRoute(): string[] {
  const [parts, setParts] = useState(parse)
  useEffect(() => {
    const on = () => {
      setParts(parse())
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return parts
}

export const go = (path: string) => (location.hash = '/' + path)

/** True when a key press belongs to a text field or a game, not to page navigation. */
export function typingIn(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t?.closest('input, textarea, [contenteditable], [data-captures-keys]')
}
