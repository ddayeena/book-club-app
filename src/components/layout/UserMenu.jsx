import { Link, useNavigate } from 'react-router'
import useAuth from '../../hooks/useAuth.js'
import UserAvatar from '../profile/UserAvatar.jsx'

export default function UserMenu() {
  const { user } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return (
      <div className="user-menu">
        <Link to="/login" className="text-link">Увійти</Link>
        <Link to="/register" className="pill-link">Реєстрація</Link>
      </div>
    )
  }

  function handleLogout() {
    navigate('/logout')
  }

  return (
    <div className="user-menu">
      <Link to="/profile" className="profile-trigger" aria-label="Профіль">
          <UserAvatar user={user} />
          <span>Профіль</span>
      </Link>
      <button type="button" className="text-button" onClick={handleLogout}>
        Вийти
      </button>
    </div>
  )
}
