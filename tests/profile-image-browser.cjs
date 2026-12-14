// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright 환경에서 node tests/profile-image-browser.cjs
const { chromium } = require('playwright');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:5338';
const path = '/api/v1/profiles/me';
const storage = 'https://upload.example.test';
const cdn = 'https://images.example.test';

for (const width of [1440, 390])
  test('프로필 이미지 업로드, 캐시 및 세션 격리 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    page.setDefaultTimeout(7000);
    const errors = [],
      calls = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let profile = { nickname: 'tester', profileImageUrl: cdn + '/old' },
      mode = 'ok',
      version = 0,
      account = 'A',
      file,
      gate;
    const key = () =>
      'profile-uploads/1/' + version + '.' + file.mimeType.split('/')[1].replace('jpeg', 'jpg');
    const published = new Map();
    const files = await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 24;
      return ['image/png', 'image/jpeg', 'image/webp'].map((type, i) => {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = ['red', 'blue', 'green'][i];
        ctx.fillRect(0, 0, 24, 24);
        return canvas.toDataURL(type).split(',')[1];
      });
    });
    const png = {
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(files[0], 'base64'),
    };
    await page.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await page.route(cdn + '/**', (r) =>
      mode === 'broken'
        ? r.fulfill({ status: 404 })
        : r.fulfill({
            contentType: published.get(r.request().url())?.mimeType ?? png.mimeType,
            body: published.get(r.request().url())?.buffer ?? png.buffer,
          }),
    );
    await page.route(storage + '/**', async (r) => {
      const req = r.request();
      calls.push(req.method());
      assert.equal(req.method(), 'PUT');
      assert.equal(req.headers().authorization, undefined);
      assert.equal(req.headers().cookie, undefined);
      assert.equal(req.headers()['content-type'], file.mimeType);
      assert.deepEqual(req.postDataBuffer(), file.buffer);
      if (mode === 'hold') await gate.promise;
      return r.fulfill({
        headers: { 'access-control-allow-origin': origin },
        status: mode === 'put' || mode === 'expired' ? 403 : 200,
        body: mode === 'expired' ? '<Message>Request has expired</Message>' : '',
      });
    });
    await page.route('**/api/v1/**', async (r) => {
      const req = r.request(),
        url = new URL(req.url()).pathname;
      const ok = (data) => r.fulfill({ json: { data } });
      const fail = (status, code) => r.fulfill({ status, json: { code } });
      if (/refresh|login/.test(url)) return ok({ accessToken: account });
      if (url.endsWith('/logout'))
        return r.fulfill({ json: { status: 200, code: 'LOGOUT_SUCCESS', data: null } });
      if (url.startsWith(path)) assert.equal(req.headers().authorization, 'Bearer ' + account);
      if (url === path) return ok(profile);
      if (url === path + '/nickname') {
        profile.nickname = req.postDataJSON().nickname;
        return ok({ nickname: profile.nickname });
      }
      if (url === path + '/profile-image/presigned-url') {
        calls.push(req.method());
        version++;
        assert.deepEqual(req.postDataJSON(), { fileName: file.name, contentType: file.mimeType });
        if (mode === 'presign') return fail(400, 'BAD_REQUEST');
        if (mode === 'type') return fail(400, 'INVALID_IMAGE_TYPE');
        if (mode === 'auth') return fail(401, 'UNAUTHORIZED');
        if (mode === 'server') return fail(500, 'SERVER_ERROR');
        return ok({ uploadUrl: storage + '/' + version, objectKey: key(), expiresIn: 300 });
      }
      if (url === path + '/profile-image') {
        calls.push(req.method());
        assert.deepEqual(req.postDataJSON(), { objectKey: key() });
        if (mode === 'patch') return fail(400, 'BAD_REQUEST');
        if (mode === 'invalid') return fail(400, 'INVALID_PROFILE_IMAGE');
        if (mode === 'missing') return fail(404, 'PROFILE_NOT_FOUND');
        profile.profileImageUrl = cdn + '/' + version;
        published.set(profile.profileImageUrl, file);
        return ok({ profileImageUrl: profile.profileImageUrl });
      }
      return ok({ items: [], content: [], rooms: [], notifications: [] });
    });
    await page.goto(origin + '/mypage');
    const button = (name) => page.getByRole('button', { name, exact: true });
    const edit = button('프로필 이미지 변경'),
      input = page.locator('input[type=file]'),
      nickname = page.locator('#mypage-nickname');
    const notice = (text) => page.locator('#image-notice').filter({ hasText: text }).waitFor();
    const select = async (next, scenario = 'ok') => {
      calls.length = 0;
      file = next;
      mode = scenario;
      const choosing = page.waitForEvent('filechooser');
      await edit.click();
      await (await choosing).setFiles(next);
    };
    const check = async () => {
      const menu = button(profile.nickname + ' 프로필 메뉴');
      const img = 'img[src="' + profile.profileImageUrl + '"]';
      await page.locator(img + '[alt="프로필"]').waitFor();
      await menu.locator(img).waitFor();
      await menu.click();
      await page.locator('nav[popover]').locator(img).waitFor();
      await menu.click();
      assert.equal(await nickname.inputValue(), profile.nickname);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    };
    await check();
    for (const next of [
      png,
      { name: 'photo.JPEG', mimeType: 'image/jpeg', buffer: Buffer.from(files[1], 'base64') },
      { name: 'photo.webp', mimeType: 'image/webp', buffer: Buffer.from(files[2], 'base64') },
    ]) {
      await select(next);
      await notice('변경되었습니다');
      assert.deepEqual(calls, ['POST', 'PUT', 'PATCH']);
      await check();
    }
    if (process.env.PROFILE_SCREENSHOTS)
      await page.screenshot({
        fullPage: true,
        path: process.env.PROFILE_SCREENSHOTS + '/success' + width + '.png',
      });
    await nickname.fill('새닉네임');
    await button('닉네임 수정').click();
    await page.getByText('닉네임이 수정되었습니다.').waitFor();
    await check();
    await page.reload();
    await check();
    for (const [override, message] of [
      [{ buffer: Buffer.alloc(0) }, '빈 파일'],
      [{ buffer: Buffer.alloc(5242881) }, '5MB'],
      [{ name: 'image.gif', mimeType: 'image/gif' }, 'WebP'],
      [{ name: 'wrong.jpg' }, 'WebP'],
      [{ mimeType: 'image/jpeg' }, 'WebP'],
    ]) {
      await select({ ...png, ...override });
      await notice(message);
      assert.deepEqual(calls, []);
    }
    // 크기 제한은 5 MiB를 포함한다. 발급 단계에서 멈춰 경계값만 확인한다.
    await select({ ...png, buffer: Buffer.alloc(5 * 1024 * 1024) }, 'presign');
    await notice('발급받지');
    assert.deepEqual(calls, ['POST']);
    const previous = profile.profileImageUrl;
    for (const [scenario, text, count] of [
      ['presign', '발급받지', 1],
      ['type', 'WebP', 1],
      ['server', '서버 오류', 1],
      ['auth', '인증이 만료', 1],
      ['put', '업로드에 실패', 2],
      ['expired', '링크가 만료', 2],
      ['patch', '확정하지', 3],
      ['invalid', '유효하지', 3],
      ['missing', '찾을 수', 3],
    ]) {
      await select(png, scenario);
      await notice(text);
      assert.deepEqual(calls, ['POST', 'PUT', 'PATCH'].slice(0, count));
      assert.equal(profile.profileImageUrl, previous);
      await check();
    }
    await select(png, 'broken');
    await notice('불러오지 못했습니다');
    mode = 'ok';
    await button('다시 불러오기').click();
    await page.locator('img[alt="프로필"]').waitFor();
    await select(png);
    await notice('변경되었습니다');
    await check();
    const hold = async () => {
      gate = Promise.withResolvers();
      const put = page.waitForRequest(storage + '/**');
      await select(png, 'hold');
      await put;
      await notice('업로드하고');
      if (process.env.PROFILE_SCREENSHOTS)
        await page.screenshot({
          fullPage: true,
          path: process.env.PROFILE_SCREENSHOTS + '/pending' + width + '.png',
        });
      assert(await edit.isDisabled());
      await input.setInputFiles(png);
      assert.deepEqual(calls, ['POST', 'PUT']);
    };
    await hold();
    await button('로그아웃').click();
    await page.waitForURL('**/login');
    account = 'B';
    profile = { nickname: 'second', profileImageUrl: cdn + '/other' };
    await page.locator('[name=loginId]').fill('testerB');
    await page.locator('[name=password]').fill('Password123!');
    await button('로그인').click();
    await page.waitForURL(origin + '/');
    await button('second 프로필 메뉴').click();
    await page.getByRole('link', { name: '마이페이지', exact: true }).click();
    gate.resolve();
    await check();
    assert.deepEqual(calls, ['POST', 'PUT']);
    await hold();
    account = 'C';
    profile = { nickname: 'third', profileImageUrl: cdn + '/third' };
    await page.evaluate(async (token) => {
      const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
      useAuthStore.getState().setAccessToken(token);
    }, account);
    gate.resolve();
    await check();
    assert.deepEqual(calls, ['POST', 'PUT']);
    await hold();
    await page.evaluate(async () => {
      const { useAuthStore } = await import('/src/stores/useAuthStore.ts');
      useAuthStore.getState().setAccessToken(null);
    });
    gate.resolve();
    await page.waitForURL('**/login');
    assert.deepEqual(calls, ['POST', 'PUT']);
    assert.deepEqual(errors, []);
  });
