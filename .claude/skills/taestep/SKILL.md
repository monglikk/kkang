---
name: taestep
description: TAESTEP(웹 교안 앱)으로 교안(슬라이드)을 만들거나 고친다. 사용자가 "○○ 교안 만들어 줘", "슬라이드/발표자료/PPT 만들어 줘", "교안 고쳐 줘", "TAESTEP 에 기능 넣어 줘"라고 할 때 사용.
---

# TAESTEP — 교안 만들기

앱: `taestep/` (첫 화면 `index.html` · 편집 `studio.html` · 발표 `play.html`).
배포 주소: `https://<GitHub 아이디>.github.io/<저장소 이름>/taestep/` — main 에 올리면 GitHub Pages 가 2~5분 뒤 반영한다.
견본 교안: `taestep/decks/견본 — 드론 활용 전략.json` (장 유형을 거의 다 쓴 21장짜리). 새 교안은 이 견본의 짜임새 · 노트 쓰는 법을 따라 한다.

## 1. 교안 파일
- `taestep/decks/<이름>.json` + `taestep/decks/index.json` 의 `items` 에 { id(=파일 이름), title, subtitle, audience, minutes, slides(장 수), theme, modified } 를 넣는다.
- 그림은 `taestep/media/` 에 두고 `taestep/media/index.json` 의 `items` 에 { src, name } 을 더한다(편집 화면의 그림 고르기에 나옴).
- 웹 편집기에서도 저장된다(`TAESTEP 교안 저장: …` 커밋). 고치기 전에 반드시 최신 `main` 을 받아서 시작한다(안 그러면 웹에서 고친 내용을 덮어쓴다).

```json
{ "app": "taestep", "v": 1, "id": "파일 이름", "title": "", "audience": "", "minutes": 60,
  "theme": "paper(기본 · 밝음) | midnight | ember", "transition": "fade | slide | zoom | none", "accent": "#색(선택)",
  "org": "표지 왼쪽 위 기관 이름", "footer": "아래 줄 문구(선택)",
  "bg": { "src": "media/….jpg", "motion": "zoom-in", "dim": 0.86 },
  "slides": [ { "id": "", "layout": "", "kicker": "", "title": "", "subtitle": "", "body": "", "items": [], "image": {}, "bg": {}, "source": "", "notes": "", "time": "", "build": true } ] }
```
- 글 안의 `*강조*` 는 강조색, `**굵게**`, `==형광==`, 줄바꿈(`\n`)은 그대로 줄바꿈. HTML 은 쓰지 않는다.
- `deck.bg` = 그림을 고르지 않은 장 전체에 어둡게 깔리는 기본 배경. 장의 `bg.off: true` 면 그 장에는 깔지 않는다.
- 장의 `bg`: { src, motion(zoom-in · zoom-out · pan-left · pan-right · rise · none), tone(left · right · bottom · full · none), dim(0~0.95), pos }. src 가 `.mp4/.webm` 이면 영상 배경.

## 2. 장 유형 (layout) — `taestep/ts/engine.js` 의 `LAYOUTS` 가 기준
| layout | 쓰임 | 칸 |
|---|---|---|
| cover | 표지 | kicker, title, subtitle, meta(한 줄에 하나 · `라벨: 값`) |
| section | 장 구분 | k(번호), kicker, title, subtitle |
| statement | 한 문장(질문 · 핵심 메시지) | kicker, title, subtitle |
| bullets | 항목 최대 5 | items[{t,d}] |
| stat | 숫자 최대 4 (0에서 올라감) | items[{k,v,u,t,d}] — v 는 숫자만 |
| cards | 카드 최대 4 | items[{k,t,d}] |
| split | 글 + 그림 | body, items[{t,d}], image{src,caption}, side(left·right) |
| steps | 단계(계단) 최대 5 | items[{t,d}] |
| compare | 비교 2개 | items[{k,t,d}] — d 는 한 줄에 하나 |
| agenda | 진행 순서 최대 6 | items[{k(시간·번호),t,d}] |
| table | 표 | body — 첫 줄 머리글, 칸은 `|` |
| quote | 인용 | title, subtitle(출처) |
| photo | 사진 전면 | kicker, title, subtitle |
| closing | 마무리 | kicker, title, subtitle, items[{t}] 최대 4, meta |
- bullets · stat · cards · steps 는 클릭마다 하나씩 나온다(`build: false` 면 한 번에).
- 내용이 넘치면 엔진이 본문을 줄인다. 줄어들지 않게 한 장에는 한 가지 메시지만, 항목 설명은 한두 줄로.

