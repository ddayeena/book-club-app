import { expect, test } from 'vitest'
import { pluralizeUk } from './pluralizeUk.js'

test.each([
  [0, 'голосів'], [1, 'голос'], [2, 'голоси'], [3, 'голоси'], [4, 'голоси'],
  [5, 'голосів'], [10, 'голосів'], [11, 'голосів'], [12, 'голосів'], [13, 'голосів'], [14, 'голосів'],
  [15, 'голосів'], [20, 'голосів'], [21, 'голос'], [22, 'голоси'], [23, 'голоси'], [24, 'голоси'], [25, 'голосів'],
  [100, 'голосів'], [101, 'голос'], [111, 'голосів'], [112, 'голосів'], [113, 'голосів'], [114, 'голосів'],
  [121, 'голос'], [122, 'голоси'], [1000, 'голосів'],
])('%i → %s', (count, expected) => {
  expect(pluralizeUk(count, ['голос', 'голоси', 'голосів'])).toBe(expected)
})

test.each([
  ['учасник', 'учасники', 'учасників'],
  ['клуб', 'клуби', 'клубів'],
  ['заявка', 'заявки', 'заявок'],
  ['книга', 'книги', 'книг'],
  ['зустріч', 'зустрічі', 'зустрічей'],
  ['коментар', 'коментарі', 'коментарів'],
  ['година', 'години', 'годин'],
])('uses supplied forms for %s', (one, few, many) => {
  const forms = [one, few, many]
  expect(pluralizeUk(1, forms)).toBe(one)
  expect(pluralizeUk(4, forms)).toBe(few)
  expect(pluralizeUk(11, forms)).toBe(many)
  expect(pluralizeUk(21, forms)).toBe(one)
  expect(pluralizeUk(24, forms)).toBe(few)
  expect(pluralizeUk(114, forms)).toBe(many)
})
