/* KKANG 개인 업무 통합 관리 — 폴더 구조(원판의 11개 폴더와 세부 폴더)
   · 교안(문서)의 폴더 이름은 "폴더 / 세부 폴더" 로 쓴다. 예) 회의관리 / 회의록
   · f 가 있는 세부 폴더는 예전부터 쓰던 폴더 이름을 그대로 쓴다(교안 파일을 고치지 않으려고). 예) 업무보고 › 정책제안 = 폴더 '정책제안'
   · 사진첩(kind photo)은 교안 폴더가 아니라 photos.html 의 사진 폴더다(세부 폴더 = 처음부터 보이는 사진 폴더).
   · 교육훈련은 다른 폴더에 속하지 않는 교안 폴더(응급처치 교안 등)를 모두 모아 보여 준다.
   start.js(시작 화면) 와 home.js(교안 목록의 '폴더 옮기기') 가 함께 쓴다. */
'use strict';
const KKF = (() => {
  const SEP = ' / ';
  const SECTIONS = [
    { n: '대시보드', ic: 'dash', d: '오늘 한눈에', kind: 'dash' },
    { n: '공문서 관리', ic: 'doc', d: '기안 · 시행 · 접수', subs: [{ n: '기안문' }, { n: '시행문 · 발송' }, { n: '접수 · 처리' }, { n: '공문 서식' }] },
    { n: '교육훈련', ic: 'deck', d: '교안 · 교육 계획', kind: 'edu', subs: [{ n: '교육 계획' }, { n: '훈련 결과' }] },
    { n: '실적관리', ic: 'chart', d: '실적 · 성과', priv: 1, subs: [{ n: '월별 실적' }, { n: '교육 · 훈련 실적' }, { n: '성과 지표' }] },
    { n: '회의관리', ic: 'meet', d: '일정 · 회의록', priv: 1, subs: [{ n: '회의 일정' }, { n: '회의록' }, { n: '후속 조치' }] },
    { n: '업무보고', ic: 'report', d: '보고 · 제안 · 인계', priv: 1, subs: [{ n: '주간보고' }, { n: '월간 · 분기보고' }, { n: '수시보고' }, { n: '정책제안', f: '정책제안' }, { n: '업무 인수인계', f: '업무 인수인계' }] },
    { n: '법령(규정)', ic: 'law', d: '법령 · 규정 · 지침', subs: [{ n: '소방 법령' }, { n: '내부 규정 · 훈령' }, { n: '지침 · 매뉴얼' }, { n: '현장지휘관 자격인증제 관련 법령' }], links: [{ t: '국가법령정보센터', u: 'https://www.law.go.kr/' }] },
    { n: '예산(계약)', ic: 'won', d: '예산 · 집행 · 계약', priv: 1, subs: [{ n: '예산 편성' }, { n: '집행 · 정산' }, { n: '계약 · 구매' }] },
    { n: '자료보관', ic: 'box', d: '참고 · 서식 · 기타', subs: [{ n: '참고 자료' }, { n: '각종 서식' }, { n: '소방캐릭터' }, { n: '잡동사니', f: '잡동사니' }] },
    { n: '사진첩', ic: 'photo', d: '올리기 · 내려받기', kind: 'photo', subs: [{ n: '소방학교 지휘역량강화센터' }] },
    { n: '개인관리', ic: 'user', d: '일정 · 수첩 · 실적 · 자산', priv: 1, kind: 'me', subs: [{ n: '자기계발' }] },
    { n: '설정', ic: 'gear', d: '기기 · 비밀번호 · 연결', kind: 'set' },
  ];
  const folderOf = (s, sub) => sub.f || s.n + SEP + sub.n;
  const under = (f, base) => !!f && (f === base || f.indexOf(base + SEP) === 0);
  /* 이 폴더 이름이 어느 폴더(교육훈련 제외)에 속하는가 — 없으면 교육훈련 */
  function sectionOf(f) {
    f = f || '';
    for (const s of SECTIONS) { if (s.kind === 'edu' || s.kind === 'dash' || s.kind === 'set' || s.kind === 'photo') continue; if (under(f, s.n) || (s.subs || []).some(x => x.f && under(f, x.f))) return s; }
    return SECTIONS.find(s => s.kind === 'edu');
  }
  /* 미리 정해 둔 폴더 이름 전부(폴더 옮기기 창에 보여 줄 것) */
  const presets = () => SECTIONS.filter(s => s.kind !== 'photo').flatMap(s => (s.subs || []).map(x => ({ section: s.n, sub: x.n, folder: folderOf(s, x), priv: !!s.priv })));
  return { SEP, SECTIONS, folderOf, under, sectionOf, presets };
})();
