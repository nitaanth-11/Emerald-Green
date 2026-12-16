import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';

const SmoothScrollContext = createContext({
  scrollTo: () => {},
  subscribeScroll: () => () => {},
  getLenis: () => null,
});

export function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null);
  const listenersRef = useRef(new Set());
  const location = useLocation();

  const notifyListeners = useCallback((payload) => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollY = payload?.scroll ?? window.scrollY;
    const progress = Math.max(0, Math.min(1, scrollY / maxScroll));

    document.documentElement.style.setProperty('--scroll-depth', progress.toFixed(4));

    listenersRef.current.forEach((cb) => {
      try {
        cb({
          scroll: scrollY,
          progress,
          velocity: payload?.velocity ?? 0,
        });
      } catch {
        // Keep scroll loop resilient
      }
    });
  }, []);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      let rafId = null;
      const onNativeScroll = () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => notifyListeners({ scroll: window.scrollY, velocity: 0 }));
      };
      notifyListeners({ scroll: window.scrollY, velocity: 0 });
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      window.addEventListener('resize', onNativeScroll, { passive: true });
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('scroll', onNativeScroll);
        window.removeEventListener('resize', onNativeScroll);
      };
    }

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      autoRaf: false,
    });

    lenisRef.current = lenis;
    document.documentElement.classList.add('lenis-smooth');

    lenis.on('scroll', (e) => {
      notifyListeners({ scroll: e.scroll, velocity: e.velocity });
    });

    notifyListeners({ scroll: window.scrollY, velocity: 0 });

    let rafId = null;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const onResize = () => {
      lenis.resize();
      notifyListeners({ scroll: lenis.scroll, velocity: 0 });
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.classList.remove('lenis-smooth');
    };
  }, [notifyListeners]);

  // Synchronize scroll position cleanly on route changes without scroll locks or jumps
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
      lenisRef.current.resize();
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    notifyListeners({ scroll: 0, velocity: 0 });
  }, [location.pathname, notifyListeners]);

  const scrollTo = useCallback((target, options = {}) => {
    const defaultOffset = typeof target === 'string' && target.startsWith('#') ? -84 : 0;
    const mergedOptions = {
      offset: defaultOffset,
      duration: 1.15,
      ...options,
    };

    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, mergedOptions);
      return;
    }

    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: mergedOptions.immediate ? 'auto' : 'smooth' });
      return;
    }

    if (typeof target === 'string') {
      const el = document.querySelector(target);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY + (mergedOptions.offset || 0);
        window.scrollTo({ top: Math.max(0, y), behavior: mergedOptions.immediate ? 'auto' : 'smooth' });
      }
      return;
    }

    if (target instanceof HTMLElement) {
      const y = target.getBoundingClientRect().top + window.scrollY + (mergedOptions.offset || 0);
      window.scrollTo({ top: Math.max(0, y), behavior: mergedOptions.immediate ? 'auto' : 'smooth' });
    }
  }, []);

  const subscribeScroll = useCallback((callback) => {
    listenersRef.current.add(callback);
    return () => {
      listenersRef.current.delete(callback);
    };
  }, []);

  const getLenis = useCallback(() => lenisRef.current, []);

  return (
    <SmoothScrollContext.Provider value={{ scrollTo, subscribeScroll, getLenis }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}
