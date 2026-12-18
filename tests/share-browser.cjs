// VITE_KAKAO_JAVASCRIPT_KEY= VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright 환경에서 node tests/share-browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const origin = process.env.TEST_ORIGIN ?? 'http://127.0.0.1:5338';

// 설정 서버에서 VITE_KAKAO_JAVASCRIPT_KEY=mock-test VITE_PUBLIC_SITE_URL=https://comebackroom.vercel.app
// TEST_ORIGIN=http://127.0.0.1:5339 TEST_KAKAO=1 node tests/share-browser.cjs
const configured = process.env.TEST_KAKAO === '1';
for (const width of [1440, 390])
  test('다시보기 공유 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    page.setDefaultTimeout(7000);
    const errors = [];
    let denied = false;
    const videos = { 17: 'M7lc1UVf-VE', 842: 'aqz-KE-bpKQ' };
    const thumbnail = (id) => 'https://i.ytimg.com/vi/' + videos[id] + '/hqdefault.jpg';
    const titles = { 17: '시청방 17', 842: '한글 & 공백 + #1? 100% 🎉' };
    let override;
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:'))
        errors.push(message.text());
    });
    await page
      .context()
      .route('https://x.com/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: 'intent' }),
      );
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
      if (path.endsWith('/notifications/stream'))
        return r.fulfill({ contentType: 'text/event-stream', body: ': heartbeat\n\n' });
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
            title: titles[roomId],
            host: { nickname: 'tester' },
            isPublic: roomId === 17,
            privateCode: '1234',
            videoUrl: 'https://youtu.be/' + videos[roomId],
            videoThumbnailUrl: override === undefined ? thumbnail(roomId) : override,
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
    let loads = 0;
    await page.route('https://t1.kakaocdn.net/kakao_js_sdk/**', (route) => {
      loads++;
      return route.abort();
    });
    if (configured)
      await page.addInitScript(() => {
        if (location.search.includes('load-error')) return;
        window.initKeys = [];
        window.scraps = [];
        window.calls = 0;
        window.Kakao = {
          isInitialized: () => window.initKeys.length > 0,
          init(key) {
            if (location.search.includes('init-error')) throw new Error('init');
            window.initKeys.push(key);
          },
          Share: {
            async scrapImage({ imageUrl }) {
              window.scraps.push(imageUrl);
              if (location.search.includes('fail')) throw new Error('scrap');
              if (location.search.includes('timeout')) return new Promise(() => {});
              const url = location.search.includes('invalid')
                ? 'https://internal.example/private'
                : 'http://k.kakaocdn.net/dn/' + new URL(imageUrl).pathname.split('/')[2] + '.jpg';
              return { infos: { original: { url } } };
            },
            sendDefault(message) {
              window.calls++;
              window.kakaoMessage = message;
              window.activeClick = navigator.userActivation.isActive;
              if (window.problem) throw new DOMException('failed', window.problem);
            },
          },
        };
      });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const dialog = page.getByRole('dialog', { name: '공유하기' });
    const open = async () => {
      await button('공유하기').click();
      await dialog.waitFor();
    };
    const copy = button('링크 복사'),
      share = button('기기로 공유하기');
    const x = dialog.getByRole('link', { name: 'X(트위터)로 공유하기' });
    const suffix = '\n\n컴백룸에서 함께 봐요! 💗\n\n#컴백룸';
    const checkIntent = async (id) => {
      assert(await x.isVisible());
      const intent = new URL(await x.getAttribute('href'));
      assert.equal(intent.origin + intent.pathname, 'https://x.com/intent/post');
      assert.equal(intent.hash, '');
      assert.deepEqual([...intent.searchParams.keys()], ['text', 'url']);
      assert.equal(intent.searchParams.get('url'), 'https://comebackroom.vercel.app/rooms/' + id);
      return intent;
    };
    const kakao = button('카카오톡으로 공유하기');
    if (configured) {
      for (const failure of ['load-error', 'init-error']) {
        await page.goto(origin + '/rooms/17?' + failure);
        await open();
        await dialog.getByText(/준비하지 못했습니다/).waitFor();
        assert(await kakao.isDisabled());
        await checkIntent(17);
        await copy.click();
        await dialog.getByText('링크가 복사되었습니다.').waitFor();
      }
      assert.equal(loads, 1);
    }
    for (const id of [17, 842]) {
      const url = origin + '/rooms/' + id;
      await page.goto(url + '?source=list#video');
      await open();
      await dialog.getByText(url, { exact: true }).waitFor();
      const intent = await checkIntent(id);
      assert.equal(intent.searchParams.get('text'), '🎬 ' + titles[id] + suffix);
      assert.equal(await x.getAttribute('target'), '_blank');
      assert.equal(await x.getAttribute('rel'), 'noopener noreferrer');
      await copy.focus();
      await page.keyboard.press('Shift+Tab');
      assert(await x.evaluate((el) => el === document.activeElement));
      const [popup] = await Promise.all([
        page.context().waitForEvent('page'),
        id === 17 ? page.keyboard.press('Enter') : x.click(),
      ]);
      await popup.waitForLoadState();
      assert.equal(popup.url(), intent.href);
      assert.equal(await popup.evaluate(() => window.opener), null);
      await popup.close();
      assert.equal(page.url(), url + '?source=list#video');
      if (configured) {
        await kakao.dblclick();
        assert.equal(await page.evaluate(() => window.calls), 1);
        assert.deepEqual(await page.evaluate(() => window.scraps), [thumbnail(id)]);
        const target = 'https://comebackroom.vercel.app/rooms/' + id;
        const link = { webUrl: target, mobileWebUrl: target };
        assert.deepEqual(await page.evaluate(() => window.kakaoMessage), {
          objectType: 'feed',
          content: {
            title: titles[id],
            description: 'COMEBACK ROOM에서 함께 시청하고 이야기해요!',
            imageUrl: 'https://k.kakaocdn.net/dn/' + videos[id] + '.jpg',
            link,
          },
          buttons: [{ title: '시청방 보러 가기', link }],
        });
        assert(await page.evaluate(() => window.activeClick));
        await dialog.getByText(/도메인 오류/).waitFor();
        for (const problem of ['NotAllowedError', 'DomainError', 'AbortError']) {
          await page.evaluate((value) => {
            window.problem = value;
          }, problem);
          await page.waitForTimeout(520);
          await kakao.click();
          if (problem === 'AbortError')
            assert.equal(await dialog.locator('[role=status]').textContent(), '');
          else await dialog.getByText(/공유창을 열지 못했습니다/).waitFor();
        }
      } else {
        assert.equal(await kakao.count(), 0);
        assert.equal(loads, 0);
      }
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
      await page.evaluate(() => {
        window.problem = undefined;
      });
      await open();
      assert.equal(await dialog.locator('[role=status]').textContent(), '');
      if (configured) {
        assert.deepEqual(await page.evaluate(() => window.initKeys), ['mock-test']);
        await kakao.click();
        assert.deepEqual(await page.evaluate(() => window.scraps), [thumbnail(id)]);
      }
      await share.click();
      assert.deepEqual(await page.evaluate(() => window.shared), { title: titles[id], url });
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
    const copied = await page.evaluate(() => window.copied);
    if (configured) {
      const target = 'https://comebackroom.vercel.app/rooms/17';
      const link = { webUrl: target, mobileWebUrl: target };
      for (const [scenario, value] of [
        ['empty', ''],
        ['missing', null],
        ['blob', 'blob:https://example.test/123'],
        ['http', thumbnail(17).replace('https:', 'http:')],
        ['internal', 'https://intranet.test/photo.jpg'],
        ['fail', thumbnail(17)],
        ['invalid', thumbnail(17)],
        ['timeout', thumbnail(17)],
      ]) {
        override = value;
        await page.goto(origin + '/rooms/17?' + scenario);
        await open();
        await kakao.click();
        assert.deepEqual(
          await page.evaluate(() => window.scraps),
          value === thumbnail(17) ? [value] : [],
        );
        assert.deepEqual(await page.evaluate(() => window.kakaoMessage), {
          objectType: 'text',
          text: '시청방 17\nCOMEBACK ROOM에서 함께 시청하고 이야기해요!',
          link,
          buttons: [{ title: '시청방 보러 가기', link }],
        });
        assert(await page.evaluate(() => window.activeClick));
      }
    }
    titles[842] = '한🎉'.repeat(300);
    await page.goto(origin + '/rooms/842');
    await open();
    const longText = (await checkIntent(842)).searchParams.get('text');
    assert(longText.startsWith('🎬 한🎉') && longText.endsWith('…' + suffix));
    assert(Array.from(longText).length * 2 + 24 <= 280);
    denied = true;
    await page.goto(copied);
    await page.getByText('접근 권한이 없습니다.').waitFor();
    assert.equal(await button('공유하기').count(), 0);
    assert.deepEqual(errors, []);
  });
