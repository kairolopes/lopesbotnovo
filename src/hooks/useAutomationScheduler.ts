import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { checkOverdueCards, checkDaysInColumn } from '@/services/kanbanAutomationService';

const CHECK_INTERVAL = 5 * 60 * 1000; // Check every 5 minutes

export function useAutomationScheduler() {
  const queryClient = useQueryClient();
  const lastCheckRef = useRef<number>(0);

  useEffect(() => {
    const runChecks = async () => {
      const now = Date.now();
      
      // Avoid running too frequently
      if (now - lastCheckRef.current < CHECK_INTERVAL) return;
      lastCheckRef.current = now;

      console.log('[Automations] Running scheduled checks...');
      
      await checkOverdueCards();
      await checkDaysInColumn();
      
      // Refresh kanban data after automation checks
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    };

    // Run initial check after a short delay
    const initialTimeout = setTimeout(runChecks, 5000);

    // Set up interval for periodic checks
    const interval = setInterval(runChecks, CHECK_INTERVAL);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [queryClient]);
}
