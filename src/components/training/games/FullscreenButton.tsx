"use client";

import { useSyncExternalStore } from "react";
import { Maximize, Minimize } from "lucide-react";

// 아이패드 사파리 16.3 이하는 webkit 접두사 API만 있다.
type FsDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type Mode = "unsupported" | "off" | "on";

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  document.addEventListener("webkitfullscreenchange", onChange);
  return () => {
    document.removeEventListener("fullscreenchange", onChange);
    document.removeEventListener("webkitfullscreenchange", onChange);
  };
}

function getMode(): Mode {
  const d = document as FsDocument;
  if (!(d.fullscreenEnabled || d.webkitFullscreenEnabled)) return "unsupported";
  return d.fullscreenElement || d.webkitFullscreenElement ? "on" : "off";
}

const getServerMode = (): Mode => "unsupported";

async function toggle(mode: Mode) {
  const d = document as FsDocument;
  const el = d.documentElement as FsElement;
  try {
    if (mode === "on") await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen?.());
    else await (el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen?.());
  } catch {
    // 거부(제스처 없음, 권한 정책)되면 화면을 그대로 둔다. 버튼 상태는 fullscreenchange가 맞춘다.
  }
}

// 홈 헤더의 전체화면 켜기·끄기. 지원하지 않는 기기(아이폰 사파리 등)와 서버 렌더에서는 그리지 않는다.
// 모양은 StageKit ChromeButton과 같다. 640px 아래에서는 글자를 숨기고 아이콘만 둔다(aria-label이 이름).
export function FullscreenButton() {
  const mode = useSyncExternalStore(subscribe, getMode, getServerMode);
  if (mode === "unsupported") return null;
  const label = mode === "on" ? "전체화면 끄기" : "전체화면";
  return (
    <button
      type="button"
      data-fullscreen
      onClick={() => void toggle(mode)}
      aria-label={label}
      className="mb-1 inline-flex min-h-14 shrink-0 items-center gap-1.5 rounded-[18px] border-[3px] border-hj-ink bg-hj-tile pr-3.5 pl-3.5 text-[19px] font-extrabold shadow-[0_4px_0_var(--color-hj-ink)] transition-[transform,box-shadow] duration-75 active:translate-y-[3px] active:shadow-[0_1px_0_var(--color-hj-ink)] sm:pr-[18px]"
    >
      {mode === "on" ? <Minimize size={24} strokeWidth={3} aria-hidden /> : <Maximize size={24} strokeWidth={3} aria-hidden />}
      <span className="max-sm:hidden">{label}</span>
    </button>
  );
}
