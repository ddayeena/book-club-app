import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from '../App.jsx'
import useAuth from '../hooks/useAuth.js'
import useClubs from '../hooks/useClubs.js'
import { deferred } from '../test/deferred.js'

const page = vi.hoisted(() => ({ pending: null }))
vi.mock('../providers/AuthProvider.jsx', () => ({ default: ({ children }) => children }))
vi.mock('../providers/ClubsProvider.jsx', () => ({ default: ({ children }) => children }))
vi.mock('../providers/RequestsProvider.jsx', () => ({ default: ({ children }) => children }))
vi.mock('../providers/NotificationsProvider.jsx', () => ({ default: ({ children }) => children }))
vi.mock('../hooks/useAuth.js', () => ({ default: vi.fn() }))
vi.mock('../hooks/useClubs.js', () => ({ default: vi.fn() }))
vi.mock('../hooks/useRequests.js', () => ({ default: () => ({ requests: [], status: 'success' }) }))
vi.mock('../hooks/useNotifications.js', () => ({ default: () => ({ count: 0 }) }))
vi.mock('../routes/personalPages.jsx', () => ({
  ProfilePage: () => { if (page.pending) throw page.pending; return <h1>Профіль читача</h1> },
  MyClubsPage: () => <h1>Клуби читача</h1>,
}))
vi.mock('../routes/requestPages.jsx', () => ({
  RequestsPage: () => <h1>Заявки читача</h1>,
  RequestCreatePage: () => <h1>Створення заявки</h1>,
}))
vi.mock('../routes/editorPages.jsx', () => ({ AuthPage: () => <h1>Вхід</h1> }))

const club = { id: 'c', name: 'Клуб довгих книжкових розмов', ownerId: 'owner', membersCount: 3, genre: 'Проза', format: 'online', language: 'Українська', meetingsPerMonth: 1 }
function History() { const navigate = useNavigate(); return <button onClick={() => navigate(-1)}>Історія назад</button> }
function mount(path) { return render(<MemoryRouter initialEntries={[path]}><App /><History /></MemoryRouter>) }
beforeEach(() => {
  page.pending = null
  useAuth.mockReturnValue({ user: { id: 'reader', name: 'Читач', role: 'user' }, status: 'ready' })
  useClubs.mockReturnValue({ clubs: [club], status: 'success' })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

test('account navigation shell survives lazy loading and history with mocked provider boundaries', async () => {
  mount('/my-clubs')
  await screen.findByRole('heading', { name: 'Клуби читача' })
  const tabs = screen.getByRole('navigation', { name: 'Особистий кабінет' })
  const main = screen.getByRole('main')
  const pending = deferred()
  page.pending = pending.promise
  await userEvent.click(within(tabs).getByRole('link', { name: 'Мій профіль' }))
  expect(screen.getByRole('navigation', { name: 'Особистий кабінет' })).toBe(tabs)
  expect(within(tabs).getByRole('link', { name: 'Мій профіль' })).toHaveAttribute('aria-current', 'page')
  expect(tabs).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent('Завантаження сторінки')
  page.pending = null
  await act(async () => pending.resolve())
  await screen.findByRole('heading', { name: 'Профіль читача' })
  await userEvent.click(within(tabs).getByRole('link', { name: 'Мої заявки' }))
  await screen.findByRole('heading', { name: 'Заявки читача' })
  expect(within(tabs).getByRole('link', { name: 'Мої заявки' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('main')).toBe(main)
  await userEvent.click(screen.getByRole('button', { name: 'Історія назад' }))
  await screen.findByRole('heading', { name: 'Профіль читача' })
  expect(screen.getByRole('navigation', { name: 'Особистий кабінет' })).toBe(tabs)
})

test('header has About and a direct profile link, without requests or a profile dropdown', async () => {
  mount('/profile')
  await screen.findByRole('heading', { name: 'Профіль читача' })
  const header = within(screen.getByRole('banner'))
  expect(header.queryByRole('link', { name: 'Мої заявки' })).not.toBeInTheDocument()
  expect(header.queryByRole('button', { name: 'Меню профілю' })).not.toBeInTheDocument()
  expect(header.getByRole('link', { name: 'Профіль' })).toHaveAttribute('href', '/profile')
  expect(header.getByRole('button', { name: 'Вийти' })).toBeInTheDocument()
  await userEvent.click(header.getByRole('link', { name: 'Про нас' }))
  expect(screen.getByRole('heading', { name: 'Про ReadHub' })).toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Особистий кабінет' })).not.toBeInTheDocument()
})

test('catalog selection reveals one actionable panel, reserves space and clears with the keyboard', async () => {
  const padding = document.documentElement.style.scrollPaddingBottom
  let height = 120
  const observe = vi.fn(), disconnect = vi.fn()
  let resized
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    return { height: this.classList.contains('selection-bar') ? height : 0 }
  })
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback) { resized = callback }
    observe = observe
    disconnect = disconnect
  })
  mount('/clubs')
  expect(screen.queryByRole('complementary', { name: 'Заявка до вибраного клубу' })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: `Обрати «${club.name}»` }))
  const panel = screen.getByRole('complementary', { name: 'Заявка до вибраного клубу' })
  expect(within(panel).getByText(club.name)).toBeInTheDocument()
  expect(within(panel).getByRole('link', { name: 'Оформити заявку' })).toHaveAttribute('href', '/requests/new?clubId=c')
  const spacer = screen.getByTestId('club-selection-space')
  expect(document.documentElement.style.scrollPaddingBottom).toBe('144px')
  expect(spacer.style.blockSize).toBe('144px')
  expect(observe).toHaveBeenCalledWith(panel)
  height = 200
  act(() => resized())
  expect(document.documentElement.style.scrollPaddingBottom).toBe('224px')
  expect(spacer.style.blockSize).toBe('224px')
  height = 180
  act(() => window.dispatchEvent(new Event('resize')))
  expect(document.documentElement.style.scrollPaddingBottom).toBe('204px')
  within(panel).getByRole('button', { name: 'Скасувати вибір' }).focus()
  await userEvent.keyboard('{Enter}')
  expect(screen.queryByRole('complementary', { name: 'Заявка до вибраного клубу' })).not.toBeInTheDocument()
  expect(document.documentElement.style.scrollPaddingBottom).toBe(padding)
  expect(disconnect).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: `Обрати «${club.name}»` })).toHaveFocus()
})

