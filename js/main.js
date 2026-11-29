document.addEventListener('DOMContentLoaded', () => {
  // Theme switcher
  const switcher = document.createElement('div');
  switcher.className = 'theme-switcher';
  switcher.innerHTML = '<div class="theme-dot active" data-theme="default" title="Aurora"></div><div class="theme-dot" data-theme="prism" title="Prism"></div>';
  document.body.appendChild(switcher);

  const saved = localStorage.getItem('theme');
  if (saved && saved !== 'default') {
    document.body.classList.add('theme-' + saved);
    switcher.querySelector('.theme-dot.active').classList.remove('active');
    const dot = switcher.querySelector('[data-theme="' + saved + '"]');
    if (dot) dot.classList.add('active');
  }

  switcher.querySelectorAll('.theme-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const theme = dot.dataset.theme;
      document.body.className = document.body.className.replace(/theme-\S+/g, '');
      if (theme !== 'default') document.body.classList.add('theme-' + theme);
      localStorage.setItem('theme', theme);
      window.dispatchEvent(new CustomEvent('themechange'));
      switcher.querySelectorAll('.theme-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
    });
  });

  // Nav scroll behavior
  const nav = document.querySelector('.nav');
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 50);
    });
  }

  // Mobile menu
  const hamburger = document.querySelector('.nav-hamburger');
  const mobileMenu = document.querySelector('.mobile-menu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      mobileMenu.classList.toggle('open');
      document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
    });
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // Porsche click — animate hover thumbnails to/from full gallery
  const porscheCard = document.querySelector('.porsche-hover-card');
  const porscheOverlay = document.getElementById('porsche-full-gallery');
  if (porscheCard && porscheOverlay) {
    let porscheClones = [];

    porscheCard.addEventListener('click', e => {
      e.stopPropagation();
      const hoverThumbs = porscheCard.querySelectorAll('.porsche-hover-grid img');
      const fullImgs = porscheOverlay.querySelectorAll('.porsche-full-grid img');

      porscheClones = [];
      hoverThumbs.forEach((thumb, i) => {
        if (i >= fullImgs.length) return;
        const from = thumb.getBoundingClientRect();
        const clone = document.createElement('img');
        clone.src = thumb.src;
        clone.style.cssText = 'position:fixed;z-index:3000;border-radius:5px;object-fit:cover;transition:all 0.5s cubic-bezier(0.4,0,0.2,1);'
          + 'top:'+from.top+'px;left:'+from.left+'px;width:'+from.width+'px;height:'+from.height+'px;';
        document.body.appendChild(clone);
        porscheClones.push(clone);
      });

      fullImgs.forEach(img => img.style.opacity = '0');
      porscheOverlay.classList.add('active');
      document.body.style.overflow = 'hidden';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          porscheClones.forEach((clone, i) => {
            const to = fullImgs[i].getBoundingClientRect();
            clone.style.top = to.top + 'px';
            clone.style.left = to.left + 'px';
            clone.style.width = to.width + 'px';
            clone.style.height = to.height + 'px';
            clone.style.borderRadius = '8px';
          });
          setTimeout(() => {
            fullImgs.forEach(img => img.style.opacity = '1');
            porscheClones.forEach(c => c.remove());
            porscheClones = [];
          }, 520);
        });
      });
    });

    const closePorsche = () => {
      const fullImgs = porscheOverlay.querySelectorAll('.porsche-full-grid img');
      const cardRect = porscheCard.getBoundingClientRect();

      // Suppress hover gallery for the entire close sequence
      porscheCard.classList.add('gallery-closing');

      // Create reverse clones
      const revClones = [];
      fullImgs.forEach((img) => {
        const from = img.getBoundingClientRect();
        const clone = document.createElement('img');
        clone.src = img.src;
        clone.style.cssText = 'position:fixed;z-index:3000;border-radius:8px;object-fit:cover;transition:all 0.5s cubic-bezier(0.4,0,0.2,1);'
          + 'top:'+from.top+'px;left:'+from.left+'px;width:'+from.width+'px;height:'+from.height+'px;';
        document.body.appendChild(clone);
        revClones.push(clone);
      });

      porscheOverlay.classList.remove('active');
      document.body.style.overflow = '';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          // Fly all clones to converge on the card
          revClones.forEach((clone) => {
            clone.style.top = (cardRect.top + cardRect.height * 0.3) + 'px';
            clone.style.left = (cardRect.left + cardRect.width * 0.2) + 'px';
            clone.style.width = (cardRect.width * 0.6) + 'px';
            clone.style.height = (cardRect.height * 0.4) + 'px';
            clone.style.opacity = '0';
            clone.style.borderRadius = '10px';
          });
          setTimeout(() => {
            revClones.forEach(c => c.remove());
            setTimeout(() => {
              porscheCard.classList.remove('gallery-closing');
              porscheCard.classList.remove('gallery-open');
            }, 300);
          }, 520);
        });
      });
    };

    porscheOverlay.querySelector('.porsche-full-backdrop').addEventListener('click', closePorsche);
    porscheOverlay.querySelector('.porsche-full-close').addEventListener('click', closePorsche);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && porscheOverlay.classList.contains('active')) closePorsche();
    });
  }

  // Scroll animations
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );
  document.querySelectorAll('.fade-in-up').forEach(el => observer.observe(el));

  // Abstract toggle
  document.querySelectorAll('.toggle-abstract').forEach(btn => {
    btn.addEventListener('click', () => {
      const abstract = btn.previousElementSibling;
      abstract.classList.toggle('expanded');
      btn.textContent = abstract.classList.contains('expanded') ? 'Show less' : 'Read more';
    });
  });

  // Research category navigation
  const dashboard = document.getElementById('research-dashboard');
  const categoryCards = document.querySelectorAll('.category-card');
  const categorySections = document.querySelectorAll('.category-section');
  const backButtons = document.querySelectorAll('.category-back');

  function showCategory(id) {
    if (!dashboard) return;
    dashboard.style.display = 'none';
    categorySections.forEach(s => {
      s.classList.toggle('active', s.id === id);
    });
    categoryCards.forEach(c => {
      c.classList.toggle('active', c.dataset.category === id);
    });
    // re-observe new fade-in-up elements
    document.querySelectorAll('#' + id + ' .fade-in-up').forEach(el => observer.observe(el));
    window.scrollTo({ top: document.querySelector('.page-hero').offsetHeight - 72, behavior: 'smooth' });
  }

  function showDashboard() {
    if (!dashboard) return;
    dashboard.style.display = '';
    categorySections.forEach(s => s.classList.remove('active'));
    categoryCards.forEach(c => c.classList.remove('active'));
    window.scrollTo({ top: document.querySelector('.page-hero').offsetHeight - 72, behavior: 'smooth' });
  }

  categoryCards.forEach(card => {
    card.addEventListener('click', () => showCategory(card.dataset.category));
  });

  backButtons.forEach(btn => {
    btn.addEventListener('click', showDashboard);
  });

  // Audio lightbox with fly-out animation
  const audioLightbox = document.getElementById('audio-lightbox');
  if (audioLightbox) {
    const audioPlayer = document.getElementById('audio-lightbox-player');
    const audioFlyout = audioLightbox.querySelector('.audio-lightbox-flyout');
    const audioBackdrop = audioLightbox.querySelector('.video-lightbox-backdrop');
    let activeAudioCard = null;

    function openAudio(card) {
      const scId = card.dataset.sc;
      const scPlaylist = card.dataset.scPlaylist;
      const isPlaylist = card.dataset.type === 'playlist' || !!scPlaylist;
      const resourceId = scPlaylist || scId;
      const rect = card.getBoundingClientRect();
      activeAudioCard = card;

      const resourceType = isPlaylist ? 'playlists' : 'tracks';
      const targetH = isPlaylist ? 400 : 166;
      const src = 'https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/' + resourceType + '/' + resourceId + '&color=%234ecdc4&auto_play=true&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false';

      audioPlayer.src = '';
      audioPlayer.style.opacity = '0';
      audioFlyout.style.display = 'block';

      audioFlyout.style.transition = 'none';
      audioFlyout.style.top = rect.top + 'px';
      audioFlyout.style.left = rect.left + 'px';
      audioFlyout.style.width = rect.width + 'px';
      audioFlyout.style.height = rect.height + 'px';

      audioLightbox.classList.add('active');
      document.body.style.overflow = 'hidden';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const targetW = Math.min(600, window.innerWidth - 64);
          audioFlyout.style.transition = '';
          audioFlyout.style.top = ((window.innerHeight - targetH) / 2) + 'px';
          audioFlyout.style.left = ((window.innerWidth - targetW) / 2) + 'px';
          audioFlyout.style.width = targetW + 'px';
          audioFlyout.style.height = targetH + 'px';

          setTimeout(() => {
            audioPlayer.src = src;
            audioPlayer.style.opacity = '1';
          }, 500);
        });
      });
    }

    function closeAudio() {
      audioPlayer.src = '';
      audioPlayer.style.opacity = '0';

      if (activeAudioCard) {
        const rect = activeAudioCard.getBoundingClientRect();
        audioFlyout.style.transition = '';
        audioFlyout.style.top = rect.top + 'px';
        audioFlyout.style.left = rect.left + 'px';
        audioFlyout.style.width = rect.width + 'px';
        audioFlyout.style.height = rect.height + 'px';
      }

      audioLightbox.classList.remove('active');
      document.body.style.overflow = '';

      setTimeout(() => {
        audioFlyout.style.transition = 'none';
        audioFlyout.style.display = 'none';
        activeAudioCard = null;
      }, 500);
    }

    document.querySelectorAll('.audio-card').forEach(card => {
      card.addEventListener('click', () => openAudio(card));
    });
    document.querySelectorAll('.album-track[data-sc]').forEach(track => {
      track.addEventListener('click', () => openAudio(track));
    });
    audioLightbox.querySelector('.video-lightbox-close').addEventListener('click', closeAudio);
    audioBackdrop.addEventListener('click', closeAudio);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && audioLightbox.classList.contains('active')) closeAudio();
    });
  }

  // Video lightbox with fly-out animation
  const videoLightbox = document.getElementById('video-lightbox');
  if (videoLightbox) {
    const player = document.getElementById('video-lightbox-player');
    const thumbImg = document.getElementById('video-lightbox-thumb');
    const flyout = videoLightbox.querySelector('.video-lightbox-flyout');
    const backdrop = videoLightbox.querySelector('.video-lightbox-backdrop');
    let activeThumb = null;

    function getTargetRect() {
      const maxW = Math.min(900, window.innerWidth - 64);
      const h = maxW * 9 / 16;
      return {
        top: (window.innerHeight - h) / 2,
        left: (window.innerWidth - maxW) / 2,
        width: maxW,
        height: h
      };
    }

    function openVideo(thumb) {
      const id = thumb.dataset.video;
      const rect = thumb.getBoundingClientRect();
      activeThumb = thumb;

      thumbImg.src = thumb.querySelector('img').src;
      thumbImg.style.display = 'block';
      player.src = '';
      player.style.opacity = '0';
      flyout.style.display = 'block';

      flyout.style.transition = 'none';
      flyout.style.top = rect.top + 'px';
      flyout.style.left = rect.left + 'px';
      flyout.style.width = rect.width + 'px';
      flyout.style.height = rect.height + 'px';
      flyout.style.borderRadius = '8px';

      videoLightbox.classList.add('active');
      document.body.style.overflow = 'hidden';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const target = getTargetRect();
          flyout.style.transition = '';
          flyout.style.top = target.top + 'px';
          flyout.style.left = target.left + 'px';
          flyout.style.width = target.width + 'px';
          flyout.style.height = target.height + 'px';
          flyout.style.borderRadius = '12px';

          setTimeout(() => {
            player.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1';
            thumbImg.style.display = 'none';
            player.style.opacity = '1';
          }, 500);
        });
      });
    }

    function closeVideo() {
      player.src = '';
      player.style.opacity = '0';

      if (activeThumb) {
        thumbImg.src = activeThumb.querySelector('img').src;
        thumbImg.style.display = 'block';
        const rect = activeThumb.getBoundingClientRect();
        flyout.style.transition = '';
        flyout.style.top = rect.top + 'px';
        flyout.style.left = rect.left + 'px';
        flyout.style.width = rect.width + 'px';
        flyout.style.height = rect.height + 'px';
        flyout.style.borderRadius = '8px';
      }

      videoLightbox.classList.remove('active');
      document.body.style.overflow = '';

      setTimeout(() => {
        flyout.style.transition = 'none';
        flyout.style.display = 'none';
        thumbImg.style.display = 'none';
        activeThumb = null;
      }, 500);
    }

    document.querySelectorAll('.video-thumb').forEach(thumb => {
      thumb.addEventListener('click', () => openVideo(thumb));
    });
    videoLightbox.querySelector('.video-lightbox-close').addEventListener('click', closeVideo);
    backdrop.addEventListener('click', closeVideo);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && videoLightbox.classList.contains('active')) closeVideo();
    });
  }

  // Lightbox
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lightboxImg = lightbox.querySelector('img');
    document.querySelectorAll('.travel-grid img').forEach(img => {
      img.addEventListener('click', () => {
        lightboxImg.src = img.src;
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    });
    lightbox.addEventListener('click', () => {
      lightbox.classList.remove('active');
      document.body.style.overflow = '';
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && lightbox.classList.contains('active')) {
        lightbox.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }
});

// Easter egg: five quick taps/clicks on the footer copyright line, or typing "notes"
// anywhere outside a form field, opens the private notes (sign-in protected).
(function () {
  var NOTES = 'https://mli-notes.pages.dev/';
  var line = document.querySelector('.footer-bottom');
  if (line) {
    line.style.userSelect = 'none';
    line.style.webkitUserSelect = 'none';
    line.style.webkitTapHighlightColor = 'transparent';
    var count = 0, last = 0;
    line.addEventListener('click', function () {
      var now = Date.now();
      count = now - last < 700 ? count + 1 : 1;
      last = now;
      if (count >= 5) { count = 0; location.href = NOTES; }
    });
  }
  var typed = '';
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    typed = (typed + e.key.toLowerCase()).slice(-5);
    if (typed === 'notes') location.href = NOTES;
  });
})();
