import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Compass, Pause, Play, ChartSpline, Layers3, CalendarDays, Building2, Trophy, Bookmark } from "lucide-react";
import { careerCategoryLabel, careerOrganization } from "../../shared/career-organization.mjs";
import type { Career, DocumentRecord } from "../types";
import { displayText } from "../display";
import { growthJourney, growthModel, seoulToday } from "./growth-model";
import { AchievementReel, Burst, CountUp } from "./Celebration";
import { celebrationStats, INTRO_TIMELINE, markIntroPlayed, pickAchievements, shouldPlayIntro } from "./celebration";
import ArchiveCore from "./ArchiveCore";
import { useCareerCarousel } from "./useCareerCarousel";

const prefersReducedMotion = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const session = () => { try { return window.sessionStorage; } catch { return null; } };

interface Props {
  recent?: ReactNode;
  careers: Career[]; documents: DocumentRecord[];
  /** Opens the career list for the year in which a record started. */
  onYear?: (year: number) => void;
  today?: string; onShowCareers?: () => void;
  /** Opens a record by reference (e.g. `career:<id>`), used by the achievement reel. */
  onOpen?: (ref: string) => void;
}
function smoothPath(points: { x: number; y: number }[]) {
  return points.map((point, i) => !i ? `M${point.x},${point.y}` : `C${(points[i - 1].x + point.x) / 2},${points[i - 1].y} ${(points[i - 1].x + point.x) / 2},${point.y} ${point.x},${point.y}`).join(" ");
}

