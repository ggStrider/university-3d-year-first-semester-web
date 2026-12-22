import type { ReactNode } from "react";
import type { Role } from "@eventhub/contracts";
import { RequireAuth } from "./RequireAuth";
import { useCurrentUser } from "./useAuth";

interface Props {
  roles: Role[];
  children: ReactNode;
}

// Даних не захищає, лише прибирає екран, яким однаково не скористатися. Захист на сервері
export function RequireRole({ roles, children }: Props) {
  return (
    <RequireAuth>
      <RoleGate roles={roles}>{children}</RoleGate>
    </RequireAuth>
  );
}

function RoleGate({ roles, children }: Props) {
  const { user, isPending } = useCurrentUser();

  if (isPending) return <p className="status">Перевіряємо права…</p>;

  if (!user || !roles.includes(user.role)) {
    return <p className="status">Ця сторінка доступна лише організаторам.</p>;
  }

  return children;
}
