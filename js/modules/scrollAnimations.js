export class ScrollAnimations {
    constructor() {
        this.observerOptions = {
            root: null,
            rootMargin: '0px 0px -8% 0px',
            threshold: 0.08
        };

        this.observer = null;
        this.initialize();
    }

    initialize() {
        this.addAnimationClasses();
        this.setupObserver();
    }

    addAnimationClasses() {
        this.addAnimationToElements('.ink-panel', false);
        this.addAnimationToElements('.project', true);
    }

    addAnimationToElements(selector, stagger) {
        const elements = document.querySelectorAll(selector);
        elements.forEach((element, index) => {
            element.classList.add('animate-on-scroll');
            if (stagger) {
                element.style.transitionDelay = `${(index % 6) * 0.08}s`;
            }
        });
    }

    setupObserver() {
        const animatedElements = document.querySelectorAll('.animate-on-scroll');

        if (!('IntersectionObserver' in window)) {
            animatedElements.forEach(el => el.classList.add('in-view'));
            return;
        }

        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    el.classList.add('in-view');
                    this.observer.unobserve(el);
                    // Drop the stagger delay so hover transitions stay snappy afterwards
                    if (el.style.transitionDelay) {
                        setTimeout(() => { el.style.transitionDelay = ''; }, 1200);
                    }
                }
            });
        }, this.observerOptions);

        animatedElements.forEach(el => this.observer.observe(el));
    }
}
