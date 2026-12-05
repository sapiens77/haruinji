import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

// 홈 헤더 전체화면 버튼 계약 테스트. 동작 계약을 소스로 단언한다.
const DIR = "src/components/training/games";
const btn = readFileSync(`${DIR}/FullscreenButton.tsx`, "utf8");
const home = readFileSync(`${DIR}/GameSelect.tsx`, "utf8");
const kit = readFileSync(`${DIR}/StageKit.tsx`, "utf8");

// 지원 여부는 기능 감지로만 정한다
assert.match(btn, /d\.fullscreenEnabled \|\| d\.webkitFullscreenEnabled/);
assert.doesNotMatch(btn, /userAgent|navigator\./, "UA 판별 금지");
// 서버 렌더와 하이드레이션 첫 렌더는 '지원 안 함'(버튼 없음)으로 같게 그린다
assert.match(btn, /useSyncExternalStore\(subscribe, getMode, getServerMode\)/);
assert.match(btn, /const getServerMode = \(\): Mode => "unsupported";/);
assert.match(btn, /if \(mode === "unsupported"\) return null;/);
// ESC·뒤로가기로 빠져나와도 버튼이 따라간다
for (const ev of ["fullscreenchange", "webkitfullscreenchange"]) {
  assert.match(btn, new RegExp(`document\\.addEventListener\\("${ev}", onChange\\)`), `${ev} 구독 없음`);
  assert.match(btn, new RegExp(`document\\.removeEventListener\\("${ev}", onChange\\)`), `${ev} 해제 없음`);
}
// 문서 전체를 대상으로, webkit 대체 경로, 거부는 잡아서 무시
assert.match(btn, /const el = d\.documentElement as FsElement;/);
assert.match(btn, /el\.requestFullscreen \? el\.requestFullscreen\(\) : el\.webkitRequestFullscreen\?\.\(\)/);
assert.match(btn, /d\.exitFullscreen \? d\.exitFullscreen\(\) : d\.webkitExitFullscreen\?\.\(\)/);
assert.match(btn, /\} catch \{/);
// 라벨·아이콘·이름
assert.match(btn, /const label = mode === "on" \? "전체화면 끄기" : "전체화면";/);
assert.match(btn, /<Minimize size=\{24\} strokeWidth=\{3\} aria-hidden \/> : <Maximize size=\{24\} strokeWidth=\{3\} aria-hidden \/>/);
assert.match(btn, /aria-label=\{label\}/);
assert.match(btn, /<span className="max-sm:hidden">\{label\}<\/span>/);
assert.match(btn, /^\s+data-fullscreen$/m);

// 크롬 버튼 체계: ChromeButton 클래스 토큰이 오른쪽 여백만 빼고 모두 있어야 한다
const chromeCls = kit.match(/export function ChromeButton[\s\S]*?className="([^"]+)"/)[1].split(" ");
const btnCls = btn.match(/<button[\s\S]*?className="([^"]+)"/)[1].split(" ");
for (const t of chromeCls.filter((t) => t !== "pr-[18px]")) assert.ok(btnCls.includes(t), `FullscreenButton: ChromeButton 클래스 ${t} 없음`);
for (const t of ["pr-3.5", "sm:pr-[18px]"]) assert.ok(btnCls.includes(t), `FullscreenButton: ${t} 없음`);

// 홈 헤더: '닫기' 바로 앞에 하나. 좁은 화면에서 버튼이 그려질 때만 '오늘의 놀이'를 숨긴다
const header = home.slice(home.indexOf("<header"), home.indexOf("</header>"));
assert.match(home, /import \{ FullscreenButton \} from "\.\/FullscreenButton";/);
assert.match(header, /^<header className="group flex items-center justify-between gap-3 wide:col-span-2">/);
assert.match(header, /text-hj-muted max-sm:group-has-\[\[data-fullscreen\]\]:hidden">오늘의 놀이</);
assert.match(header, /<div className="flex items-center gap-2\.5">\s*<FullscreenButton \/>\s*<ChromeButton onClick=\{onClose\} icon=\{X\} label="닫기"/);
assert.equal(home.match(/<FullscreenButton/g).length, 1, "GameSelect에 FullscreenButton은 하나만");
assert.doesNotMatch(kit, /FullscreenButton/, "게임 헤더(StageKit)에는 두지 않는다");

console.log("fullscreen button ok");
