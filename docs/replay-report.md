# 종료된 시청방 보고서 조회 API 제안

백엔드 develop `add1978`과 deploy `7a58c40`에는 보고서 조회 Controller가 없다. 아래 경로와 필드는 협의용이며 현재 프론트엔드에서는 호출하지 않는다.

## 기존 조회 범위

- `GET /api/v1/watching-rooms/{roomId}`의 ENDED 응답에서 `totalParticipants`를 사용한다. 현재 접속 수나 정원으로 대체하지 않는다.
- `GET /api/v1/watching-rooms/{roomId}/chats?cursor=0&size=50`에서 다음 커서로 진행한다. 마지막 페이지까지 성공한 경우에만 중복을 제거한 chatId 수를 표시한다. 보고서의 chatCount가 있으면 전체 페이지를 기다릴 필요가 없다.
- `GET /api/v1/watching-rooms/{roomId}/polls`에서 투표별 선택지와 득표 수를 조회한다. 투표 참여자 수는 방 전체 참여자 수와 구분한다.

## 신규 조회 제안

`GET /api/v1/watching-rooms/{roomId}/report` 한 번으로 요약과 차트를 반환한다. 기존 인증과 응답 래퍼를 사용하고 종료된 비공개방은 방장과 참여 기록이 있는 회원에게만 허용한다.

| data 필드                                        | 형식                                        | 의미                                                                 |
| ------------------------------------------------ | ------------------------------------------- | -------------------------------------------------------------------- |
| roomId                                           | integer                                     | 요청한 시청방 ID                                                     |
| status                                           | PROCESSING 또는 READY                       | 집계 중에는 미완성 집계를 null로 반환                                |
| totalParticipants, chatCount, totalReactionCount | integer                                     | 전체 참여 인원, 채팅 수, 리액션 수                                   |
| reactionStats                                    | {type, count}[]                             | 종류별 개수. 개수 내림차순, 동률이면 type 오름차순으로 TOP 목록 산출 |
| reactionTimeline                                 | {startSeconds, endSeconds, reactionCount}[] | 영상 시작 기준 구간별 개수, 시작 시각 오름차순                       |
| popularScenes                                    | {rank, startSeconds, endSeconds, score}[]   | 백엔드에서 집계한 장면 순위와 점수                                   |

구간은 시작 초를 포함하고 종료 초를 제외한다. READY일 때 활동이 없으면 0 또는 빈 배열을 반환한다. 집계 실패와 접근 거부를 0건으로 처리하지 않는다. 미인증은 401, 권한 없음은 403, 방 없음은 404, 종료 전은 409, 집계 장애는 5xx로 구분한다. 개인별 활동 원본이나 입장 코드는 필요하지 않다.
