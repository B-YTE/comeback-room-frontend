// VITE_ENABLE_MY_ROOMS_API=true VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright가 있는 환경에서 node tests/room-list-browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const base = 'http://127.0.0.1:5338';
function room(id) {
  return {
    roomId: id,
    title: 'Room ' + id,
    videoTitle: 'Video ' + id,
    videoThumbnailUrl: '/favicon.ico',
    videoDurationSeconds: 600,
    videoUrl: 'https://youtu.be/M7lc1UVf-VE',
    host: { nickname: 'tester' },
    tags: [],
    status: id >= 100 ? 'ENDED' : id === 2 ? 'SCHEDULED' : 'LIVE',
    isPublic: id !== 3,
    joinable: true,
    startAt: '2026-12-14T10:00:00',
    endAt: '2026-12-14T10:10:00',
    serverTime: '2026-12-14T10:01:00',
    currentParticipants: 2,
    maxParticipants: 10,
  };
}
for (const width of [1440, 768, 390])
  test('인기 영상과 목록 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const p = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    p.setDefaultTimeout(6500);
    let badRequest = true;
    let popular = 10,
      loggedIn = true,
      calls = 0,
      failList = false,
      failPopular = false;
    const personal = [],
      errors = [],
      queries = [],
      joins = [];
    const text = (value) => p.getByText(value, { exact: true }).first();
    const button = (name) => p.getByRole('button', { name, exact: true });
    const list = p
      .locator('section')
      .filter({ has: p.getByRole('heading', { name: /시청방 목록/ }) });
    const cards = list.locator('a[href^="/rooms/"]');
    const go = (path) => p.goto(base + path);
    const search = async (keyword) => {
      const field = p.getByLabel('검색어', { exact: true });
      await field.fill(keyword);
      await field.press('Enter');
    };
    const params = () => new URL(p.url()).searchParams;
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await p.route('**/iframe_api', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'window.YT={Player:class{destroy(){}}};window.onYouTubeIframeAPIReady()',
      }),
    );
    await p.route('**/api/v1/**', async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        path = url.pathname,
        q = url.searchParams,
        page = Number(q.get('page')),
        id = Number(path.match(/watching-rooms\/(\d+)/)?.[1]);
      const fail = (status = 500, code = 'ERROR') =>
        route.fulfill({ status, json: { code, message: 'error' } });
      let data = { nickname: 'tester', rooms: [], items: [], notifications: [], content: [] };
      if (path.endsWith('/refresh')) {
        if (!loggedIn) return fail(401);
        data = { accessToken: 'mock' };
      } else if (path.endsWith('/popular')) {
        if (url.search) errors.push(url.search);
        calls++;
        if (failPopular) return fail();
        data = { rooms: Array.from({ length: popular }, (_, i) => room(120 - i)) };
      } else if (path.includes('/members/me/watching-')) {
        const tags = q.getAll('tags');
        personal.push(q.toString());
        const matches = [['카리나'], ['에스파'], ['에스파', '카리나'], [], [], []]
          .map((values, i) => ({ ...room(200 + i), tags: values }))
          .filter((item) => tags.every((tag) => item.tags.includes(tag)));
        data = {
          rooms: matches.slice(page * 5, page * 5 + 5),
          page,
          size: 5,
          totalPages: Math.ceil(matches.length / 5),
          hasNext: matches.length > (page + 1) * 5,
        };
      } else if (path.endsWith('/watching-rooms')) {
        queries.push(Object.fromEntries(q));
        if (q.get('size') !== '9') errors.push('size');
        if (failList) return fail();
        const keyword = q.get('keyword');
        if (keyword === 'bad' && badRequest) {
          badRequest = false;
          return fail(400);
        }
        // 서버의 네 가지 검색 필드에 대응하는 모의 응답
        const fixtures = [
          { ...room(2), title: 'aespa 컴백' },
          { ...room(3), title: '첫 콘서트' },
          { ...room(4), videoTitle: '긴 영상제목 예시' },
          { ...room(5), host: { nickname: '방장닉네임' } },
          { ...room(6), tags: ['KPOP'] },
        ];
        const match =
          keyword &&
          fixtures.find(
            (item) =>
              [item.title, item.videoTitle, item.roomId === 5 ? item.host.nickname : ''].some((v) =>
                v.toLowerCase().includes(keyword.toLowerCase()),
              ) || item.tags.some((tag) => tag.includes(keyword.replaceAll(' ', '').toUpperCase())),
          );
        if (match) {
          return route.fulfill({
            json: {
              data: {
                rooms: [match],
                totalElements: 1,
                page,
                size: 9,
                watchingNow: 4,
                hasNext: false,
                serverTime: match.serverTime,
              },
            },
          });
        }
        if (keyword === 'slow') await new Promise((resolve) => setTimeout(resolve, 850));
        const totalElements = keyword === 'none' ? 0 : keyword === 'many' ? 58 : 23;
        data = {
          rooms: Array.from({ length: Math.min(9, totalElements - page * 9) }, (_, i) =>
            room(page * 9 + i + 1 + (keyword === 'slow' ? 40 : 0)),
          ),
          totalElements,
          page,
          size: 9,
          watchingNow: 4,
          hasNext: (page + 1) * 9 < totalElements,
          serverTime: room(1).serverTime,
        };
      } else if (id) {
        if (path.endsWith('/participants')) {
          joins.push(id);
          return fail(403, id === 3 ? 'PRIVATE_CODE_REQUIRED' : 'WATCHING_ROOM_FULL');
        }
        if (path.endsWith('/report')) data = { roomId: id, reportStatus: 'GENERATING' };
        else if (path.endsWith('/chats')) data = { messages: [], hasNext: false };
        else if (path.endsWith('/polls')) data = { polls: [] };
        else data = room(id);
      }
      return route.fulfill({ json: { data } });
    });
    const popularCards = p
      .locator('a[href^="/rooms/1"]:visible')
      .filter({ hasText: /Video 1\d\d/ });
    for (popular of [0, 2, 3, 4, 10]) {
      await go('/');
      await text(popular ? 'Room 120' : '아직 인기 시청방이 없어요.').waitFor();
      const limit = width >= 640 && width < 1024 ? 4 : 3;
      assert.deepEqual(
        await popularCards.evaluateAll((nodes) => nodes.map((n) => n.pathname)),
        Array.from({ length: Math.min(limit, popular) }, (_, i) => '/rooms/' + (120 - i)),
      );
      const before = calls;
      await p.getByRole('link', { name: '전체 보기', exact: true }).click();
      await p.waitForURL('**/popular');
      await p.getByRole('link', { name: '홈으로', exact: true }).waitFor();
      assert.equal(calls, before);
      assert.deepEqual(
        await popularCards.evaluateAll((nodes) => nodes.map((n) => n.pathname)),
        Array.from({ length: popular }, (_, i) => '/rooms/' + (120 - i)),
      );
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    }
    await text('Room 111').click();
    await p.waitForURL('**/rooms/111');
    await text('채팅 다시보기').waitFor();
    await p.getByText(/레포트를 생성/).waitFor();
    assert.deepEqual(joins, []);
    failPopular = true;
    await go('/popular');
    await text('다시 시도').waitFor();
    failPopular = false;
    await text('다시 시도').click();
    await text('Room 120').waitFor();
    await p.getByRole('link', { name: '홈으로', exact: true }).click();
    await text('Room 1').waitFor();
    assert.equal(await cards.count(), 9);
    assert(await button('이전 페이지').isDisabled());
    await button('2페이지').click();
    await text('Room 10').waitFor();
    await p.waitForFunction(() => {
      const y = document.querySelector('section.scroll-mt-6 h2')?.getBoundingClientRect().top;
      return y >= -1 && y < 60;
    });
    assert.equal(await button('2페이지').getAttribute('aria-current'), 'page');
    assert.equal(queries.at(-1).page, '1');
    assert.equal(await cards.count(), 9);
    await button('다음 페이지').click();
    await text('Room 19').waitFor();
    assert.equal(await cards.count(), 5);
    assert(await button('다음 페이지').isDisabled());
    assert.match(await list.locator('h2').innerText(), /23/);
    await search('에스파');
    await text('Room 1').waitFor();
    assert.equal(queries.at(-1).page, '0');
    await button('2페이지').click();
    await text('Room 10').waitFor();
    await button('진행 중').click();
    await text('Room 1').waitFor();
    assert.equal(params().get('page'), '1');
    for (const choice of ['참여 인원순', '공개']) {
      await button('2페이지').click();
      await text('Room 10').waitFor();
      await button('필터').click();
      await button(choice).click();
      await button('적용하기').click();
      await text('Room 1').waitFor();
      assert.equal(params().get('page'), '1');
    }
    await button('2페이지').click();
    await text('Room 10').waitFor();
    await p.reload();
    await text('Room 10').waitFor();
    assert.deepEqual(queries.at(-1), {
      keyword: '에스파',
      page: '1',
      size: '9',
      sort: 'PARTICIPANT',
      status: 'LIVE',
      visibility: 'PUBLIC',
    });
    await button('3페이지').click();
    await text('Room 19').waitFor();
    await p.goBack();
    await text('Room 10').waitFor();
    await p.goForward();
    await text('Room 19').waitFor();
    await p.getByLabel('검색어', { exact: true }).click();
    await text('에스파').waitFor();
    const input = p.getByLabel('검색어', { exact: true });
    assert.equal(await input.inputValue(), '에스파');
    await input.fill('  AeSpA  ');
    await button('시청방 검색').click();
    await text('aespa 컴백').waitFor();
    assert.equal(params().get('keyword'), 'AeSpA');
    assert.deepEqual(queries.at(-1), {
      keyword: 'AeSpA',
      page: '0',
      size: '9',
      sort: 'LATEST',
      visibility: 'ALL',
      status: 'ALL',
    });
    await p.reload();
    await text('aespa 컴백').waitFor();
    assert.equal(await input.inputValue(), 'AeSpA');
    const repeated = p.waitForRequest(
      (r) =>
        new URL(r.url()).searchParams.get('keyword') === 'AeSpA' &&
        r.url().includes('/api/v1/watching-rooms'),
    );
    await search('AeSpA');
    await repeated;
    await input.fill('콘서트');
    await text('‘콘서트’ 검색').click();
    await text('첫 콘서트').waitFor();
    await p.goBack();
    await text('aespa 컴백').waitFor();
    assert.equal(await input.inputValue(), 'AeSpA');
    await p.goForward();
    await text('첫 콘서트').waitFor();
    assert.equal(await input.inputValue(), '콘서트');
    await input.fill('aes');
    await text('AeSpA').click();
    await text('aespa 컴백').waitFor();
    for (const [term, result] of [
      ['영상제목', '긴 영상제목 예시'],
      ['방장닉', '방장닉네임'],
      ['K Pop', 'Room 6'],
    ]) {
      await search(term);
      await p.waitForURL((u) => u.searchParams.get('keyword') === term);
      await text(result).waitFor();
      assert.equal(queries.at(-1).keyword, term);
    }
    await search('bad');
    await text('다시 시도').click();
    await text('Room 1').waitFor();
    await search('none');
    await p.getByText(/에 대한 시청방이 없어요/).waitFor();
    assert.equal(await button('다음 페이지').count(), 0);
    const slow = p.waitForRequest(/keyword=slow/);
    await search('slow');
    await slow;
    await search('many');
    await text('Room 1').waitFor();
    await p.waitForTimeout(950);
    assert.equal(await text('Room 41').count(), 0);
    await button('5페이지').click();
    await text('Room 37').waitFor();
    await button('7페이지').click();
    await text('Room 55').waitFor();
    assert.equal(await cards.count(), 4);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    await button('필터').click();
    await button('비공개').click();
    await button('적용하기').click();
    await p.waitForURL((url) => url.searchParams.get('visibility') === 'PRIVATE');
    await text('Room 1').waitFor();
    assert.equal(queries.at(-1).visibility, 'PRIVATE');
    assert.equal(params().get('page'), '1');
    await go('/?keyword=test&page=50');
    await text('Room 19').waitFor();
    assert.equal(params().get('page'), '3');
    await go('/?keyword=test&page=-2');
    await text('Room 1').waitFor();
    assert.equal(params().get('page'), '1');
    failList = true;
    await go('/?keyword=test');
    await text('다시 시도').waitFor();
    failList = false;
    await text('다시 시도').click();
    await text('Room 1').waitFor();
    for (const id of [1, 2, 3]) {
      await text('Room ' + id).click();
      await p.waitForURL('**/rooms/' + id);
      if (id === 3) await p.getByLabel('초대코드', { exact: true }).waitFor();
      else await p.getByText(/정원이 가득/).waitFor();
      assert.equal(joins.at(-1), id);
      await p.goBack();
      await text('Room 1').waitFor();
    }
    for (const path of ['created-rooms', 'viewing-list']) {
      await go('/mypage/' + path);
      await text('Room 200').waitFor();
      const group = p.getByRole('group', { name: '아티스트 필터' });
      assert.equal(await group.getByRole('button').count(), 1);
      assert.equal(personal.at(-1), 'page=0&size=5');
      if (path === 'created-rooms') await button('2페이지').click();
      else await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
      await text('Room 205').waitFor();
      const add = async (value) => {
        await button('항목 추가').click();
        const field = p.getByLabel('아티스트 이름', { exact: true });
        await field.fill(value);
        await field.press('Enter');
      };
      await add('에스파');
      await text('Room 201').waitFor();
      assert.equal(await text('Room 200').count(), 0);
      assert.equal(await text('Room 205').count(), 0);
      assert.equal(personal.at(-1), encodeURI('tags=에스파&page=0&size=5'));
      await add('카리나');
      await text('Room 201').waitFor({ state: 'detached' });
      await text('Room 202').waitFor();
      assert.equal(personal.at(-1), encodeURI('tags=에스파&tags=카리나&page=0&size=5'));
      await button('카리나 태그 삭제').click();
      await text('Room 201').waitFor();
      await button('에스파 태그 삭제').click();
      await text('Room 200').waitFor();
      assert.equal(personal.at(-1), 'page=0&size=5');
      assert.equal(await text('Room 205').count(), 0);
      await add('   ');
      await p.getByRole('dialog').getByRole('alert').waitFor();
      await p.keyboard.press('Escape');
      await add('K pop');
      await p.getByText(/#K pop 태그를 모두 포함/).waitFor();
      await add('kPOP');
      await text('이미 추가한 태그입니다.').waitFor();
      await button('취소').click();
      for (let i = 1; i < 10; i++) await add('가'.repeat(19) + i);
      assert(await button('항목 추가').isDisabled());
      assert.equal(await group.getByRole('button').count(), 11);
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    }
    loggedIn = false;
    await go('/popular');
    await text('Room 120').click();
    await p.waitForURL('**/login');
    assert.deepEqual(errors, []);
  });
