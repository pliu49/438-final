import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function NavBar() {
  const { user, signOut } = useAuth();

  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        Seattle Scout
      </NavLink>
      <nav className="nav-links" aria-label="Main">
        <NavLink to="/" end>
          Discover
        </NavLink>
        <NavLink to="/plans">My Plans</NavLink>
        <NavLink to="/profile">Profile</NavLink>
      </nav>
      <div className="nav-account">
        {user ? (
          <>
            <span className="nav-email">{user.email}</span>
            <button type="button" className="button button-light" onClick={signOut}>
              Sign out
            </button>
          </>
        ) : (
          <NavLink to="/signin">Sign in</NavLink>
        )}
      </div>
    </header>
  );
}