## 2-1. 자유 요소 (els) — 어느 장에나 얹는 글상자 · 그림 · 도형 · 선 · 아이콘 · 표 · 차트
- 장의 `els: [ … ]` 에 넣는다. 좌표는 1920×1080 기준 { id, type, x, y, w, h, rot?, lock?, hide?, g?(묶음) }. `layout: "free"` 는 요소만 있는 빈 장.
- 색은 테마 이름표(`title · fg · muted · accent · ink · bg2 · card · line`)를 쓴다(테마를 바꾸면 함께 바뀜). 꼭 필요할 때만 `#색`.
- text: { html, fs, color, align, lh, weight, valign, font(body·mono·serif — serif 는 교안 `fonts` 에 'Noto Serif KR' 을 넣어야 굵은 명조로 보임), metal?(gold·silver — 금속 질감 글자, 발표 화면에서 빛이 천천히 흐름), fill?, pad?, radius? } — html 은 b · i · u · mark · span(style) · br · ul/ol/li 만.
- image: { src, zoom(1~), px, py(보여 줄 곳 0~100), mask(none·round·circle·hexagon·arch·diamond), radius, br, ct, sat, gray, stroke, sw, shadow, shine?(true — 발표 화면에서 사진 위를 11초마다 빛줄기가 지나감) }
- shape: { shape(rect·round·ellipse·card·triangle·diamond·hexagon·pentagon·star·arrow·chevron·speech), fill, stroke, sw, radius, dash, op, html(도형 안 글), fs, color }
- line: { stroke, sw, arrow(none·end·both), dash, flip, rev } · icon: { name(`ts/icons.js` 의 이름), color, sw }
- table: { rows[[칸]], head, stripe, plain, fs } · chart: { kind(bar·hbar·line·pie·donut), data[[항목, 값]], unit, values, pct, fs, color }
- embed(영상 · 웹): { url(mp4 · YouTube · Vimeo · 웹 주소), poster, start, end, autoplay, muted, loop, radius } — 발표 화면에서 누르면 재생, `autoplay` 면 장이 열릴 때.
- dpv(다른 앱에서 옮겨 온 요소): { kind, html(꾸밈이 글에 박힌 모습 그대로), bw, bh(원래 크기), pg?(쪽 번호 `⟦n⟧ · ⟦N⟧`) } — 크기를 바꾸면 통째로 늘고 준다. 글은 `[data-edit]` 안을 고친다. 새로 만드는 장에는 쓰지 않는다.
- 요소 공통: `alpha`(0~1 투명도), `link`(`slide:<장 id>` · next · prev · first · last · `url:<주소>` — 발표 화면에서 누르면 이동). image 는 `fit`(cover · contain · fill) · `flip` · `flipV` · `sepia` · `blur` 도 받는다.
- 장의 `bare: true` = 아래 띠 · 쪽 번호 · 진행 막대를 그리지 않는 빈 장(옮겨 온 장). `bg.fill`(바탕색 · 그라데이션) · `bg.shade`("r,g,b") · `bg.fit`("contain"). 교안의 `fonts`(Google Fonts 이름 목록)는 엔진이 불러온다.
- 모션(요소마다): { step(0 = 장이 열릴 때, 1~ = 그 클릭에 등장), anim(rise · fade · drop · left · right · zoom · pop · wipe · blur · flip · none), dur(초), delay(초), emph(pulse · shake · glow · blink), emphAt(강조할 클릭 · 없으면 등장 직후), exit(사라질 클릭), exitAnim(fade · fall · zoom · none) }. 클릭 번호는 1부터 빈 번호 없이.
- 숫자 카운트: 글 안의 숫자를 `<span data-count="46">46</span>` 로 감싸면 그 요소가 나타날 때 0 → 46 으로 빠르게 센다(쉼표 · 소수 그대로). 업무보고의 핵심 숫자(인원 · 조문 · 시간 · 면적)에 쓴다. 연도 · 날짜 · 문서번호에는 쓰지 않는다.
- 교안 `stagger`(ms): 장이 열릴 때 요소 순서마다 저절로 늦추는 시간(기본 95). 요소가 많은 장(표를 요소로 그린 장 등)은 끝 요소가 몇 초 늦게 나오므로, 생성기로 만드는 교안은 `stagger: 0` 으로 두고 요소의 `delay` 를 직접 짧게(최대 1.5초 안팎) 잇는다.
- 장 넘김: 교안 `transition` 이 기본, 장의 `tr` 이 그 장으로 넘어올 때의 효과(fade · slide · up · cover · wipe · zoom · blur · morph · none). morph 는 앞 장과 id 가 같은 요소를 이어 움직인다(장을 복제해서 만들면 id 가 같다).
- 배경 움직임: 장의 `bg.motion`(zoom-in · zoom-out · pan-left · pan-right · rise · fall · none) + `bg.speed`(1 = 기본, 2 = 두 배 빠르게) + `bg.amt`(움직임 크기).
- 그림 위 살아 있는 효과: 장의 `bg.fx: [ { t, x, y, r, c, d, s, a, n } ]` — t = beacon(경광등 깜빡임) · glow(불빛 일렁임) · smoke(연기) · embers(불티 · 먼지, n = 개수) · rain(비) · sweep(빛줄기 한 번). x · y · r 은 장 기준 %(그림과 함께 움직임), c = red · blue · amber · fire · white, d = 늦춤(초), s = 빠르기, a = 세기(0~1). 발표 화면에서만 움직인다. 그림 속 실제 불빛 · 연기 자리에 맞춰 놓고, 한 장에 12개 안팎까지만. 밝은 장용: aura(은은한 색 번짐) · ring(퍼지는 가는 고리) · dots(점 격자, x · y · r) · flow(천천히 흐르는 등고선 띠, y = 띠 윗변 %, r = 띠 높이 %) · orbit(천천히 도는 계측 고리) · dust(떠다니는 미세 입자, n) · shine(가끔 지나가는 옅은 빛 띠), 색 navy · orange · sky. 표지급: layer(그림에서 오려 낸 투명 PNG 층 — `src: media/….png`, x · y = 가운데 %, r = 너비 %, ar = 가로세로비, ax · ay · az = 날아 들어올 출발 자리 · 크기, 안의 `fx` 는 층 기준 % — 날아 들어와 제자리 비행) · beam(흔들리는 탐색등, h = 길이 %) · glint(물결 반짝임 · 도시 불빛, k = line · dot, n, h) · scan(위→아래 조준선, h) — 밝은 장은 옅게 씻은 배경 그림(`tone: "none"`, `dim: 0`)에 얹는다.
- `titleScale`(0.5~1): 긴 제목의 글자 크기 배율. 디자인 점검이 3줄 안에 들어가게 정해 준다.
- `itemAnim`: 장 유형 항목(클릭마다 나오는 카드 · 항목)의 등장 효과(요소의 anim 과 같은 이름).
- 장에 붙는 표시: `hidden`(발표 · 인쇄에서 건너뜀), `section`(이 장에서 시작하는 구역 이름), `memo`(작성자만 보는 메모 — 발표 화면 · 유인물에 안 나옴).
- 장 유형으로 만든 장을 요소로 풀 때는 `TS.explode(deck, slide, i, total)` (편집 화면의 [요소로 풀기], PPTX 내보내기가 같이 씀).
- 배경 · 글+그림 장의 그림도 `zoom · px · py` 로 자른다.

