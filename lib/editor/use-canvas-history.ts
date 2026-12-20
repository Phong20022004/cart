import { useRef, useState } from "react";

export type CanvasHistorySnapshot<TShape, TGraphic, TBlock = never, TWidget = never, TCustom = never, TTextStyle = never> = {
  values: Record<string, string>;
  positions: Record<string, { x: number; y: number }>;
  graphicSizes: Record<string, number>;
  graphicColors: Record<string, string>;
  elementSizes: Record<string, { width: number; height: number }>;
  rotations: Record<string, number>;
  layers: Record<string, number>;
  hidden: Record<string, boolean>;
  locked: Record<string, boolean>;
  groups: Record<string,string>;
  groupNames: Record<string,string>;
  layerNames: Record<string,string>;
  groupScales: Record<string,number>;
  groupOpacities: Record<string,number>;
  groupBorders?: Record<string,{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>;
  objectBorders?: Record<string,{color:string;width:number;style:"solid"|"dashed"|"dotted";radius:number}>;
  objectShadows?: Record<string,{enabled:boolean;color:string;opacity:number;blur:number;spread:number;offsetX:number;offsetY:number}>;
  groupShadows?: Record<string,{enabled:boolean;color:string;opacity:number;blur:number;spread:number;offsetX:number;offsetY:number}>;
  objectAnimations?: Record<string,{type:"none"|"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number;order:number;stagger:number}>;
  objectAnimationExtras?: Record<string,Array<{id:string;type:"fade"|"slide-up"|"slide-left"|"zoom"|"bounce"|"float";duration:number;delay:number;iterations:number}>>;
  objectKeyframes?: Record<string,Array<{id:string;time:number;x:number;y:number;rotation:number;opacity:number;width?:number;height?:number;color?:string;backgroundColor?:string;easing?:"linear"|"ease-in"|"ease-out"|"ease-in-out"|"bezier";bezier?:{x1:number;y1:number;x2:number;y2:number};motionPath?:{x1:number;y1:number;x2:number;y2:number}}>>;
  shapes: TShape[];
  graphics: TGraphic[];
  blocks: TBlock[];
  widgets: TWidget[];
  customObjects: TCustom[];
  textStyles: Record<string,TTextStyle>;
};

type HistoryStack<TShape, TGraphic, TBlock, TWidget, TCustom, TTextStyle> = {
  past: CanvasHistorySnapshot<TShape, TGraphic, TBlock, TWidget, TCustom, TTextStyle>[];
  future: CanvasHistorySnapshot<TShape, TGraphic, TBlock, TWidget, TCustom, TTextStyle>[];
};

export function useCanvasHistory<TShape, TGraphic, TBlock = never, TWidget = never, TCustom = never, TTextStyle = never>(
  capture: () => CanvasHistorySnapshot<TShape, TGraphic, TBlock, TWidget, TCustom, TTextStyle>,
  restore: (snapshot: CanvasHistorySnapshot<TShape, TGraphic, TBlock, TWidget, TCustom, TTextStyle>) => void,
) {
  const historyRef = useRef<HistoryStack<TShape, TGraphic, TBlock, TWidget, TCustom, TTextStyle>>({ past: [], future: [] });
  const lastPushRef = useRef<{ key: string; at: number } | null>(null);
  const [revision, setRevision] = useState(0);

  const push = (coalesceKey?: string) => {
    const history = historyRef.current;
    const now = Date.now();
    const previousPush = lastPushRef.current;
    // Repeated keystrokes in the same field form one undo step, while separate
    // fields and canvas operations remain independent history entries.
    if (coalesceKey && previousPush?.key === coalesceKey && now - previousPush.at < 750) {
      lastPushRef.current = { key: coalesceKey, at: now };
      return;
    }
    history.past = [...history.past.slice(-49), capture()];
    history.future = [];
    lastPushRef.current = coalesceKey ? { key: coalesceKey, at: now } : null;
    setRevision((value) => value + 1);
  };

  const undo = () => {
    const history = historyRef.current;
    if (!history.past.length) return;
    const current = capture();
    const previous = history.past[history.past.length - 1];
    history.past = history.past.slice(0, -1);
    history.future = [current, ...history.future].slice(0, 50);
    lastPushRef.current = null;
    restore(previous);
    setRevision((value) => value + 1);
  };

  const clear = () => {
    historyRef.current = { past: [], future: [] };
    lastPushRef.current = null;
    setRevision((value) => value + 1);
  };

  const redo = () => {
    const history = historyRef.current;
    if (!history.future.length) return;
    const current = capture();
    const next = history.future[0];
    history.future = history.future.slice(1);
    history.past = [...history.past, current].slice(-50);
    lastPushRef.current = null;
    restore(next);
    setRevision((value) => value + 1);
  };

  return { historyRef, revision, push, undo, redo, clear };
}
