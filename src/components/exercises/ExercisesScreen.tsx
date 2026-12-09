'use client'

import { useState } from 'react'
import { ExerciseDetail } from '@/components/exercise-detail'
import { Screen } from '@/components/shell/Screen'
import { exercises, type Exercise } from '@/lib/exercises'
import { ExerciseList, ExerciseTabs, useGroup } from './ExerciseList'

/**
 * Exercises (spec 4.8, A1.4.1): the library by body group plus cardio, A tier first; a row opens the exercise detail.
 * The tabs sit in the top bar and stay while the list scrolls; the count line shows from lg, beside the title.
 */
export function ExercisesScreen() {
  const [group, setGroup] = useGroup()
  const [detail, setDetail] = useState<Exercise | null>(null)

  return (
    <Screen
      title="Exercises"
      subtitle={<p className="hidden text-body text-muted lg:block">{exercises.length} exercises in the library</p>}
      bar={<ExerciseTabs group={group} onChange={setGroup} />}
    >
      <ExerciseList group={group} onPick={setDetail} className="lg:grid-cols-3" />
      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
    </Screen>
  )
}
