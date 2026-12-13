export interface ChatSender {
  memberId: number;
  nickname: string | null;
  profileImageUrl: string | null;
  isHost: boolean;
}

export interface ChatMessage {
  chatId: number;
  sender: ChatSender;
  content: string;
  videoPositionSecond?: number | null;
  createdAt: string;
}

export interface ChatListResponse {
  messages: ChatMessage[];
  hasNext: boolean;
  nextCursor: number | null;
}

export interface ChatListParams {
  cursor?: number;
  size?: number;
}

export interface SendChatRequest {
  content: string;
}

export interface ChatMessageEvent {
  type: 'CHAT_MESSAGE';
  roomId: number;
  serverTime: string;
  payload: ChatMessage;
}

export interface ChatSocketError {
  code: string;
  message: string;
  destination: string;
  timestamp: string;
}
