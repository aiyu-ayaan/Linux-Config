import { useRef, useState } from 'react'
import { getProgress, level, solve, useProgress } from '../lib/progress'
import { earned, stageStars } from './badges'

export type Cleared = { got: number; max: number; xp: number; newBadges: string[]; levelUp: string | null }

/**
 * Shared bookkeeping for a stage: pay XP for a solved item, and report a "stage cleared" moment
 * the first time every item in the stage is done during this visit.
 */
export function useStageRun(track: 'linux' | 'vim', stage: number) {
  const progress = useProgress()
  const startBadges = useRef(earned(progress))
  const startLevel = useRef(level(progress.xp).n)
  const wasCleared = useRef(stageStars(progress, track, stage).cleared)
  const [gained, setGained] = useState(0)
  const [cleared, setCleared] = useState<Cleared | null>(null)
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null)

  function award(id: string, stars: number) {
    const xp = solve(id, stars, 10)
    const total = gained + xp
    setGained(total)
    setToast({ text: xp ? `+${xp} xp` : 'solved (no new stars)', n: Date.now() })
    const p = getProgress()
    const st = stageStars(p, track, stage)
    if (st.cleared && !wasCleared.current) {
      wasCleared.current = true
      const lv = level(p.xp)
      setCleared({
        got: st.got,
        max: st.max,
        xp: total,
        newBadges: earned(p).filter((b) => !startBadges.current.includes(b)),
        levelUp: lv.n > startLevel.current ? `${lv.n}, ${lv.rank}` : null,
      })
    }
  }
  return { progress, award, cleared, closeCleared: () => setCleared(null), toast }
}
