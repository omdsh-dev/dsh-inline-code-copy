// Click inline code in assistant output to copy its text, ported from the
// blog's CopyInlineCode.vue. Pure DOM delegation: no services, no settings.

// Everything lives inside the factory so nothing leaks into the page's
// global scope (the compiled output is a classic script, not a module).
window.__ModuleLoader__.load({
  id: '@shellraining/dsh-inline-code-copy',
  factory: () => {
    const PLUGIN_ID = 'dsh-inline-code-copy';
    // Assistant turns are flow items keyed by node kind; this attribute is the
    // stable hook (class names are hashed CSS modules).
    const SCOPE = '[data-chat-flow-kind="assistant-step"]';
    const INTERACTIVE_CHILD = 'a, button, [role="button"]';
    const EXCLUDED_ANCESTOR =
      'pre, a, button, [role="button"], .md-code-block, [data-code-block-banner], [data-text-interaction-exclude], [data-streaming]';
    const PULSE_CLASS = 'dsh-inline-code-pulse';
    const PULSE_MS = 420;
    const TOAST_MS = 1200;

    const STYLES = `
    ${SCOPE} {
      --dsh-inline-code-hover-bg: color-mix(
        in srgb,
        var(--dsw-alias-markdown-inline-code, rgba(127, 127, 127, .12)) 86%,
        var(--dsw-alias-label-primary, currentColor)
      );
      --dsh-inline-code-hover-border: var(--dsw-alias-border-l3, rgba(127, 127, 127, .16));
    }
    body[data-acrylic-fluent] ${SCOPE} {
      --dsh-inline-code-hover-bg: color-mix(
        in srgb,
        var(--dsw-alias-markdown-inline-code, rgba(127, 127, 127, .08)) 86%,
        color-mix(in srgb, var(--dsw-alias-label-primary, currentColor) 45%, transparent)
      );
      --dsh-inline-code-hover-border: color-mix(
        in srgb,
        var(--dsw-alias-state-business-primary, #4176e6) 36%,
        var(--dsw-alias-border-l2, rgba(127, 127, 127, .14))
      );
    }
    ${SCOPE} :where(:not(pre)) > code:where(:not(:has(${INTERACTIVE_CHILD}))) {
      cursor: pointer;
      transition: background-color .16s ease, border-color .16s ease, box-shadow .16s ease;
    }
    ${SCOPE} :where(:not(pre)) > code:where(:not(:has(${INTERACTIVE_CHILD}))):hover {
      background-color: var(--dsh-inline-code-hover-bg);
      border-color: var(--dsh-inline-code-hover-border);
    }
    ${SCOPE} :is(${EXCLUDED_ANCESTOR}) code {
      cursor: inherit;
      transition: none;
      --dsh-inline-code-hover-bg: var(--dsw-alias-markdown-inline-code);
      --dsh-inline-code-hover-border: var(--dsw-alias-border-l1);
    }
    .${PULSE_CLASS} {
      animation: dsh-inline-code-pulse ${PULSE_MS}ms ease-out;
    }
    @keyframes dsh-inline-code-pulse {
      0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 42%, transparent); }
      70% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--dsw-alias-state-business-primary, #4176e6) 12%, transparent); }
      100% { box-shadow: 0 0 0 12px transparent; }
    }
    [data-inline-code-copy-toast] {
      position: fixed;
      top: 40px;
      left: 50%;
      z-index: 1100;
      transform: translateX(-50%);
      padding: 8px 16px;
      border-radius: var(--dsw-radius-lg, 8px);
      background: var(--dsw-alias-toast-bg, #333);
      color: var(--dsw-alias-toast-label, #fff);
      box-shadow: var(--dsw-shadow-lv3, 0 6px 16px rgba(0, 0, 0, .12));
      font-size: 13px;
      line-height: 20px;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity .2s ease;
    }
    body[data-acrylic-fluent] [data-inline-code-copy-toast] {
      backdrop-filter: blur(16px) saturate(1.4);
      -webkit-backdrop-filter: blur(16px) saturate(1.4);
      border: 0.5px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, .2));
    }
    [data-inline-code-copy-toast][data-show] { opacity: 1; }
    @media (prefers-reduced-motion: reduce) {
      ${SCOPE} :where(:not(pre)) > code:where(:not(:has(${INTERACTIVE_CHILD}))) { transition: none; }
      .${PULSE_CLASS} { animation: none; }
      [data-inline-code-copy-toast] { transition: none; }
    }
    `;

    function resolveInlineCode(target: EventTarget | null): HTMLElement | null {
      const element = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
      if (!element || element.closest(EXCLUDED_ANCESTOR)) return null;
      const code = element.closest('code');
      if (!(code instanceof HTMLElement)) return null;
      if (!code.closest(SCOPE) || code.querySelector(INTERACTIVE_CHILD)) return null;
      return code;
    }

    async function copyText(doc: Document, text: string): Promise<boolean> {
      const win = doc.defaultView;
      if (win?.navigator.clipboard && win.isSecureContext) {
        try {
          await win.navigator.clipboard.writeText(text);
          return true;
        } catch {
          // Fall through: Electron may deny the async API without focus.
        }
      }
      const previousActive = doc.activeElement;
      const ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;pointer-events:none';
      doc.body.append(ta);
      try {
        ta.focus({ preventScroll: true });
        ta.select();
        return doc.execCommand('copy');
      } catch {
        return false;
      } finally {
        ta.remove();
        if ((previousActive instanceof HTMLElement || previousActive instanceof SVGElement) && previousActive.isConnected) {
          previousActive.focus({ preventScroll: true });
        }
      }
    }

    function install(doc: Document): () => void {
      const win = doc.defaultView;
      if (!win) return () => {};
      const style = doc.createElement('style');
      style.dataset.plugin = PLUGIN_ID;
      style.textContent = STYLES;
      doc.head.append(style);

      const toast = doc.createElement('div');
      toast.dataset.inlineCodeCopyToast = '';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      doc.body.append(toast);

      let disposed = false;
      let toastTimer: number | undefined;
      const pulses = new Map<HTMLElement, number>();

      const showToast = (ok: boolean) => {
        if (disposed) return;
        const language = doc.documentElement.lang.trim() || win.navigator.language;
        const chinese = /^zh(?:-|$)/i.test(language);
        toast.textContent = ok ? (chinese ? '已复制' : 'Copied') : (chinese ? '复制失败' : 'Copy failed');
        toast.dataset.show = '';
        win.clearTimeout(toastTimer);
        toastTimer = win.setTimeout(() => { delete toast.dataset.show; }, TOAST_MS);
      };

      const pulse = (code: HTMLElement) => {
        if (disposed) return;
        win.clearTimeout(pulses.get(code));
        // Restart the animation on repeated clicks.
        code.classList.remove(PULSE_CLASS);
        void code.offsetWidth;
        code.classList.add(PULSE_CLASS);
        pulses.set(code, win.setTimeout(() => {
          code.classList.remove(PULSE_CLASS);
          pulses.delete(code);
        }, PULSE_MS));
      };

      const onClick = (event: MouseEvent) => {
        if (event.defaultPrevented) return;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        // Keep drag-to-select and the host selection toolbar intact across any active selection.
        const selection = win.getSelection();
        if (selection && !selection.isCollapsed) return;
        const code = resolveInlineCode(event.target);
        if (!code) return;
        const text = code.textContent ?? '';
        if (!text) return;
        pulse(code);
        void copyText(doc, text).then(showToast);
      };

      doc.addEventListener('click', onClick);
      return () => {
        disposed = true;
        doc.removeEventListener('click', onClick);
        win.clearTimeout(toastTimer);
        for (const [code, timer] of pulses) {
          win.clearTimeout(timer);
          code.classList.remove(PULSE_CLASS);
        }
        pulses.clear();
        toast.remove();
        style.remove();
      };
    }

    return {
      name: PLUGIN_ID,
      inject: [],
      apply(ctx) {
        ctx.effect(() => install(document), 'inline-code-copy: click to copy');
      },
    };
  },
});