## 3. 품질 규칙 (어떤 주제든 같은 수준이 나오게)
- **만들기 전에 물을 것(모르는 것만, 한 번에)**: 교육 대상 · 강의 시간 · 꼭 들어갈 내용(사용자가 준 교재 · 기존 PPT · 한글 파일이 있으면 그것이 기준) · 기관 이름 · 강사 이름.
- 흐름: 표지 → 첫 질문(statement) → 순서(agenda) → [장 구분(section) → 내용 3~6장] 반복 → 핵심 정리(closing) → 마무리. 같은 유형을 세 장 넘게 잇지 않는다.
- 분량: 강의 시간 1분에 0.4~0.6장 안팎(50분 = 20~30장)을 기준으로, 실습 · 토의 시간은 빼고 잡는다.
- 기본 테마는 밝은 `paper`. 글자 쪽은 흰 면으로 덮이고 반대쪽에서 사진이 드러나므로, 사진의 주제는 글 반대쪽에 오게 고른다.
- 표지 · 장 구분 · 한 문장 · 사진 장에는 장마다 다른 전면 배경을 넣고, 내용 장은 `deck.bg` 기본 배경으로 통일한다.
- 그림: 사용자가 준 사진, 또는 사용자가 ChatGPT 등으로 만든 그림을 `taestep/media/` 에 올려 쓴다. 그림 엔진을 쓸 수 없으면 장마다 필요한 그림의 **ChatGPT 프롬프트**(가로 3:2, 글자 · 로고 없이, 글 놓을 어두운/빈 여백)를 사용자에게 준다. 그림이 없는 동안은 견본의 그림을 임시로 쓰거나 그림 없는 장으로 둔다. 가로 1400px 미만 그림은 전면 배경으로 쓰지 않는다.
- 그림을 바꿀 때는 같은 파일 이름으로 덮어쓰지 않고 새 이름(`…-b.jpg`)으로 올린다(브라우저가 예전 그림을 붙들고 있어 안 바뀐 것처럼 보인다).
- 정확해야 하는 도식(응급처치 손 위치, 장비 조작 순서 등)은 생성 그림으로 그리지 않는다.
- 숫자 · 법령 · 통계는 공식 출처를 확인해 `source` 에 적고, 확인 못 한 것은 넣지 않거나 `확인 필요` 로 적는다. 없는 수치를 만들지 않는다.
- `notes`(발표자 노트)에는 [시간], 입으로 읽을 멘트, 클릭 순서, [출처] 를 적는다.
- 저장소가 공개이므로 개인정보(실명 · 전화번호 · 주민번호 · 내부 문서번호)는 교안에 넣기 전에 사용자에게 묻는다.
- 글자 크기는 24 이상(1920×1080 기준). 그보다 작은 설명 · 각주를 만들지 않는다.

