import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import App from '../../App.jsx'
import useAuth from '../../hooks/useAuth.js'
vi.mock('../../services/notificationService.js', () => ({ notificationService: { count: async () => 0 } }))
vi.mock('../../providers/AuthProvider.jsx', () => ({ default: ({ children }) => children }))
vi.mock('../../hooks/useAuth.js', () => ({ default: vi.fn() }))
vi.mock('../../providers/ClubsProvider.jsx', () => ({ default: () => { throw new Error('Catalog unavailable') } }))
vi.mock('../../providers/RequestsProvider.jsx', () => ({ default: () => { throw new Error('Requests unavailable') } }))
vi.mock('../../services/profileService.js', () => ({ profileService: { get: async () => ({ id: 'u', name: 'Reader', remindersEnabled: false }) } }))
beforeEach(() => { useAuth.mockReturnValue({ user: { id: 'u', name: 'Reader', role: 'user' }, status: 'ready' }) })
test('profile opens directly without mounting catalog or request providers', async () => {
  render(<MemoryRouter initialEntries={['/profile']}><App /></MemoryRouter>)
  expect(await screen.findByLabelText('Ім’я')).toHaveValue('Reader')
  expect(screen.queryByText(/404:/)).not.toBeInTheDocument()
})

test('About is public and independent of unavailable catalog and request providers', () => {
  useAuth.mockReturnValue({ user: null, status: 'ready' })
  render(<MemoryRouter initialEntries={['/about/']}><App /></MemoryRouter>)
  expect(screen.getByRole('heading', { name: 'Про ReadHub' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Знайти книжковий клуб' })).toHaveAttribute('href', '/clubs')
})
