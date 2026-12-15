# re:me BOOK

읽은 책 내용을 글이나 사진으로 남기면 AI가 내 관점의 한국어 한 줄로 만들어 주고, 복습에서 그 한 줄로 다시 떠올리는 독서 노트. 휴대폰 화면이 기준이다.

## 기획 문서 (먼저 읽는다)

- `docs/01_market.md` 시장조사
- `docs/02_interview.md` 설문과 인터뷰
- `docs/03_domain-story.md` 도메인 스토리
- `docs/04_prd.md` PRD (타겟, 핵심 흐름, 안 만들 것, 지킬 것)
- `docs/decisions.md` 구현 전 결정 (D1~D13)
- `docs/slices.md` 버티컬 슬라이스와 완료 조건
- `docs/design.md` 디자인 규칙 (색, 글자, 간격, 모서리, 컴포넌트와 상태)

## 작업 규칙

- 화면을 만들거나 고칠 때는 `docs/design.md`를 먼저 읽고, 문서에 없는 색·크기는 쓰지 않는다. 값을 바꾸면 문서도 함께 고친다.
- `slices.md`나 `decisions.md`와 다르게 해야 하면 멈추고 먼저 묻는다.
- 비밀 키는 코드에 쓰지 않는다. 서버가 읽는 키는 Vercel 환경 변수에만 두고, 로컬 값은 `.env.local`에만 둔다. `.env.local`은 커밋하지 않는다.
- 화면에 보이는 글은 한국어 해요체로 쓴다.

## 구조

- `index.html` 랜딩 (`/`). 처음 오는 사람용이고, 이미 쓰던 사람은 `/app`으로 넘어간다
- `app.html` 앱 화면 전체 (`/app`, 단일 파일)
- `vercel.json` `/app` 같은 주소에서 `.html`을 빼 주는 설정
- `assets/og.png` 링크 미리보기 이미지
- `prompt.js` 기억 한 줄 프롬프트와 결과 해석 (화면과 서버가 함께 씀)
- `api/oneline.js` Vercel 서버 함수. AI 키를 숨기고 대신 호출한다
- 노트는 각자의 브라우저에만 저장한다. 로그인과 DB는 없다(D2, D3)
