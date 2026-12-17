export const labParameters: Record<string, { label: string, min: number, max: number, start: number, unit?: string }> = {
  'speed': { label: 'Длительность остановки', min: 0, max: 30, start: 0, unit: ' мин' },
  'powers': { label: 'Показатель степени', min: 2, max: 5, start: 2 },
  'power-rules': { label: 'Второй показатель', min: 1, max: 4, start: 3 },
  'lines-and-angles': { label: 'Раскрытие угла', min: 10, max: 170, start: 35, unit: '°' },
  'adjacent-vertical': { label: 'Заданный угол', min: 10, max: 170, start: 62, unit: '°' },
  'substances': { label: 'Порции соли в модели', min: 0, max: 4, start: 0 },
  'ecosystems': { label: 'Освещённость в модели', min: 0, max: 100, start: 70, unit: '%' }
}

export const timelineLabels: Record<string, string> = {
  'motion': 'Момент поездки',
  'speed': 'Момент поездки',
  'powers': 'Шаг вычисления',
  'power-rules': 'Шаг раскрытия',
  'lines-and-angles': 'Поворот луча',
  'adjacent-vertical': 'Поворот прямой',
  'substances': 'Распределение частиц',
  'atoms-and-molecules': 'Сборка схемы',
  'food-chains': 'Передача по цепи'
}

const format = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 })

export function tripDistance(elapsed: number, stop: number) {
  return Math.min(9, (elapsed - Math.max(0, Math.min(stop, elapsed - 15))) * 0.3)
}

export function labReadout(lesson: string, variant: number, value: number, position: number) {
  switch (lesson) {
    case 'motion':
      return {
        label: variant ? 'Смещение относительно улицы' : 'Смещение относительно водителя',
        value: `${variant ? Math.round(40 * position) : 0} м`,
        note: variant
          ? 'Отметь место пассажира в начале поездки. Фонарь стоит на тротуаре и служит неподвижным ориентиром. К концу поездки пассажир окажется на 40 м правее своего начального положения.'
          : 'Оба человека едут в одном автобусе. Пассажир всё время сидит за водителем на том же расстоянии. Его положение относительно водителя не изменилось: смещение 0 м.'
      }
    case 'speed': {
      const elapsed = (30 + value) * position
      return {
        label: 'Прошло / пройдено',
        value: `${format.format(elapsed)} мин / ${format.format(tripDistance(elapsed, value))} км`,
        note: `За всю поездку: 9 км за ${30 + value} мин. Средняя скорость — ${format.format(540 / (30 + value))} км/ч.`
      }
    }
    case 'powers': {
      const exponent = '²³⁴⁵'[value - 2]
      return {
        label: 'Значение степени',
        value: variant ? `−3${exponent} = −${3 ** value}` : `(−3)${exponent} = ${(-3) ** value}`.replace('-', '−'),
        note: variant ? 'Фиолетовые блоки — множители 3. Жёлтый блок −1 меняет знак результата.' : 'Каждый цветной блок — множитель −3. Чётное число минусов даёт плюс, нечётное — минус.'
      }
    }
    case 'power-rules':
      return {
        label: 'Число множителей x',
        value: variant ? `2 × ${value} = ${2 * value}` : `2 + ${value} = ${2 + value}`,
        note: variant ? `Два множителя x в каждой из ${value} групп.` : `Соединяем группу из двух множителей и группу из ${value}.`
      }
    case 'lines-and-angles': {
      const measured = Math.max(1, Math.round(value * position))
      return { label: 'Величина угла', value: `${measured}°`, note: measured === 90 ? 'Прямой угол' : measured < 90 ? 'Острый угол · меньше 90°' : 'Тупой угол · больше 90°' }
    }
    case 'adjacent-vertical': {
      const measured = Math.round(90 + (value - 90) * position)
      return { label: variant ? 'Вертикальные углы' : 'Смежные углы', value: variant ? `${measured}° = ${measured}°` : `${measured}° + ${180 - measured}° = 180°`, note: 'Бирюзовый сектор показывает исходный угол, янтарный — тот, который сравниваем с ним.' }
    }
    case 'substances':
      return { label: 'Число веществ', value: value ? '2' : '1', note: value ? 'H₂O — молекулы воды. Цветные Na⁺ и Cl⁻ — частицы, которые остаются в воде после растворения соли.' : 'На схеме показаны только молекулы воды H₂O.' }
    case 'atoms-and-molecules':
      return { label: 'Атомы в молекуле', value: variant ? '1 C + 2 O = 3' : '2 H + 1 O = 3', note: 'Сборка показывает, какие атомы соединены. Это схема строения молекулы.' }
    case 'ecosystems':
      return {
        label: 'Свет в модели',
        value: `${value}%`,
        note: variant
          ? 'Вода и освещённость — неживые условия пруда. Тень ослабляет свет, который падает на водоросли.'
          : 'Рыбы и водоросли — живые компоненты пруда. Водорослям свет нужен для фотосинтеза.'
      }
    case 'food-chains': {
      const chain = variant ? ['Лист дуба', 'Гусеница', 'Синица'] : ['Трава', 'Кузнечик', 'Лягушка']
      return { label: 'Звено цепи', value: chain[Math.floor(position * 2 + 0.01)]!, note: 'Стрелка идёт от пищи к организму, который её ест.' }
    }
    default:
      return undefined
  }
}
