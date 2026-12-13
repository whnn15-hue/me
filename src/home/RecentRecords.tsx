import { useMemo, useState } from "react";
import { BookOpen, Clapperboard, FileText, FileCheck2, FlaskConical, Image, Presentation, Trophy, History, ChevronDown } from "lucide-react";
import { displayText } from "../display";
import type { DocumentRecord } from "../types";
import type { WorkspaceData } from "../workspace/types";
import { materialDestination } from "../workspace/material-destination";

const kinds = {
  projects: [BookOpen, "학교"], research: [FlaskConical, "연구 자료"], materials: [Presentation, "교안"],
  video: [Clapperboard, "영상 작업"], photo: [Image, "사진"], submission: [Trophy, "공모전"], document: [FileText, "공문"], evidence: [FileCheck2, "증빙"],
} as const;
const date = new Intl.DateTimeFormat("ko-KR", { month:"2-digit", day:"2-digit", timeZone:"Asia/Seoul" });

export default function RecentRecords({ workspace, documents, onOpen }: {
  workspace: WorkspaceData; documents: DocumentRecord[]; onOpen: (ref:string) => void;
}) {
  const [limit, setLimit] = useState(5);
  const records = useMemo(() => {
    // Career start dates are activity dates, not insertion timestamps.
    const rows: {ref:string; title:string; time:number; kind:keyof typeof kinds}[] = [];
    const originals = new Set<string>();
    for (const item of workspace.items) {
      if (item.kind !== "project" && item.kind !== "material" && item.kind !== "photo" && item.kind !== "submission") continue;
      if (item.kind === "photo") originals.add(item.documentId);
      if (item.kind === "submission") item.documentIds.forEach(id=>originals.add(id));
      const kind = item.kind === "project" ? "projects" : item.kind === "material" ? materialDestination(item) : item.kind;
      rows.push({ref:item.kind + ":" + item.id, title:item.title, time:Date.parse(item.createdAt), kind});
    }
    for (const doc of documents) {
      if (originals.has(doc.id)) continue;
      const career = doc.recordIds[0];
      rows.push({ref:career ? "career:" + career : "document:" + doc.id, title:doc.name, time:Date.parse(doc.createdAt), kind:career ? "evidence" : "document"});
    }
    return rows.filter(row => Number.isFinite(row.time)).sort((a,b)=>b.time-a.time);
  }, [documents, workspace]);

  return <section className="archive-card recents" aria-label="최근 추가 기록">
    <header><h2><History/>최근 추가 기록</h2>
      {records.length > 5 && <button onClick={()=>setLimit(limit >= records.length ? 5 : limit+5)}>{limit >= records.length ? "접기" : "더보기"}<ChevronDown size={14}/></button>}
    </header>
    {!records.length && <p>공문이나 자료를 추가하면 여기에 표시됩니다.</p>}
    {records.slice(0, limit).map((item,i)=>{
      const [Icon, label] = kinds[item.kind];
      const title = displayText(item.title);
      return <button className="recent-entry" key={item.ref+i} onClick={()=>onOpen(item.ref)} title={title}>
        <span data-kind={item.kind}><Icon size={18}/></span>
        <span><strong>{title}</strong><small>{label}</small></span>
        <time dateTime={new Date(item.time).toISOString()} title={new Date(item.time).toLocaleDateString("ko-KR",{timeZone:"Asia/Seoul"})}>{date.format(item.time).replace(/\s/g,"").slice(0,-1)}</time>
      </button>;
    })}
  </section>;
}
