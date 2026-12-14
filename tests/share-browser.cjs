// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright 환경에서 node tests/share-browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:5338';

for (const width of [1440, 390])
  test('다시보기 공유 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    page.setDefaultTimeout(7000);
    const errors = [];
    let denied = false;
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await page.route('**/iframe_api', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'window.YT={Player:class{destroy(){}}};window.onYouTubeIframeAPIReady()',
      }),
    );
    await page.route('**/api/v1/**', (r) => {
      const request = r.request(),
        path = new URL(request.url()).pathname;
      const roomId = Number(path.match(/watching-rooms\/(\d+)/)?.[1]);
      let data = { nickname: 'tester', notifications: [], items: [], content: [] };
      if (path.endsWith('/refresh')) data = { accessToken: denied ? 'other' : 'host' };
      if (roomId) {
        if (request.method() !== 'GET') errors.push(path);
        if (denied) return r.fulfill({ status: 403, json: { message: '접근 권한이 없습니다.' } });
        if (path.endsWith('/report')) data = { roomId, reportStatus: 'GENERATING' };
        else if (path.endsWith('/chats')) data = { messages: [], hasNext: false };
        else if (path.endsWith('/polls')) data = { polls: [] };
        else
          data = {
            roomId,
            status: 'ENDED',
            title: '시청방 ' + roomId,
            host: { nickname: 'tester' },
            isPublic: roomId === 17,
            privateCode: '1234',
            videoUrl: 'https://youtu.be/M7lc1UVf-VE',
            videoDurationSeconds: 600,
            startAt: '2026-12-12T12:01:00',
            endAt: '2026-12-12T12:11:00',
          };
      }
      return r.fulfill({ json: { data } });
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          async writeText(value) {
            if (window.blockCopy) throw new DOMException('denied', 'NotAllowedError');
            window.copied = value;
          },
        },
      });
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const dialog = page.getByRole('dialog', { name: '공유하기' });
    const open = async () => {
      await button('공유하기').click();
      await dialog.waitFor();
    };
    const copy = button('링크 복사'),
      share = button('기기로 공유하기');
    for (const id of [17, 842]) {
      const url = origin + '/rooms/' + id;
      await page.goto(url + '?source=list#video');
      await open();
      await dialog.getByText(url, { exact: true }).waitFor();
      assert.equal(await share.count(), 0);
      await copy.click();
      await dialog.getByText('링크가 복사되었습니다.').waitFor();
      assert.equal(await page.evaluate(() => window.copied), url);
      await page.evaluate(() => {
        window.blockCopy = true;
      });
      await copy.click();
      await dialog.getByText(/복사하지 못했습니다/).waitFor();
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'share', {
          value: async (payload) => {
            window.shared = payload;
            if (window.failure) throw new DOMException('failed', window.failure);
          },
        });
      });
      await open();
      assert.equal(await dialog.locator('[role=status]').textContent(), '');
      await share.click();
      assert.deepEqual(await page.evaluate(() => window.shared), { title: '시청방 ' + id, url });
      await page.evaluate(() => {
        window.failure = 'NotAllowedError';
      });
      await share.click();
      await dialog.getByText(/공유 메뉴를 열지 못했습니다/).waitFor();
      await page.evaluate(() => {
        window.failure = 'AbortError';
      });
      await share.click();
      assert.equal(await dialog.locator('[role=status]').textContent(), '');
      assert(
        await dialog.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().left >= 0 &&
            el.getBoundingClientRect().right <= innerWidth &&
            el.getBoundingClientRect().bottom <= innerHeight,
        ),
      );
      await button('팝업 닫기').click();
      await dialog.waitFor({ state: 'hidden' });
    }
    denied = true;
    await page.goto(await page.evaluate(() => window.copied));
    await page.getByText('접근 권한이 없습니다.').waitFor();
    assert.equal(await button('공유하기').count(), 0);
    assert.deepEqual(errors, []);
  });
