// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');

for (const [width, height] of [
  [320, 720],
  [390, 844],
  [360, 800],
  [640, 900],
  [768, 1024],
  [1024, 900],
  [1920, 1080],
  [1440, 900],
])
  test('Navbar ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let guest = false,
      live = false;
    await page.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await page.route('**/api/v1/**', (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname;
      if (path.endsWith('/notifications/stream'))
        return r.fulfill({ contentType: 'text/event-stream', body: ': heartbeat\n\n' });
      if (path.endsWith('/refresh') && guest) return r.fulfill({ status: 401, json: {} });
      if (path.endsWith('/84'))
        return r.fulfill({
          json: {
            data: {
              roomId: 84,
              title: 'Room',
              status: live ? 'LIVE' : 'ENDED',
              host: { nickname: 'host' },
              isPublic: true,
              joinable: true,
              videoDurationSeconds: 600,
              videoUrl: 'https://youtu.be/M7lc1UVf-VE',
              serverTime: new Date().toISOString(),
              startAt: new Date(Date.now() - 10000).toISOString(),
              endAt: new Date(Date.now() + (live ? 600000 : -1000)).toISOString(),
            },
          },
        });
      if (path.endsWith('/participants'))
        return r.fulfill({
          json: {
            data: {
              roomId: 84,
              status: 'LIVE',
              ticket: 'ticket',
              tabId: 'tab',
              participants: [],
              serverTime: new Date().toISOString(),
            },
          },
        });
      if (path.endsWith('/watching-rooms')) {
        const rooms = Array.from({ length: 9 }, (_, i) => ({
          roomId: i + 1,
          title: 'COMEBACK ROOM ' + (i + 1),
          videoTitle: 'Official Music Video',
          videoThumbnailUrl: '/src/assets/home/room-1.png',
          videoDurationSeconds: 600,
          host: { nickname: 'tester' },
          tags: [],
          status: 'LIVE',
          isPublic: true,
          joinable: true,
          startAt: new Date().toISOString(),
          currentParticipants: 2,
          maxParticipants: 10,
        }));
        return r.fulfill({
          json: {
            data: {
              rooms,
              page: 0,
              size: 9,
              totalElements: 9,
              watchingNow: 18,
              serverTime: new Date().toISOString(),
              hasNext: false,
            },
          },
        });
      }
      const data = path.includes('refresh')
        ? { accessToken: 'A' }
        : path.endsWith('/notifications')
          ? {
              unreadCount: 1,
              hasNext: false,
              notifications: Array.from({ length: 10 }, (_, i) => ({
                notificationId: i + 1,
                type: 'ROOM_STARTED',
                roomId: 42,
                isRead: i > 0,
                title: ['COMEBACK', '시작', 'COMEBACKROOM'.repeat(4)][i % 3],
                content:
                  i === 2 ? '라이브가 곧 시작됩니다. '.repeat(6) : '라이브가 시작되었습니다.',
                videoTitle: 'COMEBACK ROOM Official Music Video '.repeat(4),
                thumbnailUrl: '/src/assets/home/room-1.png',
                createdAt: new Date(Date.now() - [3, 0, 26][i % 3] * 3600000).toISOString(),
              })),
            }
          : {
              polls: [],
              messages: [],
              nickname: 'tester',
              memberId: 1,
              rooms: [],
              items: [],
              content: [],
            };
      return r.fulfill({ json: { data } });
    });
    const open = page.getByRole('button', { name: /^알림/ });
    const panel = page.locator('[popover][aria-label="알림"]');
    const base = 'http://127.0.0.1:5338';
    const header = page.locator('header').first();
    const search = page.getByRole('searchbox');
    const profile = page.getByRole('button', { name: /프로필 메뉴/ });
    const shot = async (name) => {
      if (process.env.QA_SHOTS && [390, 1440].includes(width))
        await page.screenshot({ path: process.env.QA_SHOTS + '/' + width + '-' + name + '.png' });
    };
    const tall = async () => page.addStyleTag({ content: 'main {min-height: 3000px !important}' });
    const move = async (y) => {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(300);
    };
    const check = async (visible) => {
      const box = await header.boundingBox();
      if (visible) {
        assert.equal(box.y, 0);
        await page.waitForFunction(() => {
          const input = document.querySelector('header input[type=search]');
          if (!input) return false;
          const b = input.getBoundingClientRect();
          return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === input;
        });
      } else assert(box.y + box.height <= 0);
    };
    await page.addInitScript(() =>
      localStorage.setItem('comeback-room-search-history', '["COMEBACK"]'),
    );
    await page.goto(base + '/');
    await profile.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await tall();
    await check(true);
    await shot('initial');
    const origin = () =>
      page
        .locator('main')
        .first()
        .evaluate((el) => el.getBoundingClientRect().top + scrollY);
    const top = await origin();
    assert(
      await header.evaluate(
        (el) =>
          el.scrollWidth <= innerWidth &&
          [...el.querySelectorAll('a,button,input')].every((n) => {
            const b = n.getBoundingClientRect();
            return b.left >= 0 && b.right <= innerWidth && b.bottom <= el.offsetHeight;
          }),
      ),
    );
    await move(240);
    await check(false);
    assert.equal(await origin(), top);
    await shot('down');
    await move(238);
    await check(false);
    await move(190);
    await check(true);
    await shot('up');
    await move(192);
    await check(true);
    await move(0);
    await check(true);
    await search.click();
    await page.getByText('최근 검색어').waitFor();
    await shot('search');
    await move(200);
    await check(true);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    assert(await search.evaluate((el) => el === document.activeElement));
    await page.mouse.click(2, height - 5);
    await move(0);
    await profile.click();
    const menu = page.locator('nav:popover-open');
    await menu.waitFor();
    await shot('profile');
    await move(260);
    await check(true);
    await page.keyboard.press('Escape');
    await menu.waitFor({ state: 'hidden' });
    await move(0);
    await open.click();
    await panel.locator('time').first().waitFor();
    await shot('notification');
    await move(320);
    assert(
      await panel.locator('ul').evaluate((el) => {
        el.scrollTop = 150;
        return el.scrollTop > 0;
      }),
    );
    await check(true);
    await page.mouse.click(2, height - 5);
    await panel.waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    if (width !== 1440) return;
    await move(540);
    await check(false);
    await search.focus();
    await check(true);
    await search.fill('test');
    await page.keyboard.press('Enter');
    await page.waitForURL('**/?keyword=test');
    await check(true);
    await page.goBack();
    await check(true);
    await page.goForward();
    await check(true);
    await page.reload();
    await check(true);
    for (const path of ['/popular', '/mypage', '/mypage/viewing-list', '/mypage/created-rooms']) {
      await page.goto(base + path);
      await profile.waitFor();
      await check(true);
      await tall();
      await move(300);
      await check(false);
      await move(0);
      await check(true);
    }
    await page.addStyleTag({ content: 'main {min-height:0!important;height:0;overflow:hidden}' });
    await move(300);
    assert.equal(await page.evaluate(() => scrollY), 0);
    await check(true);
    await page.route('**/iframe_api', (r) =>
      r.fulfill({ contentType: 'text/javascript', body: '' }),
    );
    await page.goto(base + '/rooms/84');
    await page.locator('[data-replay-room]').waitFor();
    await tall();
    await move(220);
    await check(false);
    live = true;
    await page.routeWebSocket('**/ws/**', (socket) =>
      socket.onMessage((frame) => {
        if (frame.startsWith('CONNECT'))
          socket.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
      }),
    );
    await page.reload();
    const chat = page.locator('main .overflow-y-auto').first();
    await chat.evaluate((el) => {
      el.appendChild(document.createElement('div')).style.minHeight = '2000px';
      el.scrollTop = 200;
    });
    assert(await chat.evaluate((el) => el.scrollTop > 0));
    await check(true);
    guest = true;
    for (const path of ['/login', '/signup']) {
      await page.goto(base + path);
      await header.waitFor();
      await tall();
      await move(300);
      assert.equal((await header.boundingBox()).y, -300);
    }
  });
