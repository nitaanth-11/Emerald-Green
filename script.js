// ==========================================================================
// Emerald Green Environment Trust — Interactive Scripts
// - Smooth scrolling & mobile navbar toggle
// - Touch-scrollable "Our Work" Carousel that stops on tap/touch
// - Real-time Python backend Google Drive sync (/api/articles + SSE stream)
// - Home Blog Title spotlight & Blog Header with PDF/Sheets public sources
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle & Smooth Scroll
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const smoothLinks = document.querySelectorAll(
    '.nav-link, .nav-cta, .footer-links a, .about-actions a, #guideToBlogBtn'
  );

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

    smoothLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('#')) {
          const target = document.querySelector(href);
          if (target) {
            e.preventDefault();
            if (navMenu && navMenu.classList.contains('is-open')) {
              navMenu.classList.remove('is-open');
              navToggle?.setAttribute('aria-expanded', 'false');
            }
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    });

    // 2. Our Work Carousel — Phone Touch-Scrollable & Stops on Tap
    const carouselViewport = document.getElementById('workCarousel');
    const carouselTrack = document.getElementById('workCarouselTrack');
    const prevBtn = document.getElementById('prevWorkBtn');
    const nextBtn = document.getElementById('nextWorkBtn');
    const statusBadge = document.getElementById('carouselStatus');
    const statusText = document.getElementById('carouselStatusText');
    const dotsContainer = document.getElementById('carouselDots');

    if (carouselViewport && carouselTrack) {
      const cards = Array.from(carouselTrack.querySelectorAll('.work-card'));
      let isStopped = false;
      let autoScrollTimer = null;
      let activeIndex = 0;

      cards.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `carousel-dot${idx === 0 ? ' active' : ''}`;
        dot.setAttribute('aria-label', `Go to work project ${idx + 1}`);
        dot.addEventListener('click', () => {
          stopCarousel();
          scrollToCard(idx);
        });
        dotsContainer?.appendChild(dot);
      });

      const dots = Array.from(dotsContainer ? dotsContainer.querySelectorAll('.carousel-dot') : []);

      function updateDots(index) {
        activeIndex = index;
        dots.forEach((dot, i) => {
          dot.classList.toggle('active', i === index);
        });
      }

      function getCardStepWidth() {
        if (!cards.length) return 360;
        const firstCard = cards[0];
        const gap = parseFloat(window.getComputedStyle(carouselTrack).gap) || 28;
        return firstCard.offsetWidth + gap;
      }

      function scrollToCard(index) {
        const boundedIndex = ((index % cards.length) + cards.length) % cards.length;
        const targetLeft = boundedIndex * getCardStepWidth();
        carouselViewport.scrollTo({
          left: targetLeft,
          behavior: 'smooth',
        });
        updateDots(boundedIndex);
      }

      function updateStatusUI() {
        if (!statusBadge || !statusText) return;
        if (isStopped) {
          statusBadge.classList.add('is-paused');
          statusText.textContent = 'Stopped (Tap here to resume)';
        } else {
          statusBadge.classList.remove('is-paused');
          statusText.textContent = 'Auto-scrolling (Tap card to stop)';
        }
      }

      function stopCarousel() {
        isStopped = true;
        if (autoScrollTimer) {
          clearInterval(autoScrollTimer);
          autoScrollTimer = null;
        }
        updateStatusUI();
      }

      function startCarousel() {
        isStopped = false;
        if (autoScrollTimer) clearInterval(autoScrollTimer);
        autoScrollTimer = setInterval(() => {
          if (isStopped) return;
          const maxScroll = carouselViewport.scrollWidth - carouselViewport.clientWidth;
          if (carouselViewport.scrollLeft >= maxScroll - 10) {
            scrollToCard(0);
          } else {
            scrollToCard(activeIndex + 1);
          }
        }, 3200);
        updateStatusUI();
      }

      carouselViewport.addEventListener('touchstart', () => stopCarousel(), { passive: true });
      carouselViewport.addEventListener('mousedown', () => stopCarousel());
      carouselViewport.addEventListener('click', () => stopCarousel());

      carouselViewport.addEventListener('scroll', () => {
        const step = getCardStepWidth();
        const currentIdx = Math.round(carouselViewport.scrollLeft / step);
        const bounded = Math.max(0, Math.min(cards.length - 1, currentIdx));
        if (bounded !== activeIndex) {
          updateDots(bounded);
        }
      }, { passive: true });

      statusBadge?.addEventListener('click', () => {
        if (isStopped) startCarousel();
        else stopCarousel();
      });

      prevBtn?.addEventListener('click', () => {
        stopCarousel();
        scrollToCard(activeIndex - 1);
      });

      nextBtn?.addEventListener('click', () => {
        stopCarousel();
        scrollToCard(activeIndex + 1);
      });

      let isDragging = false;
      let startX = 0;
      let scrollStartLeft = 0;

      carouselViewport.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.pageX - carouselViewport.offsetLeft;
        scrollStartLeft = carouselViewport.scrollLeft;
      });

      window.addEventListener('mouseup', () => {
        isDragging = false;
      });

      carouselViewport.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        e.preventDefault();
        const x = e.pageX - carouselViewport.offsetLeft;
        const walk = (x - startX) * 1.2;
        carouselViewport.scrollLeft = scrollStartLeft - walk;
      });

      startCarousel();
    }

    // 3. Live Blog & Google Drive Sync (Home Spotlight + Blog Header + Sources + Grid)
    const homeBlogTitle = document.getElementById('homeBlogTitle');
    const homeBlogMeta = document.getElementById('homeBlogMeta');
    const driveSyncStatus = document.getElementById('driveSyncStatus');
    const driveSyncText = document.getElementById('driveSyncText');
    const syncNowBtn = document.getElementById('syncNowBtn');
    const driveAuthNotice = document.getElementById('driveAuthNotice');
    const driveAuthMessage = document.getElementById('driveAuthMessage');
    const openDriveFolderBtn = document.getElementById('openDriveFolderBtn');

    const featuredCategory = document.getElementById('featuredArticleCategory');
    const featuredDate = document.getElementById('featuredArticleDate');
    const featuredReadTime = document.getElementById('featuredArticleReadTime');
    const featuredTitle = document.getElementById('featuredArticleTitle');
    const featuredAuthor = document.getElementById('featuredArticleAuthor');
    const featuredSourcesList = document.getElementById('featuredSourcesList');
    const featuredBody = document.getElementById('featuredArticleBody');

    const sheetPreviewBox = document.getElementById('sheetPreviewBox');
    const sheetPreviewTitle = document.getElementById('sheetPreviewTitle');
    const sheetPreviewOpenLink = document.getElementById('sheetPreviewOpenLink');
    const sheetPreviewTable = document.getElementById('sheetPreviewTable');

    const blogGrid = document.getElementById('blogGrid');
    const articlesCountLabel = document.getElementById('articlesCountLabel');

    const modal = document.getElementById('articleModal');
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalCloseBtn = document.getElementById('modalCloseBtn');
    const modalCategory = document.getElementById('modalArticleCategory');
    const modalTitle = document.getElementById('modalArticleTitle');
    const modalMeta = document.getElementById('modalArticleMeta');
    const modalSources = document.getElementById('modalArticleSources');
    const modalBody = document.getElementById('modalArticleBody');

        let currentArticles = [];

        function escapeHtml(text) {
          const div = document.createElement('div');
          div.textContent = text == null ? '' : String(text);
          return div.innerHTML;
        }

        function renderSourceChips(payload) {
          if (!featuredSourcesList) return;
          const pdfs = payload?.sources?.pdfs || [];
          const sheets = payload?.sources?.sheets || [];
          const chips = [];

          pdfs.forEach((pdf) => {
            chips.push(
              `<a href="${escapeHtml(pdf.view_url)}" target="_blank" rel="noopener noreferrer" class="source-chip">
          <span>PDF: ${escapeHtml(pdf.name)}</span>
          <span aria-hidden="true">↗</span>
        </a>`
            );
          });

      sheets.forEach((sheet) => {
        chips.push(
          `<a href="${escapeHtml(sheet.view_url)}" target="_blank" rel="noopener noreferrer" class="source-chip">
          <span>Sheet: ${escapeHtml(sheet.name)}</span>
          <span aria-hidden="true">↗</span>
        </a>`
        );
      });

      if (!chips.length && payload?.drive_folder_url) {
        chips.push(
          `<a href="${escapeHtml(payload.drive_folder_url)}" target="_blank" rel="noopener noreferrer" class="source-chip">
          <span>Open Google Drive Sources ↗</span>
        </a>`
        );
      }

      featuredSourcesList.innerHTML = chips.join('');
    }

  function renderSheetPreview(payload) {
        if (!sheetPreviewBox || !sheetPreviewTable) return;
        const sheets = payload?.sources?.sheets || [];
        const withRows = sheets.find((s) => Array.isArray(s.preview_rows) && s.preview_rows.length > 0);
        if (!withRows) {
          sheetPreviewBox.hidden = true;
          return;
        }

        if (sheetPreviewTitle) {
          sheetPreviewTitle.textContent = `Public Sheet Data: ${withRows.name}`;
        }
        if (sheetPreviewOpenLink) {
          sheetPreviewOpenLink.href = withRows.view_url;
        }

        const rows = withRows.preview_rows;
        const headerRow = rows[0] || [];
        const bodyRows = rows.slice(1);

        const thead = `<thead><tr>${headerRow.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${bodyRows
          .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
          .join('')}</tbody>`;

        sheetPreviewTable.innerHTML = thead + tbody;
        sheetPreviewBox.hidden = false;
      }

  function openArticleModal(article) {
        if (!article || !modal) return;
        if (modalCategory) modalCategory.textContent = article.category || 'Environmental Article';
        if (modalTitle) modalTitle.textContent = article.title || 'Untitled Article';
        if (modalMeta) {
          modalMeta.textContent = `${article.published_date || 'Published'} • ${article.author || 'Emerald Green Environment Trust'}${article.read_time ? ` • ${article.read_time}` : ''}`;
        }

        if (modalSources) {
          const btns = [];
          if (article.pdf_url) {
            btns.push(
              `<a href="${escapeHtml(article.pdf_url)}" target="_blank" rel="noopener noreferrer" class="modal-source-btn">View PDF Source ↗</a>`
            );
          }
          if (article.sheet_url) {
            btns.push(
              `<a href="${escapeHtml(article.sheet_url)}" target="_blank" rel="noopener noreferrer" class="modal-source-btn">View Sheet Source ↗</a>`
            );
          }
          if (article.view_url) {
            btns.push(
              `<a href="${escapeHtml(article.view_url)}" target="_blank" rel="noopener noreferrer" class="modal-source-btn">Open Original File ↗</a>`
            );
          }
          modalSources.innerHTML = btns.join('');
        }

        if (modalBody) {
          const paras = Array.isArray(article.paragraphs) && article.paragraphs.length
            ? article.paragraphs
            : [article.summary || 'Open the source PDF or Drive document above to read the full article.'];
          modalBody.innerHTML = paras.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
        }

        modal.hidden = false;
        document.body.style.overflow = 'hidden';
      }

  function closeModal() {
        if (!modal) return;
        modal.hidden = true;
        document.body.style.overflow = '';
      }

  modalCloseBtn?.addEventListener('click', closeModal);
    modalBackdrop?.addEventListener('click', closeModal);
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && !modal.hidden) {
        closeModal();
      }
    });

    function renderBlogPayload(payload) {
      if (!payload) return;
      const articles = Array.isArray(payload.articles) ? payload.articles : [];
      currentArticles = articles;

      if (openDriveFolderBtn && payload.drive_folder_url) {
        openDriveFolderBtn.href = payload.drive_folder_url;
      }

      // Update sync status pill
      if (driveSyncStatus && driveSyncText) {
        if (payload.drive_status === 'ok' && !payload.using_fallback) {
          driveSyncStatus.classList.add('is-live');
          driveSyncText.textContent = 'Live Drive Sync Active';
        } else if (payload.drive_status === 'auth_required') {
          driveSyncStatus.classList.remove('is-live');
          driveSyncText.textContent = 'Drive Sharing Required';
        } else {
          driveSyncStatus.classList.remove('is-live');
          driveSyncText.textContent = 'Ready for Drive Sync';
        }
      }

      // Show or hide Drive sharing notice
      if (driveAuthNotice) {
        if (payload.drive_status === 'auth_required') {
          driveAuthNotice.hidden = false;
          if (driveAuthMessage && payload.error_detail) {
            driveAuthMessage.textContent =
              'The linked Google Drive folder currently requires sign-in (HTTP 401). Set folder sharing to "Anyone with the link → Viewer" or add a Google API Key / service_account.json in the backend folder for instant live article reflection.';
          }
        } else {
          driveAuthNotice.hidden = true;
        }
      }

      // 1) Home Page Spotlight right below About Us
      const featured = payload.featured_article || articles[0];
      if (featured) {
        if (homeBlogTitle) {
          homeBlogTitle.textContent = featured.title;
        }
        if (homeBlogMeta) {
          homeBlogMeta.textContent = `${featured.category} • Want to read the full article & view public PDF / Google Sheets sources?`;
        }

        // 2) Blog Header Written Article
        if (featuredCategory) featuredCategory.textContent = featured.category || 'Featured Article';
        if (featuredDate) featuredDate.textContent = featured.published_date || '';
        if (featuredReadTime) featuredReadTime.textContent = featured.read_time ? `• ${featured.read_time}` : '';
        if (featuredTitle) featuredTitle.textContent = featured.title;
        if (featuredAuthor) featuredAuthor.textContent = `By ${featured.author || 'Emerald Green Environment Trust'}`;

        if (featuredBody) {
          const paras = Array.isArray(featured.paragraphs) && featured.paragraphs.length
            ? featured.paragraphs
            : [featured.summary || ''];
          featuredBody.innerHTML = paras.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
        }
      }

      renderSourceChips(payload);
      renderSheetPreview(payload);

      // 3) Render All Articles Grid
      if (articlesCountLabel) {
        articlesCountLabel.textContent = `${articles.length} ${articles.length === 1 ? 'Article' : 'Articles'} Available`;
      }

      if (blogGrid) {
        blogGrid.innerHTML = articles
          .map((art, index) => {
            const sourceLinks = [];
            if (art.pdf_url) {
              sourceLinks.push(
                `<a href="${escapeHtml(art.pdf_url)}" target="_blank" rel="noopener noreferrer" class="card-source-link">PDF Source ↗</a>`
              );
            }
            if (art.sheet_url) {
              sourceLinks.push(
                `<a href="${escapeHtml(art.sheet_url)}" target="_blank" rel="noopener noreferrer" class="card-source-link">Sheet Source ↗</a>`
              );
            }

            return `
            <article class="blog-card" data-article-index="${index}">
              <div class="blog-card-top">
                <span class="blog-category">${escapeHtml(art.category || 'Article')}</span>
                <time class="blog-date">${escapeHtml(art.published_date || '')}</time>
              </div>
              <h3 class="blog-title">${escapeHtml(art.title)}</h3>
              <p class="blog-excerpt">${escapeHtml(art.summary || '')}</p>
              ${sourceLinks.length ? `<div class="blog-card-sources">${sourceLinks.join('')}</div>` : ''}
              <div class="blog-footer">
                <span class="blog-author">By ${escapeHtml(art.author || 'Emerald Green Environment Trust')}${art.read_time ? ` • ${escapeHtml(art.read_time)}` : ''}</span>
                <button type="button" class="blog-read-btn" data-open-index="${index}">
                  Read Full Article →
                </button>
              </div>
            </article>
          `;
          })
          .join('');

        blogGrid.querySelectorAll('[data-open-index]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-open-index'));
            if (!Number.isNaN(idx) && currentArticles[idx]) {
              openArticleModal(currentArticles[idx]);
            }
          });
        });
      }
    }

    async function fetchLiveArticles() {
      try {
        const resp = await fetch('/api/articles?refresh=1', { cache: 'no-store' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const payload = await resp.json();
        renderBlogPayload(payload);
      } catch (err) {
        if (driveSyncText) {
          driveSyncText.textContent = 'Start Python Backend (server.py) for Live Sync';
        }
      }
    }

    function connectLiveStream() {
      if (typeof EventSource === 'undefined') return;
      try {
        const source = new EventSource('/api/articles/stream');
        source.addEventListener('articles_updated', (event) => {
          try {
            const payload = JSON.parse(event.data);
            renderBlogPayload(payload);
          } catch (e) {
            // ignore malformed event payload
          }
        });
      } catch (e) {
        // Fallback handled by manual sync / fetchLiveArticles
      }
    }

    syncNowBtn?.addEventListener('click', async () => {
      if (driveSyncText) driveSyncText.textContent = 'Syncing Drive...';
      await fetchLiveArticles();
    });

    fetchLiveArticles();
    connectLiveStream();

    // Dynamic footer year
    const yearEl = document.getElementById('currentYear');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  });
