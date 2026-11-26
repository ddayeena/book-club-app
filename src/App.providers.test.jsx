import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import App from './App.jsx'
import * as authService from './services/authService.js'
import { clubService } from './services/clubService.js'
import { requestService } from './services/requestService.js'
import { profileService } from './services/profileService.js'
import { notificationService } from './services/notificationService.js'
import { deferred } from './test/deferred.js'
import { savedRequest, testClub } from './test/fixtures.js'
import { ServiceError } from './services/ServiceError.js'

// Keep App, routes, pages, guards, hooks and every React provider real.
// Mock only external service boundaries; these tests do not execute Supabase.
vi.mock('./services/dataSource.js', () => ({ isSupabaseData: true }))
vi.mock('./services/authService.js', () => ({ getSession: vi.fn(), getSessionUser: vi.fn(), subscribe: vi.fn(),
  setActiveUser: vi.fn(), currentUserId: vi.fn(), login: vi.fn(), register: vi.fn(), logout: vi.fn() }))
vi.mock('./services/clubService.js', () => ({ clubService: { getAll: vi.fn(), getUniqueMemberCount: vi.fn(), archive: vi.fn() } }))
vi.mock('./services/requestService.js', () => ({ requestService: { getAll: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() } }))
vi.mock('./services/profileService.js', () => ({ profileService: { get: vi.fn(), save: vi.fn() } }))
vi.mock('./services/notificationService.js', () => ({ notificationService: { count: vi.fn() } }))

let session, active, users, records, club, otherClub, notify, unsubscribe
function LocationProbe() {
  const { pathname, search, state } = useLocation()
  return <output data-testid="location">{JSON.stringify({ pathname, search, from: state?.from })}</output>
}
function location() { return JSON.parse(screen.getByTestId('location').textContent) }
async function mount(path) {
  const view = render(<MemoryRouter initialEntries={[path]}><App /><LocationProbe /></MemoryRouter>)
  // Resolve real lazy modules independently of the data assertions' deadlines.
  await act(async () => { await Promise.all([import('./routes/personalPages.jsx'), import('./routes/requestPages.jsx'), import('./routes/editorPages.jsx')]) })
  return view
}
beforeEach(() => {
  vi.resetAllMocks()
  users = { owner: { id: 'owner', name: 'Олена Читач', role: 'user' }, reader: { id: 'reader', name: 'Ірина Читач', role: 'user' } }
  session = { user: { id: 'owner' } }; active = null
  club = { ...testClub, ownerId: 'owner', ownerName: users.owner.name, isMember: true, membersCount: 1, archivedAt: null }
  otherClub = { ...testClub, id: 'club-002', name: 'Інший книжковий клуб', ownerId: 'other-owner', ownerName: 'Інший власник', isMember: false, membersCount: 1, archivedAt: null }
  records = {
    owner: [{ ...savedRequest, clubId: otherClub.id, ownerId: 'owner', status: 'pending', motivation: 'Приватна заявка Олени' }],
    reader: [{ ...savedRequest, id: 'reader-request', ownerId: 'reader', status: 'pending', motivation: 'Приватна заявка Ірини' }],
  }
  unsubscribe = vi.fn()
  authService.getSession.mockImplementation(async () => session)
  authService.getSessionUser.mockImplementation(async (value) => value ? { ...users[value.user.id] } : null)
  authService.subscribe.mockImplementation((callback) => { notify = callback; return { unsubscribe } })
  authService.setActiveUser.mockImplementation((value) => { active = value })
  authService.currentUserId.mockImplementation(() => active?.id ?? null)
  authService.login.mockImplementation(async () => { session = { user: { id: 'reader' } }; return session })
  authService.logout.mockImplementation(async () => { session = null })
  clubService.getAll.mockImplementation(async () => [{ ...club, isMember: active?.id === club.ownerId }, { ...otherClub }])
  clubService.getUniqueMemberCount.mockResolvedValue(2)
  clubService.archive.mockImplementation(async () => { club = { ...club, archivedAt: '2026-11-26T12:00:00Z' } })
  requestService.getAll.mockImplementation(async () => records[active?.id] ?? [])
  profileService.get.mockImplementation(async () => ({ ...users[active.id], avatarPath: null, remindersEnabled: false }))
  profileService.save.mockImplementation(async (draft) => {
    users[active.id] = { ...users[active.id], name: draft.name }
    return { profile: { ...users[active.id], remindersEnabled: draft.remindersEnabled, avatarPath: null } }
  })
  notificationService.count.mockResolvedValue(0)
})

