// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');

for (const isPublic of [true, false])
  test('시청방 URL 검증 및 생성 ' + (isPublic ? '공개' : '비공개'), async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(5000);
    const posts = [],
      errors = [];
    const pending = Promise.withResolvers();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await page.route('https://i.ytimg.com/**', (r) =>
      r.fulfill({ path: 'src/assets/home/room-1.png' }),
    );
    await page.route('**/api/v1/**', async (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname;
      if (path.endsWith('/notifications/stream'))
        return r.fulfill({ contentType: 'text/event-stream', body: ': heartbeat\n\n' });
      let data = {
        nickname: 'tester',
        memberId: 1,
        rooms: [],
        items: [],
        notifications: [],
        content: [],
      };
      if (path.includes('refresh')) data = { accessToken: 'A' };
      if (path.endsWith('/watching-rooms') && req.method() === 'POST') {
        posts.push(req.postDataJSON());
        await pending.promise;
        data = { roomId: 42 };
      }
      return r.fulfill({ json: { data } });
    });
    await page.goto('http://127.0.0.1:5338/rooms/new');
    await page.fill('#room-title', '영상 감상');
    await page.fill('#room-tag', '음악');
    await page.press('#room-tag', 'Enter');
    await page.fill('#capacity', '50');
    await page.fill('[type=date]', '2099-01-02');
    await page.fill('[type=time]', '16:00');
    if (!isPublic) {
      await page.getByRole('button', { name: /비공개방/ }).click();
      await page.fill('#invite-code', '1234');
    }
    const url = page.locator('#youtube-url'),
      error = page.locator('#youtube-url-error'),
      submit = page.locator('button[type=submit][form=create-room-form]');
    const id = 'M7lc1UVf-VE';
    for (const invalid of [
      '',
      'bad',
      'https://youtu.be/short',
      'https://youtu.be/' + id + 'A',
      'https://youtu.be/M7lc1 UVf-VE',
      'https://youtube.com.fake.test/watch?v=' + id,
      'https://youtube.com@evil.test/watch?v=' + id,
      'https://evil@youtube.com/watch?v=' + id,
      'https://example.com/watch?v=' + id,
    ]) {
      await url.fill(invalid);
      await submit.click();
      await error.waitFor();
      assert(await url.evaluate((el) => el === document.activeElement));
      assert.equal(posts.length, 0);
    }
    if (isPublic && process.env.QA_SHOTS)
      await page.screenshot({ path: process.env.QA_SHOTS + '/invalid.png', fullPage: true });
    const preview = page.getByAltText('시청방 썸네일');
    for (const path of [
      'youtube.com/watch?v=',
      'www.youtube.com/shorts/',
      'www.youtube.com/live/',
      'www.youtube.com/embed/',
      'm.youtube.com/watch?v=',
      'music.youtube.com/watch?v=',
      'youtu.be/',
    ]) {
      await url.fill('https://' + path + id);
      await error.waitFor({ state: 'hidden' });
      assert((await preview.getAttribute('src')).includes(id));
    }
    const videoUrl = isPublic
      ? 'https://www.youtube.com/watch?v=' + id + '&t=10'
      : 'https://youtu.be/' + id + '?si=abc';
    await url.fill('  ' + videoUrl + '  ');
    await preview.evaluate((img) => img.decode());
    if (isPublic && process.env.QA_SHOTS)
      await page.screenshot({ path: process.env.QA_SHOTS + '/valid.png', fullPage: true });
    assert.equal(posts.length, 0);
    const sent = page.waitForRequest(
      (r) => r.method() === 'POST' && r.url().endsWith('/watching-rooms'),
    );
    await url.press('Enter');
    await sent;
    await page.locator('button[form=create-room-form]:disabled').waitFor();
    pending.resolve();
    if (isPublic) await page.waitForURL('**/mypage/created-rooms');
    else await page.getByRole('dialog').getByText('1234').waitFor();
    assert.deepEqual(posts, [
      {
        title: '영상 감상',
        videoUrl,
        isPublic,
        privateCode: isPublic ? null : '1234',
        tags: ['음악'],
        maxParticipants: 50,
        startAt: '2099-01-02T16:00:00',
      },
    ]);
    assert.deepEqual(errors, []);
  });
