import { LESSONS } from '../data/lessons'
import type { SavedState } from '../types'

interface CoursePageProps {
  saved: SavedState
  onNavigate: (route: string) => void
}

export function CoursePage({ saved, onNavigate }: CoursePageProps) {
  return (
    <div className="page course-page">
      <header className="page-head">
        <h1>零基础课程</h1>
        <p>每课几分钟。默认使用等待模式：弹对当前音，瀑布流才会继续。</p>
      </header>
      <div className="lesson-list">
        {LESSONS.map((lesson) => (
          <article key={lesson.id} className="lesson-card">
            <div className="lesson-index">{lesson.order}</div>
            <div>
              <h2>{lesson.title}</h2>
              <p>{lesson.summary}</p>
              <div className="exercise-row">
                {lesson.exercises.map((exercise) => {
                  const progress = saved.items[exercise.id]
                  return (
                    <button
                      key={exercise.id}
                      type="button"
                      className="exercise-chip"
                      onClick={() => onNavigate(`#/practice/${exercise.id}`)}
                    >
                      <span>{exercise.title}</span>
                      <em>{progress ? `最高 ${Math.round(progress.bestAccuracy * 100)}%` : '开始'}</em>
                    </button>
                  )
                })}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
