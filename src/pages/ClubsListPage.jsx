import { useLocation } from 'react-router'
import Link from '../components/navigation/ClubLink.jsx'
import PageHeading from '../components/ui/PageHeading.jsx'
import ClubFilters from '../components/clubs/ClubFilters.jsx'
import ClubList from '../components/clubs/ClubList.jsx'
import useAuth from '../hooks/useAuth.js'
import useClubs from '../hooks/useClubs.js'
import useClubFilters from '../hooks/useClubFilters.js'
import useClubSelection from '../hooks/useClubSelection.js'
import ClubSelectionBar from '../components/clubs/ClubSelectionBar.jsx'

export default function ClubsListPage() {
  const { clubs } = useClubs()
  const { user } = useAuth()
  const { selectedId, selectClub, clearSelection } = useClubSelection()
  const activeClubs = clubs.filter((club) => !club.archivedAt)
  const filters = useClubFilters(activeClubs)
  const location = useLocation()
  const notice = location.state?.notice
  const requestSearch = selectedId
    ? `?${new URLSearchParams({ clubId: selectedId })}`
    : ''
  const selectedClub = activeClubs.find((club) => club.id === selectedId)
  const canApply = selectedClub && !selectedClub.isMember && selectedClub.ownerId !== user?.id

  return (
    <>
      <div className="page-head">
        <div>
          <PageHeading title="Каталог клубів" />
          <p className="page-lead">
            Знайдіть клуб за жанром, форматом і книгою, яку він читає, або створіть власний.
          </p>
        </div>
        {user ? (
          <Link to="/clubs/new" className="link-button">Створити клуб</Link>
        ) : (
          <Link
            to="/login"
            state={{ from: { pathname: '/clubs/new', search: '' } }}
            className="link-button link-button-secondary"
          >
            Увійти, щоб створити клуб
          </Link>
        )}
      </div>

      {notice && <p role="status" className="flash">{notice}</p>}
      {user && clubs.some((club) => club.archivedAt && (club.ownerId === user.id || user.role === 'admin')) && (
        <details><summary>Архів клубів</summary><ul>
          {clubs.filter((club) => club.archivedAt && (club.ownerId === user.id || user.role === 'admin')).map((club) => (
            <li key={club.id}><Link to={`/clubs/${club.id}`}>{club.name}</Link></li>
          ))}
        </ul></details>
      )}

      <div className="catalog-layout">
        <aside className="catalog-aside">
          <ClubFilters
            query={filters.query}
            readingOnly={filters.readingOnly}
            mine={filters.mine}
            canFilterMine={Boolean(user)}
            format={filters.format}
            genre={filters.genre}
            sort={filters.sort}
            genres={filters.genres}
            language={filters.language}
            members={filters.members}
            meetingOnly={filters.meetingOnly}
            onLanguageChange={filters.setLanguage}
            onMembersChange={filters.setMembers}
            onMeetingOnlyChange={filters.setMeetingOnly}
            onQueryChange={filters.setQuery}
            onReadingOnlyChange={filters.setReadingOnly}
            onMineChange={filters.setMine}
            onFormatChange={filters.setFormat}
            onGenreChange={filters.setGenre}
            onSortChange={filters.setSort}
            onReset={filters.resetFilters}
          />
        </aside>

        <section id="catalog-results" className="catalog-results" aria-label="Результати пошуку" tabIndex={-1}>
          <p role="status" className="results-count">
            Показано клубів: {filters.visibleClubs.length}
          </p>
          <ClubList
            clubs={filters.visibleClubs}
            selectedId={selectedId}
            onSelect={selectClub}
            currentUserId={user?.id ?? null}
            emptyTitle={activeClubs.length === 0
              ? 'Активних клубів поки немає.'
              : 'За цими фільтрами нічого не знайдено.'}
          />
          {!canApply && <p className="results-footer">
            <Link to={`/requests/new${requestSearch}`} className="link-inline">
              Підготувати заявку на приєднання
            </Link>
          </p>}
        </section>
      </div>
      {canApply && <ClubSelectionBar club={selectedClub} onClear={() => {
        clearSelection()
        const target = document.getElementById(`select-club-${selectedId}`) ?? document.getElementById('catalog-results')
        target?.focus({ preventScroll: true })
      }} />}
    </>
  )
}
