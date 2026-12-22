import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import type { components } from './api.js';
type T = components['schemas'];

async function api(path: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}) {
  const token = sessionStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      ...extra,
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).title ?? String(res.status));
  return res.status === 204 ? null : res.json();
}
const when = (s: string) => new Date(s).toLocaleString('uk-UA');
const values = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
};

function List<R extends { id: number }>({
  path,
  version,
  row,
}: {
  path: string;
  version: number;
  row: (x: R) => React.ReactNode;
}) {
  const [data, setData] = useState<R[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setData(undefined);
    setError('');
    api(path).then(
      (d) => live && setData(d),
      (e) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [path, version]);
  if (error) return <p role="alert">Помилка: {error}</p>;
  if (!data) return <p>Завантаження…</p>;
  if (!data.length) return <p>Поки що порожньо.</p>;
  return (
    <ul>
      {data.map((x) => (
        <li key={x.id}>{row(x)}</li>
      ))}
    </ul>
  );
}

function Options({ path }: { path: string }) {
  const [items, setItems] = useState<T['Named'][]>([]);
  useEffect(() => {
    api(path).then(setItems, () => setItems([]));
  }, [path]);
  return (
    <>
      {items.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name}
        </option>
      ))}
    </>
  );
}

function Paged<R extends { id: number }>({ path, version, row }: Parameters<typeof List<R>>[0]) {
  const [page, setPage] = useState(1);
  return (
    <>
      <List<R> path={`${path}?page=${page}`} version={version} row={row} />
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Назад
      </button>{' '}
      {page} <button onClick={() => setPage(page + 1)}>Далі</button>
    </>
  );
}

function Admin({ version, run }: { version: number; run: (f: () => Promise<unknown>) => void }) {
  const [page, setPage] = useState(1);
  return (
    <>
      {(['departments', 'disciplines'] as const).map((t) => (
        <section key={t}>
          <h2>{t === 'departments' ? 'Кафедри' : 'Дисципліни'}</h2>
          <form
            onSubmit={(e) => {
              const v = values(e);
              run(() => api(`/admin/${t}`, 'POST', { name: v.name }));
            }}
          >
            <input name="name" aria-label="Назва" required /> <button>Додати</button>
          </form>
          <List<T['Named']>
            path={`/${t}`}
            version={version}
            row={(x) => (
              <>
                {x.id}. {x.name}{' '}
                <button onClick={() => run(() => api(`/admin/${t}/${x.id}`, 'DELETE'))}>Видалити</button>
              </>
            )}
          />
        </section>
      ))}
      <h2>Дисципліни викладача</h2>
      <form
        onSubmit={(e) => {
          const v = values(e);
          const method = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') ?? 'PUT';
          run(() => api(`/admin/teachers/${v.teacher}/disciplines/${v.discipline}`, method));
        }}
      >
        <select key={`t${version}`} name="teacher" aria-label="Викладач" required>
          <Options path="/teachers" />
        </select>
        <select name="discipline" aria-label="Дисципліна" required>
          <Options path="/disciplines" />
        </select>
        <button value="PUT">Прив’язати</button> <button value="DELETE">Відв’язати</button>
      </form>
      <h2>Користувачі</h2>
      <List<T['User']>
        path={`/admin/users?page=${page}`}
        version={version}
        row={(u) => (
          <>
            {u.full_name}, {u.email}, {u.role}
            {u.role === 'student' && (
              <form
                onSubmit={(e) => {
                  const v = values(e);
                  run(() => api(`/admin/users/${u.id}/teacher`, 'PUT', { departmentId: Number(v.dep) }));
                }}
              >
                <input name="dep" type="number" min="1" aria-label="Номер кафедри" placeholder="№ кафедри" required />{' '}
                <button>Зробити викладачем</button>
              </form>
            )}
          </>
        )}
      />
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Назад
      </button>{' '}
      {page} <button onClick={() => setPage(page + 1)}>Далі</button>
    </>
  );
}

