import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { Award, Trophy } from "lucide-react";
import { displayText } from "../display";
import { countAt, INTRO_TIMELINE, type Achievement } from "./celebration";

const format = (value: number) => value.toLocaleString("ko-KR");

/** Counts up with requestAnimationFrame by writing text directly (no re-renders).
 *  The box keeps the final width from the first frame, so nothing shifts. */
export function CountUp({ value, delay, duration, play }: { value: number; delay: number; duration: number; play: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = ref.current; if (!element) return;
    if (!play || value <= 0) { element.textContent = format(value); return; }
    let frame = 0; const start = performance.now();
    element.textContent = "0";
    const tick = (now: number) => {
      const elapsed = now - start;
      element.textContent = format(countAt(value, elapsed, delay, duration));
      if (elapsed < delay + duration) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, delay, duration, play]);
  return <span ref={ref} className="count-up" aria-hidden="true" style={{ minWidth: `${format(value).length}ch` }}>{format(value)}</span>;
}

export function AchievementReel({ items, play, onOpen }: { items: Achievement[]; play: boolean; onOpen?: (ref: string) => void }) {
  if (!items.length) return null;
  return <div className={`atlas-reel ${play ? "is-playing" : ""}`} aria-label="빛나는 순간">
    <span className="atlas-reel-label"><Trophy size={15} strokeWidth={1.9} aria-hidden="true"/>빛나는 순간</span>
    <ul>
      {items.map((item, index) => <li key={item.id} style={{ "--reel-delay": `${INTRO_TIMELINE.reel + index * INTRO_TIMELINE.reelStagger}ms` } as CSSProperties}>
        <button onClick={() => onOpen?.(`career:${item.id}`)} disabled={!onOpen} title={displayText(item.title)} aria-label={`${item.year}년 ${displayText(item.title)}${item.grade ? `, ${item.grade}` : ""} 열기`}>
          <span className="atlas-reel-icon" aria-hidden="true">{item.section === "표창" ? <Award size={16} strokeWidth={1.9}/> : <Trophy size={16} strokeWidth={1.9}/>}</span>
          <span className="atlas-reel-title">{displayText(item.title).replace(/^\s*\d{4}\s*(?:학년도|년)\s+(?=\S)/, "")}</span>
          <span className="atlas-reel-grade"><span className="atlas-reel-year">{item.year}</span>{item.grade && <>, {item.grade}</>}</span>
        </button>
      </li>)}
    </ul>
  </div>;
}
