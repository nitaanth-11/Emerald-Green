import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared state and timer management for the floating Ecological Glossary popover.
 * Ensures a single active popover with intentional hover delay, hover-into-popover
 * persistence, instant tap/click toggle, and clean timer cleanup on unmount.
 */
export function useGlossaryPopover() {
  const [activeGlossary, setActiveGlossary] = useState(null);
  const hoverTimerRef = useRef(null);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const closeGlossary = useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setActiveGlossary(null);
  }, []);

  const handleOpenTerm = useCallback((entry, rect) => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setActiveGlossary((prev) => (prev?.entry.id === entry.id ? null : { entry, rect }));
  }, []);

  const handleScheduleHover = useCallback((entry, rect) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setActiveGlossary({ entry, rect });
    }, 200);
  }, []);

  const handleCancelHover = useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setActiveGlossary(null);
    }, 180);
  }, []);

  const handlePopupMouseEnter = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  const handlePopupMouseLeave = useCallback(() => {
    closeTimerRef.current = setTimeout(() => {
      setActiveGlossary(null);
    }, 160);
  }, []);

  return {
    activeGlossary,
    closeGlossary,
    handleOpenTerm,
    handleScheduleHover,
    handleCancelHover,
    handlePopupMouseEnter,
    handlePopupMouseLeave,
  };
}
