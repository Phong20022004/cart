"use client";
import { Children, Fragment, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";

type Props = { mode: "vertical" | "flip"; paginate: boolean; children: ReactNode };
function flatten(nodes: ReactNode): ReactNode[] {
  return Children.toArray(nodes).flatMap((node) =>
    isValidElement(node) && node.type === Fragment
      ? flatten((node.props as { children?: ReactNode }).children)
      : [node]
  );
}
export default function InvitationContentPages({ mode, paginate, children }: Props) {
  const [page, setPage] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const items = flatten(children);
  const pages: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += 2) pages.push(items.slice(i, i + 2));
  useEffect(() => { setPage(0); }, [mode, paginate]);
  if (!paginate) return <div className="invitation-content-flow">{children}</div>;
  const count = Math.max(1, pages.length);
  const current = Math.min(page, count - 1);
  if(mode==="vertical") return <div className="invitation-content-flow generic-invitation-vertical-flow">{pages.map((group,index)=><section className="generic-invitation-vertical-page" key={index}><span className="generic-invitation-page-number">TRANG {String(index+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</span>{group.map((node,nodeIndex)=><div className="generic-invitation-page-item" key={nodeIndex}>{node}</div>)}</section>)}</div>;
  return <div className="generic-invitation-flip-book"
    onTouchStart={e => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
    onTouchEnd={e => {
      const start = touchStartX.current;
      const end = e.changedTouches[0]?.clientX ?? start;
      if (start !== null && end !== null && Math.abs(end - start) > 45) {
        setPage(p => Math.max(0, Math.min(count - 1, p + (end < start ? 1 : -1))));
      }
      touchStartX.current = null;
    }}>
    <div className="generic-invitation-page" key={current}>
      <span className="generic-invitation-page-number">TRANG {String(current+1).padStart(2,"0")} / {String(count).padStart(2,"0")}</span>
      {(pages[current] || []).map((node, index) => <div className="generic-invitation-page-item" key={index}>{node}</div>)}
    </div>
    <div className="generic-invitation-page-controls">
      <button type="button" disabled={current === 0} onClick={() => setPage(p => Math.max(0, p - 1))} className="generic-page-prev" aria-label="Trang trước" title="Trang trước">‹</button>
      <span>TRANG {current + 1} / {count}</span>
      <button type="button" disabled={current >= count - 1} onClick={() => setPage(p => Math.min(count - 1, p + 1))} className="generic-page-next" aria-label="Trang tiếp theo" title="Trang tiếp theo">›</button>
    </div>
    <small className="generic-invitation-swipe-hint">Vuốt ngang hoặc chạm nút để lật trang</small>
  </div>;
}
