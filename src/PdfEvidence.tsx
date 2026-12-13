import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { loadDocumentBlob } from "./api";
import type { DocumentRecord } from "./types";

export default function PdfEvidence({ file }: {file: DocumentRecord}) {
  const [open, setOpen] = useState(false);
  return <div className="pdf-evidence">
    <button aria-expanded={open} onClick={()=>setOpen(!open)}><Eye size={15}/>PDF 미리보기{open && " 닫기"}</button>
    {open && <Pages file={file}/>}
  </div>;
}

function Pages({file}: {file: DocumentRecord}) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [number, setNumber] = useState(1);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    let disposed = false;
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    async function load() {
      const [lib, blob] = await Promise.all([import("pdfjs-dist"), loadDocumentBlob(file)]);
      const data = await blob.arrayBuffer();
      if (disposed) return;
      lib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).href;
      task = lib.getDocument({data});
      const document = await task.promise;
      if (!disposed) setPdf(document);
    }
    load().catch(()=>{if (!disposed) setFailed(true);});
    return ()=>{disposed = true; void task?.destroy();};
  },[file]);
  useEffect(()=>{
    if (!pdf) return;
    let disposed = false;
    let render: import("pdfjs-dist").RenderTask | undefined;
    pdf.getPage(number).then(page=>{
      if (disposed || !canvas.current) return;
      const size = page.getViewport({scale:1});
      const viewport = page.getViewport({scale: Math.min(1250/size.width, 2200/size.height)});
      const target = canvas.current;
      target.width = viewport.width;
      target.height = viewport.height;
      render = page.render({canvas:target, viewport});
      return render.promise;
    }).catch(()=>{if (!disposed) setFailed(true);});
    return ()=>{disposed = true; render?.cancel();};
  },[pdf, number]);
  if (failed) return <p role="alert">PDF를 표시할 수 없습니다. 원본을 내려받아 확인해 주세요.</p>;
  if (!pdf) return <p role="status">PDF를 불러오는 중…</p>;
  return <>
    <div><button aria-label="이전 페이지" disabled={number===1} onClick={()=>setNumber(number-1)}><ChevronLeft/></button>
      {number} / {pdf.numPages}
      <button aria-label="다음 페이지" disabled={number===pdf.numPages} onClick={()=>setNumber(number+1)}><ChevronRight/></button></div>
    <canvas key={number} ref={canvas} aria-label={file.name+" "+number+"페이지"}/>
  </>;
}
