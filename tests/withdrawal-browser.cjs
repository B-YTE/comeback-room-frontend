// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
const { chromium } = require('playwright');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:5338';

for (const width of [1440, 390])
  test('회원 탈퇴 및 세션 격리 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const p = await browser.newPage({
      serviceWorkers: 'block',
      viewport: { width, height: width === 390 ? 844 : 900 },
    });
    p.setDefaultTimeout(6000);
    const errors = [],
      deletes = [];
    p.on('pageerror', (e) => errors.push(e.message));
    let mode,
      gate,
      refresh = 0,
      logout = 0,
      account = 'google';
    await p.route('**/*', async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        path = url.pathname;
      // 외부 요청과 모의 처리되지 않은 변경 요청은 전송하지 않는다.
      if (url.origin !== base) return route.abort();
      if (path === '/src/mocks/browser.ts')
        return route.fulfill({
          contentType: 'text/javascript',
          body: 'export const worker={start:async()=>{}}',
        });
      if (req.method() === 'DELETE') {
        deletes.push([req.url(), req.headers().authorization, req.postData()]);
        if (mode === 'offline') return route.abort();
        if (gate) await gate.promise;
        const status = typeof mode === 'number' ? mode : 200;
        return route.fulfill({
          status,
          json: {
            status,
            code: mode === 'bad' ? 'OTHER' : status === 401 ? 'UNAUTHORIZED' : 'MEMBER_DELETED',
            data: mode === 'payload' ? {} : null,
            message: '회원 탈퇴가 완료되었습니다.',
          },
        });
      }
      if (path.startsWith('/api/')) {
        const ok = (data) => route.fulfill({ json: { data } });
        if (path.endsWith('/refresh')) {
          refresh++;
          return ok({ accessToken: 'google' });
        }
        if (path.endsWith('/login')) return ok({ accessToken: account });
        if (path.endsWith('/logout')) {
          logout++;
          return route.fulfill({ status: mode, json: { code: 'UNAUTHORIZED' } });
        }
        return ok({
          nickname: account,
          rooms: [],
          items: [],
          notifications: [],
          content: [],
          unreadCount: 0,
        });
      }
      if (req.method() !== 'GET') return route.abort();
      if (path === '/src/main.tsx') {
        // 테스트에서만 실제 QueryClient에 접근한다.
        const response = await route.fetch();
        return route.fulfill({
          response,
          body: (await response.text()) + '\nwindow.testClient=queryClient;',
        });
      }
      return route.continue();
    });
    const button = (name) => p.getByRole('button', { name, exact: true });
    const dialog = p.getByRole('dialog', { name: '정말로 탈퇴하시겠어요?' });
    const auth = () =>
      p.evaluate(async () => {
        const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
        const { accessToken, isLoggedIn, logoutUnauthorized } = useAuthStore.getState();
        return [accessToken, isLoggedIn, logoutUnauthorized];
      });
    const myPage = async () => {
      await button(account + ' 프로필 메뉴').click();
      await p.getByRole('link', { name: '마이페이지', exact: true }).click();
      await p.waitForFunction(
        (name) => document.querySelector('#mypage-nickname')?.value === name,
        account,
      );
    };
    const login = async (name) => {
      account = name;
      await p.locator('[name=loginId]').fill('tester123');
      await p.locator('[name=password]').fill('Password123!');
      await button('로그인').click();
      await p.waitForURL(base + '/');
      await myPage();
    };
    await p.goto(base + '/login?google=success');
    await myPage();
    await button('회원 탈퇴').click();
    await dialog.waitFor();
    await button('취소').click();
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(deletes.length, 0);
    await button('회원 탈퇴').click();
    for (const [failure, message] of [
      [401, '다시 로그인'],
      [404, '찾을 수'],
      [500, '서버 오류'],
      ['offline', '네트워크'],
      ['bad', '회원 탈퇴 결과'],
      ['payload', '회원 탈퇴 결과'],
      [201, '회원 탈퇴 결과'],
    ]) {
      mode = failure;
      const count = deletes.length;
      await button('탈퇴하기').click();
      await dialog.getByRole('alert').filter({ hasText: message }).waitFor();
      assert.equal(deletes.length, count + 1);
      assert.deepEqual(await auth(), [account, true, false]);
      assert(await button('탈퇴하기').isEnabled());
    }
    await button('취소').click();
    for (const name of ['google', 'local']) {
      if (name === 'local') await login(name);
      await p.evaluate(() => {
        const client = window.testClient;
        for (const key of ['viewing-list', 'created-rooms', 'room-detail', 'replay-polls'])
          client.setQueryData([key, 1], 'private');
        client.getMutationCache().build(client, { mutationKey: ['private'] });
      });
      await button('회원 탈퇴').click();
      assert.equal(await dialog.getByRole('alert').count(), 0);
      mode = 200;
      gate = Promise.withResolvers();
      const count = deletes.length;
      await button('탈퇴하기').evaluate((el) => {
        el.click();
        el.click();
      });
      await button('탈퇴 처리 중…').waitFor();
      assert(await button('탈퇴 처리 중…').isDisabled());
      assert(await button('취소').isDisabled());
      await p.keyboard.press('Escape');
      await button('팝업 닫기').click();
      assert(await dialog.isVisible());
      assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
      assert.deepEqual(await auth(), [name, true, false]);
      gate.resolve();
      await p.waitForURL(base + '/login');
      assert.equal(deletes.length, count + 1);
      assert.deepEqual(deletes.at(-1), [base + '/api/v1/members/me', 'Bearer ' + name, null]);
      assert.deepEqual(await auth(), [null, false, false]);
      assert.deepEqual(
        await p.evaluate(() => {
          const client = window.testClient;
          return [
            client.getMutationCache().getAll().length,
            client
              .getQueryCache()
              .getAll()
              .filter(
                (q) =>
                  [
                    'notifications',
                    'my-profile',
                    'viewing-list',
                    'created-rooms',
                    'room-detail',
                    'replay-polls',
                  ].includes(q.queryKey[0]) && q.state.data !== undefined,
              ).length,
          ];
        }),
        [0, 0],
      );
      assert.equal(logout, 0);
      assert.equal(refresh, 1);
    }
    // 이전 요청의 응답이 늦게 도착해도 새 세션은 유지한다.
    await login('previous');
    gate = Promise.withResolvers();
    await button('회원 탈퇴').click();
    const request = p.waitForRequest((r) => r.method() === 'DELETE');
    await button('탈퇴하기').click();
    await request;
    account = 'third';
    await p.evaluate(async (token) => {
      const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
      useAuthStore.getState().setAccessToken(token);
    }, account);
    gate.resolve();
    await p.waitForFunction(() => document.querySelector('#mypage-nickname')?.value === 'third');
    await p.waitForFunction(() =>
      Array.from(document.querySelectorAll('button')).some(
        (el) => el.textContent === '회원 탈퇴' && !el.disabled,
      ),
    );
    assert.deepEqual(await auth(), ['third', true, false]);
    mode = 500;
    await button('로그아웃').click();
    await p.getByRole('alert').first().waitFor();
    assert.deepEqual(await auth(), ['third', true, false]);
    mode = 401;
    await button('로그아웃').click();
    await p.waitForURL(base + '/login');
    assert.deepEqual(await auth(), [null, false, true]);
    assert.equal(logout, 2);
    assert.deepEqual(errors, []);
  });
