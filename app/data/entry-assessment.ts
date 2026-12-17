import type { SubjectSlug } from '#shared/learning'

export interface EntryQuestion {
  subject: SubjectSlug
  prompt: string
  options: string[]
  answer: number
}

export const entryQuestions: EntryQuestion[] = [
  { subject: 'physics', prompt: 'Пловец преодолел 50 метров за 25 секунд. Какова его средняя скорость?', options: ['0,5 м/с', '2 м/с', '25 м/с'], answer: 1 },
  { subject: 'algebra', prompt: 'Как записать произведение 4 · 4 · 4 · 4 с помощью степени?', options: ['4⁴', '4²', '16⁴'], answer: 0 },
  { subject: 'geometry', prompt: 'Один из смежных углов равен 58°. Чему равен другой?', options: ['32°', '58°', '122°'], answer: 2 },
  { subject: 'chemistry', prompt: 'Какой пример относится к смеси?', options: ['Дистиллированная вода', 'Чистый азот', 'Морская вода'], answer: 2 },
  { subject: 'biology', prompt: 'Что из перечисленного относится к неживым условиям среды?', options: ['Влажность воздуха', 'Опыление насекомыми', 'Рост водорослей'], answer: 0 },
  { subject: 'physics', prompt: 'Сумка лежит на сиденье едущего автобуса. Относительно чего она перемещается?', options: ['Относительно сиденья', 'Относительно пола автобуса', 'Относительно остановки'], answer: 2 },
  { subject: 'algebra', prompt: 'Упрости произведение b⁵ · b².', options: ['b¹⁰', 'b⁷', '2b⁷'], answer: 1 },
  { subject: 'geometry', prompt: 'Какой угол является тупым?', options: ['46°', '90°', '108°'], answer: 2 },
  { subject: 'chemistry', prompt: 'Сколько атомов кислорода в молекуле SO₃?', options: ['Один', 'Три', 'Четыре'], answer: 1 },
  { subject: 'biology', prompt: 'Кто в цепи «овёс → мышь → сова» производит органическое вещество за счёт энергии света?', options: ['Овёс', 'Мышь', 'Сова'], answer: 0 }
]
