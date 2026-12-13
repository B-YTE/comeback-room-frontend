import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import thumbnail from '@/assets/home/popular-1.png';
import arrowIcon from '@/assets/mypage/arrow.svg';

import heart from '@/assets/room/heart.png';
import laugh from '@/assets/room/Laugh.png';
import surprise from '@/assets/room/surprise.png';
import fire from '@/assets/room/fire.png';
import clap from '@/assets/room/clap.png';

import kakao from '@/assets/room/kakao.svg';
import instagram from '@/assets/room/instagram.svg';

const REACTIONS = [
  { image: heart, count: 245, label: '하트' },
  { image: laugh, count: 104, label: '웃음' },
  { image: surprise, count: 86, label: '놀람' },
  { image: fire, count: 183, label: '불꽃' },
  { image: clap, count: 92, label: '박수' },
];

const VOTE_OPTIONS = [
  { label: 'A. 유진', percent: 44 },
  { label: 'B. 원영', percent: 31 },
  { label: 'C. 레이', percent: 31 },
  { label: 'D. 가을', percent: 31 },
];

const MESSAGES = [
  { nickname: '사자', text: '여기 너무 좋다ㅠㅠ' },
  { nickname: '곰', text: '와 미쳤다' },
  { nickname: '수달', text: 'ㅠㅠㅠ' },
  { nickname: '수달', text: 'ㅠㅠㅠ' },
  { nickname: '수달', text: 'ㅠㅠㅠ' },
];

const STATISTICS = [
  {
    label: '총 참여 인원',
    value: '1,042',
    unit: '명',
    icon: '●',
    color: '#FF376F',
  },
  {
    label: '채팅 수',
    value: '8,734',
    unit: '개',
    icon: '▦',
    color: '#AC91FF',
  },
  {
    label: '리액션 수',
    value: '26,518',
    unit: '회',
    icon: '♥',
    color: '#B7F65B',
  },
];

const TIMELINE = [
  8, 10, 8, 14, 12, 18, 21, 15, 25, 32, 22, 17, 23, 15, 18, 34, 60, 78, 68, 48, 36, 30, 26, 34, 38,
  30, 28, 22, 25, 18, 29, 24, 31, 27, 36, 30, 41, 45, 52, 62, 78, 94, 100, 88, 74, 66, 51, 43, 69,
  52, 38, 31, 22, 24, 26, 14, 10, 12, 8, 10,
];

const TOP_REACTIONS = [
  { image: heart, count: 245, color: '#FF376F' },
  { image: laugh, count: 104, color: '#8052FF' },
  { image: surprise, count: 104, color: '#595B64' },
];

const POPULAR_SCENES = [
  { rank: '01', time: '02:40', percent: 100, color: '#FF376F' },
  { rank: '02', time: '01:12', percent: 92, color: '#8052FF' },
  { rank: '03', time: '03:05', percent: 78, color: '#595B64' },
];

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
};