## 4. 만든 뒤 확인 (매번)
- 저장소를 `python3 -m http.server` 로 열고 `taestep/play.html?deck=<이름>` 을 Playwright 로 1920×1080 · 1366×768 · 휴대폰 가로 844×390 · 세로 390×844 에서 캡처해 장마다 본다(글자 넘침 · 겹침 · 그림 위 글자 가독성 · 오탈자). 클릭으로 나오는 요소까지 다 띄운 상태로 본다.
- 로컬 검사 때는 `taestep/admin.json` 이 있으면 화면이 게스트로 막히므로, 검사 서버에서 그 파일을 없는 것처럼(404) 준다.
- main 에 올린 뒤 GitHub Pages 배포가 끝나면 배포 주소를 실제로 열어 다시 캡처하고, 그다음에 "적용됐다"고 사용자에게 알린다.

## 5. 앱을 고칠 때
- 슬라이드 디자인 = `ts/engine.css`, 그리기 = `ts/engine.js`, 저장 = `ts/store.js`, 화면 = `ts/home.js · studio.js · play.js`, 앱 화면 꾸밈 = `ts/app.css`, 화면 위 직접 편집 = `ts/edit.js`, PPTX = `ts/pptx.js`, 내보내기 = `ts/export.js`, 디자인 점검 = `ts/check.js`, 관리자 비밀번호 = `ts/access.js`.
- 교안 파일에는 `_base` · `_synced` 를 넣지 않는다(이 기기의 작업본에만 쓰는 표시).
- 화면 파일을 더하면 `taestep/sw.js` 의 `CORE` 와 `CACHE` 번호를 함께 고친다.
- 관리자 비밀번호는 사용자가 앱 화면에서 정한다. `taestep/admin.json` 을 Claude 가 만들거나 고치지 않고, 비밀번호를 채팅에 적게 하지 않는다.
- 고친 뒤에는 편집 화면을 실제로 띄워 넣기 · 옮기기 · 되돌리기 · 발표 화면 · PPTX 까지 확인한다.
