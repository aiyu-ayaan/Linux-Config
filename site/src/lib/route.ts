import { useEffect, useState } from 'react'

export const PAGES = [
  { key: '1', path: 'home', label: 'home' },
  { key: '2', path: 'learn', label: 'learn' },
  { key: '3', path: 'keys', label: 'keys' },
] as const

export type Path = (typeof PAGES)[number]['path']

const BASE = import.meta.env.BASE_URL

// "/learn/vim/" -> ["learn", "vim"]; links from before the move to paths ("#/learn/vim") still work
function parse(): string[] {
  const p = location.hash.startsWith('#/') ? location.hash.slice(1) : location.pathname.slice(BASE.length - 1)
  return p.split('/').filter(Boolean)
}

/** URL of a route, trailing slash like the prerendered pages: href('learn/linux') -> "/learn/linux/" */
export const href = (path: string) => BASE + (path && path !== 'home' ? path + '/' : '')

const listeners = new Set<() => void>()

/** Move to a route without a reload. replace: for redirects, so Back skips them. */
export function go(path: string, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', href(path))
  listeners.forEach((f) => f())
}

export function useRoute(): string[] {
  const [parts, setParts] = useState(parse)
  useEffect(() => {
    if (location.hash.startsWith('#/')) go(parse().join('/'), true)
    const on = () => {
      setParts(parse())
      if (!location.hash) window.scrollTo(0, 0)
    }
    listeners.add(on)
    addEventListener('popstate', on)
    // a child's redirect effect runs before this one, so catch a go() made before we subscribed
    setParts((p) => (p.join('/') === parse().join('/') ? p : parse()))
    return () => {
      listeners.delete(on)
      removeEventListener('popstate', on)
    }
  }, [])
  return parts
}

/** Click handler for the whole app: same-site links change the route in place instead of reloading. */
export function onLinkClick(e: MouseEvent) {
  const a = (e.target as Element | null)?.closest?.('a')
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return
  const url = new URL(a.href, location.href)
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE) || a.getAttribute('href')?.startsWith('#')) return
  e.preventDefault()
  go(url.pathname.slice(BASE.length).replace(/\/$/, ''))
}

/** True when a key press belongs to a text field or a game, not to page navigation. */
export function typingIn(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null
  return !!t?.closest('input, textarea, [contenteditable], [data-captures-keys]')
}
