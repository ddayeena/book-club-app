// Ukrainian noun forms after integer counters: 1, 2–4, 0/5–20.
export function pluralizeUk(count, [one, few, many]) {
  const number = Math.abs(count)
  const lastTwo = number % 100
  if (lastTwo >= 11 && lastTwo <= 14) return many
  const last = number % 10
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few
  return many
}
