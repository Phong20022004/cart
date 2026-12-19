import { useRef, useState } from "react";

export type CanvasHistorySnapshot<TShape, TGraphic> = {
  values: Record<string, string>;
  positions: Record<string, { x: number; y: number }>;
  rotations: Record<string, number>;
  layers: Record<string, number>;
  hidden: Record<string, boolean>;
  locked: Record<string, boolean>;
  shapes: TShape[];
  graphics: TGraphic[];
};

type HistoryStack<TShape, TGraphic> = {
  past: CanvasHistorySnapshot<TShape, TGraphic>[];
  future: CanvasHistorySnapshot<TShape, TGraphic>[];
};

export function useCanvasHistory<TShape, TGraphic>(
  capture: () => CanvasHistorySnapshot<TShape, TGraphic>,
  restore: (snapshot: CanvasHistorySnapshot<TShape, TGraphic>) => void,
) {
  const historyRef = useRef<HistoryStack<TShape, TGraphic>>({ past: [], future: [] });
  const [revision, setRevision] = useState(0);

  const push = () => {
    const history = historyRef.current;
    history.past = [...history.past.slice(-49), capture()];
    history.future = [];
    setRevision((value) => value + 1);
  };

  const undo = () => {
    const history = historyRef.current;
    if (!history.past.length) return;
    const current = capture();
    const previous = history.past[history.past.length - 1];
    history.past = history.past.slice(0, -1);
    history.future = [current, ...history.future];
    restore(previous);
    setRevision((value) => value + 1);
  };

  const clear = () => {
    historyRef.current = { past: [], future: [] };
    setRevision((value) => value + 1);
  };

  const redo = () => {
    const history = historyRef.current;
    if (!history.future.length) return;
    const current = capture();
    const next = history.future[0];
    history.future = history.future.slice(1);
    history.past = [...history.past, current].slice(-50);
    restore(next);
    setRevision((value) => value + 1);
  };

  return { historyRef, revision, push, undo, redo, clear };
}
