import { useEffect } from 'react';

let lockCount = 0;

/**
 * Custom hook to lock body & HTML scroll when a modal or popup is open.
 * Restores original scrolling when all modals are closed.
 *
 * @param {boolean} isLocked - Whether scroll should be locked
 */
export const useBodyScrollLock = (isLocked) => {
  useEffect(() => {
    if (!isLocked) return;

    lockCount += 1;
    if (lockCount === 1) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      }
    };
  }, [isLocked]);
};

export default useBodyScrollLock;
