export default defineNuxtPlugin(() => {
  const { restoreProgress, progressKey } = useLearningProgress()
  const { restore, activityKey } = useFemoActivity()
  onNuxtReady(() => {
    watch(progressKey, () => {
      restoreProgress()
      restore()
    }, { immediate: true, flush: 'sync' })
    window.addEventListener('storage', (event) => {
      if (event.key === progressKey.value || event.key === null) restoreProgress()
      if (event.key === activityKey.value || event.key === null) restore()
    })
  })
})
