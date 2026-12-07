'use client'

import { useState } from 'react'
import { ExerciseDetail } from '@/components/exercise-detail'
import { Screen } from '@/components/shell/Screen'
import { exercises, type Exercise } from '@/lib/exercises'
import { ExerciseList } from './ExerciseList'

/** Exercises (spec 4.8, A1.4.1): the library by body group plus cardio, A tier first; a row opens the exercise detail. */
export function ExercisesScreen() {
  const [detail, setDetail] = useState<Exercise | null>(null)

  return (
    <Screen>
      <ExerciseList
        onPick={setDetail}
        className="lg:grid-cols-3"
        header={
          <div>
            <h1 className="text-display font-bold">Exercises</h1>
            <p className="text-body text-muted">{exercises.length} exercises in the library</p>
          </div>
        }
      />
      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
    </Screen>
  )
}