export const ReplayRoomContent = () => {
  const navigate = useNavigate();

  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(151);

  const duration = 222;

  return (
    <main className="w-full pt-10 pb-24">
      {/* 1. 다시보기 제목 영역 */}
      <section className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          {/* 뒤로가기 */}
          <button
            type="button"
            aria-label="뒤로가기"
            onClick={() => navigate('/')}
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[8px] bg-[#22222A]"
          >
            <img src={arrowIcon} alt="" className="size-6 rotate-180 brightness-0 invert" />
          </button>

          <div>
            <h1 className="text-[32px] font-bold text-white">IVE 'ATTITUDE' 같이 보는 방</h1>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#280B78] px-3 py-1 text-xs text-[#AC91FF]">
                다시보기
              </span>

              <p className="text-sm text-[#92929E]">방장 @nickname · 128명이 함께했던 순간</p>
            </div>
          </div>
        </div>

        {/* 공유하기 버튼 */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={isShareOpen}
            onClick={() => setIsShareOpen(!isShareOpen)}
            className="flex items-center gap-2 rounded-full bg-[#22222A] px-5 py-3 text-sm text-[#B9BAC1]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 16V3M7 8l5-5 5 5M5 12v9h14v-9" />
            </svg>
            공유하기
          </button>

          {/* 공유하기 팝업 UI */}
          {isShareOpen && (
            <div className="absolute right-0 top-full z-20 mt-3 w-[230px] rounded-[12px] border border-[#797B85] bg-[#17171C]/85 p-3">
              {/* 닫기 버튼 */}
              <div className="mb-3 flex justify-end">
                <button
                  type="button"
                  aria-label="공유창 닫기"
                  onClick={() => setIsShareOpen(false)}
                  className="text-[26px] text-[#B9BAC1]"
                >
                  ×
                </button>
              </div>

              {/* 카카오톡 공유하기 */}
              <button
                type="button"
                disabled
                className="mb-3 flex h-[40px] w-full items-center gap-3 rounded-[8px] bg-[#7B0929] px-3 text-[18px] tracking-tight whitespace-nowrap text-white"
              >
                <img src={kakao} alt="카카오톡" className="size-8 shrink-0 object-contain" />
                카카오톡으로 공유하기
              </button>

              {/* 인스타그램 공유하기 */}
              <button
                type="button"
                disabled
                className="flex h-[40px] w-full items-center gap-3 rounded-[8px] px-3 text-[18px] tracking-tight whitespace-nowrap text-white"
              >
                <img
                  src={instagram}
                  alt="인스타그램"
                  className="size-8 shrink-0 rounded-[3px] object-cover"
                />
                인스타로 공유하기
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 2. 영상 및 채팅 영역 */}
      <div className="grid grid-cols-1 items-stretch gap-[32px] lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
        <div className="min-w-0">
          {/* 다시보기 영상 */}
          <div className="relative aspect-video overflow-hidden rounded-[20px] bg-black">
            <img src={thumbnail} alt="IVE ATTITUDE" className="h-full w-full object-cover" />

            {/* REPLAY 배지 */}
            <span className="absolute left-5 top-5 z-10 rounded-full bg-[#000000] px-4 py-2 text-[14px] text-white">
              REPLAY
            </span>

            {/* 영상 재생 컨트롤 */}
            <div className="absolute inset-x-0 bottom-0 bg-black/60 px-5 py-4">
              <input
                type="range"
                aria-label="영상 재생 위치"
                min={0}
                max={duration}
                value={currentTime}
                onChange={(event) => setCurrentTime(Number(event.target.value))}
                className="mb-3 h-1 w-full cursor-pointer accent-[#FF376F]"
              />

              <div className="flex items-center justify-between text-sm text-white">
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    aria-label={isPlaying ? '일시정지' : '재생'}
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="flex items-center justify-center"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      {isPlaying ? (
                        <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
                      ) : (
                        <path d="M7 4v16l14-8z" />
                      )}
                    </svg>
                  </button>

                  {/* 볼륨 아이콘 */}
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 9v6h4l5 4V5L7 9H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" />
                  </svg>

                  <span className="text-xs">{formatTime(currentTime)} / 03:42</span>
                </div>

                <div className="flex items-center gap-5">
                  <span>1×</span>
                  <span>HD</span>

                  {/* 전체 화면 아이콘 */}
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path d="M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* 3. 누적 리액션 */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {REACTIONS.map((reaction) => (
                <div
                  key={reaction.label}
                  className="flex h-12 items-center justify-center gap-3 rounded-[12px] bg-[#17171C] px-4"
                >
                  <img
                    src={reaction.image}
                    alt={reaction.label}
                    className="size-6 object-contain"
                  />

                  <span className="text-sm text-[#B9BAC1]">{reaction.count}</span>
                </div>
              ))}
            </div>

            <span className="text-xs text-[#92929E]">함께 보낸 리액션</span>
          </div>

          {/* 4. 종료된 투표 */}
          <section className="mt-4 rounded-[16px] bg-[#17171C] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-[#92929E]">
                <span className="rounded-full bg-[#22222A] px-3 py-1">투표 종료</span>

                <span>투표 참여 120명</span>
              </div>

              <div className="flex items-center gap-4 text-sm text-[#92929E]">
                <img src={arrowIcon} alt="" className="size-4 rotate-180" />

                <span>1 / 3</span>

                <img src={arrowIcon} alt="" className="size-4" />
              </div>
            </div>

            <h2 className="mb-4 text-base font-semibold text-white">
              다음 하이라이트 파트, 가장 예뻤던 멤버는?
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {VOTE_OPTIONS.map((option, index) => (
                <div
                  key={option.label}
                  className="relative h-[40px] overflow-hidden rounded-[8px] bg-[#22222A] text-sm"
                >
                  <div
                    className={`absolute inset-y-0 left-0 rounded-[8px] ${
                      index === 0 ? 'bg-[#7B0929]' : 'bg-[#32323B]'
                    }`}
                    style={{ width: `${option.percent}%` }}
                  />

                  <div className="relative z-10 flex h-full items-center justify-between px-3">
                    <span className="text-[#E4E4EA]">{option.label}</span>

                    <span className={index === 0 ? 'text-[#FF376F]' : 'text-[#B9BAC1]'}>
                      {option.percent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 5. 채팅 다시보기 */}
        <aside className="flex min-h-[500px] min-w-0 flex-col overflow-hidden rounded-[16px] bg-[#17171C]">
          <div className="border-b border-[#22222A] px-5 py-5">
            <h2 className="text-base font-semibold text-white">채팅 다시보기</h2>
          </div>

          {/* 채팅 다시보기 안내 */}
          <div className="mx-5 mt-3 flex items-center gap-2 rounded-[8px] bg-[#22222A] px-3 py-3 text-xs text-[#92929E]">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#AC91FF"
              strokeWidth="1.5"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            재생 시간에 맞춰 채팅이 표시돼요
          </div>

          {/* 채팅 메시지 */}
          <div className="flex min-h-0 flex-1 flex-col gap-[40px] overflow-y-auto p-5">
            {MESSAGES.map((item, index) => (
              <div key={index} className="flex items-start gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#8052FF] text-xs text-white">
                  {item.nickname.slice(0, 1)}
                </span>

                <div className="min-w-0">
                  <p className="mb-1 text-xs text-[#AC91FF]">@{item.nickname}</p>

                  <p className="break-words text-sm text-[#D5D5DD]">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 채팅 입력 제한 */}
          <div className="flex items-center gap-3 border-t border-[#22222A] px-5 py-6 text-xs text-[#92929E]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            다시보기에서는 채팅을 입력할 수 없어요
          </div>
        </aside>
      </div>

      {/* 6. 함께 만든 순간들 */}
      <section className="mt-14">
        <div className="mb-7 flex flex-wrap items-center gap-4">
          <h2 className="text-[26px] font-bold text-white">함께 만든 순간들</h2>

          <span className="text-sm text-[#92929E]">시청방 참여 기록</span>
        </div>

        {/* 참여 통계 카드 3개 */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {STATISTICS.map((stat) => (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-[16px] bg-[#17171C] p-6"
            >
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-[12px] bg-[#22222A] text-2xl"
                style={{ color: stat.color }}
              >
                {stat.icon}
              </span>

              <div>
                <p className="mb-1 text-sm text-[#92929E]">{stat.label}</p>

                <div className="flex items-baseline gap-2">
                  <span className="text-[30px] font-bold text-white">{stat.value}</span>

                  <span className="text-sm text-[#92929E]">{stat.unit}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 7. 리액션 타임라인 */}
        <section className="mt-6 rounded-[16px] bg-[#17171C] p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <h3 className="font-semibold text-white">리액션 타임라인</h3>

              <span className="text-xs text-[#92929E]">반응이 몰렸던 순간을 다시 확인해요</span>
            </div>

            <span className="rounded-full bg-[#7B0929] px-3 py-1 text-xs text-[#FF729B]">
              피크 02:40
            </span>
          </div>

          {/* 타임라인 막대 그래프 */}
          <div className="flex h-[120px] items-end gap-[5px]">
            {TIMELINE.map((height, index) => (
              <div
                key={index}
                className={`min-w-0 flex-1 rounded-t-[3px] rounded-b-[2px] ${
                  index >= 39 && index <= 45 ? 'bg-[#FF376F]' : 'bg-[#797B85]'
                }`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          {/* 타임라인 시간 */}
          <div className="mt-4 flex justify-between text-xs text-[#92929E]">
            <span>00:00</span>
            <span>00:56</span>
            <span>01:51</span>
            <span>02:47</span>
            <span>03:42</span>
          </div>
        </section>

        {/* 8. 가장 많이 보낸 리액션 및 투표 결과 */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 가장 많이 보낸 리액션 */}
          <section className="rounded-[16px] bg-[#17171C] p-6">
            <h3 className="mb-6 font-semibold text-white">가장 많이 보낸 리액션</h3>

            <div className="flex flex-col gap-6">
              {TOP_REACTIONS.map((reaction) => (
                <div key={reaction.image} className="flex items-center gap-3">
                  <img src={reaction.image} alt="리액션" className="size-6 object-contain" />

                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#22222A]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(reaction.count / 245) * 100}%`,
                        backgroundColor: reaction.color,
                      }}
                    />
                  </div>

                  <span className="w-16 text-right text-xs text-[#B9BAC1]">{reaction.count}회</span>
                </div>
              ))}
            </div>
          </section>

          {/* 투표 결과 */}
          <section className="rounded-[16px] bg-[#17171C] p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="font-semibold text-white">투표 결과</h3>

              <div className="flex items-center gap-3 text-xs text-[#92929E]">
                <span>120명 참여</span>

                <img src={arrowIcon} alt="" className="size-3 rotate-180" />

                <span>1 / 3</span>

                <img src={arrowIcon} alt="" className="size-3" />
              </div>
            </div>

            <p className="mb-4 text-sm text-white">정답은?</p>

            <div className="flex flex-col gap-3">
              <div className="relative h-[33px] overflow-hidden rounded-[8px] bg-[#22222A]">
                <div className="absolute inset-y-0 left-0 w-[37%] rounded-[8px] bg-[#280B78]" />

                <span className="relative flex h-full items-center px-4 text-sm text-white">
                  label
                </span>
              </div>

              <div className="relative h-[33px] overflow-hidden rounded-[8px] bg-[#22222A]">
                <div className="absolute inset-y-0 left-0 w-[37%] rounded-[8px] bg-[#595B64]" />

                <span className="relative flex h-full items-center px-4 text-sm text-white">
                  label
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* 9. 인기 장면 */}
        <section className="mt-6 rounded-[16px] bg-[#17171C] p-6">
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <h3 className="font-semibold text-white">인기 장면</h3>

            <span className="text-xs text-[#92929E]">팬들의 반응이 가장 뜨거웠던 순간</span>
          </div>

          <div className="flex flex-col gap-6">
            {POPULAR_SCENES.map((scene, index) => (
              <div key={scene.rank} className="flex items-center justify-between gap-5">
                <div className="flex w-[135px] shrink-0 items-center gap-4">
                  <span
                    className="text-xl font-bold"
                    style={{
                      color: index === 2 ? '#B9BAC1' : index === 1 ? '#AC91FF' : '#FF376F',
                    }}
                  >
                    {scene.rank}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      const [minutes, seconds] = scene.time.split(':').map(Number);

                      setCurrentTime(minutes * 60 + seconds);
                    }}
                    className="flex items-center gap-2 rounded-full bg-[#22222A] px-3 py-2 text-xs text-[#B9BAC1]"
                  >
                    ▷ {scene.time}
                  </button>
                </div>

                <div className="mx-auto h-[6px] w-[45%] overflow-hidden rounded-full bg-[#22222A]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${scene.percent}%`,
                      backgroundColor: scene.color,
                    }}
                  />
                </div>

                <div className="flex w-20 shrink-0 items-center justify-end gap-4 text-sm text-[#B9BAC1]">
                  <span>{scene.percent}%</span>

                  <img src={arrowIcon} alt="" className="size-3" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
};
