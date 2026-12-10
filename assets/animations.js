const initAnimations = () => {
    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerMq = window.matchMedia('(pointer: fine) and (hover: hover)');

    // 1. Scroll-Triggered Reveal Animations (top-level sections & cards only, no nested reveals, no initial-viewport flash)
    const clearWillChange = (el) => {
        const onEnd = (e) => {
            if (e.target !== el) return;
            el.style.willChange = '';
            el.removeEventListener('transitionend', onEnd);
        };
        el.addEventListener('transitionend', onEnd);
        window.setTimeout(() => {
            el.style.willChange = '';
            el.removeEventListener('transitionend', onEnd);
        }, 700);
    };

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const el = entry.target;
                el.style.willChange = reducedMotionMq.matches ? 'opacity' : 'opacity, transform';
                clearWillChange(el);
                requestAnimationFrame(() => {
                    el.classList.add('motion-visible');
                });
                obs.unobserve(el);
            }
        });
    }, { root: null, rootMargin: '0px', threshold: 0.12 });

    const setupReveals = () => {
        const candidates = document.querySelectorAll(
            'section:not(#top) .grid > *, section:not(#top) article, #about > div > *, #contact > div > *'
        );

        candidates.forEach((el) => {
            if (el.closest('header')) return;
            if (el.parentElement && el.parentElement.closest('.motion-reveal')) return;
            if (el.classList.contains('motion-reveal') || el.classList.contains('motion-visible')) return;

            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight) {
                // Already in initial viewport: keep visible, do not animate
                el.classList.add('motion-visible');
                return;
            }

            el.classList.add('motion-reveal');
            if (el.parentElement) {
                const siblings = Array.from(el.parentElement.children);
                const idx = siblings.indexOf(el);
                if (idx >= 0 && idx < 4) {
                    el.classList.add(`motion-stagger-${idx + 1}`);
                }
            }
            observer.observe(el);
        });
    };

    setupReveals();

    // 2. Magnetic Hover Effect (pointer: fine & hover: hover only, explicit [data-magnetic] only, rAF, no transform transition while tracking)
    const setupMagneticButtons = () => {
        if (!finePointerMq.matches || reducedMotionMq.matches) return;

        const targets = document.querySelectorAll('[data-magnetic]');
        targets.forEach((btn) => {
            if (btn.id === 'mode-switch-btn' || btn.hasAttribute('data-no-magnetic')) return;
            if (btn.dataset.magneticInit === '1') return;
            btn.dataset.magneticInit = '1';

            let rafId = 0;
            let targetX = 0;
            let targetY = 0;

            btn.addEventListener('mousemove', (e) => {
                if (reducedMotionMq.matches) return;
                const rect = btn.getBoundingClientRect();
                targetX = (e.clientX - rect.left - rect.width / 2) * 0.25;
                targetY = (e.clientY - rect.top - rect.height / 2) * 0.25;
                btn.style.transition = 'none';
                btn.style.willChange = 'transform';
                if (!rafId) {
                    rafId = requestAnimationFrame(() => {
                        btn.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
                        rafId = 0;
                    });
                }
            });

            btn.addEventListener('mouseleave', () => {
                if (rafId) {
                    cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                btn.style.transition = 'transform 200ms cubic-bezier(0.16, 1, 0.32, 1)';
                btn.style.transform = 'translate3d(0px, 0px, 0)';
                clearWillChange(btn);
            });
        });
    };

    setupMagneticButtons();

    // 3. Number Counter Animation (real final value in HTML via data-target; >= 50% visible; disabled under reduced motion)
    const setupNumberCounters = () => {
        if (reducedMotionMq.matches) return;

        const numberElements = document.querySelectorAll('[data-target]');
        numberElements.forEach((el) => {
            const finalText = (el.getAttribute('data-target') || el.textContent || '').trim();
            const match = finalText.match(/^([+]?)([1-9]\d*)([%+]?)$/);
            if (!match || el.dataset.counterDone === '1') return;

            const prefix = match[1] || '';
            const targetNum = parseInt(match[2], 10);
            const suffix = match[3] || '';

            const animateCounter = () => {
                if (el.dataset.counterDone === '1') return;
                el.dataset.counterDone = '1';
                if (reducedMotionMq.matches) {
                    el.textContent = finalText;
                    return;
                }

                let startTimestamp = null;
                const duration = 1200;

                const step = (timestamp) => {
                    if (!startTimestamp) startTimestamp = timestamp;
                    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                    const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
                    const currentNum = Math.floor(easeOut * targetNum);
                    el.textContent = `${prefix}${currentNum}${suffix}`;
                    if (progress < 1) {
                        requestAnimationFrame(step);
                    } else {
                        el.textContent = finalText;
                    }
                };

                requestAnimationFrame(step);
            };

            const counterObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounter();
                        obs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.5 });

            counterObserver.observe(el);
        });
    };

    setupNumberCounters();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnimations);
} else {
    initAnimations();
}

// Dark Mode Theme Toggle
const setupThemeToggle = () => {
    const themeBtn = document.getElementById('theme-toggle-btn') || document.querySelector('[aria-label="Toggle theme"]');
    if (!themeBtn) return;

    const updateIcon = (isDark) => {
        themeBtn.setAttribute('aria-pressed', String(isDark));
        themeBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
        if (isDark) {
            themeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun h-4 w-4" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
        } else {
            themeBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon h-4 w-4" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg>';
        }
    };

    const storedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = storedTheme === 'dark' || (!storedTheme && systemPrefersDark);

    if (isDark) {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
    updateIcon(isDark);

    themeBtn.addEventListener('click', () => {
        document.documentElement.classList.add('theme-switching');
        document.documentElement.classList.toggle('dark');
        void document.documentElement.offsetHeight;
        const currentlyDark = document.documentElement.classList.contains('dark');
        try {
            localStorage.setItem('theme', currentlyDark ? 'dark' : 'light');
        } catch {}
        updateIcon(currentlyDark);
        requestAnimationFrame(() => {
            document.documentElement.classList.remove('theme-switching');
        });
    });
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupThemeToggle);
} else {
    setupThemeToggle();
}

// Skill Toggle Logic
const setupSkillToggle = () => {
    const switchBtn = document.getElementById('mode-switch-btn');
    const skillsSection = document.getElementById('skills');

    if (!switchBtn || !skillsSection) return;

    let isDevMode = switchBtn.getAttribute('aria-checked') === 'true';

    const syncState = () => {
        switchBtn.setAttribute('aria-checked', String(isDevMode));
        switchBtn.setAttribute('data-state', isDevMode ? 'on' : 'off');
        skillsSection.classList.toggle('is-dev-mode', isDevMode);
    };

    const toggleMode = () => {
        isDevMode = !isDevMode;
        syncState();
    };

    syncState();
    switchBtn.addEventListener('click', toggleMode);
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupSkillToggle);
} else {
    setupSkillToggle();
}
