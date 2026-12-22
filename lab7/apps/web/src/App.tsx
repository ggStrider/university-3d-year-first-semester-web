import { Link, Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/LoginPage";
import { MePage } from "./features/auth/MePage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { RequireRole } from "./features/auth/RequireRole";
import { UserMenu } from "./features/auth/UserMenu";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { EventPage } from "./features/event/EventPage";
import { EditEventPage } from "./features/organizer/EditEventPage";
import { MyOrdersPage } from "./features/orders/MyOrdersPage";
import { OrderPage } from "./features/orders/OrderPage";
import { OrganizerPage } from "./features/organizer/OrganizerPage";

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
        <Route
          path="/orders"
          element={
            <RequireAuth>
              <MyOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/orders/:orderId"
          element={
            <RequireAuth>
              <OrderPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer"
          element={
            <RequireRole roles={["ORGANIZER", "ADMIN"]}>
              <OrganizerPage />
            </RequireRole>
          }
        />
        <Route
          path="/organizer/events/:eventId"
          element={
            <RequireRole roles={["ORGANIZER", "ADMIN"]}>
              <EditEventPage />
            </RequireRole>
          }
        />
        <Route path="*" element={<p className="status">Такої сторінки немає.</p>} />
      </Routes>
    </main>
  );
}
