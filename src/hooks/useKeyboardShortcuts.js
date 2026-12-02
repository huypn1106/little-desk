import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function isTypingTarget(target) {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function useKeyboardShortcuts() {
  const navigate = useNavigate();

  useEffect(() => {
    const triggerElement = (el) => {
      if (el instanceof HTMLButtonElement) {
        el.click();
      } else if (el instanceof HTMLElement) {
        el.focus();
      }
    };

    const focusSelector = (selector, fallbackRoute) => {
      const el = document.querySelector(selector);
      if (el instanceof HTMLElement) {
        triggerElement(el);
        return;
      }
      if (fallbackRoute) {
        navigate(fallbackRoute);
        setTimeout(() => {
          const nextEl = document.querySelector(selector);
          triggerElement(nextEl);
        }, 60);
      }
    };

    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        focusSelector('[data-search-input="true"]', '/tasks');
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape' && isTypingTarget(e.target)) {
        e.target.blur();
        return;
      }

      if (isTypingTarget(e.target)) return;

      if (e.key === '/') {
        e.preventDefault();
        focusSelector('[data-search-input="true"]', '/tasks');
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        focusSelector('[data-quick-capture="true"]', '/tasks');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);
}