test('guest returns from the actual login form to the selected application with its clubId', async () => {
  session = null
  await mount('/clubs')
  await userEvent.click(await screen.findByRole('button', { name: `Обрати «${club.name}»` }))
  await userEvent.click(screen.getByRole('link', { name: 'Оформити заявку' }))
  await screen.findByRole('heading', { name: 'Вхід' })
  expect(location()).toMatchObject({ pathname: '/login', from: { pathname: '/requests/new', search: '?clubId=club-001' } })
  expect(requestService.getAll).not.toHaveBeenCalled()
  await userEvent.type(screen.getByLabelText('Пошта'), 'reader@example.com')
  await userEvent.type(screen.getByLabelText('Пароль'), 'secret123')
  await userEvent.click(screen.getByRole('button', { name: 'Увійти' }))
  expect(await screen.findByRole('heading', { name: 'Нова заявка' })).toBeInTheDocument()
  expect(location()).toMatchObject({ pathname: '/requests/new', search: '?clubId=club-001' })
  expect(screen.getByRole('form', { name: 'Форма заявки на приєднання' })).toHaveTextContent(club.name)
  expect(authService.login).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ email: 'reader@example.com', password: 'secret123' }))
  expect(requestService.create).not.toHaveBeenCalled()
})

test('real account providers keep tabs during profile loading/save and reuse catalog and requests across tab navigation', async () => {
  const pending = deferred()
  profileService.get.mockReturnValueOnce(pending.promise)
  await mount('/profile')
  await screen.findByText('Завантаження профілю…')
  const tabs = screen.getByRole('navigation', { name: 'Особистий кабінет' })
  expect(clubService.getAll).not.toHaveBeenCalled()
  expect(requestService.getAll).not.toHaveBeenCalled()
  await act(async () => pending.resolve({ ...users.owner, remindersEnabled: false, avatarPath: null }))
  await userEvent.clear(await screen.findByLabelText('Ім’я'))
  await userEvent.type(screen.getByLabelText('Ім’я'), 'Олена Оновлена')
  await userEvent.click(screen.getByRole('button', { name: 'Зберегти профіль' }))
  await screen.findByText('Профіль збережено.')
  expect(within(screen.getByRole('banner')).getByRole('img', { name: 'Аватар: Олена Оновлена' })).toBeInTheDocument()
  expect(profileService.get).toHaveBeenCalledTimes(1)
  expect(profileService.save).toHaveBeenCalledTimes(1)
  await userEvent.click(within(tabs).getByRole('link', { name: 'Мої клуби' }))
  await screen.findByRole('link', { name: club.name })
  expect(clubService.getAll).toHaveBeenCalledTimes(1)
  expect(requestService.getAll).not.toHaveBeenCalled()
  await userEvent.click(within(tabs).getByRole('link', { name: 'Мої заявки' }))
  await screen.findByText('Приватна заявка Олени')
  await userEvent.click(within(tabs).getByRole('link', { name: 'Мої клуби' }))
  await userEvent.click(within(tabs).getByRole('link', { name: 'Мої заявки' }))
  expect(screen.getByRole('navigation', { name: 'Особистий кабінет' })).toBe(tabs)
  expect(screen.getByText('Приватна заявка Олени')).toBeInTheDocument()
  expect(clubService.getAll).toHaveBeenCalledTimes(1)
  expect(requestService.getAll).toHaveBeenCalledTimes(1)
})

test('real provider boundaries discard a previous account response and clear private content on logout', async () => {
  const late = deferred()
  requestService.getAll.mockReturnValueOnce(late.promise)
  await mount('/requests')
  await waitFor(() => expect(requestService.getAll).toHaveBeenCalledTimes(1))
  expect(screen.getByRole('navigation', { name: 'Особистий кабінет' })).toBeVisible()
  session = { user: { id: 'reader' } }
  act(() => notify(session))
  expect(await screen.findByText('Приватна заявка Ірини')).toBeInTheDocument()
  await act(async () => late.resolve(records.owner))
  expect(screen.queryByText('Приватна заявка Олени')).not.toBeInTheDocument()
  expect(requestService.getAll).toHaveBeenCalledTimes(2)
  await userEvent.click(screen.getByRole('button', { name: 'Вийти' }))
  await screen.findByRole('heading', { level: 1, name: /Читайте разом/ })
  expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Увійти' })).toBeInTheDocument()
  expect(screen.queryByText('Приватна заявка Ірини')).not.toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: 'Особистий кабінет' })).not.toBeInTheDocument()
  expect(authService.logout).toHaveBeenCalledTimes(1)
})

test('owner archives from ClubDetailsPage only after confirmation, suppresses duplicate writes and rereads the catalog', async () => {
  const pending = deferred()
  clubService.archive.mockImplementation(async () => { await pending.promise; club = { ...club, archivedAt: '2026-11-26T12:00:00Z' } })
  await mount('/clubs/club-001')
  await userEvent.click(await screen.findByRole('button', { name: 'Архівувати клуб' }))
  expect(clubService.archive).not.toHaveBeenCalled()
  const confirm = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Підтвердити' })
  fireEvent.click(confirm); fireEvent.click(confirm)
  expect(clubService.archive).toHaveBeenCalledExactlyOnceWith(club.id)
  expect(location().pathname).toBe('/clubs/club-001')
  await act(async () => pending.resolve())
  await screen.findByText('Клуб архівовано.')
  expect(location().pathname).toBe('/clubs')
  expect(clubService.getAll).toHaveBeenCalledTimes(2)
  expect(within(screen.getByRole('region', { name: 'Результати пошуку' })).queryByRole('link', { name: club.name })).not.toBeInTheDocument()
  await userEvent.click(screen.getByText('Архів клубів'))
  await userEvent.click(screen.getByRole('link', { name: club.name }))
  expect(await screen.findByRole('button', { name: 'Відновити клуб' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Архівувати клуб' })).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Редагувати клуб' })).not.toBeInTheDocument()
})

