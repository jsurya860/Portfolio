import { useEffect } from 'react';

export default function SmoothScroll() {
    useEffect(() => {
        let stopped = false;
        let frame = 0;
        let destroy = () => {};

        // Loaded after the page is up: scrolling works normally until then.
        import('lenis')
            .then(({ default: Lenis }) => {
                if (stopped) return;
                const lenis = new Lenis({
                    duration: 2.5, // "Maximum" smoothness - takes longer to settle
                    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                    orientation: 'vertical',
                    gestureOrientation: 'vertical',
                    smoothWheel: true,
                    wheelMultiplier: 0.8, // Reduced multiplier gives it a "heavy" premium feel
                    touchMultiplier: 2,
                });

                const raf = (time: number) => {
                    lenis.raf(time);
                    frame = requestAnimationFrame(raf);
                };

                frame = requestAnimationFrame(raf);
                destroy = () => lenis.destroy();
            })
            .catch(() => undefined);

        return () => {
            stopped = true;
            cancelAnimationFrame(frame);
            destroy();
        };
    }, []);

    return null;
}
