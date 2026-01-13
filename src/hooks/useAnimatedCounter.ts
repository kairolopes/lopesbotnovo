import { useState, useEffect, useRef } from 'react';

interface UseAnimatedCounterOptions {
  duration?: number;
  delay?: number;
  startOnMount?: boolean;
}

export function useAnimatedCounter(
  end: number,
  options: UseAnimatedCounterOptions = {}
) {
  const { duration = 1500, delay = 0, startOnMount = true } = options;
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const frameRef = useRef<number>();
  const startTimeRef = useRef<number>();

  const start = () => {
    if (hasStarted) return;
    setHasStarted(true);
  };

  useEffect(() => {
    if (startOnMount) {
      const timeoutId = setTimeout(() => setHasStarted(true), delay);
      return () => clearTimeout(timeoutId);
    }
  }, [startOnMount, delay]);

  useEffect(() => {
    if (!hasStarted || end === 0) {
      setCount(end === 0 ? 0 : count);
      return;
    }

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
      }

      const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
      
      // Easing function: easeOutExpo
      const easeOutExpo = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      
      setCount(Math.floor(easeOutExpo * end));

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [hasStarted, end, duration]);

  return { count, start, hasStarted };
}

export function useAnimatedPercentage(
  end: number,
  options: UseAnimatedCounterOptions = {}
) {
  const { count } = useAnimatedCounter(Math.round(end * 10), options);
  return (count / 10).toFixed(1);
}

export function useAnimatedCurrency(
  end: number,
  options: UseAnimatedCounterOptions = {}
) {
  const { count } = useAnimatedCounter(end, options);
  
  if (count >= 1000000) {
    return `R$ ${(count / 1000000).toFixed(1)}M`;
  }
  if (count >= 1000) {
    return `R$ ${Math.floor(count / 1000)}k`;
  }
  return `R$ ${count.toLocaleString('pt-BR')}`;
}
