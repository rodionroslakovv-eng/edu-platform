function readProgress(key: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse((key && localStorage.getItem(key)) || '[]')
    return Array.isArray(parsed) ? parsed.filter((path): path is string => typeof path === 'string') : []
  } catch {
    return []
  }
}

export function useLearningProgress() {
  const completed = useState<string[]>('completed-lessons', () => [])
  const { access } = useFemoAccess()
  const storageKey = computed(() => access.value?.account ? `femo7-completed-lessons:${access.value.account.id}` : null)
  const { recordLesson } = useFemoActivity()

  function complete(path: string, needsReview = false) {
    recordLesson(path, needsReview)
    if (completed.value.includes(path)) return
    completed.value = [...completed.value, path]
    try {
      const stored = readProgress(storageKey.value)
      completed.value = [...new Set([...stored, ...completed.value])]
      if (storageKey.value) localStorage.setItem(storageKey.value, JSON.stringify(completed.value))
    } catch {
      // Progress remains available for this visit if local storage is blocked.
    }
  }

  function restoreProgress() {
    completed.value = readProgress(storageKey.value)
  }
  return { completed, complete, restoreProgress, progressKey: storageKey }
}
