/* ========================================
   STRAIGHT TO CURLY — Main JavaScript
   Scroll-driven image sequence, animations, 
   and interactive features
   ======================================== */

(function () {
  'use strict';

  // ========================================
  // CONFIG
  // ========================================
  const TOTAL_FRAMES = 203;
  const IMAGE_PATH = 'images/ezgif-frame-';
  const PRELOAD_BATCH = 20; // Number of images to preload at once

  // Stage labels for transformation section
  const STAGES = [
    { start: 0, end: 0.15, label: 'Straight' },
    { start: 0.15, end: 0.35, label: 'Waves forming' },
    { start: 0.35, end: 0.55, label: 'Defined waves' },
    { start: 0.55, end: 0.75, label: 'Loose curls' },
    { start: 0.75, end: 1.0, label: 'Full curls' },
  ];

  // ========================================
  // LOADING SCREEN
  // ========================================
  const loader = document.getElementById('loader');
  const loaderBarFill = document.getElementById('loader-bar-fill');
  let loadProgress = 0;

  function updateLoaderProgress(progress) {
    loadProgress = Math.max(loadProgress, progress);
    loaderBarFill.style.width = loadProgress + '%';
  }

  function hideLoader() {
    updateLoaderProgress(100);
    setTimeout(() => {
      loader.classList.add('hidden');
      document.body.style.overflow = '';
    }, 600);
  }

  // Prevent scroll during loading
  document.body.style.overflow = 'hidden';

  // ========================================
  // IMAGE SEQUENCE LOADER
  // ========================================
  const images = [];
  let imagesLoaded = 0;
  let allImagesLoaded = false;

  function getImagePath(index) {
    const num = String(index).padStart(3, '0');
    return `${IMAGE_PATH}${num}.jpg`;
  }

  function loadImage(index) {
    return new Promise((resolve) => {
      if (images[index]) {
        resolve(images[index]);
        return;
      }
      const img = new Image();
      img.onload = () => {
        images[index] = img;
        imagesLoaded++;
        const progress = Math.round((imagesLoaded / TOTAL_FRAMES) * 80);
        updateLoaderProgress(progress);
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = getImagePath(index);
    });
  }

  async function preloadCriticalFrames() {
    // Load key frames first (first, last, and evenly spaced)
    const keyFrames = [1];
    for (let i = 1; i <= 10; i++) {
      keyFrames.push(Math.round((i / 10) * TOTAL_FRAMES));
    }

    await Promise.all(keyFrames.map((f) => loadImage(f)));
    updateLoaderProgress(30);

    // Then load all remaining frames in batches
    const remaining = [];
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      if (!images[i]) remaining.push(i);
    }

    // Load in batches for performance
    for (let batch = 0; batch < remaining.length; batch += PRELOAD_BATCH) {
      const batchFrames = remaining.slice(batch, batch + PRELOAD_BATCH);
      await Promise.all(batchFrames.map((f) => loadImage(f)));
    }

    allImagesLoaded = true;
    updateLoaderProgress(85);
  }

  // ========================================
  // CANVAS RENDERER
  // ========================================
  const canvas = document.getElementById('transformation-canvas');
  const ctx = canvas.getContext('2d');
  let currentFrame = 1;
  let canvasReady = false;

  function resizeCanvas() {
    const wrapper = canvas.parentElement;
    const ww = wrapper.clientWidth;
    const wh = wrapper.clientHeight;

    // Set canvas to viewport size
    canvas.width = ww;
    canvas.height = wh;

    // Redraw current frame
    drawFrame(currentFrame);
  }

  function drawFrame(frameIndex) {
    const img = images[frameIndex];
    if (!img || !ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;

    ctx.clearRect(0, 0, cw, ch);

    // Calculate cover-fit dimensions
    const imgRatio = img.width / img.height;
    const canvasRatio = cw / ch;

    let drawW, drawH, drawX, drawY;

    if (canvasRatio > imgRatio) {
      drawW = cw;
      drawH = cw / imgRatio;
      drawX = 0;
      drawY = (ch - drawH) / 2;
    } else {
      drawH = ch;
      drawW = ch * imgRatio;
      drawX = (cw - drawW) / 2;
      drawY = 0;
    }

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }

  // ========================================
  // SCROLL-DRIVEN TRANSFORMATION
  // ========================================
  const transformationSection = document.getElementById('transformation');
  const progressFill = document.getElementById('progress-fill');
  const progressStage = document.getElementById('progress-stage');
  const stageOverlays = [
    document.getElementById('stage-0'),
    document.getElementById('stage-1'),
    document.getElementById('stage-2'),
    document.getElementById('stage-3'),
    document.getElementById('stage-4'),
  ];

  let lastRenderedFrame = -1;

  function updateTransformation() {
    if (!transformationSection) return;

    const rect = transformationSection.getBoundingClientRect();
    const sectionHeight = transformationSection.offsetHeight;
    const viewportHeight = window.innerHeight;

    // Calculate scroll progress through the section
    const scrolled = -rect.top;
    const scrollRange = sectionHeight - viewportHeight;
    let progress = Math.max(0, Math.min(1, scrolled / scrollRange));

    // Map progress to frame number
    const frameIndex = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(progress * (TOTAL_FRAMES - 1)) + 1));

    // Only render if frame changed
    if (frameIndex !== lastRenderedFrame) {
      currentFrame = frameIndex;
      drawFrame(frameIndex);
      lastRenderedFrame = frameIndex;
    }

    // Update progress bar
    if (progressFill) {
      progressFill.style.width = (progress * 100) + '%';
    }

    // Update stage label
    const currentStage = STAGES.find((s) => progress >= s.start && progress < s.end) || STAGES[STAGES.length - 1];
    if (progressStage) {
      progressStage.textContent = currentStage.label;
    }

    // Update stage text overlays
    const stageIndex = STAGES.indexOf(currentStage);
    stageOverlays.forEach((overlay, i) => {
      if (i === stageIndex) {
        overlay.classList.add('visible');
      } else {
        overlay.classList.remove('visible');
      }
    });
  }

  // ========================================
  // SCROLL REVEAL OBSERVER
  // ========================================
  function initScrollReveals() {
    const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .reveal-scale, .reveal-blur');

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    revealElements.forEach((el) => observer.observe(el));
  }

  // ========================================
  // NAVIGATION
  // ========================================
  const navbar = document.getElementById('navbar');
  const menuBtn = document.getElementById('nav-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileMenuClose = document.getElementById('mobile-menu-close');
  const mobileLinks = document.querySelectorAll('.mobile-link, .mobile-link-cta');

  function updateNav() {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }

  function openMobileMenu() {
    mobileMenu.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    mobileMenu.classList.remove('open');
    document.body.style.overflow = '';
  }

  menuBtn.addEventListener('click', openMobileMenu);
  mobileMenuClose.addEventListener('click', closeMobileMenu);
  mobileLinks.forEach((link) => {
    link.addEventListener('click', closeMobileMenu);
  });

  // ========================================
  // HOW-TO TABS
  // ========================================
  const tabs = document.querySelectorAll('.how-to-tab');
  const panels = document.querySelectorAll('.how-to-panel');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      // Deactivate all
      tabs.forEach((t) => t.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));

      // Activate current
      tab.classList.add('active');
      const panel = document.getElementById('panel-' + target);
      if (panel) {
        panel.classList.add('active');

        // Re-trigger reveal animations for cards
        const revealElements = panel.querySelectorAll('.reveal');
        revealElements.forEach((el) => {
          el.classList.remove('revealed');
          // Use requestAnimationFrame for re-triggering
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              el.classList.add('revealed');
            });
          });
        });
      }
    });
  });

  // ========================================
  // FAQ ACCORDION
  // ========================================
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');

    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all FAQ items
      faqItems.forEach((faq) => {
        faq.classList.remove('open');
        faq.querySelector('.faq-answer').style.maxHeight = null;
      });

      // Toggle clicked item
      if (!isOpen) {
        item.classList.add('open');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });

  // ========================================
  // FLOATING PARTICLES
  // ========================================
  function createParticles() {
    const container = document.getElementById('particles');
    const count = window.innerWidth < 768 ? 15 : 30;

    for (let i = 0; i < count; i++) {
      const particle = document.createElement('div');
      particle.classList.add('particle');

      const size = Math.random() * 3 + 1;
      particle.style.width = size + 'px';
      particle.style.height = size + 'px';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.animationDuration = Math.random() * 15 + 15 + 's';
      particle.style.animationDelay = Math.random() * 10 + 's';
      particle.style.opacity = Math.random() * 0.5 + 0.1;

      container.appendChild(particle);
    }
  }

  // ========================================
  // SMOOTH SCROLL FOR ANCHOR LINKS
  // ========================================
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      const target = document.querySelector(targetId);
      if (target) {
        const offset = navbar.offsetHeight;
        const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  // ========================================
  // PARALLAX EFFECT FOR HERO IMAGE
  // ========================================
  const heroImageFrame = document.querySelector('.hero-image-frame');

  function updateHeroParallax() {
    if (!heroImageFrame) return;
    const scrollY = window.scrollY;
    const speed = 0.3;
    heroImageFrame.style.transform = `translateY(${scrollY * speed}px) scale(${1 + scrollY * 0.0003})`;
    // Fade out hero content as user scrolls
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
      const opacity = Math.max(0, 1 - scrollY / 600);
      heroContent.style.opacity = opacity;
    }
  }

  // ========================================
  // SCROLL HANDLER (Unified, throttled)
  // ========================================
  let ticking = false;

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(() => {
        updateNav();
        updateTransformation();
        updateHeroParallax();
        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    resizeCanvas();
  });

  // ========================================
  // INITIALIZATION
  // ========================================
  async function init() {
    // Create particles
    createParticles();

    // Start loading images
    await preloadCriticalFrames();

    // Setup canvas
    resizeCanvas();
    canvasReady = true;
    drawFrame(1);

    updateLoaderProgress(90);

    // Initialize scroll reveals
    initScrollReveals();

    // Initial nav state
    updateNav();

    // Draw initial transformation state
    updateTransformation();

    // Hide loader
    updateLoaderProgress(100);
    hideLoader();
  }

  // Start everything
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
