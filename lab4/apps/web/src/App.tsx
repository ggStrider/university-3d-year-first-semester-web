import { Link, Route, Routes } from "react-router-dom";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { EventPage } from "./features/event/EventPage";

export function App() {
  return (
    <main className="page">
      <header className="page__header">
        <h1>
          <Link to="/">EventHub</Link>
        </h1>
        <p className="page__subtitle">Квитки на події</p>
      </header>

      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/events/:eventId" element={<EventPage />} />
        <Route path="*" element={<p className="status">Такої сторінки немає.</p>} />
      </Routes>
    </main>
  );
}
