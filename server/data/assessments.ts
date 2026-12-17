import type { Assessment } from '../../shared/learning'
import { catalog, courses } from './curriculum'

// Keep the original two questions per lesson in the subject test so stored
// attempts still refer to the same questions in the same order.
export const courseTests: Assessment[] = courses.map(course => ({
  id: course.slug,
  title: course.title,
  description: 'Проверь себя по темам, которые есть в каталоге.',
  icon: course.icon,
  questions: catalog.filter(entry => entry.course === course)
    .flatMap(entry => entry.lesson.questions.slice(0, 2).map(question => ({ ...question, path: entry.path })))
}))

export const diagnostic: Assessment = {
  id: 'diagnostic',
  title: 'Входная диагностика',
  description: 'По два вопроса на каждый предмет в твоей подписке. После ответов увидишь разбор и темы для повторения.',
  icon: 'i-lucide-scan-search',
  questions: [
    {
      path: '/subjects/physics/motion',
      prompt: 'Пассажир идёт к хвосту движущегося поезда. Относительно чего он точно движется?',
      options: ['Относительно сидений', 'Относительно своей куртки', 'Относительно пола, только если поезд остановился'],
      answer: 0,
      explanation: 'Пассажир меняет своё положение относительно сидений независимо от скорости поезда.'
    },
    {
      path: '/subjects/physics/speed',
      prompt: 'Самокат проехал 240 метров за минуту. Какова средняя скорость?',
      options: ['2 м/с', '4 м/с', '24 м/с'],
      answer: 1,
      explanation: 'Одна минута — 60 секунд. Делим 240 м на 60 с и получаем 4 м/с.'
    },
    {
      path: '/subjects/algebra/powers',
      prompt: 'Как заменить запись 5 · 5 · 5 степенью?',
      options: ['5³', '3⁵', '15²'],
      answer: 0,
      explanation: 'В произведении три одинаковых множителя, поэтому показатель степени равен 3.'
    },
    {
      path: '/subjects/algebra/power-rules',
      prompt: 'Как упростить a³ · a²?',
      options: ['a⁶', '2a⁵', 'a⁵'],
      answer: 2,
      explanation: 'При умножении степеней с одинаковым основанием показатели складываются.'
    },
    {
      path: '/subjects/geometry/lines-and-angles',
      prompt: 'Как называется угол величиной 135°?',
      options: ['Острый', 'Тупой', 'Развёрнутый'],
      answer: 1,
      explanation: 'Угол между 90° и 180° называется тупым.'
    },
    {
      path: '/subjects/geometry/adjacent-vertical',
      prompt: 'Смежные углы равны. Сколько градусов в каждом?',
      options: ['45°', '90°', '180°'],
      answer: 1,
      explanation: 'Смежные углы в сумме дают 180°. Если они равны, каждый равен 90°.'
    },
    {
      path: '/subjects/chemistry/substances',
      prompt: 'Что из перечисленного является однородной смесью?',
      options: ['Песок с водой', 'Чистый азот', 'Полностью растворённый в воде сахар'],
      answer: 2,
      explanation: 'Сахар равномерно распределён в растворе, а сам раствор состоит из двух веществ.'
    },
    {
      path: '/subjects/chemistry/atoms-and-molecules',
      prompt: 'Сколько всего атомов в молекуле CH₄?',
      options: ['Один', 'Четыре', 'Пять'],
      answer: 2,
      explanation: 'Один атом углерода и четыре атома водорода в сумме дают пять атомов.'
    },
    {
      path: '/subjects/biology/ecosystems',
      prompt: 'Какой фактор среды относится к живым компонентам леса?',
      options: ['Количество света', 'Опыление цветков насекомыми', 'Температура воздуха'],
      answer: 1,
      explanation: 'Опыление насекомыми — пример взаимодействия двух живых организмов.'
    },
    {
      path: '/subjects/biology/food-chains',
      prompt: 'Как правильно записать пищевую цепь луга?',
      options: ['Трава → кузнечик → птица', 'Птица → трава → кузнечик', 'Кузнечик → птица → трава'],
      answer: 0,
      explanation: 'Стрелка направлена от пищи к тому, кто её ест.'
    }
  ]
}

export const olympiad: Assessment = {
  id: 'olympiad',
  title: 'Олимпиадная подборка',
  description: 'Задачи повышенной сложности по предметам из твоей подписки.',
  icon: 'i-lucide-medal',
  questions: [
    {
      path: '/subjects/physics/speed',
      prompt: 'Турист шёл 20 минут со скоростью 3 км/ч, затем 40 минут со скоростью 6 км/ч. Какова средняя скорость за час?',
      options: ['4,5 км/ч', '5 км/ч', '5,5 км/ч'],
      answer: 1,
      explanation: 'За первую треть часа турист прошёл 1 км, за остальные две трети — 4 км. Весь путь 5 км занял 1 час.'
    },
    {
      path: '/subjects/algebra/power-rules',
      prompt: 'Сколько одинаковых слагаемых 2⁶ нужно сложить, чтобы получить 2⁹?',
      options: ['3', '6', '8'],
      answer: 2,
      explanation: '2⁹ = 2⁶ · 2³. Множитель 2³ равен 8 и показывает, сколько раз сложено 2⁶.'
    },
    {
      path: '/subjects/geometry/adjacent-vertical',
      prompt: 'Один из смежных углов на 36° больше второго. Какова величина меньшего угла?',
      options: ['54°', '72°', '108°'],
      answer: 1,
      explanation: 'Сумма углов 180°. Если убрать разницу 36°, останутся два меньших угла с общей мерой 144°. Каждый равен 72°.'
    },
    {
      path: '/subjects/chemistry/atoms-and-molecules',
      prompt: 'Смешали две молекулы O₂ и одну молекулу CO₂. Чему равно отношение числа атомов кислорода к числу атомов углерода?',
      options: ['3 к 1', '4 к 1', '6 к 1'],
      answer: 2,
      explanation: 'Две молекулы O₂ дают четыре атома кислорода. CO₂ добавляет ещё два атома кислорода и один атом углерода.'
    },
    {
      path: '/subjects/biology/food-chains',
      prompt: 'В цепи «трава → заяц → лиса» исчезла лиса. Какое изменение можно обосновать среди первых возможных последствий?',
      options: ['Зайцев может стать больше, а травы меньше', 'Зайцев сразу не станет', 'Лиса начнёт напрямую влиять на рост травы'],
      answer: 0,
      explanation: 'Исчезновение хищника может снизить смертность зайцев. Если зайцев станет больше, они могут съедать больше травы.'
    }
  ]
}