export default function GrowthOverview({ recent, careers, documents, onYear, onShowCareers, onOpen, today = seoulToday() }: Props) {
  const model = useMemo(() => growthModel(careers, documents, today), [careers, documents, today]);
  const journey = useMemo(() => growthJourney(model, today), [model, today]);
  const [bannerHovered, setBannerHovered] = useState(false);
  const [bannerFocused, setBannerFocused] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  const id = useId().replaceAll(":", "");
  const { points: visible, latest, earlier } = journey;
  const carouselRecords = useMemo(() => [...model.dated, ...model.unknown].map(entry => entry.career), [model]);
  const carousel = useCareerCarousel(carouselRecords, true, bannerHovered || bannerFocused);
  const milestone = carousel.record;
  const selectedYear = model.dated.find(entry => entry.career.id === milestone?.id)?.year ?? null;
  const milestoneOrganization = milestone ? careerOrganization(milestone, documents) : "";
  const hasMilestone = Boolean(milestone);
  useEffect(() => {
    if (hasMilestone) return;
    setBannerHovered(false); setBannerFocused(false);
  }, [hasMilestone]);
  const hasVisibleRecords = visible.some(point => point.count > 0);
  // Use one scale for the selected series, including quiet years.
  const [annual, setAnnual] = useState(false);
  const values = visible.map(point => annual ? point.count : point.cumulative);
  const high = Math.max(...values, 1);
  const pins = visible.map((point, i) => ({ ...point, value: values[i],
    x: visible.length === 1 ? 50 : 5 + i * 90 / (visible.length - 1),
    y: 96 - values[i] / high * 78,
  }));
  const stats = useMemo(() => celebrationStats(model, documents), [model, documents]);
  // A fresh random three each time home opens.
  const achievements = useMemo(() => pickAchievements(careers, documents, today), [careers, documents, today]);
  const latestPin = pins.find(point => point.year === latest) ?? pins.at(-1);
  // Once-per-session celebration; reduced motion always shows the final state.
  const [playing, setPlaying] = useState(() => shouldPlayIntro(session(), prefersReducedMotion(), hasVisibleRecords));
  const [burst, setBurst] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // A changed slide can remove the focused title without dispatching blur.
    const focused = document.activeElement;
    setBannerFocused(Boolean(focused?.matches(":focus-visible") && bannerRef.current?.contains(focused)));
  }, [milestone?.id, model]);
  const finish = useCallback(() => {
    setPlaying(false); setBurst(false);
    // Jump every running CSS animation to its end state instead of removing it.
    rootRef.current?.getAnimations({ subtree: true }).forEach(animation => { try { animation.finish(); } catch { /* Infinite or idle animations stay as they are. */ } });
  }, []);
  useEffect(() => {
    if (!playing) return;
    markIntroPlayed(session());
    const timers = [window.setTimeout(() => setBurst(true), INTRO_TIMELINE.burst), window.setTimeout(() => { setPlaying(false); setBurst(false); }, INTRO_TIMELINE.done)];
    const skip = () => finish();
    const hidden = () => { if (document.hidden) finish(); };
    window.addEventListener("keydown", skip); window.addEventListener("pointerdown", skip); document.addEventListener("visibilitychange", hidden);
    return () => { timers.forEach(window.clearTimeout); window.removeEventListener("keydown", skip); window.removeEventListener("pointerdown", skip); document.removeEventListener("visibilitychange", hidden); };
  }, [playing, finish]);
  const counters = [
    { label: "누적 이력", value: stats.total, unit: "건", Icon: Layers3 },
    { label: "활동 연도", value: stats.years, unit: "년", Icon: CalendarDays },
    { label: "함께한 기관", value: stats.institutions, unit: "곳", Icon: Building2 },
    { label: "수상과 성과", value: stats.achievements, unit: "건", Icon: Trophy },
  ];
  const route = smoothPath(pins.map(point => ({ x: point.x * 10, y: point.y * 4 })));
  const area = pins.length > 1 ? `${route} L${pins.at(-1)!.x * 10},400 L${pins[0].x * 10},400 Z` : "";
  return <section ref={rootRef} className={`growth-overview archive-grid ${playing ? "is-celebrating" : ""}`} aria-label="나의 성장">
    <div className="archive-hero">
      <ArchiveCore/>
      <div className="core-range"><i/>{stats.first && stats.first !== visible.at(-1)!.year ? stats.first + " — " : ""}{visible.at(-1)!.year}</div>
      <h2>나의 성장 기록</h2>
      <dl>
          {counters.map((counter, index) => <div key={counter.label}>
            <dt><counter.Icon size={16}/>{counter.label}</dt>
            <dd><CountUp value={counter.value} play={playing} delay={INTRO_TIMELINE.counters + index * INTRO_TIMELINE.counterStagger} duration={INTRO_TIMELINE.counterDuration}/><span className="visually-hidden">{counter.value.toLocaleString("ko-KR")}</span><small>{counter.unit}</small></dd>
          </div>)}
      </dl>
    </div>
    <section className="archive-card graph" aria-label="연도별 성장 지도">
      <header><h2><ChartSpline/>성장 그래프</h2>
        <div className="chart-mode">{["누적", "연도별"].map((label,i)=><button key={label} aria-pressed={annual === !!i} onClick={()=>setAnnual(!!i)}>{label}</button>)}</div>
      </header>
      <div className="plot-scroll">
      <div className="plot" style={{minWidth: pins.length * 44}}>
        {hasVisibleRecords && latestPin && <Burst fire={burst} x={latestPin.x} y={latestPin.y}/>}
        {pins.length > 1 && <svg className={`chart-line atlas-route ${hasVisibleRecords ? "" : "is-empty"}`} viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-trail`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="var(--ui-accent)"/><stop offset=".55" stopColor="var(--ui-accent)"/><stop offset="1" stopColor="var(--ui-accent-ink)"/></linearGradient>
            {/* The trail is revealed with a clip that grows across the whole viewBox, so it
                always reaches the latest year whatever the rendered width. A dash-offset reveal
                stopped short: with non-scaling strokes the dash is measured in screen pixels,
                which exceed the 1000-unit pathLength on wide screens. */}
            <clipPath id={`${id}-reveal`} clipPathUnits="userSpaceOnUse"><rect className="atlas-reveal" x="-20" y="-40" width="1040" height="480"/></clipPath>
            <linearGradient id={`${id}-area`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ui-accent)" stopOpacity=".32"/><stop offset="1" stopColor="var(--ui-accent)" stopOpacity="0"/></linearGradient>
          </defs>
          {hasVisibleRecords && <path className="atlas-area" d={area} fill={`url(#${id}-area)`}/>}
          {hasVisibleRecords && <g clipPath={`url(#${id}-reveal)`}><path className="chart-curve" d={route} stroke={`url(#${id}-trail)`}/></g>}
        </svg>}
        {hasVisibleRecords && pins.map(point => <button key={point.year} className={`chart-point atlas-pin ${latest === point.year ? "is-latest" : ""}`} style={{ left:`${point.x}%`, "--y":`${point.y}%` } as CSSProperties} aria-label={`${point.year}년 이력 보기, 이 해에 시작한 기록 ${point.count}건`} title={`${point.year}년 신규 ${point.count}건 · 누적 ${point.cumulative}건`} disabled={!point.count} onClick={() => onYear?.(point.year)}>
          <span><b>{point.value.toLocaleString("ko-KR")}</b></span>
          <small>{point.year}</small>
        </button>)}
        {!hasVisibleRecords && <div className="chart-empty"><Compass size={32} strokeWidth={1.2}/><h3>{earlier.length ? "이곳에 다음 발자취를 이어 보세요" : "첫 발자취를 기다리고 있어요"}</h3>{onShowCareers && <button onClick={onShowCareers}>이력 열기<ArrowUpRight size={15}/></button>}</div>}
      </div>
      </div>
      {earlier.length > 0 && <footer className="atlas-footer">
        <details className="atlas-earlier"><summary>{visible[0].year}년 이전 기록<ChevronDown size={13}/></summary><div>{earlier.map(point=><button key={point.year} onClick={()=>onYear?.(point.year)} aria-label={`${point.year}년 이력 보기, 이 해에 시작한 기록 ${point.count}건`}><strong>{point.year}</strong><span>{point.count}개 기록</span><ArrowUpRight size={13}/></button>)}</div></details>
        {onShowCareers && <button onClick={onShowCareers}>전체 발자취<ArrowUpRight size={15}/></button>}
      </footer>}
    </section>
    {recent}
      {milestone && <div ref={bannerRef} className="spotlight archive-card atlas-milestone" role="region" aria-roledescription="슬라이드"
        aria-label={selectedYear ? `${selectedYear}년 기록 미리보기` : "이력 미리보기"}
        data-direction={carousel.direction} data-running={carousel.running}
        onMouseEnter={() => setBannerHovered(true)} onMouseLeave={() => setBannerHovered(false)}
        onPointerDownCapture={() => setBannerFocused(false)} onKeyDownCapture={() => setBannerFocused(true)}
        onFocusCapture={event => setBannerFocused(event.target.matches(":focus-visible"))}
        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setBannerFocused(false); }}>
        <Bookmark size={21}/><div className="career-carousel-content" aria-live={carousel.running ? "off" : "polite"} aria-atomic="true">
          <div className="career-carousel-slide" key={milestone.id}>
            <div className="career-carousel-meta">{selectedYear && <span>{selectedYear}년</span>}<span>{careerCategoryLabel(milestone, documents)}</span>{milestoneOrganization && milestoneOrganization !== "기관 미입력" && <span className="career-carousel-institution">{displayText(milestoneOrganization)}</span>}</div>
            <button className="spotlight-title atlas-milestone-record" onClick={() => onOpen?.(`career:${milestone.id}`)} disabled={!onOpen}>
              <strong>{displayText(milestone.title)}</strong>
            </button>
          </div>
        </div>
        {carousel.count > 1 && <div className="career-carousel-controls">
          <button aria-label="이전 이력" onClick={() => carousel.step(-1)}><ChevronLeft size={17}/></button>
          <span className="career-carousel-position" aria-label={`전체 ${carousel.count}개 중 ${carousel.index + 1}번째 이력`}>{carousel.index + 1} / {carousel.count}</span>
          <button aria-label="다음 이력" onClick={() => carousel.step(1)}><ChevronRight size={17}/></button>
          <button aria-label={carousel.wantsPlayback ? "이력 자동 넘김 일시정지" : "이력 자동 넘김 재생"} title={carousel.wantsPlayback ? "자동 넘김 일시정지" : "자동 넘김 재생"} onClick={carousel.togglePlayback}>{carousel.wantsPlayback ? <Pause size={14}/> : <Play size={14}/>}</button>
        </div>}
      </div>}
    {hasVisibleRecords && <AchievementReel items={achievements} play={playing} onOpen={onOpen}/>}
  </section>;
}
