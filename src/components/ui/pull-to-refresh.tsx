import { useState, useRef, useCallback, ReactNode } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { RefreshCw } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

const PULL_THRESHOLD = 80;
const MAX_PULL = 120;

export function PullToRefresh({ 
  onRefresh, 
  children, 
  className = '',
  disabled = false 
}: PullToRefreshProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const y = useMotionValue(0);
  const pullProgress = useTransform(y, [0, PULL_THRESHOLD], [0, 1]);
  const indicatorOpacity = useTransform(y, [0, 30], [0, 1]);
  const indicatorScale = useTransform(y, [0, PULL_THRESHOLD], [0.5, 1]);
  const rotation = useTransform(y, [0, PULL_THRESHOLD], [0, 180]);

  const handleDragStart = useCallback(() => {
    if (disabled || isRefreshing) return;
    
    // Only allow pull if scrolled to top
    const container = containerRef.current;
    if (container && container.scrollTop <= 0) {
      setIsPulling(true);
    }
  }, [disabled, isRefreshing]);

  const handleDrag = useCallback((_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isPulling || disabled || isRefreshing) return;
    
    // Only allow downward pull
    if (info.offset.y > 0) {
      y.set(Math.min(info.offset.y, MAX_PULL));
    }
  }, [isPulling, disabled, isRefreshing, y]);

  const handleDragEnd = useCallback(async () => {
    if (!isPulling || disabled) return;
    
    const currentY = y.get();
    
    if (currentY >= PULL_THRESHOLD && !isRefreshing) {
      setIsRefreshing(true);
      
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
      }
    }
    
    setIsPulling(false);
    y.set(0);
  }, [isPulling, disabled, isRefreshing, y, onRefresh]);

  return (
    <div className={`relative overflow-hidden ${className}`} ref={containerRef}>
      {/* Pull Indicator */}
      <motion.div
        style={{ 
          opacity: indicatorOpacity,
          scale: indicatorScale,
          y: useTransform(y, [0, MAX_PULL], [-40, 20])
        }}
        className="absolute top-0 left-0 right-0 flex justify-center z-10 pointer-events-none"
      >
        <div className="bg-background border rounded-full p-2 shadow-md">
          <motion.div
            style={{ rotate: isRefreshing ? undefined : rotation }}
            animate={isRefreshing ? { rotate: 360 } : {}}
            transition={isRefreshing ? { duration: 1, repeat: Infinity, ease: 'linear' } : {}}
          >
            <RefreshCw 
              className={`h-5 w-5 text-primary ${isRefreshing ? 'animate-spin' : ''}`}
            />
          </motion.div>
        </div>
      </motion.div>

      {/* Pull Progress Bar */}
      {isPulling && (
        <motion.div
          style={{ 
            scaleX: pullProgress,
            opacity: indicatorOpacity
          }}
          className="absolute top-0 left-0 right-0 h-1 bg-primary origin-left z-10"
        />
      )}

      {/* Content */}
      <motion.div
        drag={disabled || isRefreshing ? false : 'y'}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.5}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        style={{ y: isPulling || isRefreshing ? y : 0 }}
        className="h-full touch-pan-x"
      >
        {children}
      </motion.div>

      {/* Refreshing overlay */}
      {isRefreshing && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-background/50 backdrop-blur-sm flex items-start justify-center pt-12 z-20"
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>Atualizando...</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