test('a guest opening logout directly reaches home without calling the Auth logout service', async () => {
  session = null
  await mount('/logout')
  await screen.findByRole('heading', { level: 1, name: /Читайте разом/ })
  expect(location().pathname).toBe('/')
  expect(authService.logout).not.toHaveBeenCalled()
})

test('failed Auth logout keeps the account available and an explicit retry succeeds once', async () => {
  authService.logout.mockRejectedValueOnce(new ServiceError('Сеанс не завершено'))
  await mount('/logout')
  expect(await screen.findByRole('alert')).toHaveTextContent('Сеанс не завершено')
  expect(screen.getByRole('link', { name: 'Профіль' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Повторити вихід' }))
  await screen.findByRole('heading', { level: 1, name: /Читайте разом/ })
  expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Увійти' })).toBeInTheDocument()
  expect(location().pathname).toBe('/')
  expect(authService.logout).toHaveBeenCalledTimes(2)
})

test('double-clicking logout retry starts one operation and a failed retry re-enables the button', async () => {
  const pending = deferred()
  authService.logout.mockRejectedValueOnce(new ServiceError('Сеанс не завершено')).mockReturnValueOnce(pending.promise)
  await mount('/logout')
  expect(await screen.findByRole('alert')).toHaveTextContent('Сеанс не завершено')
  const retry = screen.getByRole('button', { name: 'Повторити вихід' })
  act(() => { fireEvent.click(retry); fireEvent.click(retry) })
  expect(authService.logout).toHaveBeenCalledTimes(2)
  expect(retry).toBeDisabled()
  await act(async () => pending.reject(new ServiceError('Повторна спроба не вдалася')))
  expect(await screen.findByRole('alert')).toHaveTextContent('Повторна спроба не вдалася')
  expect(retry).toBeEnabled()
  await userEvent.click(retry)
  await screen.findByRole('heading', { level: 1, name: /Читайте разом/ })
  expect(location().pathname).toBe('/')
  expect(authService.logout).toHaveBeenCalledTimes(3)
})

test('cancelling owner archive preserves the active club, focus and route without a write or reread', async () => {
  await mount('/clubs/club-001')
  const trigger = await screen.findByRole('button', { name: 'Архівувати клуб' })
  await userEvent.click(trigger)
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
  expect(clubService.archive).not.toHaveBeenCalled()
  expect(clubService.getAll).toHaveBeenCalledTimes(1)
  expect(location().pathname).toBe('/clubs/club-001')
  expect(screen.getByRole('link', { name: 'Редагувати клуб' })).toBeInTheDocument()
})

test('archive service denial retains the active club and confirmation supports an explicit retry', async () => {
  clubService.archive.mockRejectedValueOnce(new ServiceError('Архівування заборонено', { code: '42501' }))
  await mount('/clubs/club-001')
  await userEvent.click(await screen.findByRole('button', { name: 'Архівувати клуб' }))
  await userEvent.click(screen.getByRole('button', { name: 'Підтвердити' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Архівування заборонено')
  expect(location().pathname).toBe('/clubs/club-001')
  expect(clubService.getAll).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Клуб архівовано.')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Підтвердити' }))
  await screen.findByText('Клуб архівовано.')
  expect(clubService.archive).toHaveBeenCalledTimes(2)
  expect(clubService.getAll).toHaveBeenCalledTimes(2)
})

test('a failed catalog refresh after saved archiving retries only reading, never the archive operation', async () => {
  clubService.getAll.mockResolvedValueOnce([{ ...club }]).mockRejectedValueOnce(new ServiceError('Каталог тимчасово недоступний'))
  await mount('/clubs/club-001')
  await userEvent.click(await screen.findByRole('button', { name: 'Архівувати клуб' }))
  await userEvent.click(screen.getByRole('button', { name: 'Підтвердити' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Каталог тимчасово недоступний')
  await waitFor(() => expect(location().pathname).toBe('/clubs'))
  expect(clubService.archive).toHaveBeenCalledExactlyOnceWith(club.id)
  await userEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))
  await screen.findByText('Клуб архівовано.')
  expect(clubService.archive).toHaveBeenCalledTimes(1)
  expect(clubService.getAll).toHaveBeenCalledTimes(3)
  expect(within(screen.getByRole('region', { name: 'Результати пошуку' })).queryByRole('link', { name: club.name })).not.toBeInTheDocument()
})
