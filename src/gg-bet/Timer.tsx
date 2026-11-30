import { useEffect, useRef, useState } from "react";

const totalTime = 15000;

export default function Timer({ startGame, resetTimer }: { startGame: () => void; resetTimer: boolean }) {
  const [timeLeft, setTimeLeft] = useState(totalTime);
  const startRef = useRef(startGame);
  startRef.current = startGame;

  useEffect(() => {
    if (timeLeft <= 0) {
      startRef.current();
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((value) => Math.max(0, value - 100)), 100);
    return () => window.clearTimeout(timer);
  }, [timeLeft]);

  useEffect(() => {
    if (!resetTimer || timeLeft !== 0) return;
    const timer = window.setTimeout(() => setTimeLeft(totalTime), 2000);
    return () => window.clearTimeout(timer);
  }, [resetTimer]);

  const seconds = Math.ceil(timeLeft / 1000);
  return timeLeft > 0 ? (
    <p className="px-3 pt-3 text-center text-sm font-medium">还有 {seconds} 秒</p>
  ) : (
    <p className="px-3 pt-3 text-center text-sm font-medium">开奖中</p>
  );
}
