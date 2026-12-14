// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright 환경에서 node tests/google-auth-browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const base = 'http://127.0.0.1:5338';
const token = 'a'.repeat(43);
for (const width of [390, 1440])
  test('Google 및 일반 가입·로그인 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    page.setDefaultTimeout(5000);
    const errors = [],
      posts = [],
      auth = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let refresh = 0,
      failure = '',
      local;
    await page.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await page.route('**/api/v1/**', async (r) => {
      const req = r.request(),
        url = new URL(req.url()),
        path = url.pathname;
      if (req.headers().authorization) auth.push(req.headers().authorization);
      const reply = (data, status = 200, code = 'OK', headers = {}) =>
        r.fulfill({ status, headers, json: { status, data, code } });
      if (path.endsWith('/authorization/google'))
        return r.fulfill({
          status: 302,
          headers: { location: base + '/signup#signupToken=' + token },
        });
      if (path.endsWith('/refresh')) {
        refresh++;
        return (await req.headerValue('cookie'))?.includes('refreshToken=test')
          ? reply({ accessToken: 'restored' })
          : reply(null, 401);
      }
      if (path.endsWith('/availability'))
        return reply({ available: url.searchParams.get('nickname') !== '중복' });
      if (path.endsWith('/google/sign-up')) {
        posts.push(req.postDataJSON());
        if (failure === 'network') return r.abort();
        if (failure) return reply(null, failure === 'DUPLICATE_NICKNAME' ? 409 : 401, failure);
        await new Promise((resolve) => setTimeout(resolve, 200));
        return reply({ accessToken: 'new' }, 201, 'MEMBER_CREATED', {
          'set-cookie': 'refreshToken=test; HttpOnly; Path=/; SameSite=Lax',
        });
      }
      if (path.endsWith('/email/verify')) return reply({ verificationToken: 'verified' });
      if (path.endsWith('/sign-up')) local = req.postDataJSON();
      if (path.endsWith('/login')) return reply({ accessToken: 'local' });
      return reply({ nickname: 'tester', items: [], notifications: [], content: [] });
    });
    const go = (path) => page.goto(base + path);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const see = (text) => page.getByText(text).first().waitFor();
    const fill = (name, value) => page.locator('input[name="' + name + '"]').fill(value);
    const agree = async () => {
      for (const name of ['termsAgreed', 'privacyAgreed'])
        await page.locator('input[name="' + name + '"]').check();
    };
    const check = async () => {
      await button('중복 확인').click();
      await see('사용 가능한 닉네임입니다.');
    };
    const submit = button('회원가입 완료');
    const retry = button('구글로 다시 인증하기');
    const home = async (key) => {
      await page.waitForURL(base + '/');
      await page
        .waitForRequest((req) => req.headers().authorization === 'Bearer ' + key, { timeout: 1500 })
        .catch(() => assert(auth.includes('Bearer ' + key)));
    };
    await go('/login?google=success');
    await see(/로그인 정보를/);
    assert.equal(refresh, 1);
    await go('/login?error=email_already_registered');
    await see(/일반 계정으로/);
    await go('/login?error=google_login_failed');
    await see(/취소되었거나/);
    await button('구글 로그인').click();
    await submit.waitFor();
    assert.equal(page.url(), base + '/signup');
    assert(
      !(await page.evaluate(
        (v) => JSON.stringify([history.state, localStorage, sessionStorage]).includes(v),
        token,
      )),
    );
    assert.equal(
      await page.locator('input[type=password],input[type=email],input[name=loginId]').count(),
      0,
    );
    assert(
      await page
        .locator('main form')
        .evaluate(
          (el) =>
            el.getBoundingClientRect().right <= innerWidth && el.scrollWidth <= el.clientWidth,
        ),
    );
    await page.reload();
    await retry.waitFor();
    await go('/login');
    await go('/signup#signupToken=invalid');
    await retry.waitFor();
    await go('/login');
    await go('/signup#signupToken=');
    await retry.click();
    await submit.waitFor();
    await fill('nickname', '!');
    await button('중복 확인').click();
    await see(/2~10자/);
    await fill('nickname', '중복');
    await button('중복 확인').click();
    await see(/이미 사용/);
    await fill('nickname', '가입자');
    await check();
    await submit.click();
    await agree();
    await fill('nickname', '새회원');
    await submit.click();
    await see(/중복 확인을 완료/);
    assert.equal(posts.length, 0);
    await check();
    failure = 'DUPLICATE_NICKNAME';
    await submit.click();
    await see(/이미 사용/);
    await check();
    failure = 'network';
    await submit.click();
    await see(/요청에 실패/);
    failure = 'GOOGLE_LOGIN_FAILED';
    await submit.click();
    await retry.click();
    failure = '';
    await fill('nickname', '구글회원');
    await check();
    await agree();
    await submit.dblclick();
    await home('new');
    assert.equal(posts.length, 4);
    assert.deepEqual(posts.at(-1), {
      nickname: '구글회원',
      signupToken: token,
      termsAgreed: true,
      privacyAgreed: true,
    });
    assert.equal(await page.evaluate(() => document.cookie.includes('refreshToken')), false);
    const before = refresh;
    await page.reload();
    await home('restored');
    auth.length = 0;
    await go('/login?google=success');
    await home('restored');
    assert.equal(refresh, before + 2);
    await page.context().clearCookies();
    await go('/mypage');
    await page.waitForURL(base + '/login');
    await go('/signup');
    await fill('loginId', 'test123');
    await fill('email', 'user@example.com');
    await button('인증번호 발송').click();
    await see(/발송했습니다/);
    await fill('code', '123456');
    await button('인증하기').click();
    await see(/인증이 완료/);
    await fill('nickname', '일반회원');
    for (const name of ['password', 'passwordConfirm']) await fill(name, 'example123');
    await agree();
    await page.locator('main form button[type=submit]').click();
    await page.waitForURL(base + '/login');
    assert.equal(local.emailVerificationToken, 'verified');
    await fill('loginId', 'test123');
    await fill('password', 'example123');
    await page.locator('main form button[type=submit]').click();
    await home('local');
    assert.deepEqual(errors, []);
  });