test.each(['owner', 'member', 'archived'])('catalog cannot offer an application to an ineligible %s club', (kind) => {
  useClubs.mockReturnValue({ clubs: [{ ...club, ownerId: kind === 'owner' ? 'reader' : 'owner', isMember: kind === 'member', archivedAt: kind === 'archived' ? '2026-11-01' : null }], status: 'success' })
  mount('/clubs')
  expect(screen.queryByRole('button', { name: `Обрати «${club.name}»` })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Оформити заявку' })).not.toBeInTheDocument()
})

// The guest -> login -> application scenario uses real providers and AuthPage
// in App.providers.test.jsx rather than a mocked login heading here.

test('an already selected club becoming archived removes the application panel', async () => {
  const view = mount('/clubs')
  await userEvent.click(screen.getByRole('button', { name: `Обрати «${club.name}»` }))
  expect(screen.getByRole('link', { name: 'Оформити заявку' })).toBeInTheDocument()
  useClubs.mockReturnValue({ clubs: [{ ...club, archivedAt: '2026-11-01' }], status: 'success' })
  view.rerender(<MemoryRouter initialEntries={['/clubs']}><App /><History /></MemoryRouter>)
  expect(screen.queryByRole('link', { name: 'Оформити заявку' })).not.toBeInTheDocument()
})

test.each([
  ['/profile', 'Профіль читача'],
  ['/my-clubs', 'Клуби читача'],
  ['/requests', 'Заявки читача'],
])('account tabs and the correct page are available after a direct load of %s', async (path, heading) => {
  mount(path)
  const tabs = screen.getByRole('navigation', { name: 'Особистий кабінет' })
  expect(within(tabs).getAllByRole('link')).toHaveLength(3)
  expect(tabs.querySelector('[aria-current="page"]')).toHaveAttribute('href', path)
  expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
})
