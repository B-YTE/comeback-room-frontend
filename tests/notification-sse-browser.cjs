// Chrome, Playwright, Node 24+ 환경에서 node tests/notification-sse-browser.cjs
// Vite와 같은 포트에서 실제 스트림을 제공한다. 운영 API와 MSW는 사용하지 않는다.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { setTimeout: delay } = require('node:timers/promises');

async function until(check) {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await delay(50);
  }
  assert.fail('조건 대기 시간 초과: ' + check);
}

async function setup(t, address) {
  const state = {
    streams: new Set(),
    requests: [],
    reads: 0,
    refreshes: 0,
    sentBearerOnRefresh: false,
    api: 0,
    notices: [],
    statuses: [],
    refresh: () => 'renewed',
  };
  const middleware = (req, res, next) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/src/mocks/browser.ts') {
      res.setHeader('Content-Type', 'application/javascript');
      return res.end('export const worker={start:async()=>{}}');
    }
    if (!path.startsWith('/api/')) return next();
    state.api++;
    const reply = (data, status = 200, code = 'OK') => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status, code, data }));
    };
    if (path.endsWith('/refresh')) {
      if (req.headers.authorization) state.sentBearerOnRefresh = true;
      if (!state.refreshes++) return reply({ accessToken: 'first' });
      return Promise.resolve(state.refresh()).then((token) =>
        token ? reply({ accessToken: token }) : reply(null, 401),
      );
    }
    if (path.endsWith('/stream')) {
      const auth = req.headers.authorization;
      state.requests.push({
        time: Date.now(),
        id: req.headers['last-event-id'],
        first: auth === 'Bearer first',
        renewed: auth === 'Bearer renewed',
        other: auth === 'Bearer other',
      });
      const status = state.statuses.shift();
      if (status) return reply(null, status);
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      res.write(': ready\n\n');
      state.streams.add(res);
      res.on('close', () => state.streams.delete(res));
      return;
    }
    if (path.endsWith('/logout')) return reply(null, 200, 'LOGOUT_SUCCESS');
    if (req.method === 'DELETE') return reply(null, 200, 'MEMBER_DELETED');
    if (path.endsWith('/notifications')) {
      state.reads++;
      return reply({
        notifications: req.headers.authorization === 'Bearer other' ? [] : state.notices,
        unreadCount: req.headers.authorization === 'Bearer other' ? 0 : state.notices.length,
        page: 0,
        hasNext: false,
      });
    }
    reply({
      nickname: 'tester',
      rooms: [],
      size: 9,
      page: 0,
      hasNext: false,
      totalElements: 0,
      watchingNow: 0,
      serverTime: new Date().toISOString(),
    });
  };
  const host = '127.0.0.1';
  const server = await createServer({
    envDir: false,
    server: { host, port: 5487, strictPort: true },
    define: {
      'import.meta.env.VITE_API_BASE_URL':
        address === null ? 'undefined' : JSON.stringify(address ?? 'http://127.0.0.1:5487'),
    },
    plugins: [
      {
        name: 'local-sse',
        configureServer(vite) {
          vite.middlewares.use(middleware);
        },
      },
    ],
  });
  await server.listen();
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(async () => {
    await browser.close();
    for (const s of state.streams) s.end();
    await server.close();
  });
  const p = await browser.newPage({ serviceWorkers: 'block' });
  p.setDefaultTimeout(6000);
  await p.route('**/*', (r) =>
    new URL(r.request().url()).origin === 'http://127.0.0.1:5487' ? r.continue() : r.abort(),
  );
  await p.route('**/src/main.tsx', async (r) => {
    const response = await r.fetch();
    await r.fulfill({
      response,
      body: (await response.text()) + '\nwindow.testClient=queryClient;',
    });
  });
  await p.goto('http://127.0.0.1:5487/');
  const menu = p.locator('header button[aria-expanded]');
  const bell = p.locator('button[aria-label^="알림"]');
  if (address === undefined) {
    await menu.waitFor();
    await until(() => state.streams.size === 1 && state.reads > 0);
    await delay(200);
    assert.equal(state.streams.size, 1);
    assert(state.requests.every((r) => r.first));
  }
  const send = (data) => {
    for (const res of state.streams) res.write(data + '\n\n');
  };
  const drop = (...statuses) => {
    state.statuses.push(...statuses);
    for (const s of state.streams) s.end();
  };
  const swap = () =>
    p.evaluate(async () => {
      const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
      useAuthStore.getState().setAccessToken('other');
    });
  const logout = async () => {
    await menu.click();
    await p.getByRole('button', { name: '로그아웃', exact: true }).click();
    await p.waitForURL('**/login');
  };
  const notice = async () => {
    const n = {
      notificationId: 71,
      title: '이전 알림',
      type: 'ROOM_STARTED',
      content: '방 시작',
      videoTitle: '영상',
      createdAt: new Date().toISOString(),
      roomId: 84,
      isRead: false,
    };
    state.notices = [n];
    send('id: 71\nevent: notification\ndata: ' + JSON.stringify(n));
    await p.getByRole('button', { name: '알림, 읽지 않은 알림 있음' }).waitFor();
    await bell.click();
    await p.getByText('이전 알림').waitFor();
    await p.keyboard.press('Escape');
  };
  return { p, state, menu, bell, drop, send, swap, logout, notice };
}

