# S-Tec Client Portal & Monthly Service Report (고객사 포털·월간 서비스 리포트)

<img src="icons/icon-192.png" width="96" alt="고객사 포털·월간 서비스 리포트 아이콘">

**에스텍 그룹 고객사 포털·월간 서비스 리포트** · v1.0.0 · 앱 코드 `stcp`

불만처리 · 법률 대응 · 성과 · 안전보건 · 출입관리 기록을 사업장별로 모아 월간 리포트 초안을 만들고, 지사가 승인한 내용만 고객사에 공개합니다.

## 처음 한 번 할 일

1. 저장소 Settings › Pages › Branch를 `main` / `/(root)`로 켭니다.
2. Supabase › SQL Editor에서 `server/supabase_stcp.sql`을 실행합니다. 기존 자료는 지우지 않으며, 다시 실행해도 됩니다. 먼저 통합관리 시스템의 `supabase_sync_v3.sql`이 적용되어 있어야 불만처리 · 제안서로 넘기기가 됩니다.
3. 통합관리 시스템에서 사용자별 권한(조회 · 입력)과 담당 조직을 지정합니다.

되돌릴 때는 `server/supabase_stcp_rollback.sql`을 실행합니다. 카드를 숨기고 연동 트리거를 끄며, 자료는 남깁니다.

## 내려받기

| 구분 | 주소 |
|---|---|
| 웹 버전 | https://sadness500-boop.github.io/S-Tec-Client-Portal-Monthly-Service-Report/ |
| 고객사 화면 | 같은 주소의 `client.html` — 「🪪 고객사 접속」에서 만든 전용 주소로만 열립니다 |
| 파일 하나로 여는 배포본 | `releases/S-Tec-Client-Portal-Monthly-Service-Report_v1.0.0.html` |
| 안드로이드 앱 | https://github.com/sadness500-boop/S-Tec-Client-Portal-Monthly-Service-Report/releases/download/app-latest/stcp-latest.apk |
| 윈도우 PC | https://github.com/sadness500-boop/S-Tec-Client-Portal-Monthly-Service-Report/releases/download/pc-latest/S-Tec-Client-Portal-PC-Setup.exe |

APK와 PC 설치 파일은 파일을 올리면 GitHub Actions가 만듭니다.

## 연동

| 프로그램 | 리포트에 들어가는 내용 | 넣지 않는 내용 |
|---|---|---|
| 고객 불만처리 | 접수일 · 분류 · 다듬은 처리 결과 | 원문 · 대응방안 |
| 법률 대응 | 없음(켜면 건수만) | 검토 내용 전체 |
| 성과 관리 | 저장한 일일 실적 · 주요 작업 · 사진 · 고객 평가 | 환산가치 금액 · 자동 추정 실적 |
| 안전보건 관리 | TBM · 점검 · 교육 · 조치, 재해와 조치 | 서명 · 건강 상태 |
| 통합 출입관리 | 방문자 · 차량 · 업체 건수 | 이름 · 연락처 · 차량번호 |
| 근태관리 · 인원명부 | 출근율 · 결원 · 대체, 운영 인원 · 입퇴사 | 개인별 내역 |

보내는 쪽: 고객 요청 → 고객 불만처리, 12개월 실적 → 제안서 제작시스템(금액 없음)

## 서비스 이행률

출근율 25 + 업무 수행률 30 + 안전 이행률 20 + 요청 처리율 15 + 사건 조치율 10. 측정된 영역만으로 다시 나눕니다. 97 이상 S · 93 이상 A · 85 이상 B · 75 이상 C · 그 아래 D입니다.

## 만들기

`python3 source/build.py` → `index.html`, `client.html`, `releases/…_v버전.html`

이 저장소에는 가상 예시만 둡니다. 실제 고객사 · 근무자 · 사건 자료와 제작자 관리매뉴얼은 올리지 않습니다.

Designed & Developed by **Rat Rae Choi**
