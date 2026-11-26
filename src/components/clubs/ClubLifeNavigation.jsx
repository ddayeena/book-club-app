import Link from '../navigation/ClubLink.jsx'

const sections = [
  { key: 'books', title: 'Книги', description: 'Полиця та історія читання', icon: 'M3 4h6a4 4 0 0 1 3 1.4A4 4 0 0 1 15 4h6v15h-6a4 4 0 0 0-3 1.4A4 4 0 0 0 9 19H3V4Zm9 1.4v15' },
  { key: 'polls', title: 'Голосування', description: 'Оберіть наступну книгу', icon: 'm8 5 4-3 4 3M5 10H3v11h18V10h-2M8 7h8v9H8V7Zm-2 9h12' },
  { key: 'meetings', title: 'Зустрічі', description: 'Розклад і деталі подій', icon: 'M4 5h16v16H4V5Zm0 5h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2' },
  { key: 'discussions', title: 'Обговорення', description: 'Теми й думки читачів', icon: 'M4 4h16v12H9l-5 4V4Zm4 4h8m-8 4h5' },
]

export default function ClubLifeNavigation({ club, canReadBooks, canReadPolls, canReadPrivateSections }) {
  const permissions = { books: canReadBooks, polls: canReadPolls, meetings: canReadPrivateSections, discussions: canReadPrivateSections }
  return <nav className="club-life" aria-labelledby="club-life-title">
    <div className="club-life-heading"><h2 id="club-life-title">Життя клубу</h2><p>Ваші наступні сторінки</p></div>
    <ul className="club-life-links">
      {sections.map(({ key, title, description, icon }) => {
        const allowed = permissions[key]
        const titleId = `club-${club.id}-${key}-title`
        const descriptionId = `club-${club.id}-${key}-description`
        const content = <>
          <svg className="club-section-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={icon} /></svg>
          <span className="club-section-copy"><span id={titleId} className="club-section-title">{title}</span><span id={descriptionId} className="club-section-description">{allowed ? description : key === 'books' ? 'Потрібен вхід до акаунта' : 'Доступно учасникам клубу'}</span></span>
          {allowed && <span className="club-section-arrow" aria-hidden="true">↗</span>}
        </>
        return <li key={key}>{allowed
          ? <Link className="club-section-link" to={`/clubs/${club.id}/${key}`} aria-labelledby={titleId} aria-describedby={descriptionId}>{content}</Link>
          : <div className="club-section-link is-unavailable" aria-disabled="true">{content}</div>}</li>
      })}
    </ul>
  </nav>
}