test('SSE 수신, 일반 오류 백오프, ID 복원, 401 갱신과 재거부 차단', async (t) => {
  const { state, p, send, notice, drop } = await setup(t);
  const reads = state.reads;
  send('event: connect\ndata: connected');
  await until(() => state.reads > reads);
  send('event: heartbeat\ndata: ping');
  await notice();
  const start = state.requests.length;
  await p.locator('a[href="/popular"]').click();
  assert.equal(state.requests.length, start);
  const time = Date.now();
  drop(503);
  await until(() => state.requests.length >= start + 2);
  const [a, b] = state.requests.slice(start);
  assert(a.time - time >= 900 && b.time - a.time >= 1850);
  assert.equal(b.id, '71');
  send('event: connect\ndata: connected');
  await delay(100);
  drop(401, 401);
  await p.waitForURL('**/login');
  assert.equal(state.refreshes, 2);
  assert.equal(state.sentBearerOnRefresh, false);
  assert(state.requests.at(-1).renewed);
  assert.equal(state.requests.at(-1).id, '71');
  assert.equal(state.streams.size, 0);
  await p.getByText(/세션이 만료/).waitFor();
  const count = state.requests.length;
  await delay(1250);
  assert.equal(state.requests.length, count);
});

test('유효한 쿠키로 복원한 뒤 알림 UI 갱신, 계정 교체와 탈퇴', async (t) => {
  const { state, drop, notice, swap, p, menu, bell } = await setup(t);
  drop(401);
  await until(() => state.requests.at(-1).renewed && state.streams.size === 1);
  assert.equal(state.refreshes, 2);
  await notice();
  const previous = [...state.streams][0];
  await swap();
  await until(
    () => state.requests.at(-1).other && state.streams.size === 1 && !state.streams.has(previous),
  );
  assert.equal(state.requests.at(-1).id, undefined);
  await bell.click();
  await p.getByText('새로운 알림이 없어요.').waitFor();
  assert.equal(await p.getByText('이전 알림').count(), 0);
  await p.keyboard.press('Escape');
  await menu.click();
  await p.getByRole('link', { name: '마이페이지', exact: true }).click();
  await p.getByRole('button', { name: '회원 탈퇴', exact: true }).click();
  await p.getByRole('button', { name: '탈퇴하기', exact: true }).click();
  await p.waitForURL('**/login');
  const count = state.requests.length;
  await delay(1250);
  assert.equal(state.requests.length, count);
  assert.equal(state.streams.size, 0);
});

test('직접 계정 교체와 로그아웃은 이전 스트림과 타이머를 폐기', async (t) => {
  const { state, swap, drop, logout, notice } = await setup(t);
  await notice();
  const previous = [...state.streams][0];
  await swap();
  await until(() => state.requests.at(-1).other && !state.streams.has(previous));
  assert.equal(state.requests.at(-1).id, undefined);
  drop();
  const count = state.requests.length;
  await logout();
  await delay(1400);
  assert.equal(state.requests.length, count);
});

