'use client';

import { useEffect } from 'react';

/**
 * Lifts the labtoai floating chat launcher above MobileBottomNav on mobile viewports (<768px)
 * by injecting a responsive CSS rule into the widget's open shadowRoot.
 */
export default function LabtoAiWidgetOffset() {
  useEffect(() => {
    const STYLE_ID = 'cs-labtoai-mobile-offset';
    const HOST_ID = 'ai-shopping-widget-host';

    const applyOffset = (): boolean => {
      const host = document.getElementById(HOST_ID);
      const shadow = host?.shadowRoot;
      if (!shadow) return false;
      if (shadow.getElementById(STYLE_ID)) return true;

      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        @media (max-width: 767px) {
          #ai-shopping-widget-container > div {
            bottom: calc(78px + env(safe-area-inset-bottom, 0px)) !important;
            right: 14px !important;
          }
        }
      `;
      shadow.appendChild(style);
      return true;
    };

    if (applyOffset()) return;

    const observer = new MutationObserver(() => {
      if (applyOffset()) {
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const interval = window.setInterval(() => {
      if (applyOffset()) {
        window.clearInterval(interval);
        observer.disconnect();
      }
    }, 300);
    const timeout = window.setTimeout(() => {
      window.clearInterval(interval);
      observer.disconnect();
    }, 15000);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      observer.disconnect();
    };
  }, []);

  return null;
}
