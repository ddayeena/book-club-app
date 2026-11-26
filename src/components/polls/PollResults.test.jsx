import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import PollResults from './PollResults.jsx'

test('renders Ukrainian vote counts for each option without changing totals or progress values', () => {
  const counts = [[0, 'голосів'], [1, 'голос'], [2, 'голоси'], [4, 'голоси'], [5, 'голосів'], [11, 'голосів'], [14, 'голосів'], [21, 'голос'], [24, 'голоси'], [25, 'голосів']]
  const totalVotes = counts.reduce((sum, [count]) => sum + count, 0)
  render(<PollResults poll={{ totalVotes, options: counts.map(([votes], index) => ({ id: String(index), title: `Книга ${index}`, author: 'Автор', votes })) }} />)
  const results = screen.getByRole('region', { name: 'Результати голосування' })
  expect(within(results).getByText(`Усього голосів: ${totalVotes}`)).toBeInTheDocument()
  const items = within(results).getAllByRole('listitem')
  counts.forEach(([count, word], index) => {
    expect(items[index]).toHaveTextContent(`Автор · ${count} ${word} ·`)
    const progress = within(items[index]).getByRole('progressbar')
    expect(progress).toHaveAttribute('value', String(count))
    expect(progress).toHaveAttribute('max', String(totalVotes))
  })
})
