// 노션 명세: 알림 목록 조회 (GET /api/v1/notifications)
export interface Notification {
  notificationId: number;
  /** 예: WAITING_ROOM_OPENED, ROOM_STARTED, ROOM_DELETED */
  type: string;
  title: string;
  /** 첫째 줄, 시청방 안내 (예: [같이 달려요] 라이브가 10분 후 시작됩니다.) */
  content: string;
  /** 둘째 줄, 영상 제목. 한 줄을 넘으면 말줄임 */
  videoTitle: string;
  thumbnailUrl: string;
  /** ISO 8601 */
  createdAt: string;
  isRead: boolean;
  roomId: number | null;
}

export interface NotificationPage {
  notifications: Notification[];
  /** 전체 알림 중 읽지 않은 개수 */
  unreadCount: number;
  page: number;
  size: number;
  totalPages: number;
  hasNext: boolean;
}
