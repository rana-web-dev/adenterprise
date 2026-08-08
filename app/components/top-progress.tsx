'use client';

import { useEffect, useRef, useState } from 'react';
import Router from 'next/router';

export default function TopProgress() {
    const [visible, setVisible] = useState(false);
    const [progress, setProgress] = useState(0);
    const intervalRef = useRef<number | null>(null);
    const hideTimeoutRef = useRef<number | null>(null);
    const pollRef = useRef<number | null>(null);

    useEffect(() => {
        const start = (sourcePath?: string) => {
            if (hideTimeoutRef.current) {
                window.clearTimeout(hideTimeoutRef.current);
                hideTimeoutRef.current = null;
            }
            setVisible(true);
            setProgress(8);

            if (intervalRef.current) {
                window.clearInterval(intervalRef.current);
                intervalRef.current = null;
            }

            intervalRef.current = window.setInterval(() => {
                setProgress((p) => {
                    const next = p + Math.random() * 8;
                    return next < 90 ? next : 90;
                });
            }, 200) as unknown as number;

            const startPath = sourcePath ?? window.location.pathname + window.location.search + window.location.hash;
            pollRef.current = window.setInterval(() => {
                const now = window.location.pathname + window.location.search + window.location.hash;
                if (now !== startPath) {
                    stop();
                }
            }, 120) as unknown as number;
        };

        const stop = () => {
            setProgress(100);
            if (intervalRef.current) {
                window.clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            if (pollRef.current) {
                window.clearInterval(pollRef.current);
                pollRef.current = null;
            }
            hideTimeoutRef.current = window.setTimeout(() => {
                setVisible(false);
                setProgress(0);
                hideTimeoutRef.current = null;
            }, 350) as unknown as number;
        };

        // Also patch history methods to catch client navigations not fired through next/router
        const origPush = window.history.pushState;
        const origReplace = window.history.replaceState;

        const getDestinationUrl = (args: unknown[]) => {
            const destination = args[2];
            if (destination === undefined || destination === null) {
                return window.location.href;
            }
            if (typeof destination === 'string') {
                try {
                    return new URL(destination, window.location.href).href;
                } catch {
                    return null;
                }
            }
            if (destination instanceof URL) {
                return destination.href;
            }
            return null;
        };
  
        const patchedPush = function (this: History, ...args: unknown[]) {
            const currentHref = window.location.href;
            const destination = getDestinationUrl(args) ?? currentHref;
            if (destination === currentHref) {
                return origPush.apply(this, args as [unknown, string, string | URL | null | undefined]);
            }

            const result = origPush.apply(this, args as [unknown, string, string | URL | null | undefined]);
            try {
                window.setTimeout(() => {
                    try { start(currentHref); } catch { /* ignore */ }
                }, 0);
            } catch {
                /* ignore */
            }
            return result;
        };
  
        const patchedReplace = function (this: History, ...args: unknown[]) {
            const currentHref = window.location.href;
            const destination = getDestinationUrl(args) ?? currentHref;
            if (destination === currentHref) {
                return origReplace.apply(this, args as [unknown, string, string | URL | null | undefined]);
            }

            const result = origReplace.apply(this, args as [unknown, string, string | URL | null | undefined]);
            try {
                window.setTimeout(() => {
                    try { start(currentHref); } catch { /* ignore */ }
                }, 0);
            } catch {
                /* ignore */
            }
            return result;
        };
 
        window.history.pushState = patchedPush as typeof origPush;
        window.history.replaceState = patchedReplace as typeof origReplace;

        Router.events.on('routeChangeStart', start);
        Router.events.on('routeChangeComplete', stop);
        Router.events.on('routeChangeError', stop);

        return () => {
            // restore
            try {
                window.history.pushState = origPush;
                window.history.replaceState = origReplace;
            } catch {
            }
            Router.events.off('routeChangeStart', start);
            Router.events.off('routeChangeComplete', stop);
            Router.events.off('routeChangeError', stop);

            if (intervalRef.current) {
                window.clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            if (hideTimeoutRef.current) {
                window.clearTimeout(hideTimeoutRef.current);
                hideTimeoutRef.current = null;
            }
            if (pollRef.current) {
                window.clearInterval(pollRef.current);
                pollRef.current = null;
            }
        };
    }, []);

    if (!visible) return null;

    return (
        <div
            aria-hidden
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: 2,
                zIndex: 9999,
                pointerEvents: 'none',
            }}
        >
            <div
                style={{
                    height: '100%',
                    width: `${progress}%`,
                    transition: 'width 160ms linear, opacity 200ms ease-in',
                    background: 'black',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                }}
            />
        </div>
    );
}
