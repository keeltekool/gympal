'use client'

import { useState } from 'react'
import { ExerciseDetail } from '@/components/exercise-detail'
import { Screen } from '@/components/shell/Screen'
import { exercises, type Exercise } from '@/lib/exercises'
import { ExerciseList, ExerciseTabs, useTab } from './ExerciseList'

/**
 * Exercises (spec 4.8, A1.4.1): the library in five tabs, each in the library's order (PATTERN_OF); a row opens the exercise detail.
 * The tabs sit in the top bar and stay while the list scrolls; the count line shows from lg, beside the title.
 */
export function ExercisesScreen() {
  const [tab, setTab] = useTab()
  const [detail, setDetail] = useState<Exercise | null>(null)

  return (
    <Screen
      title="Exercises"
      subtitle={<p className="hidden text-body text-muted lg:block">{exercises.length} exercises in the library</p>}
      bar={<ExerciseTabs tab={tab} onChange={setTab} />}
    >
      <ExerciseList tab={tab} onPick={setDetail} className="lg:grid-cols-3" />
      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
    </Screen>
  )
}
