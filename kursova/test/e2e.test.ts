import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('реєстрація → запис → результат', async () => {
  const srv = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    env: { ...process.env, PORT: '3999' },
    stdio: 'ignore',
  });
  const url = 'http://localhost:3999';
  try {
    for (let i = 0; i < 50; i++) {
      if (
        await fetch(url + '/health').then(
          (r) => r.ok,
          () => false,
        )
      )
        break;
      await new Promise((r) => setTimeout(r, 200));
    }
    const post = (path: string, body: object, headers = {}) =>
      fetch(url + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      });
    const email = `e2e${Date.now()}@example.com`,
      password = 'password123';
    assert.equal((await post('/api/register', { email, password, fullName: 'Тест' })).status, 201);
    const { token } = (await (await post('/api/login', { email, password })).json()) as { token: string };
    const auth = { authorization: `Bearer ${token}` };
    const [slot] = (await (await fetch(url + '/api/slots')).json()) as { id: number }[];
    const send = () => post('/api/bookings', { slotId: slot.id, topic: 'e2e' }, { ...auth, 'idempotency-key': email });
    const a = (await (await send()).json()) as { id: number };
    const b = (await (await send()).json()) as { id: number };
    assert.equal(a.id, b.id);
    const mine = (await (await fetch(url + '/api/bookings', { headers: auth })).json()) as { id: number }[];
    assert.deepEqual(
      mine.map((x) => x.id),
      [a.id],
    );
    assert.equal((await fetch(`${url}/api/bookings/${a.id}`, { method: 'DELETE', headers: auth })).status, 204);
  } finally {
    srv.kill();
  }
});
