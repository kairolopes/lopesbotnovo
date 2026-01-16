import { useState, useEffect } from 'react';

export type DeviceType = 'mobile' | 'tablet-portrait' | 'tablet-landscape' | 'desktop';

const MOBILE_BREAKPOINT = 640;
const TABLET_BREAKPOINT = 1024;

export function useDeviceType(): DeviceType {
  const [deviceType, setDeviceType] = useState<DeviceType>('desktop');

  useEffect(() => {
    const updateDeviceType = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      if (width < MOBILE_BREAKPOINT) {
        setDeviceType('mobile');
      } else if (width < TABLET_BREAKPOINT) {
        // Tablet range - check orientation
        if (height > width) {
          setDeviceType('tablet-portrait');
        } else {
          setDeviceType('tablet-landscape');
        }
      } else {
        setDeviceType('desktop');
      }
    };

    // Initial check
    updateDeviceType();

    // Listen to resize and orientation changes
    window.addEventListener('resize', updateDeviceType);
    window.addEventListener('orientationchange', updateDeviceType);

    return () => {
      window.removeEventListener('resize', updateDeviceType);
      window.removeEventListener('orientationchange', updateDeviceType);
    };
  }, []);

  return deviceType;
}

export function useIsTabletPortrait(): boolean {
  const deviceType = useDeviceType();
  return deviceType === 'tablet-portrait';
}

export function useIsMobileOrTabletPortrait(): boolean {
  const deviceType = useDeviceType();
  return deviceType === 'mobile' || deviceType === 'tablet-portrait';
}
