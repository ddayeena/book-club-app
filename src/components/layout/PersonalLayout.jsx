import { NavLink } from 'react-router'

// The navigation stays outside page providers, loading gates and lazy boundaries.
export default function PersonalLayout({ enabled, children }) {
  return <>
    {enabled && <nav className="personal-nav" aria-label="Особистий кабінет">
      <NavLink to="/profile">Мій профіль</NavLink>
      <NavLink to="/my-clubs">Мої клуби</NavLink>
      <NavLink to="/requests">Мої заявки</NavLink>
    </nav>}
    {children}
  </>
}
