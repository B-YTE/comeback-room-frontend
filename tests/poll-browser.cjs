// VITE_API_BASE_URL=http://127.0.0.1:5338 npm run dev -- --host 127.0.0.1 --port 5338
// Chrome과 Playwright 환경에서 node tests/poll-browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const empty = '아직 생성된 투표가 없습니다.';
const now = () => new Date().toISOString();

test('방장과 참여자 투표 조회, 시작 전 권한, LIVE 전환 및 오류 복구', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const errors = [],
    votes = [],
    starts = [];
  let live = false,
    polls = [],
    failure = 0;
  const poll = {
    pollId: 2,
    question: '오늘의 곡',
    status: 'ONGOING',
    totalVoteCount: 0,
    expiresAt: new Date(Date.now() + 300000).toISOString(),
    createdAt: now(),
    pollOptions: ['Alpha', 'Beta'].map((content, i) => ({
      pollOptionId: i + 1,
      content,
      voteCount: 0,
      isSelected: false,
    })),
  };
  async function open(host, width, privateRoom = false) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 900 } });
    page.setDefaultTimeout(8000);
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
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
    await page.routeWebSocket('**/ws/watching-rooms', (socket) =>
      socket.onMessage((frame) => {
        if (frame.startsWith('CONNECT'))
          socket.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
        if (frame.startsWith('SUBSCRIBE') && frame.includes('/84/events')) {
          const id = frame.match(/\nid:([^\n]+)/)[1];
          starts.push(() =>
            socket.send(
              'MESSAGE\nsubscription:' +
                id +
                '\nmessage-id:1\n\n' +
                JSON.stringify({ roomId: 84, type: 'ROOM_STARTED', serverTime: now() }) +
                '\0',
            ),
          );
        }
        if (frame.startsWith('DISCONNECT')) socket.close();
      }),
    );
    await page.route('**/api/v1/**', async (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname,
        method = req.method(),
        status = live ? 'LIVE' : 'SCHEDULED';
      let data = { nickname: 'tester', rooms: [], items: [], notifications: [], content: [] };
      if (path.endsWith('/refresh')) data = { accessToken: host ? 'host' : 'guest' };
      else if (path.endsWith('/84'))
        data = {
          roomId: 84,
          title: 'Room',
          status,
          isHost: host,
          isPublic: !privateRoom,
          host: { nickname: 'host' },
          joinable: true,
          videoUrl: 'https://youtu.be/M7lc1UVf-VE',
          videoDurationSeconds: 600,
          serverTime: now(),
          startAt: new Date(Date.now() + (live ? -10000 : 240000)).toISOString(),
          endAt: new Date(Date.now() + 600000).toISOString(),
        };
      else if (path.endsWith('/participants'))
        data = {
          roomId: 84,
          status,
          ticket: 'ticket',
          tabId: 'tab',
          participants: [],
          serverTime: now(),
        };
      else if (path.endsWith('/chats')) data = { messages: [], hasNext: false };
      else if (path.endsWith('/polls') && method === 'GET') {
        await new Promise((resolve) => setTimeout(resolve, 450));
        if (failure)
          return r.fulfill({
            status: failure,
            json: {
              code: failure === 403 ? 'NOT_WATCHING_ROOM_PARTICIPANT' : 'ERROR',
              message: 'error ' + failure,
            },
          });
        data = { polls };
      } else if (path.endsWith('/polls') && method === 'POST') {
        polls = [poll];
        data = poll;
      } else if (path.endsWith('/votes')) {
        votes.push({ host, live });
        poll.totalVoteCount = 1;
        poll.pollOptions[0].isSelected = true;
        poll.pollOptions[0].voteCount = 1;
        data = poll;
      } else if (method === 'DELETE' && path.endsWith('/polls/2')) polls = [];
      return r.fulfill({ json: { data } });
    });
    await page.goto('http://127.0.0.1:5338/rooms/84');
    const text = (value) => page.getByText(value, { exact: true }).first();
    await text('투표 목록을 불러오는 중...').waitFor();
    assert.equal(await text(empty).count(), 0);
    return { page, text, option: page.getByRole('button', { name: /A\. Alpha/ }) };
  }
  const [host, guest] = await Promise.all([open(true, 1440), open(false, 390)]);
  for (const user of [host, guest]) await user.text(empty).waitFor();
  assert.equal(await guest.text('투표 만들기').count(), 0);
  await host.text('투표 만들기').click();
  await host.page.getByPlaceholder(/질문을 입력/).fill(poll.question);
  const inputs = host.page.getByPlaceholder(/선택지를 입력/);
  await inputs.nth(0).fill('Alpha');
  await inputs.nth(1).fill('Beta');
  await host.text('시작하기').click();
  await host.option.waitFor();
  assert(await host.option.isEnabled());
  // 빈 목록은 기존 30초 폴링으로 다른 참여자의 변경을 반영한다.
  await guest.option.waitFor({ timeout: 38000 });
  assert(await guest.option.isDisabled());
  await guest.option.evaluate((b) => b.click());
  assert.deepEqual(votes, []);
  assert.equal(await guest.page.getByLabel('투표 삭제').count(), 0);
  failure = 403;
  const denied = await open(false, 1440, true);
  await denied.page.getByRole('alert').filter({ hasText: 'error 403' }).waitFor();
  assert.equal(await denied.text(empty).count(), 0);
  failure = 0;
  live = true;
  starts.forEach((start) => start());
  await denied.option.waitFor();
  await guest.option.click();
  await guest.text('100%').waitFor();
  assert.deepEqual(votes, [{ host: false, live: true }]);
  await host.page.getByLabel('투표 삭제').click();
  await host.text(empty).waitFor();
  failure = 500;
  const retry = await open(false, 390);
  await retry.page.getByRole('alert').filter({ hasText: 'error 500' }).waitFor();
  assert.equal(await retry.text(empty).count(), 0);
  failure = 0;
  await retry.text('투표 다시 불러오기').click();
  await retry.text(empty).waitFor();
  assert.deepEqual(errors, []);
});
