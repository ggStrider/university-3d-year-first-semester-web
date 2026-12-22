import { Link, Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/LoginPage";
import { MePage } from "./features/auth/MePage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { UserMenu } from "./features/auth/UserMenu";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { EventPage } from "./features/event/EventPage";

export function App() {
  return (
    <main className="page">
      <header className="page__header">
        <div>
          <h1>
            <Link to="/">EventHub</Link>
          </h1>
          <p className="page__subtitle">Квитки на події</p>
        </div>

        <UserMenu />
      </header>

      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/events/:eventId" element={<EventPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/me"
          element={
            <RequireAuth>
              <MePage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<p className="status">Такої сторінки немає.</p>} />
      </Routes>
    </main>
  );
}
