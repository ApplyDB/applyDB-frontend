import { useEffect, useState } from 'react';

const RETRY = /Try again in (\d+) seconds/;

export function useRetryCountdown() {
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= deadline) setDeadline(0);
    }, 250);
    return () => clearInterval(id);
  }, [deadline]);

  const left = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0;
  const time = left >= 60 ? `${Math.floor(left / 60)}m ${left % 60}s` : `${left}s`;

  // Returns false if the error is not a rate limit
  const start = (error: string) => {
    const match = RETRY.exec(error);
    if (!match) return false;
    const current = Date.now();
    setNow(current);
    setDeadline(current + Number(match[1]) * 1000);
    return true;
  };

  return {
    start,
    waiting: left > 0,
    message: left > 0 ? `Too many requests. Try again in ${time}` : undefined,
  };
}