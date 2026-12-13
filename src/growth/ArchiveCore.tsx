import { memo } from "react";

// A decorative orbital display. Only the numbers in the adjoining list are data.
function wave(index: number) {
  return Array.from({ length: 181 }, (_, n) => {
    const x = n * 4 - 360;
    const envelope = Math.exp(-Math.pow(x / 208, 2));
    const y = envelope * (18 + 15 * Math.cos(x / 39)) * Math.sin(x / 33 + index * .14) + (index - 15) * .45;
    return (n ? "L" : "M") + x + " " + y.toFixed(1);
  }).join("");
}

export default memo(function ArchiveCore() {
  return <svg className="archive-core" aria-hidden="true" viewBox="-300 -140 600 280" fill="none">
    <defs>
      <radialGradient id="core-halo">
        <stop stopColor="#f0ffff"/><stop offset=".07" stopColor="#83fffc"/>
        <stop offset=".22" stopColor="#14e9e3" stopOpacity=".8"/>
        <stop offset=".57" stopColor="#009ca4" stopOpacity=".25"/>
        <stop offset="1" stopColor="#00ffd9" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="core-signal">
        <stop stopColor="#0ef" stopOpacity="0"/><stop offset=".28" stopColor="#59ebff"/>
        <stop offset=".65" stopColor="#47ffdf"/><stop offset="1" stopColor="#00ffda" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <circle r="138" fill="url(#core-halo)" opacity=".6"/>
    <g stroke="url(#core-signal)" strokeWidth=".55" opacity=".42">
      {Array.from({length:31},(_,i)=><path d={wave(i)} key={i}/>)}
    </g>
    <g stroke="#6deee0">
      <circle r="163" opacity=".16" strokeDasharray="2 6"/>
      <circle r="141" opacity=".13"/>
      <circle r="121" opacity=".35" strokeWidth=".6"/>
      <circle r="113" strokeWidth="6" strokeDasharray="1 4.92" opacity=".65"/>
      <circle r="104" opacity=".3"/>
      <g className="core-orbit">
        <circle r="124" strokeWidth="2" strokeDasharray="60 142 14 19 94 60" transform="rotate(15)"/>
        <circle r="99" strokeWidth="4" strokeDasharray="98 20 5 5 5 5 5 168" transform="rotate(-30)"/>
        <circle r="91" strokeDasharray="39 7 10 30" opacity=".72"/>
        <circle cx="-124" r="3" fill="#bdffff"/>
        <circle cx="124" r="3" fill="#bdffff"/>
      </g>
      <circle r="80" strokeWidth="7" strokeDasharray="1 2.14" opacity=".72"/>
      <circle r="71" fill="#011e2e" fillOpacity=".78" stroke="#34b8cb"/>
    </g>
    <g className="core-shell" strokeWidth=".85">
      {Array.from({length:46},(_,i)=><ellipse key={i} rx="65" ry={23 + 12*Math.sin(i*.41)}
        transform={`rotate(${i*180/46})`} stroke={i%3 ? "#23eaf5" : "#9dfff0"} opacity={.34 + .19*Math.cos(i*.52)}/>)}
    </g>
    <circle r="64" fill="url(#core-halo)"/>
    <ellipse rx="175" ry="1.5" fill="url(#core-halo)"/>
    <g stroke="#75ffec" strokeWidth=".8">
      {[-1,1].map(direction=><g key={direction} transform={`scale(${direction} ${direction})`}>
        <path d="M92 -64h48l24 -24h65m-122 136h48l19 19h61" opacity=".5"/>
        <circle cx="92" cy="-64" r="2.5" fill="#62ffe3"/>
        <circle cx="174" cy="67" r="2"/>
        <path d="M208 -92h21" strokeWidth="4" strokeDasharray="2 2"/>
        <path d="M175 -43h8m-4 -4v8M234 25h8m-4 -4v8"/>
      </g>)}
    </g>
  </svg>;
});
