import { Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { UserDataProvider } from './context/UserDataContext';
import { RemindersProvider } from './context/RemindersContext';
import { NavBar } from './components/NavBar';
import { DiscoverPage } from './pages/DiscoverPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { MyPlansPage } from './pages/MyPlansPage';
import { ProfilePage } from './pages/ProfilePage';
import { SignInPage } from './pages/SignInPage';
import { SharedPlanPage } from './pages/SharedPlanPage';

function NotFound() {
  return (
    <main className="page narrow">
      <h1>Page not found</h1>
      <p>
        <Link to="/">Back to Discover</Link>
      </p>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <UserDataProvider>
        <RemindersProvider>
          <NavBar />
          <Routes>
            <Route path="/" element={<DiscoverPage />} />
            <Route path="/events/:eventId" element={<EventDetailPage />} />
            <Route path="/plans" element={<MyPlansPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/shared/:shareId" element={<SharedPlanPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </RemindersProvider>
      </UserDataProvider>
    </AuthProvider>
  );
}