for (const mode of ['invalid', 'same', 'logout', 'switch', 'late-error']) {
  test('401 갱신 경합 및 만료 ' + mode, async (t) => {
    const { state, p, drop, swap, logout, notice } = await setup(t);
    await notice();
    const gate = Promise.withResolvers();
    state.refresh = () => gate.promise;
    drop(401);
    await until(() => state.refreshes === 2);
    if (mode === 'logout') await logout();
    if (mode === 'switch' || mode === 'late-error') await swap();
    gate.resolve(
      mode === 'invalid' || mode === 'late-error' ? null : mode === 'same' ? 'first' : 'renewed',
    );
    await delay(1250);
    assert.equal(state.refreshes, 2);
    if (mode === 'switch' || mode === 'late-error') {
      assert(state.requests.at(-1).other);
      assert.equal(state.streams.size, 1);
    } else {
      await p.waitForURL('**/login');
      assert.equal(state.streams.size, 0);
      assert.equal(
        await p.evaluate(() =>
          window.testClient
            .getQueriesData({ queryKey: ['notifications'] })
            .some(([, data]) => !!data),
        ),
        false,
      );
    }
  });
}
for (const address of [null, '', 'not-a-url', 'ftp://invalid.example']) {
  test('잘못된 API 설정은 요청 없이 안내 ' + address, async (t) => {
    const { p, state } = await setup(t, address);
    await p.getByRole('alert').filter({ hasText: 'VITE_API_BASE_URL' }).waitFor();
    assert.equal(state.api, 0);
  });
}

for (const [address, expected] of [
  ['http://127.0.0.1:5487/', 'ws://127.0.0.1:5487/ws/watching-rooms'],
  ['https://example.invalid:8443/', 'wss://example.invalid:8443/ws/watching-rooms'],
]) {
  test('시청방 소켓 주소 ' + expected, async (t) => {
    const { p } = await setup(t, address);
    assert.equal(
      await p.evaluate(async () => {
        const { createRoomSocket } = await import('/src/shared/socket/createRoomSocket.ts');
        return createRoomSocket(async () => '').brokerURL;
      }),
      expected,
    );
  });
}

test('시청 중 갱신은 STOMP를 유지하고 만료는 구독과 개인 캐시를 정리한다', async (t) => {
  const { p, state, drop, send } = await setup(t);
  let connections = 0,
    closed = 0,
    subscribed = false;
  await p.routeWebSocket('**/ws/watching-rooms', (socket) => {
    connections++;
    socket.onClose(() => closed++);
    socket.onMessage((frame) => {
      if (frame.startsWith('CONNECT')) socket.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
      if (frame.startsWith('SUBSCRIBE') && frame.includes('/84/events')) subscribed = true;
      if (frame.startsWith('DISCONNECT')) socket.close();
    });
  });
  await p.route('**/api/v1/watching-rooms/84**', (r) => {
    const path = new URL(r.request().url()).pathname;
    const room = { roomId: 84, status: 'SCHEDULED', serverTime: new Date().toISOString() };
    const data = path.endsWith('/84')
      ? {
          ...room,
          title: 'Room',
          host: { nickname: 'host' },
          joinable: true,
          isPublic: true,
          startAt: new Date(Date.now() + 240000).toISOString(),
          endAt: new Date(Date.now() + 600000).toISOString(),
        }
      : path.endsWith('/participants')
        ? { ...room, ticket: 'ticket', tabId: 'tab', participants: [] }
        : { messages: [], polls: [], hasNext: false };
    return r.fulfill({ json: { data } });
  });
  await p.evaluate(() => {
    history.pushState({}, '', '/rooms/84');
    dispatchEvent(new PopStateEvent('popstate'));
  });
  await until(() => subscribed);
  drop(401);
  await until(() => state.requests.at(-1).renewed && state.streams.size === 1);
  send('event: connect\ndata: connected');
  await delay(250);
  assert.equal(connections, 1);
  assert.equal(closed, 0);
  await p.evaluate(() => window.testClient.setQueryData(['viewing-list', 'backend'], ['private']));
  state.refresh = () => null;
  drop(401);
  await p.waitForURL('**/login');
  await until(() => closed === 1);
  await p.getByText(/세션이 만료/).waitFor();
  assert.equal(
    await p.evaluate(() => window.testClient.getQueryData(['viewing-list', 'backend'])),
    undefined,
  );
  assert.equal(state.refreshes, 3);
});
