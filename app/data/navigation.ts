export const learnNavigation = [
  { to: '/diagnostic', title: 'Диагностика', icon: 'i-lucide-scan-search' },
  { to: '/path', title: 'Мой путь', icon: 'i-lucide-list-ordered' },
  { to: '/tests', title: 'Тесты', icon: 'i-lucide-clipboard-list' },
  { to: '/trainer', title: 'Тренер', icon: 'i-lucide-lightbulb' },
  { to: '/review', title: 'Повторение', icon: 'i-lucide-repeat' },
  { to: '/olympiads', title: 'Олимпиады', icon: 'i-lucide-medal' }
]

export const personalNavigation = [
  { to: '/progress', title: 'Мой прогресс', icon: 'i-lucide-chart-no-axes-column-increasing' },
  { to: '/goal', title: 'Моя цель', icon: 'i-lucide-target' },
  { to: '/schedule', title: 'Расписание', icon: 'i-lucide-calendar-days' },
  { to: '/quests', title: 'Учебные задачи', icon: 'i-lucide-list-checks' },
  { to: '/achievements', title: 'Достижения', icon: 'i-lucide-trophy' },
  { to: '/profile', title: 'Профиль', icon: 'i-lucide-circle-user-round' }
]

export const navigation = [
  ...learnNavigation,
  ...personalNavigation,
  { to: '/parent', title: 'Отчёт для родителей', icon: 'i-lucide-file-chart-column' }
]
