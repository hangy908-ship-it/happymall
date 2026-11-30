import { useLayoutEffect, useRef, useState } from "react";
import Card from "./Card";
import PreviousGames from "./PreviousGames";
import Tab from "./Tab";
import Timer from "./Timer";

const numbers = Array.from({ length: 15 }, (_, index) => index);
const copies = 10;
const strip = Array.from({ length: copies }, () => numbers).flat();

function pickOffset(ranges: Record<number, [number, number]>) {
  const keys = Object.keys(ranges);
  const slot = Number(keys[Math.floor(Math.random() * keys.length)]);
  const [start, end] = ranges[slot];
  return start + Math.random() * (end - start);
}

function midpoint(range: [number, number]) {
  return (range[0] + range[1]) / 2;
}

function slotAt(offset: number, ranges: Record<number, [number, number]>) {
  for (const key of Object.keys(ranges)) {
    const [start, end] = ranges[Number(key)];
    if (offset >= start && offset <= end) return Number(key);
  }
  return 0;
}

export default function Game() {
  const frameRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const [spinning, setSpinning] = useState(false);
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState(0);
  const [latestGames, setLatestGames] = useState<number[]>([]);

  const rangesFor = (copy: number) => {
    const frame = frameRef.current;
    const track = trackRef.current;
    if (!frame || !track || frame.clientWidth === 0) return null;
    const pointer = frame.clientWidth / 2;
    const nodes = track.querySelectorAll<HTMLElement>(`[data-copy="${copy}"]`);
    if (nodes.length < 15) return null;
    const ranges: Record<number, [number, number]> = {};
    nodes.forEach((node) => {
      const slot = Number(node.dataset.slot);
      const at = node.offsetLeft + node.offsetWidth / 2 - pointer;
      const slop = Math.max(4, node.offsetWidth / 2 - 6);
      ranges[slot] = [at - slop, at + slop];
    });
    return ranges;
  };

  const spin = () => {
    if (lock.current) return;
    const ranges = rangesFor(7);
    if (!ranges) return;
    lock.current = true;
    const chosen = pickOffset(ranges);
    const landed = slotAt(chosen, ranges);
    setResult(landed);
    setOffset(chosen);
    setSpinning(true);
    window.setTimeout(() => {
      setLatestGames((prev) => [...prev, landed]);
      const parked = rangesFor(2);
      setOffset(parked?.[landed] ? midpoint(parked[landed]) : chosen);
      setSpinning(false);
      lock.current = false;
    }, 9500);
  };

  useLayoutEffect(() => {
    const parked = rangesFor(2);
    if (!parked) return;
    setOffset(midpoint(parked[0]));
  }, []);

  return (
    <section>
      <div className="overflow-hidden rounded-2xl border border-line bg-sheet">
        <Timer startGame={spin} resetTimer={!spinning} />
        <div ref={frameRef} className="gg-window">
          <div
            ref={trackRef}
            className="gg-track"
            style={
              spinning
                ? { transition: "transform 7999ms cubic-bezier(0, 0, 0.28, 1)", transform: `translateX(${-offset}px)` }
                : { transition: "none", transform: `translateX(${-offset}px)` }
            }
          >
            {strip.map((num, index) => (
              <Card key={`${index}-${num}`} number={num} copy={Math.floor(index / 15)} />
            ))}
          </div>
          <div className="gg-pointer" />
        </div>
        <PreviousGames latestGames={latestGames} />
      </div>
      <div className="mt-4">
        <Tab isSpinning={spinning} result={result} />
      </div>
    </section>
  );
}
