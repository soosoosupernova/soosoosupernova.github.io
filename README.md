# 수수수 웹툴 · soosoosupernova.github.io

일상에서 반복해서 필요했던 계산과 점검을 한곳에 모은 무료 웹툴 허브입니다.
회원가입도 앱 설치도 없이 링크만으로 쓸 수 있고, 입력한 값은 서버로 보내지 않고 브라우저 안에서만 계산합니다.

## 지금 쓸 수 있는 도구

| 도구 | 한 줄 설명 | 라이브 주소 | 비고 |
| --- | --- | --- | --- |
| 겨울취향표 · 겨울 빙고 | 좋아하는 겨울의 순간 16개를 4×4 판에 채우고, 한 줄이 다 차면 빙고. 완성한 판은 링크로 보내거나 PNG 카드로 저장. | https://soosoosupernova.github.io/winter-bingo/ | `winter-bingo/` |
| 2026 나의 취향 빙고 | 올 한 해 손이 갔던 음식·노래·장소·배달·소비템·무드를 9개 주제에서 골라 빙고판으로. 링크를 보내면 친구와 취향 일치율을 확인. | https://soosoosupernova.github.io/taste-bingo/ | `taste-bingo/` |
| 2026 마음 연말정산 | 올 한 해를 마음세무서에 신고하는 11문항에 답하면 직인 찍힌 결과 통지서가 나오고, 공유 카드 PNG와 전체 기록 PDF로 저장. | https://soosoosupernova.github.io/2026-wrap/ | `2026-wrap/` |
| 2027 나만의 부적 카드 | 네 번 고르면 열여섯 동물 유형 가운데 내 부적이 나오고, 태어난 해를 넣으면 띠별 2027 사주 한 줄과 오행 컬러가 카드에 붙음. | https://soosoosupernova.github.io/2027-talisman/ | `2027-talisman/` |
| 생년월일 수비학 리포트 | 생일만 고르면 운명 수(1~9, 마스터 수 11·22·33)와 2027년 개인년수 흐름이 나오고, 이어서 타로 카드 3장을 뽑음. | https://soosoosupernova.github.io/destiny-number/ | `destiny-number/` |
| 연차 정산 계산기 | 입사일과 퇴사 예정일로 근로기준법 제60조 기준 법정 연차와 미사용 연차수당을 계산하고, 회사가 알려 준 잔여 연차와의 차액을 비교. | https://soosoosupernova.github.io/leave-calculator/ | 별도 저장소 `leave-calculator`에서 배포 |
| 관계 패턴 리포트 | 16문항으로 애착불안·애착회피 두 축과 관계 해석 습관, 갈등 대응 행동을 살펴보는 자기이해 리포트. | https://soosoosupernova.github.io/relationship-report/ | 원본은 별도 저장소 `relationship-report`, 배포는 이 사이트의 `relationship-report/` 폴더 |
| 이력서·링크드인 한 줄 개조기 | 하는 일과 강점, 맡았던 업무를 7단계로 고르면 헤드라인·소개글·경력 문장 초안이 나오고, 상세 리포트까지 무료로 열림. | https://soosoosupernova.github.io/resume-rebuilder/ | `resume-rebuilder/` |

연차 계산기는 자체 저장소에서 GitHub Pages로 바로 배포해 `/leave-calculator/` 주소를 쓰고, 관계 패턴 리포트는 원본만 따로 보관하면서 실제 배포는 이 사이트의 폴더에서 하는 식으로 저장소를 나눠 두었습니다.

## 구성

- `index.html` — 도구 허브. 상황별 안내, 제작 기준, 업데이트 기록, FAQ 포함
- `about.html` — 사이트 소개와 콘텐츠 한계, `privacy.html` — 개인정보처리방침
- `assets/` — 공통 아이콘과 스타일
- `robots.txt`, `sitemap.xml`, `ads.txt`, `.nojekyll`, `favicon.ico`
- 도구 폴더 — 각 도구가 단일 페이지로 동작하며, 관계 패턴 리포트 심화 해석은 `relationship-report/advanced.html`

## 운영 원칙

- 입력값은 저장하지 않고 브라우저 안에서만 계산합니다. 공유 링크에도 이름 없이 고른 칸만 담깁니다.
- 결과를 보는 데 광고 시청이나 횟수 제한을 두지 않습니다. 일부 도구는 결과를 PNG로 저장하거나 링크로 보낼 수 있습니다.
- 계산 기준을 화면에 함께 남깁니다. 연차 계산기는 근로기준법 제60조와 고용노동부 행정해석을, 수비학 리포트는 서양 수비학의 숫자 축약 방식을 참고했습니다.
- 오류 제보와 제안은 이 저장소의 Issues로 받습니다.
