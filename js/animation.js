/**
 * Valmo Courier Franchise - UI Animations & Dynamic Interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. SCROLL-TRIGGERED INTERSECTION OBSERVER
    // ==========================================
    const scrollReveal = () => {
        const animatedElements = document.querySelectorAll(
            '.fade-up-init, .fade-left-init, .fade-right-init, .scale-init'
        );

        const observerOptions = {
            root: null, // default is viewport
            rootMargin: '0px',
            threshold: 0.15 // trigger when 15% of the element is visible
        };

        const observer = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animated');
                    observer.unobserve(entry.target); // trigger animation once
                }
            });
        }, observerOptions);

        animatedElements.forEach(element => {
            observer.observe(element);
        });
    };
    
    scrollReveal();

    // ==========================================
    // 2. STATS COUNTER ANIMATION
    // ==========================================
    const animateCounters = () => {
        const statsSection = document.getElementById('statistics');
        if (!statsSection) return;

        const counters = document.querySelectorAll('.stat-number');
        
        const startCounting = (counter) => {
            const target = parseInt(counter.getAttribute('data-target'), 10);
            const duration = 2000; // 2 seconds animation
            const startTime = performance.now();

            const updateCount = (currentTime) => {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                
                // Ease out quad formula
                const easeProgress = progress * (2 - progress);
                const currentVal = Math.floor(easeProgress * target);
                
                // Add format suffixes if needed
                if (target >= 1000) {
                    counter.textContent = currentVal.toLocaleString() + '+';
                } else if (target === 10) {
                    counter.textContent = currentVal + 'M+';
                } else {
                    counter.textContent = currentVal + '+';
                }

                if (progress < 1) {
                    requestAnimationFrame(updateCount);
                }
            };

            requestAnimationFrame(updateCount);
        };

        const statsObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    counters.forEach(counter => startCounting(counter));
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.3 });

        statsObserver.observe(statsSection);
    };

    animateCounters();

    // ==========================================
    // 3. TYPING EFFECT (HERO SUB-HEADING)
    // ==========================================
    const runTypingEffect = () => {
        const target = document.querySelector('.typing-target');
        if (!target) return;

        const words = ["Meesho's massive scale.", "exclusive local pincodes.", "minimal investment barriers.", "high profit delivery commissions."];
        let wordIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        let typeSpeed = 100;

        const type = () => {
            const currentWord = words[wordIndex];
            
            if (isDeleting) {
                target.textContent = currentWord.substring(0, charIndex - 1);
                charIndex--;
                typeSpeed = 40; // delete faster
            } else {
                target.textContent = currentWord.substring(0, charIndex + 1);
                charIndex++;
                typeSpeed = 80; // typing speed
            }

            // Word completed
            if (!isDeleting && charIndex === currentWord.length) {
                isDeleting = true;
                typeSpeed = 2000; // pause at full word
            } else if (isDeleting && charIndex === 0) {
                isDeleting = false;
                wordIndex = (wordIndex + 1) % words.length;
                typeSpeed = 400; // pause before next word
            }

            setTimeout(type, typeSpeed);
        };

        // Initialize typing delay
        setTimeout(type, 1000);
    };

    runTypingEffect();

    // ==========================================
    // 4. PARALLAX EFFECT ON HERO ELEMENTS
    // ==========================================
    const heroParallax = () => {
        const hero = document.getElementById('hero');
        const formCard = document.querySelector('.glass-form-card');
        
        if (!hero || !formCard || window.innerWidth < 768) return;

        hero.addEventListener('mousemove', (e) => {
            const xAxis = (window.innerWidth / 2 - e.pageX) / 45;
            const yAxis = (window.innerHeight / 2 - e.pageY) / 45;
            
            formCard.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg) translateZ(10px)`;
        });

        // Reset positions on mouse leave
        hero.addEventListener('mouseleave', () => {
            formCard.style.transform = `rotateY(0deg) rotateX(0deg) translateZ(0)`;
            formCard.style.transition = 'all 0.5s ease';
        });

        hero.addEventListener('mouseenter', () => {
            formCard.style.transition = 'none';
        });
    };

    heroParallax();
});
