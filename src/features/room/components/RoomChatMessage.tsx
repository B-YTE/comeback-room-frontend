import type { ChatMessage } from '../types/chat';
import { formatDuration } from '../api/roomMapping';
export function RoomChatMessage({
  message,
  onSeek,
}: {
  message: ChatMessage;
  onSeek?: (seconds: number) => void;
}) {
  const time = message.videoPositionSecond;
  const chatTime =
    time != null && Number.isSafeInteger(time) && time >= 0
      ? formatDuration(time).padStart(5, '0')
      : null;
  return (
    <div className="flex items-start gap-3">
      {/* 프로필 이미지 */}
      {message.sender.profileImageUrl ? (
        <img
          src={message.sender.profileImageUrl}
          alt=""
          className={`shrink-0 rounded-full object-cover ${onSeek ? 'size-10' : 'size-9'}`}
        />
      ) : (
        <div
          className={`flex shrink-0 items-center justify-center rounded-full text-white ${onSeek ? 'size-10 bg-purple-500 typo-title-18-regular' : 'size-9 bg-[#32323B] text-sm'}`}
        >
          {(message.sender.nickname ?? '?').slice(0, 1)}
        </div>
      )}

      <div className="min-w-0 flex-1">
        {/* 닉네임 및 채팅 시간 */}
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span
            className={
              onSeek ? 'typo-title-20-regular text-purple-300' : 'text-sm font-semibold text-white'
            }
          >
            {onSeek && '@'}
            {message.sender.nickname ?? '알 수 없는 사용자'}
          </span>

          {message.sender.isHost && (
            <span className="rounded-[4px] bg-[#7B0929] px-2 py-1 text-xs text-[#FF376F]">
              방장
            </span>
          )}

          {chatTime &&
            time != null &&
            (onSeek ? (
              <button
                className="ml-auto text-xs text-purple-300 underline"
                aria-label={chatTime + '로 이동'}
                onClick={() => onSeek(time)}
              >
                {chatTime}
              </button>
            ) : (
              <span className="text-xs text-[#92929E]">{chatTime}</span>
            ))}
        </div>

        {/* 실제 채팅 내용 */}
        <p
          className={`break-words whitespace-pre-wrap ${onSeek ? 'typo-heading-regular text-label-normal' : 'text-sm text-[#E4E4EA]'}`}
        >
          {message.content}
        </p>
      </div>
    </div>
  );
}