function App() {
  const [role, setRole] = useState(sessionStorage.getItem('role'));
  const [version, setVersion] = useState(0);
  const [msg, setMsg] = useState('');
  const [page, setPage] = useState(1);
  const [format, setFormat] = useState('');
  const [filters, setFilters] = useState('');
  const keys = useRef(new Map<number, string>());
  const run = async (f: () => Promise<unknown>) => {
    try {
      await f();
      setMsg('Готово');
      setVersion((v) => v + 1);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const login = (e: FormEvent<HTMLFormElement>) => {
    const v = values(e);
    const isNew = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'new';
    run(async () => {
      if (isNew)
        await api('/register', 'POST', { email: v.email, password: v.password, fullName: v.fullName || v.email });
      const { token } = await api('/login', 'POST', { email: v.email, password: v.password });
      const r: string = JSON.parse(atob(token.split('.')[1])).role;
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('role', r);
      setRole(r);
    });
  };
  const slots = (
    <>
      <h2>Вільні слоти</h2>
      <form
        onSubmit={(e) => {
          const v = Object.entries(values(e)).filter(([, value]) => value);
          setFilters(new URLSearchParams(v).toString());
          setPage(1);
        }}
      >
        {[
          ['teacherId', '/teachers', 'викладач'],
          ['departmentId', '/departments', 'кафедра'],
          ['disciplineId', '/disciplines', 'дисципліна'],
        ].map(([name, path, label]) => (
          <select key={name} name={name} aria-label={label}>
            <option value="">{label}: усі</option>
            <Options path={path} />
          </select>
        ))}
        <input name="date" type="date" aria-label="Дата" /> <button>Знайти</button>
      </form>
      <label>
        Формат{' '}
        <select
          value={format}
          onChange={(e) => {
            setFormat(e.target.value);
            setPage(1);
          }}
        >
          <option value="">усі</option>
          <option value="online">онлайн</option>
          <option value="offline">очно</option>
        </select>
      </label>
      <List<T['Slot']>
        path={`/slots?page=${page}${format && `&format=${format}`}${filters && `&${filters}`}`}
        version={version}
        row={(s) => (
          <>
            {s.teacher}, {when(s.starts_at)}, {s.format}
            {role === 'student' && (
              <form
                onSubmit={(e) => {
                  const v = values(e);
                  const key = keys.current.get(s.id) ?? crypto.randomUUID();
                  keys.current.set(s.id, key);
                  run(async () => {
                    await api('/bookings', 'POST', { slotId: s.id, topic: v.topic } satisfies T['NewBooking'], {
                      'idempotency-key': key,
                    });
                    keys.current.delete(s.id);
                  });
                }}
              >
                <input name="topic" aria-label="Тема" placeholder="Тема питання" required /> <button>Записатися</button>
              </form>
            )}
          </>
        )}
      />
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Назад
      </button>{' '}
      {page} <button onClick={() => setPage(page + 1)}>Далі</button>
    </>
  );
  return (
    <main>
      <h1>Запис на консультації</h1>
      <p role="status">{msg}</p>
      {!role ? (
        <form onSubmit={login}>
          <input name="email" type="email" aria-label="Email" placeholder="Email" required />
          <input name="password" type="password" aria-label="Пароль" placeholder="Пароль" minLength={8} required />
          <input name="fullName" aria-label="Ім’я" placeholder="Ім’я (для реєстрації)" />
          <button value="in">Увійти</button> <button value="new">Зареєструватися</button>
        </form>
      ) : (
        <button
          onClick={() => {
            sessionStorage.clear();
            setRole(null);
          }}
        >
          Вийти
        </button>
      )}
      {role === 'student' && (
        <>
          <h2>Мої записи</h2>
          <Paged<T['Booking']>
            path="/bookings"
            version={version}
            row={(b) => (
              <>
                {b.topic} ({b.status}){' '}
                {b.status === 'active' && (
                  <button onClick={() => run(() => api(`/bookings/${b.id}`, 'DELETE'))}>Скасувати</button>
                )}
              </>
            )}
          />
        </>
      )}
      {role === 'teacher' ? (
        <>
          <h2>Мої слоти</h2>
          <form
            onSubmit={(e) => {
              const v = values(e);
              run(() =>
                api('/teacher/slots', 'POST', {
                  startsAt: new Date(v.start).toISOString(),
                  endsAt: new Date(v.end).toISOString(),
                  format: v.format,
                }),
              );
            }}
          >
            <input name="start" type="datetime-local" aria-label="Початок" required />
            <input name="end" type="datetime-local" aria-label="Кінець" required />
            <select name="format" aria-label="Формат">
              <option>online</option>
              <option>offline</option>
            </select>{' '}
            <button>Додати</button>
          </form>
          <Paged<T['TeacherSlot']>
            path="/teacher/slots"
            version={version}
            row={(s) => (
              <>
                {when(s.starts_at)} {s.student ? `${s.student}: ${s.topic}` : 'вільно'}{' '}
                {s.booking_id ? (
                  <button
                    onClick={() =>
                      run(() => api(`/teacher/bookings/${s.booking_id}`, 'PATCH', { attended: !s.attended }))
                    }
                  >
                    {s.attended ? 'Був' : 'Відмітити'}
                  </button>
                ) : (
                  <>
                    <button onClick={() => run(() => api(`/teacher/slots/${s.id}`, 'DELETE'))}>Видалити</button>
                    <form
                      onSubmit={(e) => {
                        const v = values(e);
                        run(() =>
                          api(`/teacher/slots/${s.id}`, 'PUT', {
                            startsAt: new Date(v.start).toISOString(),
                            endsAt: new Date(v.end).toISOString(),
                            format: s.format,
                          }),
                        );
                      }}
                    >
                      <input name="start" type="datetime-local" aria-label="Новий початок" required />
                      <input name="end" type="datetime-local" aria-label="Новий кінець" required />{' '}
                      <button>Перенести</button>
                    </form>
                  </>
                )}
              </>
            )}
          />
        </>
      ) : role === 'admin' ? (
        <Admin version={version} run={run} />
      ) : (
        slots
      )}
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
