// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright가 있는 환경에서 node tests/report-browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const origin = 'http://127.0.0.1:5338';
const report = {
  reportId: 12,
  reportStatus: 'COMPLETED',
  createdAt: '2026-12-14T12:00:00',
  totalParticipants: 123,
  chatCount: 4567,
  totalReactionCount: 28,
  videoDurationSecond: 600,
  reactionStatistics: ['CLAP', 'LAUGH', 'HEART', 'SURPRISED', 'FIRE'].map((reactionType, i) => ({
    reactionType,
    count: [1, 2, 2, 0, 23][i],
  })),
  reactionTimeline: Array.from({ length: 60 }, (_, i) => ({
    startSecond: i * 10,
    endSecond: i * 10 + 10,
    reactionCount: [5, 0, 10, 7, 6][i] ?? 0,
  })),
  popularScenes: [
    { rank: 2, startSecond: 40, endSecond: 50, score: 60 },
    { rank: 1, startSecond: 20, endSecond: 30, score: 100 },
  ],
};

for (const width of [1440, 390, 320])
  test('다시보기 레포트 ' + width, async (t) => {
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    page.setDefaultTimeout(10000);
    const errors = [],
      requests = [];
    const slowRequest = Promise.withResolvers();
    let other = false,
      mode = 'GENERATING';
    const exact = (text) => page.getByText(text, { exact: true }).first();
    const go = (id) =>
      page.evaluate((id) => {
        history.pushState({}, '', '/rooms/' + id);
        dispatchEvent(new PopStateEvent('popstate'));
      }, id);
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource'))
        errors.push(msg.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('websocket', (s) => {
      if (s.url().includes('watching-rooms')) errors.push(s.url());
    });
    let ended = false,
      joins = 0,
      connections = 0;
    await page.routeWebSocket('**/ws/watching-rooms', (socket) => {
      connections++;
      socket.onMessage((frame) => {
        if (frame.startsWith('CONNECT'))
          socket.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
        if (frame.startsWith('SUBSCRIBE') && frame.includes('/6/events')) {
          const sub = frame.match(/\nid:([^\n]+)/)[1];
          ended = true;
          socket.send(
            'MESSAGE\nsubscription:' +
              sub +
              '\nmessage-id:1\n\n' +
              JSON.stringify({ roomId: 6, type: 'ROOM_ENDED' }) +
              '\0',
          );
        }
        if (frame.startsWith('DISCONNECT')) socket.close();
      });
    });
    await page.route('**/mocks/browser.ts*', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'export const worker={start:async()=>{}}',
      }),
    );
    await page.route('**/iframe_api', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: `
 window.YT={Player:class{
 constructor(node,o){
   window.player=this;
   this.node=node;
   this.time=o.playerVars.start;
   node.textContent=o.videoId;
   this.ready=()=>{if(node.isConnected)o.events.onReady({target:this})};
   if(window.readyImmediately)queueMicrotask(this.ready);
 }
 getDuration(){return 600}
 getCurrentTime(){return this.time}
 seekTo(seconds){this.time=Math.max(0,Math.min(seconds,this.getDuration()))}
 playVideo(){
   this.pauseVideo();
   this.timer=setInterval(()=>this.seekTo(this.time+0.25),250);
 }
 pauseVideo(){clearInterval(this.timer)}
 destroy(){
   this.pauseVideo();
   this.node.remove();
   if(window.player===this)delete window.player;
 }
 }};window.onYouTubeIframeAPIReady()`,
      }),
    );
    await page.route('**/api/v1/**', async (route) => {
      const req = route.request(),
        path = new URL(req.url()).pathname,
        roomId = Number(path.match(/watching-rooms\/(\d+)/)?.[1]);
      if (path.endsWith('/notifications/stream'))
        return route.fulfill({ contentType: 'text/event-stream', body: ': heartbeat\n\n' });
      let data = {
        nickname: 'tester',
        memberId: 1,
        rooms: [],
        notifications: [],
        content: [],
        items: [],
      };
      if (/refresh|login/.test(path)) data = { accessToken: other ? 'B' : 'A' };
      else if (path.endsWith('/logout'))
        return route.fulfill({ json: { status: 200, code: 'LOGOUT_SUCCESS', data: null } });
      else if (roomId) {
        if (roomId === 6 && path.endsWith('/participants')) {
          if (req.method() === 'POST') joins++;
          return route.fulfill({
            json: {
              data: {
                roomId,
                status: 'SCHEDULED',
                ticket: 'ticket',
                tabId: 'tab',
                participants: [],
              },
            },
          });
        }
        if (req.method() !== 'GET' || path.endsWith('/participants')) errors.push(path);
        if (path.endsWith('/report')) {
          requests.push(roomId);
          if (req.headers().authorization !== 'Bearer ' + (other ? 'B' : 'A'))
            errors.push('인증 헤더');
          if (typeof mode === 'number')
            return route.fulfill({ status: mode, json: { message: 'error' } });
          if (mode === 'slow') {
            slowRequest.resolve();
            await new Promise((resolve) => setTimeout(resolve, 800));
          }
          data =
            mode === 'GENERATING'
              ? { roomId, reportStatus: mode }
              : mode === 'FAILED'
                ? { roomId, reportId: 12, reportStatus: mode }
                : { roomId, ...report };
        } else if (path.endsWith('/chats'))
          data = {
            messages: [
              {
                chatId: 1,
                sender: { nickname: 'guest' },
                content: 'Message',
                videoPositionSecond: 8,
              },
            ],
            hasNext: false,
            nextCursor: null,
          };
        else if (path.endsWith('/polls'))
          data = {
            polls: [
              {
                pollId: 1,
                status: 'ENDED',
                question: 'Poll',
                totalVoteCount: 1,
                pollOptions: [{ pollOptionId: 1, content: 'yes', voteCount: 1 }],
              },
              {
                pollId: 2,
                status: 'ENDED',
                question: 'Second',
                totalVoteCount: 0,
                pollOptions: [{ pollOptionId: 2, content: 'ok', voteCount: 0 }],
              },
            ],
          };
        else
          data = {
            roomId,
            status: roomId === 6 && !ended ? 'SCHEDULED' : 'ENDED',
            serverTime: '2026-12-12T12:00:00',
            joinable: true,
            host: { nickname: 'host' },
            title: 'Room' + roomId,
            isPublic: false,
            videoTitle: 'movie',
            videoDurationSeconds: 600,
            videoUrl: 'https://youtu.be/M7lc1UVf-VE',
            tags: [],
            startAt: '2026-12-12T12:01:00',
            endAt: '2026-12-12T12:11:00',
            totalParticipants: 23,
          };
      }
      return route.fulfill({ json: { data } });
    });
    const generating = page.getByText(/레포트를 생성/),
      refresh = exact('레포트 새로고침');
    await page.goto(origin + '/rooms/1');
    await generating.waitFor();
    mode = 'COMPLETED';
    await exact('123명').waitFor();
    await exact('4,567개').waitFor();
    await exact('28회').waitFor();
    await exact('피크 00:20').waitFor();
    await exact('함께 보낸 리액션').waitFor();
    assert.equal(await page.getByText('Poll', { exact: true }).count(), 2);
    await page.getByRole('button', { name: '다음 투표' }).first().click();
    assert.equal(await page.getByText('Second', { exact: true }).count(), 2);
    await page.getByRole('button', { name: '이전 투표' }).last().click();
    assert.equal(await page.getByText('Poll', { exact: true }).count(), 2);
    const top = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: '가장 많이 보낸 리액션' }) })
      .last();
    assert.deepEqual(await top.locator('img').evaluateAll((nodes) => nodes.map((n) => n.alt)), [
      '불꽃',
      '하트',
      '웃음',
    ]);
    const chart = page.getByRole('group', { name: '영상 시간대별 리액션 수' });
    // Figma 333:1653. 0건 구간은 SVG 경로가 없으므로 실제로 그려진 막대만 검사한다.
    const bars = chart.locator('.recharts-bar-rectangle path');
    await bars.first().waitFor();
    const fills = await bars.evaluateAll((paths) =>
      paths.filter((path) => path.getBBox().height > 0).map((path) => getComputedStyle(path).fill),
    );
    const gray = 'rgb(119, 121, 131)';
    const pink = 'rgb(255, 55, 111)';
    assert.deepEqual(fills, [gray, pink, pink, pink], '최대 반응의 50%, 100%, 70%, 60% 구간 색상');
    await chart.hover();
    await exact('리액션 0개').waitFor();
    const scenes = page.getByRole('button', { name: /장면 보기/ });
    assert.match(await scenes.first().innerText(), /01/);
    const wrapper = page.getByRole('group', { name: 'movie' });
    const scrollDown = async () => {
      await scenes.first().evaluate((el) => {
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
      });
      await page.waitForFunction(
        () => document.querySelector('header').getBoundingClientRect().bottom <= 1,
      );
      return page.evaluate(() => scrollY);
    };
    const aligned = async (before) => {
      await wrapper.evaluate(
        (el) =>
          new Promise((resolve, reject) => {
            const header = document.querySelector('header');
            const start = performance.now();
            let stable = 0;
            function check() {
              const y = el.getBoundingClientRect().top;
              const nav = header.getBoundingClientRect();
              stable = Math.abs(nav.top) < 0.1 && Math.abs(y - nav.bottom) <= 1 ? stable + 1 : 0;
              if (stable >= 5) return resolve();
              if (performance.now() - start > 4000)
                return reject(new Error(JSON.stringify({ y, nav })));
              requestAnimationFrame(check);
            }
            check();
          }),
      );
      assert.ok((await page.evaluate(() => scrollY)) < before);
      const box = await wrapper.boundingBox();
      assert.ok(box.height > 0 && box.y + box.height <= page.viewportSize().height);
    };
    const initial = await scrollDown();
    await scenes.first().click();
    await exact('영상을 불러온 후 다시 시도해 주세요.').waitFor();
    assert.equal(await page.evaluate(() => scrollY), initial);
    await page.evaluate(() => {
      window.readyImmediately = true;
      player.ready();
    });
    assert.equal(await exact('00:08').count(), 0);
    await page.evaluate(() => {
      player.seekTo(7, true);
      player.playVideo();
    });
    await exact('00:08').waitFor();
    await page.evaluate(() => {
      player.pauseVideo();
      player.seekTo(2, true);
    });
    await exact('00:08').waitFor({ state: 'detached' });
    const before = await scrollDown();
    await scenes.first().click();
    assert.equal(await page.evaluate(() => player.time), 20);
    await aligned(before);
    const again = await scrollDown();
    await scenes.nth(1).press('Enter');
    assert.equal(await page.evaluate(() => player.time), 40);
    await aligned(again);
    const rapid = await scrollDown();
    await scenes.evaluateAll(([first, second]) => {
      first.click();
      requestAnimationFrame(() => second.click());
    });
    await aligned(rapid);
    assert.equal(await page.evaluate(() => player.time), 40);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await scrollDown();
    await scenes.first().press('Space');
    assert.ok((await page.evaluate(() => scrollY)) < reduced);
    await aligned(reduced);
    assert.equal(await page.evaluate(() => player.time), 20);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await exact('00:08').click();
    assert.equal(await page.evaluate(() => player.time), 8);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    mode = 'GENERATING';
    await go(2);
    await generating.waitFor();
    mode = 'FAILED';
    await exact('레포트 생성에 실패했습니다.').waitFor();
    await exact('Poll').waitFor();
    assert.equal(await exact('함께 보낸 리액션').count(), 0);
    await page.evaluate(() => player.seekTo(8, true));
    await exact('Message').waitFor();
    await exact('M7lc1UVf-VE').waitFor();
    for (const [code, text] of [
      [401, '로그인 후'],
      [403, '권한이 없습니다'],
      [404, '존재하지 않는'],
      [409, '아직 종료되지'],
      [500, '서버 오류'],
    ]) {
      mode = code;
      await refresh.click();
      await page.getByRole('alert').filter({ hasText: text }).waitFor();
      assert.equal(await exact('123명').count(), 0);
    }
    mode = 'COMPLETED';
    await refresh.click();
    await exact('123명').waitFor();
    mode = 'GENERATING';
    await go(3);
    await generating.waitFor();
    mode = 'slow';
    await go(4);
    await slowRequest.promise;
    mode = 403;
    await go(5);
    await page.getByText(/권한이 없습니다/).waitFor();
    const n = requests.length;
    await page.waitForTimeout(5300);
    assert.equal(requests.length, n);
    assert.equal(await exact('123명').count(), 0);
    mode = 'COMPLETED';
    await go(6);
    const replay = exact('다시보기로 이동');
    await replay.waitFor();
    assert(!requests.includes(6));
    await replay.click();
    await exact('123명').waitFor();
    assert.equal(requests.at(-1), 6);
    assert.equal(joins, 1);
    assert.equal(connections, 1);
    if (width === 1440) {
      mode = 'COMPLETED';
      await go(1);
      await exact('123명').waitFor();
      await page.getByRole('button', { name: /프로필 메뉴/ }).click();
      await exact('로그아웃').click();
      await page.waitForURL('**/login');
      other = true;
      mode = 403;
      await page.locator('[name=loginId]').fill('testerB');
      await page.locator('[name=password]').fill('Password123!');
      await page.getByRole('button', { name: '로그인', exact: true }).click();
      await page.waitForURL(origin + '/');
      await go(1);
      await page.getByText(/권한이 없습니다/).waitFor();
      assert.equal(await exact('123명').count(), 0);
    }
    assert.deepEqual(errors, []);
  });
