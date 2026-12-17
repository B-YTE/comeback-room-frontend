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
  [1440, 900],
])
  test('알림 패널 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(5000);
    const errors = [],
      reads = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let empty = false;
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
      if (req.method() === 'PATCH') reads.push(path);
      const data = path.includes('refresh')
        ? { accessToken: 'A' }
        : path.endsWith('/notifications')
          ? {
              unreadCount: empty ? 0 : 1,
              hasNext: false,
              notifications: empty
                ? []
                : Array.from({ length: 10 }, (_, i) => ({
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
          : { nickname: 'tester', memberId: 1, rooms: [], items: [], content: [] };
      return r.fulfill({ json: { data } });
    });
    const open = page.getByRole('button', { name: /^알림/ });
    const panel = page.locator('[popover][aria-label="알림"]');
    await page.goto('http://127.0.0.1:5338/rooms/new');
    await open.click();
    const times = panel.locator('time');
    await times.first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.QA_SHOTS && [320, 390].includes(width))
      await page.screenshot({ path: process.env.QA_SHOTS + '/panel-' + width + '.png' });
    assert.deepEqual((await times.allTextContents()).slice(0, 3), ['3시간 전', '방금 전', '어제']);
    assert(
      await panel.evaluate((el) =>
        [el, ...el.querySelectorAll('ul,li,p,time')].every(
          (n) => n.classList.contains('truncate') || n.scrollWidth <= n.clientWidth + 1,
        ),
      ),
    );
    assert(
      await times.evaluateAll((nodes) =>
        nodes.every((time) => {
          const title = time.parentElement.querySelector('p').getBoundingClientRect(),
            box = time.getBoundingClientRect();
          return title.right <= box.left || title.bottom <= box.top;
        }),
      ),
    );
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await panel.locator('ul').evaluate((el) => (el.scrollTop = el.scrollHeight));
    assert(await panel.locator('ul').evaluate((el) => el.scrollTop > 0));
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await open.click();
    await page.mouse.click(1, 1);
    await panel.waitFor({ state: 'hidden' });
    await open.press('Enter');
    const read = page.waitForRequest((r) => r.method() === 'PATCH');
    await panel.getByRole('link').first().press('Enter');
    await read;
    await page.waitForURL('**/rooms/42');
    assert.deepEqual(reads, ['/api/v1/notifications/1/read']);
    empty = true;
    await page.goto('http://127.0.0.1:5338/rooms/new');
    await open.click();
    await panel.getByText('새로운 알림이 없어요.').waitFor();
    assert.deepEqual(errors, []);
  });
