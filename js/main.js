/**
 * Valmo Courier Franchise - Main Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. STICKY NAVBAR & ACTIVE NAVIGATION LINKS
    // ==========================================
    const navbar = document.getElementById('navbar');
    
    const handleNavbarScroll = () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    };
    
    window.addEventListener('scroll', handleNavbarScroll);
    handleNavbarScroll(); // Run once in case page loads scrolled

    // Highlight menu links on scroll
    const sections = document.querySelectorAll('section, footer');
    const navLinks = document.querySelectorAll('.nav-link');

    const scrollActiveObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${id}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }, { rootMargin: '-30% 0px -60% 0px' });

    sections.forEach(section => {
        if (section.id) scrollActiveObserver.observe(section);
    });

    // ==========================================
    // 2. MOBILE MENU DRAWER
    // ==========================================
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const navMenu = document.getElementById('nav-menu');

    if (hamburgerBtn && navMenu) {
        const toggleMenu = () => {
            const isOpen = navMenu.classList.contains('open');
            navMenu.classList.toggle('open');
            hamburgerBtn.classList.toggle('open');
            hamburgerBtn.setAttribute('aria-expanded', !isOpen);
        };

        hamburgerBtn.addEventListener('click', toggleMenu);

        // Close menu when clicking nav links
        const links = document.querySelectorAll('.nav-link, .nav-cta');
        links.forEach(link => {
            link.addEventListener('click', () => {
                if (navMenu.classList.contains('open')) {
                    toggleMenu();
                }
            });
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (navMenu.classList.contains('open') && 
                !navMenu.contains(e.target) && 
                !hamburgerBtn.contains(e.target)) {
                toggleMenu();
            }
        });
    }

    // ==========================================
    // 3. FAQ ACCORDION TRANSITIONS
    // ==========================================
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const trigger = item.querySelector('.faq-trigger');
        const panel = item.querySelector('.faq-panel');

        trigger.addEventListener('click', () => {
            const isCurrentlyActive = item.classList.contains('active');

            // Close other items
            faqItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.faq-panel').style.maxHeight = null;
                    otherItem.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
                }
            });

            // Toggle current item
            item.classList.toggle('active');
            trigger.setAttribute('aria-expanded', !isCurrentlyActive);

            if (!isCurrentlyActive) {
                panel.style.maxHeight = panel.scrollHeight + "px";
            } else {
                panel.style.maxHeight = null;
            }
        });
    });

    // ==========================================
    // 4. GALLERY LIGHTBOX & SVG VIEWER
    // ==========================================
    const lightbox = document.getElementById('lightbox');
    const lightboxClose = document.getElementById('lightbox-close-btn');
    const lightboxPrev = document.getElementById('lightbox-prev-btn');
    const lightboxNext = document.getElementById('lightbox-next-btn');
    const mediaContainer = document.getElementById('lightbox-media-container');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    let currentImageIndex = 0;

    const openLightbox = (index) => {
        currentImageIndex = parseInt(index, 10);
        const item = galleryItems[currentImageIndex];
        const placeholderSvg = item.querySelector('.gallery-svg-placeholder svg');
        const title = item.getAttribute('data-title');

        // Clear previous content
        mediaContainer.innerHTML = '';
        
        // Since we are using beautiful SVG placeholders, copy the SVG to the lightbox
        if (placeholderSvg) {
            const clonedSvg = placeholderSvg.cloneNode(true);
            clonedSvg.style.width = '100%';
            clonedSvg.style.height = 'auto';
            mediaContainer.appendChild(clonedSvg);
        }

        lightboxCaption.textContent = title || 'Valmo Courier Operations';
        lightbox.style.display = 'flex';
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Stop background scrolling
    };

    const closeLightbox = () => {
        lightbox.style.display = 'none';
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = ''; // Restore scrolling
    };

    const navigateLightbox = (direction) => {
        let newIndex = currentImageIndex + direction;
        if (newIndex >= galleryItems.length) newIndex = 0;
        if (newIndex < 0) newIndex = galleryItems.length - 1;
        openLightbox(newIndex);
    };

    galleryItems.forEach(item => {
        item.addEventListener('click', () => {
            const index = item.getAttribute('data-index');
            openLightbox(index);
        });
    });

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => navigateLightbox(-1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => navigateLightbox(1));

    // Close on background click
    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox || e.target.id === 'lightbox-media-container') {
                closeLightbox();
            }
        });
    }

    // Keyboard controls for lightbox
    document.addEventListener('keydown', (e) => {
        if (lightbox && lightbox.style.display === 'flex') {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') navigateLightbox(1);
            if (e.key === 'ArrowLeft') navigateLightbox(-1);
        }
    });

    // ==========================================
    // 5. FLOATING ELEMENTS & BACK-TO-TOP TRIGGER
    // ==========================================
    const backToTopBtn = document.getElementById('back-to-top-btn');

    const handleScrollButtonsVisibility = () => {
        if (backToTopBtn) {
            if (window.scrollY > 400) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        }
    };

    window.addEventListener('scroll', handleScrollButtonsVisibility);
    
    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
});
