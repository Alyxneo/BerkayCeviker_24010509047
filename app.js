/**
 * NoteBazaar — Dashboard Application Logic
 * Handles: sidebar toggle, filter groups, upload modal, drag-and-drop,
 * file upload simulation, preview modal, keyboard navigation
 */

(function () {
    'use strict';

    // ===================== DOM REFERENCES =====================
    const DOM = {
        // Navbar
        uploadBtn: document.getElementById('uploadBtn'),
        globalSearch: document.getElementById('globalSearch'),
        navNotifBtn: document.getElementById('navNotifBtn'),
        userMenuBtn: document.getElementById('userMenuBtn'),
        mobileMenuBtn: document.getElementById('mobileMenuBtn'),

        // Sidebar
        sidebar: document.getElementById('sidebar'),
        sidebarToggle: document.getElementById('sidebarToggle'),
        sidebarOverlay: document.getElementById('sidebarOverlay'),
        mobileFilterBtn: document.getElementById('mobileFilterBtn'),
        applyFilters: document.getElementById('applyFilters'),
        clearFilters: document.getElementById('clearFilters'),

        // Feed
        feedGrid: document.getElementById('feedGrid'),
        viewGrid: document.getElementById('viewGrid'),
        viewList: document.getElementById('viewList'),

        // Upload Modal
        uploadModal: document.getElementById('uploadModal'),
        modalCloseBtn: document.getElementById('modalCloseBtn'),
        modalCancelBtn: document.getElementById('modalCancelBtn'),
        modalSubmitBtn: document.getElementById('modalSubmitBtn'),
        dropzone: document.getElementById('dropzone'),
        dropzoneContent: document.getElementById('dropzoneContent'),
        fileInput: document.getElementById('fileInput'),
        uploadList: document.getElementById('uploadList'),
        uploadForm: document.getElementById('uploadForm'),

        // Preview Modal
        previewModal: document.getElementById('previewModal'),
        previewCloseBtn: document.getElementById('previewCloseBtn'),
        previewTitleText: document.getElementById('previewTitleText'),
        previewContent: document.getElementById('previewContent'),

        // Layout
        mainLayout: document.getElementById('mainLayout'),
    };

    // ===================== STATE =====================
    const state = {
        sidebarOpen: false,
        sidebarCollapsed: false,
        uploadedFiles: [],
        activeFilters: new Set(),
    };

    // ===================== SIDEBAR =====================
    const sidebarExpandBtn = document.getElementById('sidebarExpandBtn');

    function toggleSidebar() {
        state.sidebarCollapsed = !state.sidebarCollapsed;
        DOM.sidebar.classList.toggle('sidebar--collapsed', state.sidebarCollapsed);

        // Show / hide the floating expand button
        if (sidebarExpandBtn) {
            sidebarExpandBtn.hidden = !state.sidebarCollapsed;
        }

        // Update grid columns dynamically
        if (state.sidebarCollapsed) {
            DOM.mainLayout.style.gridTemplateColumns = '0px 1fr var(--panel-width)';
        } else {
            DOM.mainLayout.style.gridTemplateColumns = '';
        }

        DOM.sidebarToggle.setAttribute(
            'aria-label',
            state.sidebarCollapsed ? 'Kenar çubuğunu genişlet' : 'Kenar çubuğunu daralt'
        );
    }

    // Expand sidebar (from the floating button)
    function expandSidebar() {
        if (state.sidebarCollapsed) {
            toggleSidebar();
        }
    }

    function openMobileSidebar() {
        state.sidebarOpen = true;
        DOM.sidebar.classList.add('sidebar--open');
        DOM.sidebarOverlay.classList.add('sidebar-overlay--visible');
        DOM.sidebarOverlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeMobileSidebar() {
        state.sidebarOpen = false;
        DOM.sidebar.classList.remove('sidebar--open');
        DOM.sidebarOverlay.classList.remove('sidebar-overlay--visible');
        DOM.sidebarOverlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    }

    DOM.sidebarToggle.addEventListener('click', toggleSidebar);

    if (sidebarExpandBtn) {
        sidebarExpandBtn.addEventListener('click', expandSidebar);
    }

    if (DOM.mobileFilterBtn) {
        DOM.mobileFilterBtn.addEventListener('click', openMobileSidebar);
    }

    if (DOM.mobileMenuBtn) {
        DOM.mobileMenuBtn.addEventListener('click', openMobileSidebar);
    }

    DOM.sidebarOverlay.addEventListener('click', closeMobileSidebar);

    // ===================== FILTER GROUPS =====================
    document.querySelectorAll('.filter-group__header').forEach((header) => {
        header.addEventListener('click', () => {
            const expanded = header.getAttribute('aria-expanded') === 'true';
            const contentId = header.getAttribute('aria-controls');
            const content = document.getElementById(contentId);

            header.setAttribute('aria-expanded', String(!expanded));

            if (expanded) {
                content.classList.add('filter-group__content--collapsed');
            } else {
                content.classList.remove('filter-group__content--collapsed');
            }
        });
    });

    // Apply / Clear Filters
    function applyFiltersToCards() {
        // Rebuild active filter tags
        const filterGroups = {};
        document.querySelectorAll('.sidebar input[type="checkbox"]:checked').forEach(cb => {
            const name = cb.name;
            if (!name) return;
            if (!filterGroups[name]) filterGroups[name] = [];
            filterGroups[name].push(cb.value);
        });

        rebuildActiveFilterTags(filterGroups);

        // Reset pagination to page 1 (goToPage handles filtering + pagination display)
        goToPage(1);
    }

    function rebuildActiveFilterTags(filterGroups) {
        const container = document.getElementById('activeFilters');
        if (!container) return;
        container.innerHTML = '';

        const labelMap = {};
        // Build label map from checkboxes
        document.querySelectorAll('.sidebar input[type="checkbox"]').forEach(cb => {
            const label = cb.closest('label');
            if (label) {
                const text = label.querySelector('.filter-checkbox__text')?.textContent
                          || label.querySelector('.filter-chip__body')?.textContent?.trim()
                          || cb.value;
                labelMap[cb.name + ':' + cb.value] = text;
            }
        });

        let hasFilters = false;
        for (const [name, values] of Object.entries(filterGroups)) {
            values.forEach(val => {
                hasFilters = true;
                const tag = document.createElement('span');
                tag.className = 'filter-tag';
                const label = labelMap[name + ':' + val] || val;
                tag.innerHTML = `${label} <button aria-label="${label} filtresini kaldır" type="button">&times;</button>`;
                tag.querySelector('button').addEventListener('click', () => {
                    // Uncheck the corresponding checkbox
                    const cb = document.querySelector(`.sidebar input[type="checkbox"][name="${name}"][value="${val}"]`);
                    if (cb) cb.checked = false;
                    applyFiltersToCards();
                });
                container.appendChild(tag);
            });
        }

        if (hasFilters) {
            const clearBtn = document.createElement('button');
            clearBtn.className = 'filter-tag filter-tag--clear';
            clearBtn.type = 'button';
            clearBtn.textContent = 'Tümünü temizle';
            clearBtn.addEventListener('click', () => {
                document.querySelectorAll('.sidebar input[type="checkbox"]').forEach(cb => cb.checked = false);
                applyFiltersToCards();
            });
            container.appendChild(clearBtn);
        }
    }

    if (DOM.applyFilters) {
        DOM.applyFilters.addEventListener('click', () => {
            applyFiltersToCards();

            // Visual feedback
            DOM.applyFilters.textContent = '✓ Uygulandı';
            DOM.applyFilters.style.background = 'var(--color-success-bg)';
            DOM.applyFilters.style.color = 'var(--color-success)';
            DOM.applyFilters.style.borderColor = 'var(--color-success)';

            setTimeout(() => {
                DOM.applyFilters.innerHTML =
                    '<span class="material-icons-round" aria-hidden="true">filter_list</span> Filtreleri Uygula';
                DOM.applyFilters.style.background = '';
                DOM.applyFilters.style.color = '';
                DOM.applyFilters.style.borderColor = '';
            }, 1500);

            closeMobileSidebar();
        });
    }

    if (DOM.clearFilters) {
        DOM.clearFilters.addEventListener('click', () => {
            document.querySelectorAll('.sidebar input[type="checkbox"]').forEach((cb) => {
                cb.checked = false;
            });

            const firstRadio = document.querySelector('.sidebar input[type="radio"]');
            if (firstRadio) firstRadio.checked = true;

            applyFiltersToCards();
        });
    }

    // ===================== VIEW TOGGLE =====================
    if (DOM.viewGrid && DOM.viewList) {
        DOM.viewGrid.addEventListener('click', () => {
            DOM.viewGrid.classList.add('feed__view-btn--active');
            DOM.viewGrid.setAttribute('aria-pressed', 'true');
            DOM.viewList.classList.remove('feed__view-btn--active');
            DOM.viewList.setAttribute('aria-pressed', 'false');
            DOM.feedGrid.style.gridTemplateColumns = '';
        });

        DOM.viewList.addEventListener('click', () => {
            DOM.viewList.classList.add('feed__view-btn--active');
            DOM.viewList.setAttribute('aria-pressed', 'true');
            DOM.viewGrid.classList.remove('feed__view-btn--active');
            DOM.viewGrid.setAttribute('aria-pressed', 'false');
            DOM.feedGrid.style.gridTemplateColumns = '1fr';
        });
    }

    // ===================== UPLOAD MODAL =====================
    function openUploadModal() {
        DOM.uploadModal.hidden = false;
        DOM.uploadModal.querySelector('.modal__close').focus();
        document.body.style.overflow = 'hidden';
        resetUploadModal();
    }

    function closeUploadModal() {
        DOM.uploadModal.hidden = true;
        document.body.style.overflow = '';
        DOM.uploadBtn.focus();
    }

    function resetUploadModal() {
        DOM.uploadList.innerHTML = '';
        DOM.uploadForm.hidden = true;
        DOM.modalSubmitBtn.disabled = true;
        DOM.fileInput.value = '';
        state.uploadedFiles = [];
    }

    DOM.uploadBtn.addEventListener('click', openUploadModal);
    DOM.modalCloseBtn.addEventListener('click', closeUploadModal);
    DOM.modalCancelBtn.addEventListener('click', closeUploadModal);

    // Click outside modal to close
    DOM.uploadModal.addEventListener('click', (e) => {
        if (e.target === DOM.uploadModal) closeUploadModal();
    });

    // Escape key closes modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!DOM.uploadModal.hidden) closeUploadModal();
            if (!DOM.previewModal.hidden) closePreviewModal();
            if (state.sidebarOpen) closeMobileSidebar();
        }
    });

    // Ctrl+K to focus search
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            DOM.globalSearch.focus();
        }
    });

    // ===================== DRAG AND DROP =====================
    const dropzone = DOM.dropzone;

    dropzone.addEventListener('click', () => {
        DOM.fileInput.click();
    });

    dropzone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            DOM.fileInput.click();
        }
    });

    // Drag events
    ['dragenter', 'dragover'].forEach((event) => {
        dropzone.addEventListener(event, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('dropzone--active');
        });
    });

    ['dragleave', 'drop'].forEach((event) => {
        dropzone.addEventListener(event, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('dropzone--active');
        });
    });

    dropzone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files.length) {
            handleFiles(files);
        }
    });

    DOM.fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFiles(e.target.files);
        }
    });

    // ===================== FILE HANDLING =====================
    const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
    const MAX_SIZE = 50 * 1024 * 1024; // 50MB

    function handleFiles(fileList) {
        Array.from(fileList).forEach((file) => {
            const fileId = `file-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

            // Validate type
            if (!ALLOWED_TYPES.includes(file.type)) {
                addUploadItem(fileId, file, 'error', 'Desteklenmeyen dosya formatı');
                return;
            }

            // Validate size
            if (file.size > MAX_SIZE) {
                addUploadItem(fileId, file, 'error', 'Dosya boyutu 50MB sınırını aşıyor');
                return;
            }

            // Valid file — simulate upload
            addUploadItem(fileId, file, 'uploading');
            simulateUpload(fileId);
        });

        // Show form fields
        DOM.uploadForm.hidden = false;
    }

    function getFileExtension(name) {
        return name.split('.').pop().toLowerCase();
    }

    function getFileSizeStr(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function getIconClass(ext) {
        if (ext === 'pdf') return 'upload-item__icon--pdf';
        if (ext === 'png') return 'upload-item__icon--png';
        return 'upload-item__icon--jpg';
    }

    function getIconName(ext) {
        if (ext === 'pdf') return 'picture_as_pdf';
        return 'image';
    }

    function addUploadItem(fileId, file, status, errorMessage) {
        const ext = getFileExtension(file.name);
        const html = `
            <div class="upload-item ${status === 'error' ? 'upload-item--error' : ''}" id="${fileId}" role="status">
                <div class="upload-item__icon ${getIconClass(ext)}" aria-hidden="true">
                    <span class="material-icons-round">${getIconName(ext)}</span>
                </div>
                <div class="upload-item__info">
                    <p class="upload-item__name">${escapeHTML(file.name)}</p>
                    <p class="upload-item__size">${getFileSizeStr(file.size)}</p>
                    ${
                        status === 'error'
                            ? `<p class="upload-item__error-text">${errorMessage}</p>`
                            : `<div class="upload-item__progress">
                                <div class="upload-item__progress-bar" style="width: 0%"></div>
                               </div>`
                    }
                </div>
                <div class="upload-item__status">
                    ${
                        status === 'uploading'
                            ? '<span class="material-icons-round upload-item__status--uploading" aria-label="Yükleniyor">refresh</span>'
                            : status === 'error'
                            ? '<span class="material-icons-round upload-item__status--error" aria-label="Hata">error</span>'
                            : ''
                    }
                </div>
                <button class="upload-item__remove" aria-label="${escapeHTML(file.name)} dosyasını kaldır" type="button" onclick="this.closest('.upload-item').remove()">
                    <span class="material-icons-round" aria-hidden="true">close</span>
                </button>
            </div>
        `;
        DOM.uploadList.insertAdjacentHTML('beforeend', html);
    }

    function simulateUpload(fileId) {
        const item = document.getElementById(fileId);
        if (!item) return;

        const progressBar = item.querySelector('.upload-item__progress-bar');
        const statusEl = item.querySelector('.upload-item__status');
        let progress = 0;

        const interval = setInterval(() => {
            progress += Math.random() * 15 + 5;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);

                // Success state
                progressBar.style.width = '100%';
                item.classList.add('upload-item--success');
                statusEl.innerHTML =
                    '<span class="material-icons-round upload-item__status--success" aria-label="Başarılı">check_circle</span>';

                DOM.modalSubmitBtn.disabled = false;

                // Announce to screen readers
                const announcement = document.createElement('span');
                announcement.setAttribute('role', 'status');
                announcement.setAttribute('aria-live', 'polite');
                announcement.className = 'sr-only';
                announcement.textContent = 'Dosya başarıyla yüklendi.';
                item.appendChild(announcement);
            } else {
                progressBar.style.width = progress + '%';
            }
        }, 200);
    }

    // Submit button
    DOM.modalSubmitBtn.addEventListener('click', () => {
        DOM.modalSubmitBtn.innerHTML =
            '<span class="material-icons-round upload-item__status--uploading" aria-hidden="true">refresh</span> Gönderiliyor...';
        DOM.modalSubmitBtn.disabled = true;

        setTimeout(() => {
            DOM.modalSubmitBtn.innerHTML =
                '<span class="material-icons-round" aria-hidden="true">check_circle</span> Yüklendi!';
            DOM.modalSubmitBtn.style.background = 'var(--color-success)';

            setTimeout(() => {
                closeUploadModal();
                DOM.modalSubmitBtn.innerHTML =
                    '<span class="material-icons-round" aria-hidden="true">cloud_upload</span> Yükle';
                DOM.modalSubmitBtn.style.background = '';
            }, 1200);
        }, 1500);
    });

    // ===================== PREVIEW MODAL =====================
    function openPreviewModal(cardEl) {
        const title = cardEl.querySelector('.card__title').textContent;
        const badge = cardEl.querySelector('.card__badge');
        const format = badge ? badge.textContent.trim() : 'PDF';

        DOM.previewTitleText.textContent = title;
        document.getElementById('previewFormat').textContent = format;

        // Randomize file size
        const sizes = ['1.2 MB', '2.4 MB', '3.7 MB', '5.1 MB', '890 KB'];
        document.getElementById('previewSize').textContent =
            sizes[Math.floor(Math.random() * sizes.length)];

        DOM.previewModal.hidden = false;
        DOM.previewCloseBtn.focus();
        document.body.style.overflow = 'hidden';
    }

    function closePreviewModal() {
        DOM.previewModal.hidden = true;
        document.body.style.overflow = '';
    }

    // Card click handlers
    DOM.feedGrid.addEventListener('click', (e) => {
        const card = e.target.closest('.card');
        if (card) {
            openPreviewModal(card);
        }
    });

    DOM.feedGrid.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            const card = e.target.closest('.card');
            if (card) {
                e.preventDefault();
                openPreviewModal(card);
            }
        }
    });

    DOM.previewCloseBtn.addEventListener('click', closePreviewModal);

    DOM.previewModal.addEventListener('click', (e) => {
        if (e.target === DOM.previewModal) closePreviewModal();
    });

    // ===================== FILTER TAG REMOVAL =====================
    document.querySelectorAll('.filter-tag button').forEach((btn) => {
        btn.addEventListener('click', () => {
            btn.closest('.filter-tag').remove();
        });
    });

    document.querySelector('.filter-tag--clear')?.addEventListener('click', () => {
        document.querySelectorAll('.filter-tag:not(.filter-tag--clear)').forEach((tag) => tag.remove());
        document.querySelector('.filter-tag--clear')?.remove();
    });

    // ===================== SEARCH ANIMATION =====================
    DOM.globalSearch.addEventListener('focus', () => {
        DOM.globalSearch.parentElement.style.boxShadow = '0 0 0 3px var(--color-accent-glow)';
        DOM.globalSearch.parentElement.style.borderRadius = 'var(--radius-full)';
    });

    DOM.globalSearch.addEventListener('blur', () => {
        DOM.globalSearch.parentElement.style.boxShadow = '';
    });

    // ===================== UTILITY =====================
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ===================== INTERSECTION OBSERVER (CARD ANIMATION) =====================
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.style.animationPlayState = 'running';
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
        );

        document.querySelectorAll('.card').forEach((card) => {
            card.style.animationPlayState = 'paused';
            observer.observe(card);
        });
    }

    // ===================== PAGINATION =====================
    const CARDS_PER_PAGE = 6;
    let currentPage = 1;

    function getVisibleCards() {
        const feedGrid = document.getElementById('feedGrid');
        if (!feedGrid) return [];
        return Array.from(feedGrid.querySelectorAll('.card')).filter(card => {
            // Exclude cards hidden by filters (but include cards hidden by pagination)
            return !card.dataset.filteredOut;
        });
    }

    function goToPage(page) {
        const feedGrid = document.getElementById('feedGrid');
        if (!feedGrid) return;

        const allCards = Array.from(feedGrid.querySelectorAll('.card'));
        
        // Determine which cards are visible after filtering
        const visibleCards = allCards.filter(card => {
            // Skip cards hidden by search
            if (card.dataset.searchHidden) return false;

            // Check checkbox filter state
            const filterGroups = {};
            document.querySelectorAll('.sidebar input[type="checkbox"]:checked').forEach(cb => {
                const name = cb.name;
                if (!name) return;
                if (!filterGroups[name]) filterGroups[name] = [];
                filterGroups[name].push(cb.value);
            });

            const nameToAttr = {
                faculty: 'data-faculty',
                department: 'data-department',
                course: 'data-course',
                difficulty: 'data-difficulty',
                noteType: 'data-type',
            };

            let show = true;
            for (const [name, values] of Object.entries(filterGroups)) {
                const attr = nameToAttr[name];
                if (!attr) continue;
                const cardVal = card.getAttribute(attr);
                if (!values.includes(cardVal)) {
                    show = false;
                    break;
                }
            }
            return show;
        });

        const totalPages = Math.max(1, Math.ceil(visibleCards.length / CARDS_PER_PAGE));
        if (page < 1) page = 1;
        if (page > totalPages) page = totalPages;
        currentPage = page;

        const startIdx = (currentPage - 1) * CARDS_PER_PAGE;
        const endIdx = startIdx + CARDS_PER_PAGE;

        // Hide all cards first
        allCards.forEach(card => card.style.display = 'none');

        // Show only cards for current page (from filtered set)
        visibleCards.forEach((card, idx) => {
            if (idx >= startIdx && idx < endIdx) {
                card.style.display = '';
            }
        });

        // Update count
        const feedCount = document.querySelector('.feed__count');
        const template = t('feed_count_dynamic');
        if (feedCount) feedCount.textContent = template.replace("{count}", visibleCards.length);

        // Rebuild pagination buttons
        renderPagination(totalPages);

        // Scroll to top of feed
        const mainFeed = document.getElementById('mainFeed');
        if (mainFeed && page !== 1) {
            mainFeed.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function renderPagination(totalPages) {
        const paginationNav = document.querySelector('.pagination');
        if (!paginationNav) return;
        paginationNav.innerHTML = '';

        // Prev button
        const prevBtn = document.createElement('button');
        prevBtn.className = 'pagination__btn';
        prevBtn.type = 'button';
        prevBtn.disabled = currentPage <= 1;
        prevBtn.setAttribute('aria-label', 'Önceki sayfa');
        prevBtn.innerHTML = '<span class="material-icons-round" aria-hidden="true">chevron_left</span>';
        prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
        paginationNav.appendChild(prevBtn);

        // Page numbers
        const maxVisible = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(totalPages, startPage + maxVisible - 1);
        if (endPage - startPage < maxVisible - 1) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }

        if (startPage > 1) {
            paginationNav.appendChild(createPageBtn(1));
            if (startPage > 2) {
                const dots = document.createElement('span');
                dots.className = 'pagination__dots';
                dots.setAttribute('aria-hidden', 'true');
                dots.textContent = '...';
                paginationNav.appendChild(dots);
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            paginationNav.appendChild(createPageBtn(i));
        }

        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                const dots = document.createElement('span');
                dots.className = 'pagination__dots';
                dots.setAttribute('aria-hidden', 'true');
                dots.textContent = '...';
                paginationNav.appendChild(dots);
            }
            paginationNav.appendChild(createPageBtn(totalPages));
        }

        // Next button
        const nextBtn = document.createElement('button');
        nextBtn.className = 'pagination__btn';
        nextBtn.type = 'button';
        nextBtn.disabled = currentPage >= totalPages;
        nextBtn.setAttribute('aria-label', 'Sonraki sayfa');
        nextBtn.innerHTML = '<span class="material-icons-round" aria-hidden="true">chevron_right</span>';
        nextBtn.addEventListener('click', () => goToPage(currentPage + 1));
        paginationNav.appendChild(nextBtn);
    }

    function createPageBtn(pageNum) {
        const btn = document.createElement('button');
        btn.className = 'pagination__num' + (pageNum === currentPage ? ' pagination__num--active' : '');
        btn.type = 'button';
        btn.textContent = pageNum;
        btn.setAttribute('aria-label', pageNum === currentPage ? `Sayfa ${pageNum}, mevcut sayfa` : `Sayfa ${pageNum}`);
        if (pageNum === currentPage) btn.setAttribute('aria-current', 'page');
        btn.addEventListener('click', () => goToPage(pageNum));
        return btn;
    }

    // Initialize pagination
    goToPage(1);

    // ===================== NOTIFICATION BADGE =====================
    if (DOM.navNotifBtn) {
        DOM.navNotifBtn.addEventListener('click', () => {
            const badge = DOM.navNotifBtn.querySelector('.navbar__notif-badge');
            if (badge) {
                badge.style.display = 'none';
            }
        });
    }

    // ===================== KEYBOARD NAVIGATION =====================
    // Trap focus in modals
    function trapFocus(element) {
        const focusable = element.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        element.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;

            if (e.shiftKey) {
                if (document.activeElement === first) {
                    last.focus();
                    e.preventDefault();
                }
            } else {
                if (document.activeElement === last) {
                    first.focus();
                    e.preventDefault();
                }
            }
        });
    }

    trapFocus(DOM.uploadModal.querySelector('.modal'));
    trapFocus(DOM.previewModal.querySelector('.modal'));

    // ===================== FAVORITES SYSTEM (F13) =====================
    const favorites = JSON.parse(localStorage.getItem('notebazaar_favorites') || '[]');
    const favoritesList = document.getElementById('favoritesList');
    const favoritesEmpty = document.getElementById('favoritesEmpty');

    function renderFavorites() {
        if (!favoritesList) return;
        // Clear existing fav items (keep empty state)
        favoritesList.querySelectorAll('.fav-item').forEach(el => el.remove());

        if (favorites.length === 0) {
            if (favoritesEmpty) favoritesEmpty.style.display = '';
            return;
        }
        if (favoritesEmpty) favoritesEmpty.style.display = 'none';

        favorites.forEach((fav, idx) => {
            const item = document.createElement('div');
            item.className = 'fav-item';
            item.innerHTML = `
                <span class="material-icons-round" style="font-size:16px;color:var(--color-warning);">bookmark</span>
                <span class="fav-item__title">${fav.title}</span>
                <button class="fav-item__remove" data-idx="${idx}" aria-label="Favoriden kaldır" type="button">
                    <span class="material-icons-round">close</span>
                </button>
            `;
            favoritesList.appendChild(item);
        });

        // Remove handlers
        favoritesList.querySelectorAll('.fav-item__remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.currentTarget.dataset.idx);
                const removed = favorites.splice(idx, 1)[0];
                localStorage.setItem('notebazaar_favorites', JSON.stringify(favorites));
                renderFavorites();
                updateFavButtons();
                showAuthToast(t('toast_fav_removed', { title: removed.title }));
            });
        });
    }

    function toggleFavorite(cardId, title) {
        const idx = favorites.findIndex(f => f.id === cardId);
        if (idx >= 0) {
            favorites.splice(idx, 1);
            showAuthToast(t('toast_fav_removed', { title: title }));
        } else {
            favorites.push({ id: cardId, title: title });
            showAuthToast(t('toast_fav_added', { title: title }));
        }
        localStorage.setItem('notebazaar_favorites', JSON.stringify(favorites));
        renderFavorites();
        updateFavButtons();
    }

    function updateFavButtons() {
        document.querySelectorAll('.card__action-btn--fav').forEach(btn => {
            const card = btn.closest('.card');
            if (!card) return;
            const cardId = card.id;
            const isFav = favorites.some(f => f.id === cardId);
            btn.classList.toggle('active', isFav);
            btn.querySelector('.material-icons-round').textContent = isFav ? 'bookmark' : 'bookmark_border';
        });
    }

    // Attach favorite click handlers to all cards
    document.querySelectorAll('.card__action-btn--fav').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.card');
            if (!card) return;
            const title = card.querySelector('.card__title')?.textContent || 'Not';
            toggleFavorite(card.id, title);
        });
    });

    renderFavorites();
    updateFavButtons();

    // ===================== REPORT SYSTEM (F14) =====================
    document.querySelectorAll('.card__action-btn--report').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            showReportModal();
        });
    });

    const previewReportBtn = document.getElementById('previewReportBtn');
    if (previewReportBtn) {
        previewReportBtn.addEventListener('click', () => showReportModal());
    }

    function showReportModal() {
        // Remove existing
        document.querySelectorAll('.report-overlay').forEach(el => el.remove());

        const overlay = document.createElement('div');
        overlay.className = 'report-overlay';
        overlay.innerHTML = `
            <div class="report-modal">
                <div class="report-modal__header">
                    <h3 class="report-modal__title">
                        <span class="material-icons-round">flag</span>
                        ${t('report_title')}
                    </h3>
                    <button class="modal__close report-close-btn" aria-label="Kapat" type="button">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>
                <div class="report-modal__body">
                    <label class="report-reason">
                        <input type="radio" name="reportReason" value="misleading">
                        <span class="report-reason__text">${t('report_reason_1')}</span>
                    </label>
                    <label class="report-reason">
                        <input type="radio" name="reportReason" value="inappropriate">
                        <span class="report-reason__text">${t('report_reason_2')}</span>
                    </label>
                    <label class="report-reason">
                        <input type="radio" name="reportReason" value="copyright">
                        <span class="report-reason__text">${t('report_reason_3')}</span>
                    </label>
                    <label class="report-reason">
                        <input type="radio" name="reportReason" value="spam">
                        <span class="report-reason__text">${t('report_reason_4')}</span>
                    </label>
                    <label class="report-reason">
                        <input type="radio" name="reportReason" value="other">
                        <span class="report-reason__text">${t('report_reason_5')}</span>
                    </label>
                </div>
                <div class="report-modal__footer">
                    <button class="btn btn--ghost report-cancel-btn" type="button">${t('btn_cancel')}</button>
                    <button class="btn btn--primary report-submit-btn" type="button" style="background:var(--color-error);">
                        <span class="material-icons-round" aria-hidden="true">flag</span>
                        ${t('report_btn')}
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        // Close
        overlay.querySelector('.report-close-btn').addEventListener('click', () => overlay.remove());
        overlay.querySelector('.report-cancel-btn').addEventListener('click', () => overlay.remove());
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

        // Submit
        overlay.querySelector('.report-submit-btn').addEventListener('click', () => {
            const selected = overlay.querySelector('input[name="reportReason"]:checked');
            if (!selected) return;
            overlay.remove();
            showAuthToast(t('toast_report_sent'));
        });
    }

    // ===================== COMMENT SYSTEM (F12) =====================
    const commentInput = document.getElementById('commentInput');
    const commentSendBtn = document.getElementById('commentSendBtn');
    const commentsList = document.getElementById('commentsList');
    const commentsCount = document.getElementById('commentsCount');

    if (commentSendBtn && commentInput) {
        commentSendBtn.addEventListener('click', addComment);
        commentInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && commentInput.value.trim()) addComment();
        });
    }

    function addComment() {
        const text = commentInput.value.trim();
        if (!text) return;

        const auth = JSON.parse(localStorage.getItem('notebazaar_auth') || '{}');
        const name = auth.name || 'Öğrenci';

        const commentEl = document.createElement('div');
        commentEl.className = 'comment';
        commentEl.setAttribute('role', 'listitem');
        commentEl.innerHTML = `
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=notebazaar" alt="${name}" width="32" height="32" class="comment__avatar">
            <div class="comment__body">
                <div class="comment__header">
                    <span class="comment__author">${name}</span>
                    <span class="comment__time">Az önce</span>
                </div>
                <p class="comment__text">${text}</p>
                <div class="comment__actions">
                    <button type="button" class="comment__action"><span class="material-icons-round">thumb_up</span> 0</button>
                    <button type="button" class="comment__action"><span class="material-icons-round">reply</span> Yanıtla</button>
                </div>
            </div>
        `;
        commentsList.insertBefore(commentEl, commentsList.firstChild);
        commentInput.value = '';

        // Update count
        const count = commentsList.querySelectorAll('.comment').length;
        if (commentsCount) commentsCount.textContent = count;
    }

    // Preview favorite button
    const previewFavBtn = document.getElementById('previewFavBtn');
    if (previewFavBtn) {
        previewFavBtn.addEventListener('click', () => {
            previewFavBtn.classList.toggle('active');
            const isActive = previewFavBtn.classList.contains('active');
            previewFavBtn.querySelector('.material-icons-round').textContent = isActive ? 'bookmark' : 'bookmark_border';
            showAuthToast(isActive ? t('toast_fav_added', { title: '' }) : t('toast_fav_removed', { title: '' }));
        });
    }

    // ===================== FILTER SEARCH (in Course & Topic filters) =====================
    document.querySelectorAll('.filter-search__input').forEach(input => {
        input.addEventListener('input', () => {
            const query = input.value.toLowerCase();
            const group = input.closest('.filter-group__content');
            if (!group) return;
            group.querySelectorAll('.filter-checkbox').forEach(cb => {
                const text = cb.querySelector('.filter-checkbox__text')?.textContent.toLowerCase() || '';
                cb.style.display = text.includes(query) ? '' : 'none';
            });
        });
        // Prevent filter group collapse when clicking search
        input.addEventListener('click', (e) => e.stopPropagation());
    });

    // ===================== RATING SYSTEM =====================
    const ratingStars = document.getElementById('ratingStars');
    const ratingLabel = document.getElementById('ratingLabel');
    const ratingSubmitRow = document.getElementById('ratingSubmitRow');
    const ratingSubmitBtn = document.getElementById('ratingSubmitBtn');
    const ratingInfo = document.getElementById('ratingInfo');
    const anonRatingToggle = document.getElementById('anonRatingToggle');

    const getRatingLabel = (val) => {
        return t('rating_' + val) || '';
    };

    let selectedRating = 0;

    if (ratingStars) {
        const stars = ratingStars.querySelectorAll('.rating__star');

        // Hover effect
        stars.forEach(star => {
            star.addEventListener('mouseenter', () => {
                const val = parseInt(star.dataset.value);
                highlightStars(val, 'hover');
                ratingLabel.textContent = getRatingLabel(val);
                ratingLabel.classList.add('rating__label--selected');
            });

            star.addEventListener('mouseleave', () => {
                highlightStars(selectedRating, 'active');
                if (selectedRating > 0) {
                    ratingLabel.textContent = getRatingLabel(selectedRating);
                    ratingLabel.classList.add('rating__label--selected');
                } else {
                    ratingLabel.textContent = t('preview_rate_label');
                    ratingLabel.classList.remove('rating__label--selected');
                }
            });

            // Click to select
            star.addEventListener('click', () => {
                selectedRating = parseInt(star.dataset.value);
                highlightStars(selectedRating, 'active');
                ratingLabel.textContent = getRatingLabel(selectedRating);
                ratingLabel.classList.add('rating__label--selected');

                // Show submit row
                if (ratingSubmitRow) {
                    ratingSubmitRow.hidden = false;
                    updateRatingInfo();
                }
            });
        });

        function highlightStars(upTo, mode) {
            const cls = mode === 'hover' ? 'rating__star--hover' : 'rating__star--active';
            stars.forEach(s => {
                const val = parseInt(s.dataset.value);
                s.classList.remove('rating__star--hover', 'rating__star--active');
                const icon = s.querySelector('.material-icons-round');
                if (val <= upTo) {
                    s.classList.add(cls);
                    icon.textContent = 'star';
                } else {
                    icon.textContent = 'star_border';
                }
            });
        }
    }

    // Anonymous mode toggle info update
    if (anonRatingToggle) {
        anonRatingToggle.addEventListener('change', updateRatingInfo);
    }

    function updateRatingInfo() {
        if (!ratingInfo) return;
        const isAnon = anonRatingToggle && anonRatingToggle.checked;
        if (isAnon) {
            ratingInfo.innerHTML = `<span class="material-icons-round">visibility_off</span> ${t('rating_info_anon')}`;
        } else {
            const auth = JSON.parse(localStorage.getItem('notebazaar_auth') || '{}');
            const name = auth.name || (currentLang === 'en' ? 'Student' : 'Öğrenci');
            ratingInfo.innerHTML = `<span class="material-icons-round">person</span> ${t('rating_info_user', { name: name })}`;
        }
    }

    // Submit rating
    if (ratingSubmitBtn) {
        ratingSubmitBtn.addEventListener('click', () => {
            if (selectedRating === 0) return;

            const isAnon = anonRatingToggle && anonRatingToggle.checked;
            const ratingSection = document.querySelector('.modal__rating');
            if (!ratingSection) return;

            // Replace with success state
            const successMsg = isAnon
                ? t('rating_success_anon')
                : t('rating_success_user');

            ratingSection.innerHTML = `
                <div class="rating__success">
                    <span class="material-icons-round">check_circle</span>
                    ${successMsg} — ${selectedRating}/5
                    ${'<span class="material-icons-round" style="color:#f59e0b;">star</span>'.repeat(selectedRating)}
                </div>
            `;

            // Not needed as success is shown inside the rating UI directly now
            // showAuthToast(`${selectedRating} yıldız ${isAnon ? 'anonim olarak ' : ''}gönderildi ⭐`);
        });
    }

    // ===================== AUTH MODAL SYSTEM =====================
    const authOverlay = document.getElementById('authModalOverlay');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    const userDropdownName = document.getElementById('userDropdownName');
    const userDropdownEmail = document.getElementById('userDropdownEmail');

    // Auth DOM (inside modal)
    const authDOM = {
        tabLogin: document.getElementById('tabLogin'),
        tabRegister: document.getElementById('tabRegister'),
        tabIndicator: document.getElementById('tabIndicator'),
        panelLogin: document.getElementById('panelLogin'),
        panelRegister: document.getElementById('panelRegister'),
        loginForm: document.getElementById('loginForm'),
        loginEmail: document.getElementById('loginEmail'),
        loginPassword: document.getElementById('loginPassword'),
        loginPasswordToggle: document.getElementById('loginPasswordToggle'),
        loginSubmit: document.getElementById('loginSubmit'),
        loginEmailError: document.getElementById('loginEmailError'),
        loginPasswordError: document.getElementById('loginPasswordError'),
        registerForm: document.getElementById('registerForm'),
        regName: document.getElementById('regName'),
        regEmail: document.getElementById('regEmail'),
        regEmailStatus: document.getElementById('regEmailStatus'),
        regPassword: document.getElementById('regPassword'),
        regPasswordToggle: document.getElementById('regPasswordToggle'),
        regPasswordConfirm: document.getElementById('regPasswordConfirm'),
        agreeTerms: document.getElementById('agreeTerms'),
        registerSubmit: document.getElementById('registerSubmit'),
        regNameError: document.getElementById('regNameError'),
        regEmailError: document.getElementById('regEmailError'),
        regPasswordError: document.getElementById('regPasswordError'),
        regPasswordConfirmError: document.getElementById('regPasswordConfirmError'),
        passwordStrength: document.getElementById('passwordStrength'),
        strengthFill: document.getElementById('strengthFill'),
        strengthText: document.getElementById('strengthText'),
    };

    // Check auth state on load
    function checkAuth() {
        const auth = localStorage.getItem('notebazaar_auth');
        if (auth) {
            const data = JSON.parse(auth);
            if (data.loggedIn) {
                hideAuthModal();
                updateUserInfo(data);
                return;
            }
        }
        showAuthModal();
    }

    function showAuthModal() {
        if (authOverlay) {
            authOverlay.hidden = false;
            document.body.style.overflow = 'hidden';
        }
    }

    function hideAuthModal() {
        if (authOverlay) {
            authOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    function updateUserInfo(data) {
        if (userDropdownName) userDropdownName.textContent = data.name || 'Öğrenci';
        if (userDropdownEmail) userDropdownEmail.textContent = data.email || '';
    }

    // ===================== AUTH TAB SWITCHING =====================
    function switchAuthTab(tab) {
        if (!authDOM.tabLogin) return;

        if (tab === 'login') {
            authDOM.tabLogin.classList.add('auth__tab--active');
            authDOM.tabLogin.setAttribute('aria-selected', 'true');
            authDOM.tabRegister.classList.remove('auth__tab--active');
            authDOM.tabRegister.setAttribute('aria-selected', 'false');
            authDOM.tabIndicator.classList.remove('auth__tab-indicator--right');
            authDOM.panelLogin.hidden = false;
            authDOM.panelLogin.classList.remove('auth__panel--hidden');
            authDOM.panelRegister.hidden = true;
            authDOM.panelRegister.classList.add('auth__panel--hidden');
        } else {
            authDOM.tabRegister.classList.add('auth__tab--active');
            authDOM.tabRegister.setAttribute('aria-selected', 'true');
            authDOM.tabLogin.classList.remove('auth__tab--active');
            authDOM.tabLogin.setAttribute('aria-selected', 'false');
            authDOM.tabIndicator.classList.add('auth__tab-indicator--right');
            authDOM.panelRegister.hidden = false;
            authDOM.panelRegister.classList.remove('auth__panel--hidden');
            authDOM.panelLogin.hidden = true;
            authDOM.panelLogin.classList.add('auth__panel--hidden');
        }

        const activePanel = tab === 'login' ? authDOM.panelLogin : authDOM.panelRegister;
        activePanel.style.animation = 'none';
        activePanel.offsetHeight;
        activePanel.style.animation = '';
    }

    if (authDOM.tabLogin) {
        authDOM.tabLogin.addEventListener('click', () => switchAuthTab('login'));
        authDOM.tabRegister.addEventListener('click', () => switchAuthTab('register'));
    }

    // ===================== .EDU EMAIL VALIDATION =====================
    function isEduEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return false;
        const domain = email.split('@')[1].toLowerCase();
        return /\.edu(\.[a-z]{2,})?$/i.test(domain);
    }

    function validateEmail(email) {
        if (!email) return { valid: false, message: '' };
        if (!basicRegex.test(email)) return { valid: false, message: t('err_email_invalid') };
        if (!isEduEmail(email)) return { valid: false, message: t('err_email_edu') };
        return { valid: true, message: '' };
    }

    // Real-time email check for register
    if (authDOM.regEmail) {
        authDOM.regEmail.addEventListener('input', () => {
            const val = authDOM.regEmail.value.trim();
            if (!val) {
                authDOM.regEmailStatus.className = 'auth-field__status';
                authDOM.regEmailStatus.innerHTML = '';
                authDOM.regEmailError.textContent = '';
                authDOM.regEmail.classList.remove('auth-field__input--error', 'auth-field__input--success');
                return;
            }
            const result = validateEmail(val);
            if (result.valid) {
                authDOM.regEmailStatus.className = 'auth-field__status auth-field__status--valid';
                authDOM.regEmailStatus.innerHTML = '<span class="material-icons-round" style="font-size:18px;">check_circle</span>';
                authDOM.regEmailError.textContent = '';
                authDOM.regEmail.classList.remove('auth-field__input--error');
                authDOM.regEmail.classList.add('auth-field__input--success');
            } else if (result.message) {
                authDOM.regEmailStatus.className = 'auth-field__status auth-field__status--invalid';
                authDOM.regEmailStatus.innerHTML = '<span class="material-icons-round" style="font-size:18px;">cancel</span>';
                authDOM.regEmailError.textContent = result.message;
                authDOM.regEmail.classList.add('auth-field__input--error');
                authDOM.regEmail.classList.remove('auth-field__input--success');
            }
        });
    }

    // ===================== PASSWORD STRENGTH =====================
    function evaluatePassword(password) {
        let score = 0;
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;
        if (score <= 1) return { level: 'weak', label: t('pass_weak') };
        if (score === 2) return { level: 'fair', label: t('pass_fair') };
        if (score === 3) return { level: 'good', label: t('pass_good') };
        return { level: 'strong', label: t('pass_strong') };
    }

    if (authDOM.regPassword) {
        authDOM.regPassword.addEventListener('input', () => {
            const val = authDOM.regPassword.value;
            if (!val) {
                authDOM.passwordStrength.classList.remove('password-strength--visible');
                return;
            }
            authDOM.passwordStrength.classList.add('password-strength--visible');
            const result = evaluatePassword(val);
            authDOM.strengthFill.className = 'password-strength__fill';
            authDOM.strengthText.className = 'password-strength__text';
            authDOM.strengthFill.classList.add(`password-strength__fill--${result.level}`);
            authDOM.strengthText.classList.add(`password-strength__text--${result.level}`);
            authDOM.strengthText.textContent = result.label;
        });
    }

    // ===================== PASSWORD TOGGLE =====================
    function setupPasswordToggle(input, toggleBtn) {
        if (!input || !toggleBtn) return;
        toggleBtn.addEventListener('click', () => {
            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            toggleBtn.querySelector('.material-icons-round').textContent = isPassword ? 'visibility' : 'visibility_off';
        });
    }

    setupPasswordToggle(authDOM.loginPassword, authDOM.loginPasswordToggle);
    setupPasswordToggle(authDOM.regPassword, authDOM.regPasswordToggle);

    // ===================== AUTH FORM HELPERS =====================
    function showAuthError(input, errorEl, message) {
        if (!input || !errorEl) return;
        input.classList.add('auth-field__input--error');
        errorEl.textContent = message;
    }

    function clearAuthErrors(form) {
        const inputs = form === 'login'
            ? [authDOM.loginEmail, authDOM.loginPassword]
            : [authDOM.regName, authDOM.regEmail, authDOM.regPassword, authDOM.regPasswordConfirm];
        inputs.forEach(input => {
            if (input) input.classList.remove('auth-field__input--error', 'auth-field__input--success');
        });
        const formId = form === 'login' ? 'loginForm' : 'registerForm';
        document.querySelectorAll(`#${formId} .auth-field__error`).forEach(el => { el.textContent = ''; });
    }

    function showAuthToast(message) {
        document.querySelectorAll('.auth-toast').forEach(t => t.remove());
        const toast = document.createElement('div');
        toast.className = 'auth-toast';
        toast.setAttribute('role', 'status');
        toast.innerHTML = `
            <span class="material-icons-round" aria-hidden="true">check_circle</span>
            <span class="auth-toast__text">${message}</span>
        `;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }

    // ===================== LOGIN FORM =====================
    if (authDOM.loginForm) {
        authDOM.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const email = authDOM.loginEmail.value.trim() || 'ogrenci@universite.edu.tr';
            const userData = {
                loggedIn: true,
                email: email,
                name: email.split('@')[0] || 'Öğrenci'
            };
            localStorage.setItem('notebazaar_auth', JSON.stringify(userData));
            updateUserInfo(userData);
            hideAuthModal();
            showAuthToast(t('toast_login_success'));
        });
    }

    // ===================== REGISTER FORM =====================
    if (authDOM.registerForm) {
        authDOM.registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            clearAuthErrors('register');

            const name = authDOM.regName.value.trim();
            const email = authDOM.regEmail.value.trim();
            const password = authDOM.regPassword.value;
            const passwordConfirm = authDOM.regPasswordConfirm.value;
            const agreed = authDOM.agreeTerms.checked;
            let hasError = false;

            if (!name || name.length < 3) {
                showAuthError(authDOM.regName, authDOM.regNameError, name ? (t('err_name_length')) : (t('err_name_req')));
                hasError = true;
            }

            const emailResult = validateEmail(email);
            if (!email) {
                showAuthError(authDOM.regEmail, authDOM.regEmailError, t('err_email_req'));
                hasError = true;
            } else if (!emailResult.valid) {
                showAuthError(authDOM.regEmail, authDOM.regEmailError, emailResult.message);
                hasError = true;
            }

            if (!password || password.length < 8) {
                showAuthError(authDOM.regPassword, authDOM.regPasswordError, password ? (t('err_pass_length')) : (t('err_pass_req')));
                hasError = true;
            }

            if (!passwordConfirm) {
                showAuthError(authDOM.regPasswordConfirm, authDOM.regPasswordConfirmError, t('err_pass_conf_req'));
                hasError = true;
            } else if (password !== passwordConfirm) {
                showAuthError(authDOM.regPasswordConfirm, authDOM.regPasswordConfirmError, t('err_pass_match'));
                hasError = true;
            }

            if (!agreed) {
                hasError = true;
            }

            if (hasError) return;

            authDOM.registerSubmit.disabled = true;
            authDOM.registerSubmit.textContent = 'Kayıt yapılıyor...';

            setTimeout(() => {
                authDOM.registerSubmit.disabled = false;
                authDOM.registerSubmit.textContent = 'Kayıt Ol';
                showAuthToast(t('toast_register_success'));
                setTimeout(() => switchAuthTab('login'), 1200);
            }, 800);
        });
    }

    // ===================== USER DROPDOWN =====================
    if (DOM.userMenuBtn && userDropdown) {
        DOM.userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = !userDropdown.hidden;
            userDropdown.hidden = isOpen;
            DOM.userMenuBtn.setAttribute('aria-expanded', String(!isOpen));
        });

        // Close dropdown on outside click
        document.addEventListener('click', (e) => {
            if (!userDropdown.hidden && !userDropdown.contains(e.target) && !DOM.userMenuBtn.contains(e.target)) {
                userDropdown.hidden = true;
                DOM.userMenuBtn.setAttribute('aria-expanded', 'false');
            }
        });

        // Close on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !userDropdown.hidden) {
                userDropdown.hidden = true;
                DOM.userMenuBtn.setAttribute('aria-expanded', 'false');
                DOM.userMenuBtn.focus();
            }
        });
    }

    // ===================== LOGOUT =====================
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('notebazaar_auth');
            localStorage.removeItem('notebazaar_pets');
            if (typeof initScreenPets === 'function') initScreenPets();
            userDropdown.hidden = true;
            showAuthModal();
            const toastMsg = t('auth_logout_toast');
            showAuthToast(toastMsg);
        });
    }

    // Initialize auth check
    checkAuth();

    // ===================== PROFILE MODAL (UC11, F25) =====================
    const profileModalOverlay = document.getElementById('profileModalOverlay');
    const profileModalClose = document.getElementById('profileModalClose');
    const profileCancelBtn = document.getElementById('profileCancelBtn');
    const profileSaveBtn = document.getElementById('profileSaveBtn');
    const profileForm = document.getElementById('profileForm');
    const userProfileBtn = document.getElementById('userProfileBtn');
    const userSettingsBtn = document.getElementById('userSettingsBtn');

    function openProfileModal() {
        if (!profileModalOverlay) return;
        const auth = JSON.parse(localStorage.getItem('notebazaar_auth') || '{}');
        const profileName = document.getElementById('profileName');
        const profileEmail = document.getElementById('profileEmail');
        const profileUniversity = document.getElementById('profileUniversity');
        const profileDepartment = document.getElementById('profileDepartment');

        if (profileName) profileName.value = auth.name || '';
        if (profileEmail) profileEmail.value = auth.email || '';
        if (profileUniversity) profileUniversity.value = auth.university || '';
        if (profileDepartment) profileDepartment.value = auth.department || '';

        profileModalOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeProfileModal() {
        if (profileModalOverlay) {
            profileModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (userProfileBtn) userProfileBtn.addEventListener('click', () => { if (userDropdown) userDropdown.hidden = true; openProfileModal(); });
    if (userSettingsBtn) userSettingsBtn.addEventListener('click', () => { if (userDropdown) userDropdown.hidden = true; openProfileModal(); });
    if (profileModalClose) profileModalClose.addEventListener('click', closeProfileModal);
    if (profileCancelBtn) profileCancelBtn.addEventListener('click', closeProfileModal);
    if (profileModalOverlay) profileModalOverlay.addEventListener('click', (e) => { if (e.target === profileModalOverlay) closeProfileModal(); });

    if (profileSaveBtn) {
        profileSaveBtn.addEventListener('click', () => {
            const profileName = document.getElementById('profileName');
            const profileDepartment = document.getElementById('profileDepartment');
            const nameVal = profileName ? profileName.value.trim() : '';
            const deptVal = profileDepartment ? profileDepartment.value : '';

            if (!nameVal || nameVal.length < 2) {
                const err = document.getElementById('profileNameError');
                if (err) err.textContent = 'Ad en az 2 karakter olmalı';
                if (profileName) profileName.classList.add('auth-field__input--error');
                return;
            }

            const auth = JSON.parse(localStorage.getItem('notebazaar_auth') || '{}');
            auth.name = nameVal;
            auth.department = deptVal;
            localStorage.setItem('notebazaar_auth', JSON.stringify(auth));
            updateUserInfo(auth);

            closeProfileModal();
            showAuthToast(t('toast_profile_updated'));
        });
    }

    // ===================== MY NOTES MODAL (UC12, F18, F19) =====================
    const myNotesModalOverlay = document.getElementById('myNotesModalOverlay');
    const myNotesModalClose = document.getElementById('myNotesModalClose');
    const userNotesBtn = document.getElementById('userNotesBtn');
    const myNotesUploadBtn = document.getElementById('myNotesUploadBtn');

    function openMyNotesModal() {
        if (!myNotesModalOverlay) return;
        myNotesModalOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeMyNotesModal() {
        if (myNotesModalOverlay) {
            myNotesModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (userNotesBtn) userNotesBtn.addEventListener('click', () => { if (userDropdown) userDropdown.hidden = true; openMyNotesModal(); });
    if (myNotesModalClose) myNotesModalClose.addEventListener('click', closeMyNotesModal);
    if (myNotesModalOverlay) myNotesModalOverlay.addEventListener('click', (e) => { if (e.target === myNotesModalOverlay) closeMyNotesModal(); });
    if (myNotesUploadBtn) myNotesUploadBtn.addEventListener('click', () => { closeMyNotesModal(); openUploadModal(); });

    // Edit note buttons
    document.querySelectorAll('.my-notes__edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const noteItem = btn.closest('.my-notes__item');
            if (!noteItem) return;
            const noteId = noteItem.dataset.noteId;
            const title = noteItem.querySelector('.my-notes__title')?.textContent || '';
            const meta = noteItem.querySelector('.my-notes__meta')?.textContent || '';
            openEditNoteModal(noteId, title, meta);
        });
    });

    // Delete note buttons
    document.querySelectorAll('.my-notes__delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const noteItem = btn.closest('.my-notes__item');
            if (!noteItem) return;
            const noteId = noteItem.dataset.noteId;
            const title = noteItem.querySelector('.my-notes__title')?.textContent || '';
            openDeleteConfirmModal(noteId, title);
        });
    });

    // ===================== EDIT NOTE MODAL (F18) =====================
    const editNoteModalOverlay = document.getElementById('editNoteModalOverlay');
    const editNoteModalClose = document.getElementById('editNoteModalClose');
    const editNoteCancelBtn = document.getElementById('editNoteCancelBtn');
    const editNoteSaveBtn = document.getElementById('editNoteSaveBtn');

    function openEditNoteModal(noteId, title, meta) {
        if (!editNoteModalOverlay) return;
        const editNoteId = document.getElementById('editNoteId');
        const editNoteTitle = document.getElementById('editNoteTitle');
        const editNoteCourse = document.getElementById('editNoteCourse');

        if (editNoteId) editNoteId.value = noteId;
        if (editNoteTitle) editNoteTitle.value = title;
        if (editNoteCourse && meta) {
            const coursePart = meta.split('·')[0]?.trim() || '';
            editNoteCourse.value = coursePart;
        }

        editNoteModalOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeEditNoteModal() {
        if (editNoteModalOverlay) {
            editNoteModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (editNoteModalClose) editNoteModalClose.addEventListener('click', closeEditNoteModal);
    if (editNoteCancelBtn) editNoteCancelBtn.addEventListener('click', closeEditNoteModal);
    if (editNoteModalOverlay) editNoteModalOverlay.addEventListener('click', (e) => { if (e.target === editNoteModalOverlay) closeEditNoteModal(); });

    if (editNoteSaveBtn) {
        editNoteSaveBtn.addEventListener('click', () => {
            const editNoteTitle = document.getElementById('editNoteTitle');
            const editNoteId = document.getElementById('editNoteId');
            if (!editNoteTitle || !editNoteTitle.value.trim()) return;

            // Update the note in My Notes list
            const noteId = editNoteId ? editNoteId.value : '';
            const noteItem = document.querySelector(`.my-notes__item[data-note-id="${noteId}"]`);
            if (noteItem) {
                const titleEl = noteItem.querySelector('.my-notes__title');
                if (titleEl) titleEl.textContent = editNoteTitle.value.trim();
            }

            closeEditNoteModal();
            showAuthToast(t('toast_note_updated'));
        });
    }

    // ===================== DELETE CONFIRM MODAL (F19) =====================
    const deleteConfirmModalOverlay = document.getElementById('deleteConfirmModalOverlay');
    const deleteConfirmModalClose = document.getElementById('deleteConfirmModalClose');
    const deleteCancelBtn = document.getElementById('deleteCancelBtn');
    const deleteConfirmBtn = document.getElementById('deleteConfirmBtn');
    const deleteNoteTitle = document.getElementById('deleteNoteTitle');
    let pendingDeleteNoteId = null;

    function openDeleteConfirmModal(noteId, title) {
        if (!deleteConfirmModalOverlay) return;
        pendingDeleteNoteId = noteId;
        if (deleteNoteTitle) deleteNoteTitle.textContent = `"${title}"`;
        deleteConfirmModalOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeDeleteConfirmModal() {
        if (deleteConfirmModalOverlay) {
            deleteConfirmModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
        pendingDeleteNoteId = null;
    }

    if (deleteConfirmModalClose) deleteConfirmModalClose.addEventListener('click', closeDeleteConfirmModal);
    if (deleteCancelBtn) deleteCancelBtn.addEventListener('click', closeDeleteConfirmModal);
    if (deleteConfirmModalOverlay) deleteConfirmModalOverlay.addEventListener('click', (e) => { if (e.target === deleteConfirmModalOverlay) closeDeleteConfirmModal(); });

    if (deleteConfirmBtn) {
        deleteConfirmBtn.addEventListener('click', () => {
            if (!pendingDeleteNoteId) return;
            const noteItem = document.querySelector(`.my-notes__item[data-note-id="${pendingDeleteNoteId}"]`);
            if (noteItem) {
                noteItem.style.animation = 'fadeSlideUp 0.3s ease reverse forwards';
                setTimeout(() => noteItem.remove(), 300);
            }
            closeDeleteConfirmModal();
            showAuthToast(t('toast_note_deleted'));
        });
    }

    // ===================== PASSWORD RESET MODAL (UC4, F24, F42) =====================
    const resetPasswordModalOverlay = document.getElementById('resetPasswordModalOverlay');
    const resetPasswordModalClose = document.getElementById('resetPasswordModalClose');
    const resetPasswordForm = document.getElementById('resetPasswordForm');
    const resetPasswordFormSection = document.getElementById('resetPasswordFormSection');
    const resetPasswordSuccessSection = document.getElementById('resetPasswordSuccessSection');
    const resetBackToLoginBtn = document.getElementById('resetBackToLoginBtn');

    // Attach to "Şifremi unuttum" link in auth modal
    const forgotPasswordLink = document.querySelector('.auth__forgot-link');
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            openResetPasswordModal();
        });
    }

    function openResetPasswordModal() {
        if (!resetPasswordModalOverlay) return;
        if (resetPasswordFormSection) resetPasswordFormSection.hidden = false;
        if (resetPasswordSuccessSection) resetPasswordSuccessSection.hidden = true;
        resetPasswordModalOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeResetPasswordModal() {
        if (resetPasswordModalOverlay) {
            resetPasswordModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (resetPasswordModalClose) resetPasswordModalClose.addEventListener('click', closeResetPasswordModal);
    if (resetPasswordModalOverlay) resetPasswordModalOverlay.addEventListener('click', (e) => { if (e.target === resetPasswordModalOverlay) closeResetPasswordModal(); });

    if (resetPasswordForm) {
        resetPasswordForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const resetEmail = document.getElementById('resetEmail');
            const resetEmailError = document.getElementById('resetEmailError');
            const email = resetEmail ? resetEmail.value.trim() : '';

            if (!email) {
                if (resetEmailError) resetEmailError.textContent = t('err_email_req');
                return;
            }

            if (!isEduEmail(email)) {
                if (resetEmailError) resetEmailError.textContent = t('err_email_edu_valid');
                return;
            }

            // Show success
            const resetSentEmail = document.getElementById('resetSentEmail');
            if (resetSentEmail) resetSentEmail.textContent = email;
            if (resetPasswordFormSection) resetPasswordFormSection.hidden = true;
            if (resetPasswordSuccessSection) resetPasswordSuccessSection.hidden = false;
        });
    }

    if (resetBackToLoginBtn) {
        resetBackToLoginBtn.addEventListener('click', () => {
            closeResetPasswordModal();
        });
    }

    // ===================== EMAIL VERIFICATION MODAL (UC3, F28) =====================
    const emailVerifyModalOverlay = document.getElementById('emailVerifyModalOverlay');
    const emailVerifyModalClose = document.getElementById('emailVerifyModalClose');
    const resendVerifyBtn = document.getElementById('resendVerifyBtn');
    const simulateVerifyBtn = document.getElementById('simulateVerifyBtn');

    function closeEmailVerifyModal() {
        if (emailVerifyModalOverlay) {
            emailVerifyModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (emailVerifyModalClose) emailVerifyModalClose.addEventListener('click', closeEmailVerifyModal);
    if (emailVerifyModalOverlay) emailVerifyModalOverlay.addEventListener('click', (e) => { if (e.target === emailVerifyModalOverlay) closeEmailVerifyModal(); });

    if (resendVerifyBtn) {
        resendVerifyBtn.addEventListener('click', () => {
            resendVerifyBtn.disabled = true;
            resendVerifyBtn.innerHTML = '<span class="material-icons-round" aria-hidden="true">hourglass_empty</span> Gönderiliyor...';
            setTimeout(() => {
                resendVerifyBtn.disabled = false;
                resendVerifyBtn.innerHTML = '<span class="material-icons-round" aria-hidden="true">refresh</span> Tekrar Gönder';
                showAuthToast(t('toast_email_resent'));
            }, 1500);
        });
    }

    if (simulateVerifyBtn) {
        simulateVerifyBtn.addEventListener('click', () => {
            closeEmailVerifyModal();
            showAuthToast(t('toast_email_verified'));
        });
    }

    // Show email verify after registration
    const originalRegisterSubmit = authDOM.registerForm;
    if (originalRegisterSubmit) {
        originalRegisterSubmit.addEventListener('submit', function onRegVerify(e) {
            // After successful registration, show verify modal (with delay)
            setTimeout(() => {
                const regEmail = authDOM.regEmail ? authDOM.regEmail.value.trim() : '';
                const verifyEmailAddress = document.getElementById('verifyEmailAddress');
                if (verifyEmailAddress && regEmail) verifyEmailAddress.textContent = regEmail;
                if (emailVerifyModalOverlay) {
                    emailVerifyModalOverlay.hidden = false;
                }
            }, 2200);
        });
    }

    // ===================== ADMIN PANEL MODAL (UC14, UC15) =====================
    const adminModalOverlay = document.getElementById('adminModalOverlay');
    const adminModalClose = document.getElementById('adminModalClose');

    function closeAdminModal() {
        if (adminModalOverlay) {
            adminModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (adminModalClose) adminModalClose.addEventListener('click', closeAdminModal);
    if (adminModalOverlay) adminModalOverlay.addEventListener('click', (e) => { if (e.target === adminModalOverlay) closeAdminModal(); });

    // Admin tab switching
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('admin-tab--active'));
            tab.classList.add('admin-tab--active');

            const tabName = tab.dataset.adminTab;
            const reportsContent = document.getElementById('adminReportsContent');
            const usersContent = document.getElementById('adminUsersContent');

            if (tabName === 'reports') {
                if (reportsContent) reportsContent.hidden = false;
                if (usersContent) usersContent.hidden = true;
            } else {
                if (reportsContent) reportsContent.hidden = true;
                if (usersContent) usersContent.hidden = false;
            }
        });
    });

    // Admin report actions
    document.querySelectorAll('.admin-report-item .btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const item = btn.closest('.admin-report-item');
            if (!item) return;
            const isRemove = btn.style.background && btn.style.background.includes('error');
            item.style.animation = 'fadeSlideUp 0.3s ease reverse forwards';
            setTimeout(() => {
                item.remove();
                showAuthToast(isRemove ? t('toast_content_removed') : t('toast_report_rejected'));
            }, 300);
        });
    });

    // ===================== DUPLICATE RATING PREVENTION (F20) =====================
    const ratedNotes = JSON.parse(localStorage.getItem('notebazaar_rated') || '{}');

    // Override rating submit to check for duplicates
    const ratingSubmitBtnF20 = document.getElementById('ratingSubmitBtn');
    if (ratingSubmitBtnF20) {
        const originalClickHandlers = ratingSubmitBtnF20.onclick;
        ratingSubmitBtnF20.addEventListener('click', (e) => {
            const currentNoteId = document.querySelector('.modal--preview')?.dataset?.noteId || 'preview-note';
            if (ratedNotes[currentNoteId]) {
                e.stopImmediatePropagation();
                showAuthToast(t('toast_already_rated'));
                return;
            }
            // Mark as rated
            ratedNotes[currentNoteId] = { rating: selectedRating, date: new Date().toISOString() };
            localStorage.setItem('notebazaar_rated', JSON.stringify(ratedNotes));
        }, true);
    }

    // ===================== REAL SORTING (F17) =====================
    const turkishMonths = {
        'oca': 0, 'şub': 1, 'mar': 2, 'nis': 3, 'may': 4, 'haz': 5,
        'tem': 6, 'ağu': 7, 'eyl': 8, 'eki': 9, 'kas': 10, 'ara': 11
    };

    function parseTurkishDate(text) {
        // Expects format like "12 Nis 2026"
        const cleaned = text.replace(/[^\w\sşŞğĞüÜçÇöÖıİ]/g, '').trim();
        const parts = cleaned.split(/\s+/);
        if (parts.length < 3) return 0;
        const day = parseInt(parts[0]) || 1;
        const monthStr = parts[1].toLowerCase();
        const month = turkishMonths[monthStr] ?? 0;
        const year = parseInt(parts[2]) || 2026;
        return new Date(year, month, day).getTime();
    }

    const sortRadios = document.querySelectorAll('input[name="sort"]');
    sortRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            const feedGrid = document.getElementById('feedGrid');
            if (!feedGrid) return;
            const cards = Array.from(feedGrid.querySelectorAll('.card'));

            cards.sort((a, b) => {
                const ratingA = parseFloat(a.querySelector('.card__rating-value')?.textContent || '0');
                const ratingB = parseFloat(b.querySelector('.card__rating-value')?.textContent || '0');
                const downloadsA = parseInt((a.querySelector('.card__meta-item:last-child')?.textContent || '0').replace(/\D/g, ''));
                const downloadsB = parseInt((b.querySelector('.card__meta-item:last-child')?.textContent || '0').replace(/\D/g, ''));

                switch(radio.value) {
                    case 'rating': return ratingB - ratingA;
                    case 'popular': return (ratingB * downloadsB) - (ratingA * downloadsA);
                    case 'newest':
                        const dateTextA = a.querySelector('.card__meta-item')?.textContent?.trim() || '';
                        const dateTextB = b.querySelector('.card__meta-item')?.textContent?.trim() || '';
                        const dateA = parseTurkishDate(dateTextA);
                        const dateB = parseTurkishDate(dateTextB);
                        return dateB - dateA;
                    case 'downloads': return downloadsB - downloadsA;
                    default: return 0;
                }
            });

            cards.forEach((card, i) => {
                card.style.animationDelay = `${i * 0.05}s`;
                feedGrid.appendChild(card);
            });

            // Re-paginate after sorting
            goToPage(1);

            showAuthToast(t('toast_sort_updated'));
        });
    });

    // ===================== SEARCH FUNCTIONALITY (F5) =====================
    const globalSearch = document.getElementById('globalSearch');
    if (globalSearch) {
        let searchTimeout;
        globalSearch.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                const query = globalSearch.value.toLowerCase().trim();
                const feedGrid = document.getElementById('feedGrid');
                if (!feedGrid) return;
                const cards = feedGrid.querySelectorAll('.card');

                cards.forEach(card => {
                    const title = card.querySelector('.card__title')?.textContent?.toLowerCase() || '';
                    const course = card.querySelector('.card__course')?.textContent?.toLowerCase() || '';
                    const topic = card.querySelector('.card__topic')?.textContent?.toLowerCase() || '';
                    const match = !query || title.includes(query) || course.includes(query) || topic.includes(query);
                    if (match) {
                        delete card.dataset.searchHidden;
                    } else {
                        card.dataset.searchHidden = 'true';
                    }
                });

                goToPage(1);
            }, 300);
        });
    }

    // ===================== NOTIFICATION READ/UNREAD (F38, F39) =====================
    document.querySelectorAll('.panel__notif-item').forEach((item, idx) => {
        // Mark first 3 as unread
        if (idx < 3) item.classList.add('panel__notif-item--unread');
        else item.classList.add('panel__notif-item--read');

        item.addEventListener('click', () => {
            item.classList.remove('panel__notif-item--unread');
            item.classList.add('panel__notif-item--read');
            updateNotifBadge();
        });
        item.style.cursor = 'pointer';
    });

    function updateNotifBadge() {
        const unreadCount = document.querySelectorAll('.panel__notif-item--unread').length;
        const badge = document.querySelector('.navbar__notif-badge');
        if (badge) {
            badge.textContent = unreadCount;
            badge.style.display = unreadCount > 0 ? '' : 'none';
        }
    }

    // ===================== UNSAVED CHANGES WARNING (F34) =====================
    let formDirty = false;
    document.querySelectorAll('.upload-form__input, .auth-field__input, .comment__input').forEach(input => {
        input.addEventListener('input', () => { formDirty = true; });
    });

    window.addEventListener('beforeunload', (e) => {
        if (formDirty) {
            e.preventDefault();
            e.returnValue = 'Kaydedilmemiş değişiklikleriniz var. Sayfadan ayrılmak istediğinize emin misiniz?';
        }
    });

    // Reset dirty flag on form submit
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', () => { formDirty = false; });
    });

    // ===================== CLOSE ALL MODALS ON ESCAPE =====================
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeProfileModal();
            closeMyNotesModal();
            closeEditNoteModal();
            closeDeleteConfirmModal();
            closeResetPasswordModal();
            closeEmailVerifyModal();
            closeAdminModal();
        }
    });

    // ===================== SCREEN READER ONLY CLASS =====================
    const style = document.createElement('style');
    style.textContent = `
        .sr-only {
            position: absolute;
            width: 1px;
            height: 1px;
            padding: 0;
            margin: -1px;
            overflow: hidden;
            clip: rect(0, 0, 0, 0);
            white-space: nowrap;
            border: 0;
        }
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-6px); }
            40% { transform: translateX(6px); }
            60% { transform: translateX(-4px); }
            80% { transform: translateX(4px); }
        }
    `;
    document.head.appendChild(style);

    // ===================== THEME TOGGLE (DARK / LIGHT MODE) =====================
    const themeToggleBtn = document.getElementById('themeToggleBtn');

    function getStoredTheme() {
        return localStorage.getItem('notebazaar_theme') || 'dark';
    }

    function applyTheme(theme, animate) {
        const html = document.documentElement;

        if (animate) {
            // Create the flash overlay
            const overlay = document.createElement('div');
            overlay.className = 'theme-transition-overlay';
            overlay.classList.add(
                theme === 'light'
                    ? 'theme-transition-overlay--to-light'
                    : 'theme-transition-overlay--to-dark'
            );
            document.body.appendChild(overlay);

            // Remove overlay after animation completes
            overlay.addEventListener('animationend', () => {
                overlay.remove();
            });
        }

        html.setAttribute('data-theme', theme);
        localStorage.setItem('notebazaar_theme', theme);

        // Update aria-label
        if (themeToggleBtn) {
            themeToggleBtn.setAttribute(
                'aria-label',
                theme === 'dark' ? 'Açık moda geç' : 'Koyu moda geç'
            );
        }
    }

    // Initialize theme on load
    const savedTheme = getStoredTheme();
    applyTheme(savedTheme, false);

    // Toggle on click
    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme') || 'dark';
            const next = current === 'dark' ? 'light' : 'dark';
            applyTheme(next, true);
        });
    }

    // ===================== TOOLS DRAWER =====================
    const toolsDrawer = {
        container: document.getElementById('toolsDrawer'),
        trigger: document.getElementById('toolsTrigger'),
        backdrop: document.getElementById('toolsBackdrop'),
        panel: document.getElementById('toolsPanel'),
        closeBtn: document.getElementById('toolsDrawerClose'),
        items: [],
    };

    if (toolsDrawer.panel) {
        toolsDrawer.items = Array.from(toolsDrawer.panel.querySelectorAll('.tools-drawer__item'));
    }

    let drawerState = {
        isOpen: false,
    };

    function openToolsDrawer() {
        drawerState.isOpen = true;
        toolsDrawer.container.classList.add('tools-drawer--open');
        toolsDrawer.panel.hidden = false;
    }

    function closeToolsDrawer() {
        drawerState.isOpen = false;
        toolsDrawer.container.classList.remove('tools-drawer--open');
        setTimeout(() => {
            if (!drawerState.isOpen) toolsDrawer.panel.hidden = true;
        }, 400); // Wait for CSS transition
    }

    function toggleToolsDrawer() {
        if (drawerState.isOpen) {
            closeToolsDrawer();
        } else {
            openToolsDrawer();
        }
    }

    if (toolsDrawer.trigger) {
        toolsDrawer.trigger.addEventListener('click', toggleToolsDrawer);
    }

    if (toolsDrawer.backdrop) {
        toolsDrawer.backdrop.addEventListener('click', closeToolsDrawer);
    }

    if (toolsDrawer.closeBtn) {
        toolsDrawer.closeBtn.addEventListener('click', closeToolsDrawer);
    }

    toolsDrawer.items.forEach(item => {
        item.addEventListener('click', () => {
            const action = item.dataset.action;
            handleToolsAction(action);
        });
    });

    function handleToolsAction(action) {
        closeToolsDrawer();

        switch (action) {
            case 'radio':
                openRadioPlayer();
                break;
            case 'pomodoro':
                openPomodoroWidget();
                break;
            case 'bookmarks':
                // Scroll to favorites panel if it exists
                const favPanel = document.querySelector('.panel');
                if (favPanel) {
                    favPanel.scrollIntoView({ behavior: 'smooth' });
                }
                showToast(t('toast_redirect_fav'), 'info');
                break;
            case 'settings':
                // Temporarily disabled theme toggle per user request
                showToast(t('toast_settings_soon'), 'info');
                break;
            case 'pets':
                if (window.openPetsModalFn) window.openPetsModalFn();
                break;
            case 'calculator':
                openCalculator();
                break;
            case 'todo':
                openTodoWidget();
                break;
            case 'stickynotes':
                openStickyManager();
                break;
        }
    }

    // Simple toast helper for radial menu actions
    function showToast(message, type) {
        const existing = document.querySelector('.radial-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = 'radial-toast';
        toast.style.cssText = `
            position: fixed;
            bottom: 100px;
            right: 24px;
            padding: 12px 20px;
            background: var(--color-bg-secondary);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-lg);
            color: var(--color-text-primary);
            font-size: var(--text-sm);
            font-family: var(--font-primary);
            box-shadow: var(--shadow-lg);
            z-index: 9999;
            animation: radialToastIn 0.4s var(--ease-spring);
            display: flex;
            align-items: center;
            gap: 8px;
        `;
        const iconName = type === 'info' ? 'info' : 'check_circle';
        toast.innerHTML = `<span class="material-icons-round" style="font-size:18px;color:var(--color-accent)">${iconName}</span> ${message}`;
        document.body.appendChild(toast);

        // Add animation keyframe if not exists
        if (!document.getElementById('radialToastStyle')) {
            const style = document.createElement('style');
            style.id = 'radialToastStyle';
            style.textContent = `
                @keyframes radialToastIn {
                    0% { opacity: 0; transform: translateY(10px) scale(0.95); }
                    100% { opacity: 1; transform: translateY(0) scale(1); }
                }
                @keyframes radialToastOut {
                    0% { opacity: 1; transform: translateY(0) scale(1); }
                    100% { opacity: 0; transform: translateY(10px) scale(0.95); }
                }
            `;
            document.head.appendChild(style);
        }

        setTimeout(() => {
            toast.style.animation = 'radialToastOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, 2500);
    }

    // Close drawer with Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && drawerState && drawerState.isOpen) {
            closeToolsDrawer();
        }
    });

    // ===================== SCIENTIFIC CALCULATOR =====================
    const calculatorWidget = document.getElementById('calculatorWidget');
    const calcDisplay = document.getElementById('calcDisplay');
    const calcExpression = document.getElementById('calcExpression');
    const calcSciPad = document.getElementById('calcSciPad');
    const calcModeBasic = document.getElementById('calcModeBasic');
    const calcModeScientific = document.getElementById('calcModeScientific');
    const calcModeIndicator = document.getElementById('calcModeIndicator');
    const calcAngleIndicator = document.getElementById('calcAngleIndicator');
    const calcRadDegBtn = document.getElementById('calcRadDeg');

    let calcValue = '0';
    let calcPrev = null;
    let calcOp = null;
    let calcExpStr = '';
    let calcIsScientific = true; // start in scientific mode
    let calcUseRadians = true;
    let calcLastResult = false; // track if display shows a result

    function openCalculator() {
        if (calculatorWidget) {
            // Reset any drag positioning so it opens at default spot
            calculatorWidget.style.top = '';
            calculatorWidget.style.left = '';
            calculatorWidget.style.bottom = '';
            calculatorWidget.style.right = '';
            calculatorWidget.style.animation = '';
            calculatorWidget.hidden = false;
        }
    }

    // --- Mode switching ---
    function setCalcMode(scientific) {
        calcIsScientific = scientific;
        if (scientific) {
            calculatorWidget.classList.add('calculator-widget--scientific');
            calcModeScientific.classList.add('calculator__mode-btn--active');
            calcModeBasic.classList.remove('calculator__mode-btn--active');
            calcModeIndicator.classList.add('calculator__mode-indicator--right');
        } else {
            calculatorWidget.classList.remove('calculator-widget--scientific');
            calcModeBasic.classList.add('calculator__mode-btn--active');
            calcModeScientific.classList.remove('calculator__mode-btn--active');
            calcModeIndicator.classList.remove('calculator__mode-indicator--right');
        }
    }

    if (calcModeBasic) {
        calcModeBasic.addEventListener('click', () => setCalcMode(false));
    }
    if (calcModeScientific) {
        calcModeScientific.addEventListener('click', () => setCalcMode(true));
    }

    // --- Factorial helper ---
    function factorial(n) {
        if (n < 0) return NaN;
        if (n === 0 || n === 1) return 1;
        if (n > 170) return Infinity;
        let result = 1;
        for (let i = 2; i <= n; i++) result *= i;
        return result;
    }

    // --- Angle conversion ---
    function toAngle(val) {
        return calcUseRadians ? val : (val * Math.PI / 180);
    }

    // --- Format display value ---
    function formatCalcValue(val) {
        if (val === 'Error' || val === 'NaN' || val === 'Infinity' || val === '-Infinity') return 'Hata';
        const num = parseFloat(val);
        if (isNaN(num)) return 'Hata';
        // Limit to 10 decimal places and remove trailing zeros
        if (Number.isInteger(num) && Math.abs(num) < 1e15) return num.toString();
        const formatted = parseFloat(num.toPrecision(12));
        return formatted.toString();
    }

    // --- Update display ---
    function updateCalcDisplay() {
        if (calcDisplay) calcDisplay.value = formatCalcValue(calcValue);
        if (calcExpression) calcExpression.textContent = calcExpStr;
    }

    // --- Handle scientific functions (operate on current value) ---
    function handleSciCalcInput(val) {
        const current = parseFloat(calcValue);

        switch (val) {
            case 'sin':
                calcExpStr += `sin(${calcValue})`;
                calcValue = String(Math.sin(toAngle(current)));
                calcLastResult = true;
                break;
            case 'cos':
                calcExpStr += `cos(${calcValue})`;
                calcValue = String(Math.cos(toAngle(current)));
                calcLastResult = true;
                break;
            case 'tan':
                calcExpStr += `tan(${calcValue})`;
                calcValue = String(Math.tan(toAngle(current)));
                calcLastResult = true;
                break;
            case 'ln':
                calcExpStr += `ln(${calcValue})`;
                calcValue = String(Math.log(current));
                calcLastResult = true;
                break;
            case 'log':
                calcExpStr += `log(${calcValue})`;
                calcValue = String(Math.log10(current));
                calcLastResult = true;
                break;
            case 'sqrt':
                calcExpStr += `√(${calcValue})`;
                calcValue = String(Math.sqrt(current));
                calcLastResult = true;
                break;
            case 'sq':
                calcExpStr += `(${calcValue})²`;
                calcValue = String(current * current);
                calcLastResult = true;
                break;
            case 'inv':
                if (current === 0) {
                    calcValue = 'Error';
                } else {
                    calcExpStr += `1/(${calcValue})`;
                    calcValue = String(1 / current);
                }
                calcLastResult = true;
                break;
            case 'abs':
                calcExpStr += `|${calcValue}|`;
                calcValue = String(Math.abs(current));
                calcLastResult = true;
                break;
            case 'fact':
                calcExpStr += `${calcValue}!`;
                const n = Math.floor(current);
                calcValue = String(factorial(n));
                calcLastResult = true;
                break;
            case 'PI':
                calcValue = String(Math.PI);
                calcLastResult = true;
                break;
            case 'E':
                calcValue = String(Math.E);
                calcLastResult = true;
                break;
            case 'pow':
                calcPrev = calcValue;
                calcExpStr += `${calcValue}^`;
                calcValue = '0';
                calcOp = 'pow';
                calcLastResult = false;
                break;
            case 'rad':
                calcUseRadians = !calcUseRadians;
                if (calcAngleIndicator) calcAngleIndicator.textContent = calcUseRadians ? 'RAD' : 'DEG';
                if (calcRadDegBtn) {
                    calcRadDegBtn.textContent = calcUseRadians ? 'RAD' : 'DEG';
                    calcRadDegBtn.classList.toggle('calc-btn--rad-active', !calcUseRadians);
                }
                return; // Don't update display for this
            case '(':
            case ')':
                // Parentheses just append to expression tracking
                calcExpStr += val;
                break;
            default:
                return;
        }

        updateCalcDisplay();
    }

    function handleCalcInput(val) {
        // Number or dot input
        if (val >= '0' && val <= '9' || val === '.') {
            if (calcLastResult) {
                // Starting fresh after a result
                calcValue = val === '.' ? '0.' : val;
                calcLastResult = false;
            } else if (calcValue === '0' && val !== '.') {
                calcValue = val;
            } else if (val === '.' && calcValue.includes('.')) {
                return; // prevent double dots
            } else {
                calcValue += val;
            }
        } else if (val === 'C') {
            calcValue = '0';
            calcPrev = null;
            calcOp = null;
            calcExpStr = '';
            calcLastResult = false;
        } else if (val === 'CE') {
            calcValue = '0';
            calcLastResult = false;
        } else if (['+', '-', '*', '/', '%'].includes(val)) {
            if (calcLastResult) calcLastResult = false;
            calcPrev = calcValue;
            const opSymbol = val === '*' ? '×' : val === '/' ? '÷' : val === '-' ? '−' : val;
            calcExpStr += `${calcValue} ${opSymbol} `;
            calcValue = '0';
            calcOp = val;
        } else if (val === '=') {
            if (calcPrev !== null && calcOp !== null) {
                const a = parseFloat(calcPrev);
                const b = parseFloat(calcValue);
                let res = 0;
                switch (calcOp) {
                    case '+': res = a + b; break;
                    case '-': res = a - b; break;
                    case '*': res = a * b; break;
                    case '/': res = b !== 0 ? a / b : 'Error'; break;
                    case '%': res = a % b; break;
                    case 'pow': res = Math.pow(a, b); break;
                }
                calcExpStr += `${calcValue} =`;
                calcValue = String(res);
                calcPrev = null;
                calcOp = null;
                calcLastResult = true;
            }
        } else if (val === 'Backspace') {
            if (calcLastResult) return; // don't backspace a result
            if (calcValue.length > 1 && calcValue !== 'Error') {
                calcValue = calcValue.slice(0, -1);
            } else {
                calcValue = '0';
            }
        }

        updateCalcDisplay();
    }

    if (calculatorWidget) {
        document.getElementById('calculatorClose')?.addEventListener('click', () => {
            calculatorWidget.hidden = true;
        });

        calculatorWidget.addEventListener('click', (e) => {
            if (e.target.classList.contains('calc-btn')) {
                const val = e.target.dataset.val;
                if (!val) return;

                // Scientific functions
                if (e.target.classList.contains('calc-btn--sci')) {
                    handleSciCalcInput(val);
                } else {
                    handleCalcInput(val);
                }

                // Button press animation
                e.target.style.transform = 'scale(0.92)';
                setTimeout(() => { e.target.style.transform = ''; }, 120);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (!calculatorWidget.hidden) {
                const key = e.key;
                let val = null;
                if (key >= '0' && key <= '9') val = key;
                else if (key === '.' || key === ',') val = '.';
                else if (['+', '-', '*', '/', '%'].includes(key)) val = key;
                else if (key === 'Enter' || key === '=') val = '=';
                else if (key === 'Escape') calculatorWidget.hidden = true;
                else if (key === 'Backspace') val = 'Backspace';
                else if (key === 'Delete') val = 'C';
                // Scientific keyboard shortcuts
                else if (key === 'p' && calcIsScientific) { handleSciCalcInput('PI'); return; }
                else if (key === 's' && calcIsScientific) { handleSciCalcInput('sin'); return; }
                else if (key === 'c' && calcIsScientific && !e.ctrlKey && !e.metaKey) { handleSciCalcInput('cos'); return; }
                else if (key === 't' && calcIsScientific) { handleSciCalcInput('tan'); return; }
                else if (key === 'l' && calcIsScientific) { handleSciCalcInput('ln'); return; }
                else if (key === 'r' && calcIsScientific) { handleSciCalcInput('sqrt'); return; }
                else if (key === '^' && calcIsScientific) { handleSciCalcInput('pow'); return; }
                else if (key === '!' && calcIsScientific) { handleSciCalcInput('fact'); return; }
                else if (key === '(' && calcIsScientific) { handleSciCalcInput('('); return; }
                else if (key === ')' && calcIsScientific) { handleSciCalcInput(')'); return; }
                
                if (val) {
                    e.preventDefault();
                    handleCalcInput(val);
                }
            }
        });

        // Initialize mode
        setCalcMode(true); // Start in scientific mode

        // --- Hold + Drag Mechanism ---
        const calcHeader = calculatorWidget.querySelector('.calculator__header');
        let calcDragState = {
            isDragging: false,
            startX: 0,
            startY: 0,
            offsetX: 0,
            offsetY: 0,
            hasMoved: false,
        };

        function calcDragStart(clientX, clientY) {
            const rect = calculatorWidget.getBoundingClientRect();
            calcDragState.startX = clientX;
            calcDragState.startY = clientY;
            calcDragState.offsetX = clientX - rect.left;
            calcDragState.offsetY = clientY - rect.top;
            calcDragState.isDragging = true;
            calcDragState.hasMoved = false;
        }

        function calcDragMove(clientX, clientY) {
            if (!calcDragState.isDragging) return;

            // Only start moving after a small threshold to distinguish click vs drag
            const dx = clientX - calcDragState.startX;
            const dy = clientY - calcDragState.startY;
            if (!calcDragState.hasMoved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;

            if (!calcDragState.hasMoved) {
                calcDragState.hasMoved = true;
                // Switch from bottom/right to top/left positioning
                const rect = calculatorWidget.getBoundingClientRect();
                calculatorWidget.style.bottom = 'auto';
                calculatorWidget.style.right = 'auto';
                calculatorWidget.style.top = rect.top + 'px';
                calculatorWidget.style.left = rect.left + 'px';
                calculatorWidget.classList.add('calculator--dragging');
            }

            let newX = clientX - calcDragState.offsetX;
            let newY = clientY - calcDragState.offsetY;

            // Clamp within viewport
            const w = calculatorWidget.offsetWidth;
            const h = calculatorWidget.offsetHeight;
            newX = Math.max(0, Math.min(window.innerWidth - w, newX));
            newY = Math.max(0, Math.min(window.innerHeight - h, newY));

            calculatorWidget.style.left = newX + 'px';
            calculatorWidget.style.top = newY + 'px';
        }

        function calcDragEnd() {
            if (calcDragState.hasMoved) {
                calculatorWidget.classList.remove('calculator--dragging');
                // Prevent the open animation from replaying after drag
                calculatorWidget.style.animation = 'none';
            }
            calcDragState.isDragging = false;
            calcDragState.hasMoved = false;
        }

        if (calcHeader) {
            // Mouse events
            calcHeader.addEventListener('mousedown', (e) => {
                // Don't drag if clicking close/back buttons
                if (e.target.closest('.calculator__close') || e.target.closest('.widget__back')) return;
                e.preventDefault();
                calcDragStart(e.clientX, e.clientY);
            });

            document.addEventListener('mousemove', (e) => {
                if (calcDragState.isDragging) {
                    e.preventDefault();
                    calcDragMove(e.clientX, e.clientY);
                }
            });

            document.addEventListener('mouseup', () => {
                if (calcDragState.isDragging) {
                    calcDragEnd();
                }
            });

            // Touch events for mobile
            calcHeader.addEventListener('touchstart', (e) => {
                if (e.target.closest('.calculator__close') || e.target.closest('.widget__back')) return;
                const touch = e.touches[0];
                calcDragStart(touch.clientX, touch.clientY);
            }, { passive: true });

            document.addEventListener('touchmove', (e) => {
                if (calcDragState.isDragging) {
                    const touch = e.touches[0];
                    calcDragMove(touch.clientX, touch.clientY);
                    if (calcDragState.hasMoved) e.preventDefault();
                }
            }, { passive: false });

            document.addEventListener('touchend', () => {
                if (calcDragState.isDragging) {
                    calcDragEnd();
                }
            });
        }


    }

    // ===================== LOFI STUDY RADIO =====================
    const radio = {
        widget: document.getElementById('radioWidget'),
        fab: document.getElementById('radioFab'),
        player: document.getElementById('radioPlayer'),
        closeBtn: document.getElementById('radioClose'),
        playBtn: document.getElementById('radioPlayBtn'),
        playIcon: document.getElementById('radioPlayIcon'),
        muteBtn: document.getElementById('radioMuteBtn'),
        volIcon: document.getElementById('radioVolIcon'),
        volSlider: document.getElementById('radioVolSlider'),
        stationName: document.getElementById('radioStationName'),
        stationDesc: document.getElementById('radioStationDesc'),
        liveBadge: document.getElementById('radioLiveBadge'),
        listeners: document.getElementById('radioListeners'),
        listenerCount: document.getElementById('radioListenerCount'),
        stationsContainer: document.getElementById('radioStations'),
    };

    // Free internet radio stations — lofi & chill, truly shared live streams
    const STATIONS = {
        coderadio: {
            name: 'Lofi Beats',
            url: 'https://coderadio-admin-v2.freecodecamp.org/listen/coderadio/radio.mp3',
        },
        sleepingpill: {
            name: 'Deep Focus',
            url: 'https://radio.stereoscenic.com/asp-s',
        },
        dinamosleep: {
            name: 'Dinamo Zen',
            url: 'https://channels.dinamo.fm/sleep-mp3',
        },
        ambient: {
            name: 'Ambient',
            url: 'https://streams.radio.co/s0aa1e6f4a/listen',
        },
    };

    let radioAudio = null;
    let audioGeneration = 0; // prevents stale event handlers from old audio instances
    let radioState = {
        isPlaying: false,
        isOpen: false,
        currentStation: localStorage.getItem('notebazaar_radio_station') || 'coderadio',
        volume: parseFloat(localStorage.getItem('notebazaar_radio_volume') ?? 0.4),
        isMuted: false,
        prevVolume: 0.4,
    };

    // --- Open / Close ---
    function openRadioPlayer() {
        radioState.isOpen = true;
        radio.widget.classList.add('radio--open');
        radio.player.hidden = false;
        // Re-trigger animation
        radio.player.style.animation = 'none';
        radio.player.offsetHeight;
        radio.player.style.animation = '';
    }

    function closeRadioPlayer() {
        radioState.isOpen = false;
        radio.widget.classList.remove('radio--open');
        radio.player.hidden = true;
    }

    // FAB is now gone — radio opens from radial menu
    if (radio.closeBtn) {
        radio.closeBtn.addEventListener('click', closeRadioPlayer);
    }

    // Sync tools drawer pulse/active state with radio playing
    function syncDrawerWithRadio(isPlaying) {
        if (!toolsDrawer.container) return;
        toolsDrawer.container.classList.toggle('tools-drawer--radio-playing', isPlaying);

        // Mark the radio item as active
        const radioItem = document.getElementById('toolsItemRadio');
        if (radioItem) {
            radioItem.classList.toggle('tools-drawer__item--active', isPlaying);
        }

        // Also animate drawer trigger
        if (toolsDrawer && toolsDrawer.trigger) {
            const icon = toolsDrawer.trigger.querySelector('.tools-drawer__trigger-icon');
            if (icon) {
                icon.textContent = isPlaying ? 'radio' : 'widgets';
            }
        }
    }

    // --- Play / Pause ---
    function createAudio(stationKey) {
        const station = STATIONS[stationKey];
        if (!station) return;

        // Destroy previous audio
        if (radioAudio) {
            radioAudio.pause();
            radioAudio.src = '';
            radioAudio.load();
            radioAudio = null;
        }

        // Increment generation so old event handlers become no-ops
        const gen = ++audioGeneration;
        let hasConnected = false;

        radioAudio = new Audio();
        radioAudio.volume = radioState.isMuted ? 0 : radioState.volume;
        radioAudio.src = station.url;

        radioAudio.addEventListener('playing', () => {
            if (gen !== audioGeneration) return; // stale
            hasConnected = true;
            radio.liveBadge.hidden = false;
            radio.listeners.hidden = false;
            radio.stationDesc.textContent = '';
            // Ensure UI matches playing state
            radioState.isPlaying = true;
            radio.playIcon.textContent = 'pause';
            radio.widget.classList.add('radio--playing');
            syncDrawerWithRadio(true);
            simulateListeners();
        });

        // Only treat as a real error if we never connected at all
        radioAudio.addEventListener('error', () => {
            if (gen !== audioGeneration) return; // stale
            if (!hasConnected && radioState.isPlaying) {
                radio.stationDesc.textContent = '';
                radio.liveBadge.hidden = true;
                radioState.isPlaying = false;
                radio.playIcon.textContent = 'play_arrow';
                radio.widget.classList.remove('radio--playing');
                syncDrawerWithRadio(false);
            }
        });
    }

    function stopRadio() {
        if (radioAudio) {
            radioAudio.pause();
            radioAudio.src = '';
            radioAudio.load();
            radioAudio = null;
        }
        radioState.isPlaying = false;
        radio.playIcon.textContent = 'play_arrow';
        radio.widget.classList.remove('radio--playing');
        syncDrawerWithRadio(false);
        radio.liveBadge.hidden = true;
        radio.listeners.hidden = true;
        const station = STATIONS[radioState.currentStation];
        if (station) radio.stationDesc.textContent = '';
    }

    function playRadio() {
        radio.stationDesc.textContent = 'Bağlanıyor...';
        createAudio(radioState.currentStation);
        if (radioAudio) {
            radioAudio.play().catch(() => {
                radio.stationDesc.textContent = '';
                radioState.isPlaying = false;
                radio.playIcon.textContent = 'play_arrow';
                radio.widget.classList.remove('radio--playing');
                syncDrawerWithRadio(false);
            });
        }
        radioState.isPlaying = true;
        radio.playIcon.textContent = 'pause';
        radio.widget.classList.add('radio--playing');
        syncDrawerWithRadio(true);
    }

    function togglePlay() {
        if (radioState.isPlaying) {
            stopRadio();
        } else {
            playRadio();
        }
    }

    if (radio.playBtn) {
        radio.playBtn.addEventListener('click', togglePlay);
    }

    // --- Station Switching ---
    function switchStation(stationKey) {
        if (!STATIONS[stationKey]) return;
        if (stationKey === radioState.currentStation && radioState.isPlaying) return;

        radioState.currentStation = stationKey;
        localStorage.setItem('notebazaar_radio_station', stationKey);

        const station = STATIONS[stationKey];
        radio.stationName.textContent = station.name;

        // Update active button
        radio.stationsContainer.querySelectorAll('.radio__station-btn').forEach(btn => {
            btn.classList.toggle('radio__station-btn--active', btn.dataset.station === stationKey);
        });

        // Always start playing the selected station
        radio.stationDesc.textContent = 'Bağlanıyor...';
        createAudio(stationKey);
        if (radioAudio) {
            radioAudio.play().catch(() => {});
        }
        radioState.isPlaying = true;
        radio.playIcon.textContent = 'pause';
        radio.widget.classList.add('radio--playing');
        syncDrawerWithRadio(true);
    }

    if (radio.stationsContainer) {
        radio.stationsContainer.addEventListener('click', (e) => {
            const btn = e.target.closest('.radio__station-btn');
            if (btn && btn.dataset.station) {
                switchStation(btn.dataset.station);
            }
        });
    }

    // --- Volume ---
    function updateVolume(val) {
        radioState.volume = val;
        radioState.isMuted = val === 0;
        localStorage.setItem('notebazaar_radio_volume', val);

        if (radioAudio) {
            // Lower radio volume to 35% of its normal max to let ambient sounds shine
            radioAudio.volume = val * 0.35;
        }

        // Update icon
        if (val === 0) {
            radio.volIcon.textContent = 'volume_off';
        } else if (val < 0.4) {
            radio.volIcon.textContent = 'volume_down';
        } else {
            radio.volIcon.textContent = 'volume_up';
        }

        // Update slider fill gradient
        const percent = val * 100;
        radio.volSlider.style.background = `linear-gradient(to right, var(--color-accent) 0%, var(--color-accent) ${percent}%, var(--color-surface-3) ${percent}%, var(--color-surface-3) 100%)`;
    }

    if (radio.volSlider) {
        // Initialize slider value and fill
        radio.volSlider.value = radioState.volume * 100;
        updateVolume(radioState.volume);

        radio.volSlider.addEventListener('input', (e) => {
            const val = parseInt(e.target.value, 10) / 100;
            updateVolume(val);
        });
    }

    if (radio.muteBtn) {
        radio.muteBtn.addEventListener('click', () => {
            if (radioState.isMuted) {
                // Unmute
                const restoreVol = radioState.prevVolume || 0.4;
                radio.volSlider.value = restoreVol * 100;
                updateVolume(restoreVol);
            } else {
                // Mute
                radioState.prevVolume = radioState.volume;
                radio.volSlider.value = 0;
                updateVolume(0);
            }
        });
    }

    // --- Simulated Listener Count (for shared radio feel) ---
    function simulateListeners() {
        // Generate a deterministic but time-varying listener count
        // Based on hour of day to feel realistic
        const hour = new Date().getHours();
        // More listeners during study hours (evening/night)
        let base;
        if (hour >= 20 || hour < 3) base = 180; // Late night study
        else if (hour >= 15 && hour < 20) base = 140; // Afternoon/evening
        else if (hour >= 9 && hour < 15) base = 90; // Daytime
        else base = 45; // Early morning

        // Add some randomness
        const count = base + Math.floor(Math.random() * 40) - 20;
        radio.listenerCount.textContent = Math.max(12, count);
    }

    // Initialize station display
    if (radio.stationName) {
        const initialStation = STATIONS[radioState.currentStation];
        if (initialStation) {
            radio.stationName.textContent = initialStation.name;
            radio.stationDesc.textContent = '';
        }

        // Highlight correct station button
        radio.stationsContainer?.querySelectorAll('.radio__station-btn').forEach(btn => {
            btn.classList.toggle('radio__station-btn--active', btn.dataset.station === radioState.currentStation);
        });
    }

    // ===================== AMBIENT SOUND MIXER =====================
    const AMBIENT_SOUNDS = {
        rain: {
            url: 'https://raw.githubusercontent.com/karthiknvd/noctune/main/sounds/rain.mp3',
            label: 'Yağmur',
        },
        fireplace: {
            url: 'https://raw.githubusercontent.com/karthiknvd/noctune/main/sounds/campfire.mp3',
            label: 'Şömine',
        },
        wind: {
            url: 'https://raw.githubusercontent.com/karthiknvd/noctune/main/sounds/wind.mp3',
            label: 'Rüzgar',
        },
        birds: {
            url: 'https://raw.githubusercontent.com/karthiknvd/noctune/main/sounds/forest.mp3',
            label: 'Kuşlar',
        },
        thunder: {
            url: 'https://raw.githubusercontent.com/karthiknvd/noctune/main/sounds/thunder.mp3',
            label: 'Fırtına',
        },
        train: {
            url: 'https://raw.githubusercontent.com/karthiknvd/noctune/main/sounds/train.mp3',
            label: 'Tren',
        },
    };

    const ambientAudioMap = {}; // sfxKey -> Audio
    const ambientVolMap = {};   // sfxKey -> base volume (0 to 1) from slider
    const ambientContainer = document.getElementById('radioAmbient');

    if (ambientContainer) {
        const ambientItems = ambientContainer.querySelectorAll('.radio__ambient-item');

        ambientItems.forEach(item => {
            const btn = item.querySelector('.radio__ambient-btn');
            const slider = item.querySelector('.radio__ambient-vol');
            
            if (!btn || !slider) return;
            
            const sfxKey = btn.dataset.sfx;

            // Handle button click
            btn.addEventListener('click', () => {
                if (!sfxKey || !AMBIENT_SOUNDS[sfxKey]) return;

                if (ambientAudioMap[sfxKey]) {
                    // Stop this sound
                    ambientAudioMap[sfxKey].pause();
                    ambientAudioMap[sfxKey].src = '';
                    ambientAudioMap[sfxKey] = null;
                    delete ambientAudioMap[sfxKey];
                    btn.classList.remove('radio__ambient-btn--active');
                    slider.hidden = true;
                } else {
                    // Start this sound
                    const audio = new Audio();
                    audio.src = AMBIENT_SOUNDS[sfxKey].url;
                    audio.loop = true;
                    
                    // Initialize base volume from slider
                    ambientVolMap[sfxKey] = parseFloat(slider.value) || 0.5;
                    
                    // Actual volume is base volume scaled by master radio volume (boosted to be louder than music)
                    audio.volume = Math.min(1.0, ambientVolMap[sfxKey] * radioState.volume * 2.0);
                    
                    audio.play().catch(e => {
                        console.error('Ambient playback failed:', e);
                        btn.classList.remove('radio__ambient-btn--active');
                        slider.hidden = true;
                    });
                    
                    ambientAudioMap[sfxKey] = audio;
                    btn.classList.add('radio__ambient-btn--active');
                    slider.hidden = false;
                }
            });
            
            // Handle slider change
            slider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                ambientVolMap[sfxKey] = val;
                
                if (ambientAudioMap[sfxKey]) {
                    ambientAudioMap[sfxKey].volume = Math.min(1.0, val * radioState.volume * 2.0);
                }
            });
        });
    }

    // Update ambient volumes when master radio volume changes
    const origUpdateVolume = updateVolume;
    updateVolume = function(val) {
        origUpdateVolume(val);
        // Adjust ambient volumes proportionally to their individual base volumes, boosted
        Object.keys(ambientAudioMap).forEach(sfxKey => {
            const audio = ambientAudioMap[sfxKey];
            if (audio && ambientVolMap[sfxKey] !== undefined) {
                audio.volume = Math.min(1.0, ambientVolMap[sfxKey] * val * 2.0);
            }
        });
    };

    // ===================== APPEARANCE MODAL & SCREEN PETS =====================
    const petsBtnDummy = document.getElementById('petsBtnDummy');
    const petsModalOverlay = document.getElementById('petsModalOverlay');
    const petsModalClose = document.getElementById('petsModalClose');
    const petsModalSaveBtn = document.getElementById('petsModalSaveBtn');
    const petSelect = document.getElementById('petSelect');
    const petContainer = document.getElementById('petContainer');

    function openPetsModal() {
        if (!petsModalOverlay) return;
        let savedPets = [];
        try {
            savedPets = JSON.parse(localStorage.getItem('notebazaar_pets')) || [];
        } catch(e) {}
        document.querySelectorAll('input[name="petSelection"]').forEach(cb => {
            cb.checked = savedPets.includes(cb.value);
        });
        petsModalOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    window.openPetsModalFn = openPetsModal;
    function closePetsModal() {
        if (petsModalOverlay) {
            petsModalOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    if (petsBtnDummy) {
        petsBtnDummy.addEventListener('click', () => {
            if (userDropdown) userDropdown.hidden = true;
            openPetsModal();
        });
    }

    if (petsModalClose) petsModalClose.addEventListener('click', closePetsModal);
    if (petsModalOverlay) petsModalOverlay.addEventListener('click', (e) => { if (e.target === petsModalOverlay) closePetsModal(); });

    if (petsModalSaveBtn) {
        petsModalSaveBtn.addEventListener('click', () => {
            const selectedPets = Array.from(document.querySelectorAll('input[name="petSelection"]:checked')).map(cb => cb.value);
            localStorage.setItem('notebazaar_pets', JSON.stringify(selectedPets));
            closePetsModal();
            showAuthToast(t('toast_pets_saved'));
            initScreenPets();
        });
    }

    // --- Screen Pet Logic ---
    const PET_GIFS = {
        'dog': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/dog/brown_walk_8fps.gif',
        'fox': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/fox/red_walk_8fps.gif',
        'cat': 'data:image/gif;base64,R0lGODlhIAAgAIMAAAAAAGFhcgAAAENDT////ycnNlNTWpWcfIw/XQAAAAAAAAAAAAAAAAAAAAAAAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQJDwAAACwAAAAAIAAgAAAI/wABCBxIsKDBgwgTKlzIcKAAgw8bJhQwIKJDixILCiBQ0eGAjhkJCghAgKOAkxQ/Ysw4kkCAkQFiolwpEWbMAAUK3MRZICQAmzuDvvQJ9GVRoyGBCjhwMujJpDc3MmUalQBNhTaXThVgIICBpVcn7pwZAIFZpCyF7kQQlWjMnDmjvu25cObJrm9hUoRJF2FTnThfGjBQYPDJjxXD/rQJGLBduxMFAA5MeWdJq3Xf4lV787Lin4ULoOTc2fNEwhaPBjUd2SFpy581Or3sUmaAAWmjJrY69mPN3rgfZvXdcDhu1zIRF9d9/GfMrwCUM+Sa3OFg6NGl172OESVBxM2xPgT1KTAgACH5BAkPAAAALAIAAAAcACAAgwAAAGFhcQAAAENDT////ycnNlNTWpWcfIw/XQAAAAAAAAAAAAAAAAAAAAAAAAAAAAj8AAEIHEiwoICCAA4iXGhwgMKBAh4yRCggAAGHEAdgnEjRIoGIIDVu5AgxQICKJk2ClMgRZcoABQq8jElSoMuXOE/WTIgzYs6INW8KOODzJVCSLgUQIEo0pVKWC5MeYCrAQAADQ6F2dAoyAIKvJ7UazPkSgdOdVWHGlKnSJM2gVt2iFODQLdqqBgoYwEpX49GJIGWuHCzWZkS2bE0SWFzYcEqZiRUzBiwgcWSciz9SRKmXbM7JBCtfLVDUc0rQEPMevWlas8GHrE035tkzc0+kPR1mFtrSqMiQSXs7FSnw91mGwQEQJ562cFqdxUVqTLi3MV6sCJnPTvh3p8CAACH5BAkPAAAALAIAAQAcAB8AgwAAAGFhcQAAAENDTycnNv///1NTWpWcfIw/XQAAAAAAAAAAAAAAAAAAAAAAAAAAAAj3AAEIHEiwIAABBhEaXFhQwACFAh1CZJiwwICHAjJefEgxYYACBQQEGBkgY8aODUeKJMmyJMqILUcSIMBy5suVMWNOZIiTZEadN1sKOPCT5c6FPQUUIErU51GPPg8wFWAggIGTQZ3+RMDVZdacARCofHmwaoCZM32eJUC2LEkCKyWevWnSgAECdjVefHrQ5EqafgM/LSqzMEmQfPuerbmYJWKkf802jgkyZEOadwmDHfmYIFW4CntuttxwomiwiQeKVlrZKMrVlRHjTLwao8m9Pnm63ihw42zdYwHw5u3Wa0OzEC8KVw7T+PG8A5UTpwodcmrVWAEEBAAh+QQJDwAAACwDAAIAGwAeAIMAAABhYXEAAABDQ08nJzZTU1r///+VnHyMP10AAAAAAAAAAAAAAAAAAAAAAAAAAAAI8gABCBxIsKCAggAOIlxIUMAAhQIdQmRo0MCAhwIyXnxI0WAAAwYEBBgZIGPGjg1HiiTJsiTKhC1HEiDAcibKlTFjTlyIk2RGnTdbCjjwk+VOhD0FGCBK1OdRjz4PMBVQIECBk0Gd/kTA1WXWnAEQqKRokqrMmTRVBrBpMGNaAmZlrpS4tiHOtyULFCCgV+PFiQLSrpWptazJlHx75gT5VGRixTFBhjRIEy5MsCQZG9yrEPLio1gvYx45uWNSyQaMfi35kDHOpyl9Dkjo8OFYskYvCtz4muHKq7U36hYNWu/VgcJnD4wLOvTu4Q2Nw365PHRAACH5BAkPAAAALAIAAQAcAB8AgwAAAGFhcQAAAP///ycnNkNDT1NTWpWcfIw/XQAAAAAAAAAAAAAAAAAAAAAAAAAAAAj8AAEIHEiwoICCAg8iXEhQQAEBChM+ZMhQQIABBR5CdJgxIsWBFgcMsBig5EaPHwGQJFmypcmUCV22JEDAJU2YLGXqRLkwp0mfAXgi9CngAESZQg26FDDAqNGWEHEuPeBUgIEABqJKhboxAIKvQWGq1OkSwUucVwPQpAlVLYGKJ4OmVbvyoVqDR2uqNWnAAIG+EDNOBJlTr96gJxM3VJt1r2OXIkf2LEngKNmWkSU3rJl17GXMIlFarRzzc8nIPLV6No16a1CROjWnzAkRNlSxq8NCnJtU6W2Bds9+JAr8Ie/ZWAEXKL66d8KsgZcDkK7yqvOEAwUPBYx7Ns+AACH5BAkPAAAALAIAAAAcACAAgwAAAGFhcQAAAENDT////ycnNlNTWpWcfIw/XQAAAAAAAAAAAAAAAAAAAAAAAAAAAAj/AAEIHEiwoICCAg8iXEhQwAABChM+ZMhQQAACAx5CdJgxIsWBFgkQsBig5EaPHwGQJFmyZQCUFFm2LFDAJc2UCV3qdAlzocyXP4HilCngAESdEIe2FEDAqNGlI5WaPOBUgIEABor2NMjyZAAEYIVK3fl1KU6VV2nSXFryZsqNVwMUWPmwLcKTEGu+NFDAQFaOGrnObLsU78a7cgfrdSlSZE+LfSGTLdk4qsG2RydTboxSQM2sKjVv5tyQr8KgOyt3johap+q3ojc7hM24Mc+MAz7WLTzydkbdRFV2FYibYkezaE0CKG68Y9zTyn/r/m3V70GrL88Sp54UrXXtHw8jAgwIACH5BAkPAAAALAEAAQAdAB8AgwAAAGFhcQAAAENDT////ycnNlNTWpWcfIw/XQAAAAAAAAAAAAAAAAAAAAAAAAAAAAj/AAEIHEiwIAABBhEaXJhwgMKBAh4yZCiAgEOIAy5OXCggAAGLESNm1LiRYEcCAToGWBlSYsmDK2MWKBDTwMyXAlXG3LnT5USdLIEGxQlUwIGIPCMSjVnx6FGmBHxyZHrAqQADAQwYlZqwZ8gACMKm5FpQKE8ETHEexDpzJtOVN4lihatSgEO4FFvmNGCTr8iMShOqpDl2bEu9gncSJrzyo2OpSBlL5uk4atcABZAq5umxskQBNLXC5EzZs0mbCs2SNm3yoerVUQeUNOuYcsbZnCsWDTBy4920mlMK7M0QcM+caYffXjjyKsvRz5XLZn5bZ8S5LokbbM7X71W/asuGBcwZeGFAADs=',
        'crab': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/crab/red_walk_8fps.gif',
        'snake': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/snake/green_walk_8fps.gif',
        'duck': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/rubber-duck/yellow_walk_8fps.gif',
        'totoro': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/totoro/gray_walk_8fps.gif',
        'chicken': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/chicken/white_walk_8fps.gif',
        'horse': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/horse/brown_walk_8fps.gif',
        'monkey': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/monkey/gray_walk_8fps.gif',
        'panda': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/panda/black_walk_8fps.gif',
        'turtle': 'https://raw.githubusercontent.com/tonybaloney/vscode-pets/main/media/turtle/green_walk_8fps.gif'
    };

    let currentPetInstances = [];

    class ScreenPet {
        constructor(type) {
            this.type = type;
            this.element = document.createElement('img');
            this.element.className = 'screen-pet screen-pet--walking';
            this.element.src = PET_GIFS[type] || PET_GIFS['dog'];
            this.element.alt = type;
            this.element.style.height = '48px';
            this.element.style.imageRendering = 'pixelated';
            
            this.x = 5 + Math.random() * 80; // percentages
            this.direction = Math.random() > 0.5 ? 1 : -1; 
            this.speed = 0.2 + Math.random() * 0.3; 
            this.isWalking = true;
            
            this.element.style.left = `${this.x}%`;
            this.element.style.setProperty('--pet-scale-x', this.direction);
            
            if (petContainer) petContainer.appendChild(this.element);
            
            this.interval = setInterval(() => this.update(), 100);
        }

        update() {
            // Chance to stop walking (1% per tick)
            if (this.isWalking && Math.random() < 0.01) {
                this.isWalking = false;
                this.element.classList.remove('screen-pet--walking');
                // Idle for a short random time (0.5s to 2.5s)
                setTimeout(() => {
                    if (!this.element.parentNode) return; // if destroyed
                    this.isWalking = true;
                    this.element.classList.add('screen-pet--walking');
                    if (Math.random() < 0.3) {
                        this.flipDirection();
                    }
                }, 500 + Math.random() * 2000);
            }

            if (this.isWalking) {
                this.x += this.speed * this.direction;
                
                if (this.x <= 2) {
                    this.x = 2;
                    this.flipDirection();
                } else if (this.x >= 95) {
                    this.x = 95;
                    this.flipDirection();
                }
                
                this.element.style.left = `${this.x}%`;
            }
        }

        flipDirection() {
            this.direction *= -1;
            this.element.style.setProperty('--pet-scale-x', this.direction);
        }

        destroy() {
            clearInterval(this.interval);
            this.element.remove();
        }
    }

    function initScreenPets() {
        let savedPets = [];
        try {
            savedPets = JSON.parse(localStorage.getItem('notebazaar_pets')) || [];
        } catch(e) {}
        
        currentPetInstances.forEach(p => p.destroy());
        currentPetInstances = [];

        savedPets.forEach(petType => {
            if (PET_GIFS[petType]) {
                currentPetInstances.push(new ScreenPet(petType));
            }
        });
    }

    // Initialize pet on load
    initScreenPets();

    // ===================== WIDGET BACK BUTTONS =====================
    const backButtons = document.querySelectorAll('.widget__back');
    backButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const widgetType = btn.dataset.widget;
            
            // Close the respective widget
            if (widgetType === 'calculator') {
                const calcWidget = document.getElementById('calculatorWidget');
                if (calcWidget) calcWidget.hidden = true;
            } else if (widgetType === 'radio') {
                closeRadioPlayer();
            } else if (widgetType === 'pomodoro') {
                closePomodoroWidget();
            } else if (widgetType === 'todo') {
                closeTodoWidget();
            } else if (widgetType === 'stickynotes') {
                closeStickyManager();
            }
            
            // Re-open the tools drawer
            openToolsDrawer();
        });
    });

    // ===================== POMODORO WIDGET =====================
    const pomodoro = {
        widget: document.getElementById('pomodoroWidget'),
        closeBtn: document.getElementById('pomodoroClose'),
        timeDisplay: document.getElementById('pomodoroTime'),
        statusDisplay: document.getElementById('pomodoroStatus'),
        modeBtns: document.querySelectorAll('.pomodoro__mode-btn'),
        resetBtn: document.getElementById('pomodoroReset'),
        toggleBtn: document.getElementById('pomodoroToggle'),
        toggleIcon: document.getElementById('pomodoroToggleIcon'),
    };

    let pomodoroState = {
        mode: 'focus', // focus, shortBreak, longBreak
        timeLeft: 25 * 60, // in seconds
        isRunning: false,
        timerId: null
    };

    const POMODORO_DURATIONS = {
        focus: 25 * 60,
        shortBreak: 5 * 60,
        longBreak: 15 * 60,
        custom: 25 * 60
    };

    const getPomodoroLabel = (mode) => {
        return t('timer_status_' + mode) || '';
    };

    function playPomodoroAlert() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioContext();
            
            // Repeat 3 times
            for (let i = 0; i < 3; i++) {
                const startTime = ctx.currentTime + (i * 2.5); // 2.5s interval between start of each chime

                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gainNode = ctx.createGain();
                
                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(523.25, startTime); // C5
                osc1.frequency.exponentialRampToValueAtTime(1046.50, startTime + 0.5); // C6
                
                osc2.type = 'triangle';
                osc2.frequency.setValueAtTime(659.25, startTime); // E5
                osc2.frequency.exponentialRampToValueAtTime(1318.51, startTime + 0.5); // E6
                
                gainNode.gain.setValueAtTime(0, startTime);
                gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.1);
                gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 2.0);
                
                osc1.connect(gainNode);
                osc2.connect(gainNode);
                gainNode.connect(ctx.destination);
                
                osc1.start(startTime);
                osc2.start(startTime);
                osc1.stop(startTime + 2.0);
                osc2.stop(startTime + 2.0);
            }
            
            // Visual alert
            if (pomodoro.widget) {
                pomodoro.widget.classList.add('pomodoro-widget--alert');
                setTimeout(() => pomodoro.widget.classList.remove('pomodoro-widget--alert'), 7500);
            }
            
            // Visual alert on main page trigger
            if (toolsDrawer && toolsDrawer.trigger) {
                toolsDrawer.trigger.classList.add('tools-trigger--pomodoro-alert');
                setTimeout(() => toolsDrawer.trigger.classList.remove('tools-trigger--pomodoro-alert'), 7500);
            }
            
            showToast(t('toast_timer_done'), 'success');
        } catch(e) {
            console.log("Audio not supported");
            showToast(t('toast_timer_done_short'), 'success');
        }
    }

    function openPomodoroWidget() {
        if (!pomodoro.widget) return;
        // Reset any drag positioning so it opens at default spot
        pomodoro.widget.style.top = '';
        pomodoro.widget.style.left = '';
        pomodoro.widget.style.bottom = '';
        pomodoro.widget.style.right = '';
        pomodoro.widget.hidden = false;
    }

    function closePomodoroWidget() {
        if (!pomodoro.widget) return;
        pomodoro.widget.hidden = true;
    }

    if (pomodoro.closeBtn) {
        pomodoro.closeBtn.addEventListener('click', closePomodoroWidget);
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updatePomodoroDisplay() {
        if (pomodoro.timeDisplay) {
            pomodoro.timeDisplay.textContent = formatTime(pomodoroState.timeLeft);
            
            // Update the document title if available
            if (pomodoroState.isRunning) {
                document.title = `(${formatTime(pomodoroState.timeLeft)}) NoteBazaar`;
            } else {
                document.title = 'NoteBazaar - Öğrenci Not Platformu';
            }
        }
    }

    const pomodoroCustomInput = document.getElementById('pomodoroCustomInput');
    const pomodoroModes = document.getElementById('pomodoroModes');
    const pomodoroCustomMin = document.getElementById('pomodoroCustomMin');
    const pomodoroCustomSubmit = document.getElementById('pomodoroCustomSubmit');
    const pomodoroCustomCancel = document.getElementById('pomodoroCustomCancel');

    function applyPomodoroMode(mode) {
        // Stop timer
        if (pomodoroState.isRunning) {
            togglePomodoroTimer();
        }

        pomodoroState.mode = mode;
        pomodoroState.timeLeft = POMODORO_DURATIONS[mode];
        
        // Update UI
        if (pomodoro.statusDisplay) {
            pomodoro.statusDisplay.textContent = getPomodoroLabel(mode);
        }
        
        pomodoro.modeBtns.forEach(btn => {
            if (btn.dataset.mode === mode) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        updatePomodoroDisplay();
    }

    function setPomodoroMode(mode) {
        // Highlight the clicked button immediately
        pomodoro.modeBtns.forEach(btn => {
            if (btn.dataset.mode === mode) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        if (mode === 'custom') {
            pomodoroCustomInput.hidden = false;
            pomodoroCustomMin.focus();
            return;
        }

        pomodoroCustomInput.hidden = true;
        applyPomodoroMode(mode);
    }

    if (pomodoroCustomSubmit) {
        pomodoroCustomSubmit.addEventListener('click', () => {
            const minsStr = pomodoroCustomMin.value;
            const parsedMins = parseInt(minsStr, 10);
            if (isNaN(parsedMins) || parsedMins <= 0 || parsedMins > 999) {
                showToast(t('toast_invalid_time'), 'error');
                return;
            }
            POMODORO_DURATIONS.custom = parsedMins * 60;
            
            pomodoroCustomInput.hidden = true;
            
            applyPomodoroMode('custom');
        });
    }

    if (pomodoroCustomCancel) {
        pomodoroCustomCancel.addEventListener('click', () => {
            pomodoroCustomInput.hidden = true;
            
            // Revert active button to the current running mode
            pomodoro.modeBtns.forEach(btn => {
                if (btn.dataset.mode === pomodoroState.mode) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
        });
    }

    if (pomodoro.modeBtns) {
        pomodoro.modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                setPomodoroMode(btn.dataset.mode);
            });
        });
    }

    function togglePomodoroTimer() {
        if (pomodoroState.isRunning) {
            // Pause
            clearInterval(pomodoroState.timerId);
            pomodoroState.isRunning = false;
            if (pomodoro.toggleIcon) pomodoro.toggleIcon.textContent = 'play_arrow';
            document.title = 'NoteBazaar - Öğrenci Not Platformu';
        } else {
            // Start
            pomodoroState.isRunning = true;
            if (pomodoro.toggleIcon) pomodoro.toggleIcon.textContent = 'pause';
            
            pomodoroState.timerId = setInterval(() => {
                pomodoroState.timeLeft--;
                
                if (pomodoroState.timeLeft <= 0) {
                    // Timer finished
                    clearInterval(pomodoroState.timerId);
                    pomodoroState.isRunning = false;
                    pomodoroState.timeLeft = 0;
                    if (pomodoro.toggleIcon) pomodoro.toggleIcon.textContent = 'play_arrow';
                    
                    // Notify user with chime and visible alert
                    playPomodoroAlert();
                }
                
                updatePomodoroDisplay();
            }, 1000);
        }
    }

    if (pomodoro.toggleBtn) {
        pomodoro.toggleBtn.addEventListener('click', togglePomodoroTimer);
    }

    if (pomodoro.resetBtn) {
        pomodoro.resetBtn.addEventListener('click', () => {
            applyPomodoroMode(pomodoroState.mode); // Resets current mode
        });
    }

    // Initialize display
    updatePomodoroDisplay();

    // --- Timer Hold + Drag Mechanism ---
    if (pomodoro.widget) {
        const pomodoroHeader = pomodoro.widget.querySelector('.pomodoro__header');
        let pomDragState = {
            isDragging: false,
            startX: 0,
            startY: 0,
            offsetX: 0,
            offsetY: 0,
            hasMoved: false,
        };

        function pomDragStart(clientX, clientY) {
            const rect = pomodoro.widget.getBoundingClientRect();
            pomDragState.startX = clientX;
            pomDragState.startY = clientY;
            pomDragState.offsetX = clientX - rect.left;
            pomDragState.offsetY = clientY - rect.top;
            pomDragState.isDragging = true;
            pomDragState.hasMoved = false;
        }

        function pomDragMove(clientX, clientY) {
            if (!pomDragState.isDragging) return;

            const dx = clientX - pomDragState.startX;
            const dy = clientY - pomDragState.startY;
            if (!pomDragState.hasMoved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;

            if (!pomDragState.hasMoved) {
                pomDragState.hasMoved = true;
                const rect = pomodoro.widget.getBoundingClientRect();
                pomodoro.widget.style.bottom = 'auto';
                pomodoro.widget.style.right = 'auto';
                pomodoro.widget.style.top = rect.top + 'px';
                pomodoro.widget.style.left = rect.left + 'px';
                pomodoro.widget.classList.add('pomodoro--dragging');
            }

            let newX = clientX - pomDragState.offsetX;
            let newY = clientY - pomDragState.offsetY;

            const w = pomodoro.widget.offsetWidth;
            const h = pomodoro.widget.offsetHeight;
            newX = Math.max(0, Math.min(window.innerWidth - w, newX));
            newY = Math.max(0, Math.min(window.innerHeight - h, newY));

            pomodoro.widget.style.left = newX + 'px';
            pomodoro.widget.style.top = newY + 'px';
        }

        function pomDragEnd() {
            if (pomDragState.hasMoved) {
                pomodoro.widget.classList.remove('pomodoro--dragging');
            }
            pomDragState.isDragging = false;
            pomDragState.hasMoved = false;
        }

        if (pomodoroHeader) {
            pomodoroHeader.addEventListener('mousedown', (e) => {
                if (e.target.closest('.pomodoro__close') || e.target.closest('.widget__back')) return;
                e.preventDefault();
                pomDragStart(e.clientX, e.clientY);
            });

            document.addEventListener('mousemove', (e) => {
                if (pomDragState.isDragging) {
                    e.preventDefault();
                    pomDragMove(e.clientX, e.clientY);
                }
            });

            document.addEventListener('mouseup', () => {
                if (pomDragState.isDragging) {
                    pomDragEnd();
                }
            });

            pomodoroHeader.addEventListener('touchstart', (e) => {
                if (e.target.closest('.pomodoro__close') || e.target.closest('.widget__back')) return;
                const touch = e.touches[0];
                pomDragStart(touch.clientX, touch.clientY);
            }, { passive: true });

            document.addEventListener('touchmove', (e) => {
                if (pomDragState.isDragging) {
                    const touch = e.touches[0];
                    pomDragMove(touch.clientX, touch.clientY);
                    if (pomDragState.hasMoved) e.preventDefault();
                }
            }, { passive: false });

            document.addEventListener('touchend', () => {
                if (pomDragState.isDragging) {
                    pomDragEnd();
                }
            });
        }
    }

    // ===================== TODO LIST WIDGET =====================
    const todoWidget = document.getElementById('todoWidget');
    const todoCloseBtn = document.getElementById('todoClose');
    const todoInput = document.getElementById('todoInput');
    const todoAddBtn = document.getElementById('todoAddBtn');
    const todoList = document.getElementById('todoList');
    const todoEmpty = document.getElementById('todoEmpty');
    const todoFooter = document.getElementById('todoFooter');
    const todoCounter = document.getElementById('todoCounter');
    const todoClearCompleted = document.getElementById('todoClearCompleted');
    const todoFilters = document.getElementById('todoFilters');

    const TODO_STORAGE_KEY = 'notebazaar_todos';
    let todoItems = JSON.parse(localStorage.getItem(TODO_STORAGE_KEY) || '[]');
    let todoCurrentFilter = 'all';

    function openTodoWidget() {
        if (!todoWidget) return;
        todoWidget.hidden = false;
        renderTodoList();
        setTimeout(() => { if (todoInput) todoInput.focus(); }, 100);
    }

    function closeTodoWidget() {
        if (!todoWidget) return;
        todoWidget.hidden = true;
    }

    // Expose globally for back button / tools action
    window.openTodoWidget = openTodoWidget;
    window.closeTodoWidget = closeTodoWidget;

    if (todoCloseBtn) {
        todoCloseBtn.addEventListener('click', closeTodoWidget);
    }

    // ---- Save to localStorage ----
    function saveTodos() {
        localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(todoItems));
    }

    // ---- Add task ----
    function addTodo(text) {
        const trimmed = text.trim();
        if (!trimmed) return;
        todoItems.unshift({
            id: 'todo-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
            text: trimmed,
            completed: false,
            createdAt: Date.now()
        });
        saveTodos();
        renderTodoList();
    }

    // ---- Toggle task ----
    function toggleTodo(id) {
        const item = todoItems.find(t => t.id === id);
        if (item) {
            item.completed = !item.completed;
            saveTodos();
            renderTodoList();
        }
    }

    // ---- Delete task ----
    function deleteTodo(id) {
        const el = document.querySelector(`[data-todo-id="${id}"]`);
        if (el) {
            el.classList.add('todo__item--removing');
            setTimeout(() => {
                todoItems = todoItems.filter(t => t.id !== id);
                saveTodos();
                renderTodoList();
            }, 300);
        } else {
            todoItems = todoItems.filter(t => t.id !== id);
            saveTodos();
            renderTodoList();
        }
    }

    // ---- Clear completed ----
    function clearCompletedTodos() {
        const completedEls = todoList.querySelectorAll('.todo__item--completed');
        completedEls.forEach(el => el.classList.add('todo__item--removing'));
        setTimeout(() => {
            todoItems = todoItems.filter(t => !t.completed);
            saveTodos();
            renderTodoList();
        }, 300);
    }

    // ---- Filter tasks ----
    function getFilteredTodos() {
        if (todoCurrentFilter === 'active') return todoItems.filter(t => !t.completed);
        if (todoCurrentFilter === 'completed') return todoItems.filter(t => t.completed);
        return todoItems;
    }

    // ---- Render ----
    function renderTodoList() {
        if (!todoList) return;
        const filtered = getFilteredTodos();
        todoList.innerHTML = '';

        filtered.forEach(item => {
            const div = document.createElement('div');
            div.className = 'todo__item' + (item.completed ? ' todo__item--completed' : '');
            div.setAttribute('role', 'listitem');
            div.setAttribute('data-todo-id', item.id);

            div.innerHTML = `
                <label class="todo__checkbox">
                    <input type="checkbox" ${item.completed ? 'checked' : ''} aria-label="${escapeHTML(item.text)}">
                    <span class="todo__checkbox-mark">
                        <span class="material-icons-round">check</span>
                    </span>
                </label>
                <span class="todo__item-text">${escapeHTML(item.text)}</span>
                <button class="todo__item-delete" aria-label="${t('todo_delete_task')}" type="button">
                    <span class="material-icons-round">close</span>
                </button>
            `;

            // Checkbox handler
            const checkbox = div.querySelector('input[type="checkbox"]');
            checkbox.addEventListener('change', () => toggleTodo(item.id));

            // Delete handler
            const deleteBtn = div.querySelector('.todo__item-delete');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTodo(item.id);
            });

            todoList.appendChild(div);
        });

        // Toggle empty state
        const hasItems = filtered.length > 0;
        if (todoEmpty) todoEmpty.style.display = hasItems ? 'none' : '';
        if (todoList) todoList.style.display = hasItems ? '' : 'none';

        // Update footer
        const activeCount = todoItems.filter(t => !t.completed).length;
        const completedCount = todoItems.filter(t => t.completed).length;

        if (todoFooter) todoFooter.style.display = todoItems.length > 0 ? '' : 'none';
        if (todoCounter) {
            todoCounter.textContent = t('todo_counter', { active: activeCount, total: todoItems.length });
        }
        if (todoClearCompleted) {
            todoClearCompleted.style.display = completedCount > 0 ? '' : 'none';
        }
    }

    // ---- Event listeners ----
    if (todoAddBtn) {
        todoAddBtn.addEventListener('click', () => {
            addTodo(todoInput.value);
            todoInput.value = '';
            todoInput.focus();
        });
    }

    if (todoInput) {
        todoInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addTodo(todoInput.value);
                todoInput.value = '';
            }
        });
    }

    if (todoClearCompleted) {
        todoClearCompleted.addEventListener('click', clearCompletedTodos);
    }

    // Filter tab clicks
    if (todoFilters) {
        todoFilters.querySelectorAll('.todo__filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                todoCurrentFilter = btn.dataset.filter;
                todoFilters.querySelectorAll('.todo__filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderTodoList();
            });
        });
    }

    // ---- Draggable (same pattern as pomodoro/calculator) ----
    if (todoWidget) {
        const todoHeader = todoWidget.querySelector('.todo__header');
        if (todoHeader) {
            let todoDragState = { isDragging: false, startX: 0, startY: 0, origX: 0, origY: 0 };

            function todoDragStart(clientX, clientY) {
                todoDragState.isDragging = true;
                todoDragState.startX = clientX;
                todoDragState.startY = clientY;
                const rect = todoWidget.getBoundingClientRect();
                todoDragState.origX = rect.left;
                todoDragState.origY = rect.top;
                todoWidget.classList.add('todo--dragging');
                todoWidget.style.transition = 'none';
            }

            function todoDragMove(clientX, clientY) {
                if (!todoDragState.isDragging) return;
                const dx = clientX - todoDragState.startX;
                const dy = clientY - todoDragState.startY;
                const newX = todoDragState.origX + dx;
                const newY = todoDragState.origY + dy;
                todoWidget.style.left = newX + 'px';
                todoWidget.style.top = newY + 'px';
                todoWidget.style.right = 'auto';
                todoWidget.style.bottom = 'auto';
            }

            function todoDragEnd() {
                todoDragState.isDragging = false;
                todoWidget.classList.remove('todo--dragging');
                todoWidget.style.transition = '';
            }

            // Mouse events
            todoHeader.addEventListener('mousedown', (e) => {
                if (e.target.closest('.widget__back') || e.target.closest('.todo__close')) return;
                todoDragStart(e.clientX, e.clientY);
            });

            document.addEventListener('mousemove', (e) => {
                if (todoDragState.isDragging) {
                    e.preventDefault();
                    todoDragMove(e.clientX, e.clientY);
                }
            });

            document.addEventListener('mouseup', () => {
                if (todoDragState.isDragging) todoDragEnd();
            });

            // Touch events
            todoHeader.addEventListener('touchstart', (e) => {
                if (e.target.closest('.widget__back') || e.target.closest('.todo__close')) return;
                const touch = e.touches[0];
                todoDragStart(touch.clientX, touch.clientY);
            }, { passive: true });

            document.addEventListener('touchmove', (e) => {
                if (todoDragState.isDragging) {
                    const touch = e.touches[0];
                    todoDragMove(touch.clientX, touch.clientY);
                }
            }, { passive: false });

            document.addEventListener('touchend', () => {
                if (todoDragState.isDragging) todoDragEnd();
            });
        }
    }

    // ===================== CALENDAR POPUP =====================
    const calOverlay = document.getElementById('calOverlay');
    const calPopup = document.getElementById('calPopup');
    const calGrid = document.getElementById('calGrid');
    const calMonthLabel = document.getElementById('calMonthLabel');
    const calPrev = document.getElementById('calPrev');
    const calNext = document.getElementById('calNext');
    const calTodayBtn = document.getElementById('calTodayBtn');
    const calCloseBtn = document.getElementById('calCloseBtn');
    const navCalBtn = document.getElementById('navCalBtn');
    const calTooltip = document.getElementById('calTooltip');
    const calAddForm = document.getElementById('calAddForm');
    const calAddFormClose = document.getElementById('calAddFormClose');
    const calAddDate = document.getElementById('calAddDate');
    const calAddDesc = document.getElementById('calAddDesc');
    const calAddSubmit = document.getElementById('calAddSubmit');
    const calColorPicker = document.getElementById('calColorPicker');

    const CAL_STORAGE_KEY = 'notebazaar_cal_events';
    let calYear, calMonth; // 0-indexed month
    let calSelectedDate = null;
    let calSelectedColor = '#ef4444';
    let calUserEvents = JSON.parse(localStorage.getItem(CAL_STORAGE_KEY) || '[]');

    // ---- Hand-drawn SVG circle variations ----
    const handDrawnPaths = [
        'M25,5 C33,4 43,12 44,24 C45,34 35,44 25,45 C15,45 5,35 5,25 C5,14 15,6 25,5',
        'M24,4 C34,3 45,13 45,25 C45,35 35,45 24,45 C13,45 3,35 4,24 C5,13 14,5 24,4',
        'M26,5 C35,5 44,14 43,25 C42,35 33,44 23,44 C13,44 5,34 5,24 C5,13 16,5 26,5',
        'M23,4 C32,3 44,11 44,23 C44,34 34,45 23,45 C13,45 4,35 4,24 C4,13 14,5 23,4',
    ];

    function getHandDrawnCircleSVG(color, idx) {
        const pathIdx = (idx || 0) % handDrawnPaths.length;
        const rotation = ((idx || 0) * 37 + 11) % 21 - 10; // pseudo-random rotation -10 to 10 deg
        return `<div class="cal-marker" style="transform:rotate(${rotation}deg)">
            <svg class="cal-marker__svg" viewBox="0 0 50 50">
                <path d="${handDrawnPaths[pathIdx]}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" opacity="0.75"/>
            </svg>
        </div>`;
    }

    // ---- Turkish Holidays Data ----
    function getHolidays(year) {
        const holidays = [
            { m: 1,  d: 1,  tr: 'Yılbaşı', en: "New Year's Day" },
            { m: 4,  d: 23, tr: 'Ulusal Egemenlik ve Çocuk Bayramı', en: 'National Sovereignty & Children\'s Day' },
            { m: 5,  d: 1,  tr: 'Emek ve Dayanışma Günü', en: 'Labour Day' },
            { m: 5,  d: 19, tr: 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı', en: 'Commemoration of Atatürk, Youth & Sports Day' },
            { m: 7,  d: 15, tr: 'Demokrasi ve Milli Birlik Günü', en: 'Democracy & National Unity Day' },
            { m: 8,  d: 30, tr: 'Zafer Bayramı', en: 'Victory Day' },
            { m: 10, d: 29, tr: 'Cumhuriyet Bayramı', en: 'Republic Day' },
        ];

        // Religious holidays (approximate Hijri-to-Gregorian) — multi-year data
        const religiousHolidays = {
            2025: [
                { m: 3, d: 30, tr: 'Ramazan Bayramı (1. gün)', en: 'Eid al-Fitr (Day 1)' },
                { m: 3, d: 31, tr: 'Ramazan Bayramı (2. gün)', en: 'Eid al-Fitr (Day 2)' },
                { m: 4, d: 1,  tr: 'Ramazan Bayramı (3. gün)', en: 'Eid al-Fitr (Day 3)' },
                { m: 6, d: 6,  tr: 'Kurban Bayramı (1. gün)', en: 'Eid al-Adha (Day 1)' },
                { m: 6, d: 7,  tr: 'Kurban Bayramı (2. gün)', en: 'Eid al-Adha (Day 2)' },
                { m: 6, d: 8,  tr: 'Kurban Bayramı (3. gün)', en: 'Eid al-Adha (Day 3)' },
                { m: 6, d: 9,  tr: 'Kurban Bayramı (4. gün)', en: 'Eid al-Adha (Day 4)' },
            ],
            2026: [
                { m: 3, d: 20, tr: 'Ramazan Bayramı (1. gün)', en: 'Eid al-Fitr (Day 1)' },
                { m: 3, d: 21, tr: 'Ramazan Bayramı (2. gün)', en: 'Eid al-Fitr (Day 2)' },
                { m: 3, d: 22, tr: 'Ramazan Bayramı (3. gün)', en: 'Eid al-Fitr (Day 3)' },
                { m: 5, d: 27, tr: 'Kurban Bayramı (1. gün)', en: 'Eid al-Adha (Day 1)' },
                { m: 5, d: 28, tr: 'Kurban Bayramı (2. gün)', en: 'Eid al-Adha (Day 2)' },
                { m: 5, d: 29, tr: 'Kurban Bayramı (3. gün)', en: 'Eid al-Adha (Day 3)' },
                { m: 5, d: 30, tr: 'Kurban Bayramı (4. gün)', en: 'Eid al-Adha (Day 4)' },
            ],
            2027: [
                { m: 3, d: 10, tr: 'Ramazan Bayramı (1. gün)', en: 'Eid al-Fitr (Day 1)' },
                { m: 3, d: 11, tr: 'Ramazan Bayramı (2. gün)', en: 'Eid al-Fitr (Day 2)' },
                { m: 3, d: 12, tr: 'Ramazan Bayramı (3. gün)', en: 'Eid al-Fitr (Day 3)' },
                { m: 5, d: 16, tr: 'Kurban Bayramı (1. gün)', en: 'Eid al-Adha (Day 1)' },
                { m: 5, d: 17, tr: 'Kurban Bayramı (2. gün)', en: 'Eid al-Adha (Day 2)' },
                { m: 5, d: 18, tr: 'Kurban Bayramı (3. gün)', en: 'Eid al-Adha (Day 3)' },
                { m: 5, d: 19, tr: 'Kurban Bayramı (4. gün)', en: 'Eid al-Adha (Day 4)' },
            ],
        };

        const yearReligious = religiousHolidays[year] || [];
        return [...holidays, ...yearReligious].map(h => ({
            date: `${year}-${String(h.m).padStart(2,'0')}-${String(h.d).padStart(2,'0')}`,
            label: window.currentLang === 'en' ? h.en : h.tr,
            type: 'holiday',
            color: '#8b5cf6'
        }));
    }

    // ---- ÖSYM Exam Dates Data ----
    function getExamDates(year) {
        const exams = {
            2025: [
                { m: 3, d: 16, tr: 'YDS-1 (Yabancı Dil Sınavı)', en: 'YDS-1 (Foreign Language Exam)' },
                { m: 5, d: 11, tr: 'ALES/1', en: 'ALES/1 (Academic Exam)' },
                { m: 6, d: 14, tr: 'YKS-TYT', en: 'YKS-TYT (University Entrance)' },
                { m: 6, d: 15, tr: 'YKS-AYT / YDT', en: 'YKS-AYT / YDT (University Entrance)' },
                { m: 7, d: 13, tr: 'DGS (Dikey Geçiş Sınavı)', en: 'DGS (Vertical Transfer Exam)' },
                { m: 10, d: 19, tr: 'YDS-2 (Yabancı Dil Sınavı)', en: 'YDS-2 (Foreign Language Exam)' },
                { m: 11, d: 9, tr: 'ALES/2', en: 'ALES/2 (Academic Exam)' },
            ],
            2026: [
                { m: 3, d: 8,  tr: 'MSÜ (Askeri Okul Sınavı)', en: 'MSÜ (Military School Exam)' },
                { m: 3, d: 15, tr: 'YDS-1 (Yabancı Dil Sınavı)', en: 'YDS-1 (Foreign Language Exam)' },
                { m: 5, d: 10, tr: 'ALES/1', en: 'ALES/1 (Academic Exam)' },
                { m: 5, d: 23, tr: 'KPSS Genel Yetenek / Genel Kültür', en: 'KPSS General Aptitude / Culture' },
                { m: 5, d: 24, tr: 'KPSS Eğitim Bilimleri', en: 'KPSS Educational Sciences' },
                { m: 6, d: 13, tr: 'YKS-TYT', en: 'YKS-TYT (University Entrance)' },
                { m: 6, d: 14, tr: 'YKS-AYT / YDT', en: 'YKS-AYT / YDT (University Entrance)' },
                { m: 7, d: 12, tr: 'DGS (Dikey Geçiş Sınavı)', en: 'DGS (Vertical Transfer Exam)' },
                { m: 7, d: 25, tr: 'KPSS ÖABT (1. gün)', en: 'KPSS Subject Exams (Day 1)' },
                { m: 7, d: 26, tr: 'KPSS ÖABT (2. gün)', en: 'KPSS Subject Exams (Day 2)' },
                { m: 9, d: 20, tr: 'TUS / DUS (Tıpta Uzmanlık)', en: 'TUS / DUS (Medical Specialty)' },
                { m: 10, d: 11, tr: 'YDS-2 (Yabancı Dil Sınavı)', en: 'YDS-2 (Foreign Language Exam)' },
                { m: 11, d: 8,  tr: 'ALES/2', en: 'ALES/2 (Academic Exam)' },
            ],
            2027: [
                { m: 3, d: 14, tr: 'YDS-1 (Yabancı Dil Sınavı)', en: 'YDS-1 (Foreign Language Exam)' },
                { m: 5, d: 9,  tr: 'ALES/1', en: 'ALES/1 (Academic Exam)' },
                { m: 6, d: 12, tr: 'YKS-TYT', en: 'YKS-TYT (University Entrance)' },
                { m: 6, d: 13, tr: 'YKS-AYT / YDT', en: 'YKS-AYT / YDT (University Entrance)' },
                { m: 7, d: 11, tr: 'DGS (Dikey Geçiş Sınavı)', en: 'DGS (Vertical Transfer Exam)' },
                { m: 10, d: 17, tr: 'YDS-2 (Yabancı Dil Sınavı)', en: 'YDS-2 (Foreign Language Exam)' },
                { m: 11, d: 7,  tr: 'ALES/2', en: 'ALES/2 (Academic Exam)' },
            ],
        };
        return (exams[year] || []).map(e => ({
            date: `${year}-${String(e.m).padStart(2,'0')}-${String(e.d).padStart(2,'0')}`,
            label: window.currentLang === 'en' ? e.en : e.tr,
            type: 'exam',
            color: '#ef4444'
        }));
    }

    // ---- Month names ----
    const MONTH_NAMES_TR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
    const MONTH_NAMES_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];

    function getMonthName(m) {
        return window.currentLang === 'en' ? MONTH_NAMES_EN[m] : MONTH_NAMES_TR[m];
    }

    // ---- Get all events for a date key ----
    function getEventsForDate(dateKey) {
        const events = [];
        // Holidays
        getHolidays(calYear).forEach(h => { if (h.date === dateKey) events.push(h); });
        // Exams
        getExamDates(calYear).forEach(e => { if (e.date === dateKey) events.push(e); });
        // User events
        calUserEvents.forEach(u => { if (u.date === dateKey) events.push({ ...u, type: 'custom' }); });
        return events;
    }

    // ---- Open / Close ----
    function openCalendar() {
        if (!calOverlay) return;
        const now = new Date();
        calYear = now.getFullYear();
        calMonth = now.getMonth();
        calOverlay.hidden = false;
        document.body.style.overflow = 'hidden';
        renderCalendar();
    }

    function closeCalendar() {
        if (!calOverlay) return;
        calOverlay.hidden = true;
        document.body.style.overflow = '';
        hideCalTooltip();
        hideAddForm();
    }

    if (navCalBtn) navCalBtn.addEventListener('click', openCalendar);
    if (calCloseBtn) calCloseBtn.addEventListener('click', closeCalendar);
    if (calOverlay) calOverlay.addEventListener('click', (e) => { if (e.target === calOverlay) closeCalendar(); });

    // Escape closes calendar
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && calOverlay && !calOverlay.hidden) {
            closeCalendar();
        }
    });

    // Month navigation
    if (calPrev) calPrev.addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
    if (calNext) calNext.addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
    if (calTodayBtn) calTodayBtn.addEventListener('click', () => { const now = new Date(); calYear = now.getFullYear(); calMonth = now.getMonth(); renderCalendar(); });

    // ---- Render calendar grid ----
    function renderCalendar() {
        if (!calGrid || !calMonthLabel) return;

        calMonthLabel.textContent = `${getMonthName(calMonth)} ${calYear}`;

        const firstDay = new Date(calYear, calMonth, 1);
        const lastDay = new Date(calYear, calMonth + 1, 0);
        const daysInMonth = lastDay.getDate();

        // Monday = 0 ... Sunday = 6 (ISO weekday)
        let startWeekday = firstDay.getDay() - 1;
        if (startWeekday < 0) startWeekday = 6;

        const today = new Date();
        const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

        calGrid.innerHTML = '';

        // Previous month padding days
        const prevMonthLast = new Date(calYear, calMonth, 0).getDate();
        for (let i = startWeekday - 1; i >= 0; i--) {
            const dayNum = prevMonthLast - i;
            const cell = createDayCell(dayNum, true, null);
            calGrid.appendChild(cell);
        }

        // Current month days
        for (let d = 1; d <= daysInMonth; d++) {
            const dateKey = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
            const isToday = dateKey === todayKey;
            const cell = createDayCell(d, false, dateKey, isToday);
            calGrid.appendChild(cell);
        }

        // Next month padding days
        const totalCells = calGrid.children.length;
        const remaining = (7 - (totalCells % 7)) % 7;
        for (let i = 1; i <= remaining; i++) {
            const cell = createDayCell(i, true, null);
            calGrid.appendChild(cell);
        }
    }

    function createDayCell(dayNum, isOther, dateKey, isToday) {
        const cell = document.createElement('div');
        cell.className = 'cal-day';
        if (isOther) cell.classList.add('cal-day--other');
        if (isToday) cell.classList.add('cal-day--today');
        if (dateKey && dateKey === calSelectedDate) cell.classList.add('cal-day--selected');

        // Day number
        cell.innerHTML = `<span class="cal-day__num">${dayNum}</span>`;

        if (!isOther && dateKey) {
            const events = getEventsForDate(dateKey);

            // Render hand-drawn circle markers
            events.forEach((ev, idx) => {
                cell.insertAdjacentHTML('beforeend', getHandDrawnCircleSVG(ev.color, idx + dayNum));
            });

            // Click to select & open add form
            cell.addEventListener('click', () => {
                calSelectedDate = dateKey;
                showAddForm(dateKey);
                renderCalendar();
            });

            // Hover tooltip
            if (events.length > 0) {
                cell.addEventListener('mouseenter', (e) => showCalTooltip(e, events, dateKey));
                cell.addEventListener('mouseleave', hideCalTooltip);
            }
        }

        return cell;
    }

    // ---- Tooltip ----
    function showCalTooltip(e, events, dateKey) {
        if (!calTooltip || !calPopup) return;
        let html = '';
        events.forEach(ev => {
            const deleteBtn = ev.type === 'custom'
                ? `<button class="cal-tooltip__delete" data-cal-delete="${ev.id}" title="${t('cal_delete_event')}"><span class="material-icons-round">close</span></button>`
                : '';
            html += `<div class="cal-tooltip__item">
                <span class="cal-tooltip__dot" style="background:${ev.color}"></span>
                <span class="cal-tooltip__text">${escapeHTML(ev.label)}</span>
                ${deleteBtn}
            </div>`;
        });

        calTooltip.innerHTML = html;
        calTooltip.hidden = false;
        calTooltip.style.pointerEvents = events.some(ev => ev.type === 'custom') ? 'auto' : 'none';

        // Position tooltip relative to popup
        const cellRect = e.currentTarget.getBoundingClientRect();
        const popupRect = calPopup.getBoundingClientRect();
        let left = cellRect.left - popupRect.left + cellRect.width / 2;
        let top = cellRect.top - popupRect.top - 8;

        // Keep tooltip within popup
        calTooltip.style.left = left + 'px';
        calTooltip.style.top = top + 'px';
        calTooltip.style.transform = 'translate(-50%, -100%)';

        // Delete handlers for user events
        calTooltip.querySelectorAll('.cal-tooltip__delete').forEach(btn => {
            btn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                const id = btn.dataset.calDelete;
                calUserEvents = calUserEvents.filter(ue => ue.id !== id);
                localStorage.setItem(CAL_STORAGE_KEY, JSON.stringify(calUserEvents));
                hideCalTooltip();
                renderCalendar();
                showToast(t('cal_event_deleted'), 'success');
            });
        });
    }

    function hideCalTooltip() {
        if (calTooltip) calTooltip.hidden = true;
    }

    // ---- Add event form ----
    function showAddForm(dateKey) {
        if (!calAddForm) return;
        calAddForm.hidden = false;
        if (calAddDate) calAddDate.value = dateKey;
        if (calAddDesc) { calAddDesc.value = ''; calAddDesc.focus(); }
    }

    function hideAddForm() {
        if (calAddForm) calAddForm.hidden = true;
        calSelectedDate = null;
    }

    if (calAddFormClose) calAddFormClose.addEventListener('click', () => { hideAddForm(); renderCalendar(); });

    // Color picker
    if (calColorPicker) {
        calColorPicker.querySelectorAll('.cal-color-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                calColorPicker.querySelectorAll('.cal-color-btn').forEach(b => b.classList.remove('cal-color-btn--active'));
                btn.classList.add('cal-color-btn--active');
                calSelectedColor = btn.dataset.color;
            });
        });
    }

    // Submit new event
    if (calAddSubmit) {
        calAddSubmit.addEventListener('click', () => {
            const date = calAddDate?.value;
            const desc = calAddDesc?.value?.trim();
            if (!date || !desc) {
                if (calAddDesc) calAddDesc.focus();
                return;
            }

            calUserEvents.push({
                id: 'cal-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
                date: date,
                label: desc,
                color: calSelectedColor,
            });

            localStorage.setItem(CAL_STORAGE_KEY, JSON.stringify(calUserEvents));
            showToast(t('cal_event_added'), 'success');

            // Reset form
            if (calAddDesc) calAddDesc.value = '';

            // Navigate to the added event's month
            const parts = date.split('-');
            calYear = parseInt(parts[0]);
            calMonth = parseInt(parts[1]) - 1;

            renderCalendar();
        });
    }

    // Enter key in desc input submits
    if (calAddDesc) {
        calAddDesc.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                calAddSubmit?.click();
            }
        });
    }

    // ===================== PROFILE PAGE SYSTEM =====================

    // --- User profiles database ---
    const USERS_DB = {
        'self': {
            id: 'self',
            name: '',  // filled from auth
            email: '',
            university: '',
            department: '',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=notebazaar',
            bio: 'Bilgisayar Mühendisliği öğrencisi. Ders notlarını paylaşmayı ve toplulukla birlikte öğrenmeyi seviyorum. 📚',
            joined: 'Eylül 2025',
            notes: [
                { title: 'Veri Yapıları ve Algoritmalar — Hafta 1-7 Özet', course: 'CS201', badge: 'PDF', badgeClass: 'pdf', downloads: 1247, rating: 4.8, date: '12 Nis 2026' },
                { title: 'Lineer Cebir — Matris İşlemleri ve Determinant', course: 'MATH201', badge: 'JPG', badgeClass: 'img', downloads: 832, rating: 4.5, date: '10 Nis 2026' },
            ],
            playlists: [
                { title: 'Algoritma Serisi', desc: 'Temel algoritma konularını kapsayan not koleksiyonu', count: 5, coverClass: '1', icon: 'code' },
                { title: 'Matematik Temelleri', desc: 'Lineer cebir ve kalkülüs notları', count: 3, coverClass: '2', icon: 'functions' },
            ]
        },
        'elif-demir': {
            id: 'elif-demir',
            name: 'Elif Demir',
            email: 'elif.demir@hacettepe.edu.tr',
            university: 'Hacettepe Üniversitesi',
            department: 'Elektrik-Elektronik Müh.',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=elif-demir',
            bio: 'Hacettepe EE 3. sınıf öğrencisi. Devre analizi ve sinyal işleme alanlarında notlar paylaşıyorum. Açık kaynak ve topluluk destekçisi! ⚡',
            joined: 'Şubat 2025',
            notes: [
                { title: 'Devre Analizi — Kirchhoff Kanunları ve Thevenin Teoremi', course: 'EE202', badge: 'PDF', badgeClass: 'pdf', downloads: 976, rating: 4.9, date: '15 Nis 2026' },
                { title: 'Sinyal ve Sistemler — Fourier Dönüşümü', course: 'EE301', badge: 'PDF', badgeClass: 'pdf', downloads: 654, rating: 4.7, date: '8 Nis 2026' },
                { title: 'Elektromanyetik Alan Teorisi — Maxwell Denklemleri', course: 'EE305', badge: 'PDF', badgeClass: 'pdf', downloads: 412, rating: 4.6, date: '1 Nis 2026' },
                { title: 'Analog Elektronik — Op-Amp Devreleri', course: 'EE210', badge: 'JPG', badgeClass: 'img', downloads: 328, rating: 4.4, date: '25 Mar 2026' },
            ],
            playlists: [
                { title: 'EE Sınav Hazırlık', desc: 'Vize ve final için kapsamlı not seti', count: 8, coverClass: '1', icon: 'electric_bolt' },
                { title: 'Sinyal İşleme Koleksiyonu', desc: 'Fourier, Laplace ve Z-dönüşümü notları', count: 4, coverClass: '3', icon: 'waves' },
                { title: 'Lab Raporları', desc: 'Devre lab raporları ve şablonları', count: 6, coverClass: '2', icon: 'science' },
            ]
        }
    };

    // --- Profile page DOM refs ---
    const profilePageOverlay = document.getElementById('profilePageOverlay');
    const profilePageClose = document.getElementById('profilePageClose');
    const profilePageAvatar = document.getElementById('profilePageAvatar');
    const profilePageName = document.getElementById('profilePageName');
    const profilePageSchoolText = document.getElementById('profilePageSchoolText');
    const profilePageDeptText = document.getElementById('profilePageDeptText');
    const profilePageJoinedText = document.getElementById('profilePageJoinedText');
    const profilePageBioText = document.getElementById('profilePageBioText');
    const profilePageNotesCount = document.getElementById('profilePageNotesCount');
    const profilePageDownloads = document.getElementById('profilePageDownloads');
    const profilePageRating = document.getElementById('profilePageRating');
    const profileTabNotesCount = document.getElementById('profileTabNotesCount');
    const profileTabPlaylistsCount = document.getElementById('profileTabPlaylistsCount');
    const profileNotesGrid = document.getElementById('profileNotesGrid');
    const profilePlaylistsGrid = document.getElementById('profilePlaylistsGrid');

    function getSelfProfile() {
        const auth = JSON.parse(localStorage.getItem('notebazaar_auth') || '{}');
        const self = { ...USERS_DB['self'] };
        self.name = auth.name || 'Öğrenci';
        self.email = auth.email || 'ogrenci@edu.tr';
        self.university = auth.university || 'İstanbul Teknik Üniversitesi';
        self.department = auth.department || 'Bilgisayar Mühendisliği';
        return self;
    }

    function openProfilePage(userId) {
        if (!profilePageOverlay) return;

        const user = userId === 'self' ? getSelfProfile() : USERS_DB[userId];
        if (!user) return;

        // Populate header
        if (profilePageAvatar) profilePageAvatar.src = user.avatar;
        if (profilePageName) profilePageName.textContent = user.name;
        if (profilePageSchoolText) profilePageSchoolText.textContent = user.university;
        if (profilePageDeptText) profilePageDeptText.textContent = user.department;
        if (profilePageJoinedText) profilePageJoinedText.textContent = `${t('profile_joined')}: ${user.joined}`;
        if (profilePageBioText) profilePageBioText.textContent = user.bio;

        // Stats
        const totalDownloads = user.notes.reduce((sum, n) => sum + n.downloads, 0);
        const avgRating = user.notes.length ? (user.notes.reduce((sum, n) => sum + n.rating, 0) / user.notes.length).toFixed(1) : '0';
        if (profilePageNotesCount) profilePageNotesCount.textContent = user.notes.length;
        if (profilePageDownloads) profilePageDownloads.textContent = totalDownloads.toLocaleString('tr-TR');
        if (profilePageRating) profilePageRating.textContent = avgRating;
        if (profileTabNotesCount) profileTabNotesCount.textContent = user.notes.length;
        if (profileTabPlaylistsCount) profileTabPlaylistsCount.textContent = user.playlists.length;

        // Render notes
        renderProfileNotes(user.notes);
        renderProfilePlaylists(user.playlists);

        // Reset to notes tab
        document.querySelectorAll('.profile-tab').forEach(tab => tab.classList.remove('profile-tab--active'));
        document.querySelectorAll('.profile-tab-panel').forEach(p => p.classList.remove('profile-tab-panel--active'));
        const notesTab = document.querySelector('[data-profile-tab="notes"]');
        if (notesTab) notesTab.classList.add('profile-tab--active');
        const notesPanel = document.getElementById('profilePanelNotes');
        if (notesPanel) notesPanel.classList.add('profile-tab-panel--active');

        // Show
        profilePageOverlay.hidden = false;
        profilePageOverlay.scrollTop = 0;
        document.body.style.overflow = 'hidden';
    }

    function closeProfilePage() {
        if (profilePageOverlay) {
            profilePageOverlay.hidden = true;
            document.body.style.overflow = '';
        }
    }

    function renderProfileNotes(notes) {
        if (!profileNotesGrid) return;
        if (!notes.length) {
            profileNotesGrid.innerHTML = `
                <div class="profile-empty">
                    <span class="material-icons-round">note_add</span>
                    <p data-i18n="profile_no_notes">${t('profile_no_notes')}</p>
                </div>`;
            return;
        }
        profileNotesGrid.innerHTML = notes.map(note => `
            <div class="profile-note-card">
                <div class="profile-note-card__header">
                    <span class="card__badge card__badge--${note.badgeClass}">
                        <span class="material-icons-round" aria-hidden="true">${note.badgeClass === 'pdf' ? 'picture_as_pdf' : 'image'}</span>
                        ${note.badge}
                    </span>
                </div>
                <h3 class="profile-note-card__title">${escapeHTML(note.title)}</h3>
                <div class="profile-note-card__course">
                    <span class="material-icons-round" aria-hidden="true">class</span>
                    ${escapeHTML(note.course)}
                </div>
                <div class="profile-note-card__footer">
                    <div class="profile-note-card__meta">
                        <span class="profile-note-card__meta-item">
                            <span class="material-icons-round" aria-hidden="true">calendar_today</span>
                            ${note.date}
                        </span>
                        <span class="profile-note-card__meta-item">
                            <span class="material-icons-round" aria-hidden="true">download</span>
                            ${note.downloads.toLocaleString('tr-TR')}
                        </span>
                    </div>
                    <div class="profile-note-card__rating">
                        <span class="material-icons-round" aria-hidden="true">star</span>
                        ${note.rating}
                    </div>
                </div>
            </div>
        `).join('');
    }

    function renderProfilePlaylists(playlists) {
        if (!profilePlaylistsGrid) return;
        if (!playlists.length) {
            profilePlaylistsGrid.innerHTML = `
                <div class="profile-empty">
                    <span class="material-icons-round">playlist_add</span>
                    <p data-i18n="profile_no_playlists">${t('profile_no_playlists')}</p>
                </div>`;
            return;
        }
        profilePlaylistsGrid.innerHTML = playlists.map(pl => `
            <div class="profile-playlist-card">
                <div class="profile-playlist-card__cover profile-playlist-card__cover--${pl.coverClass}">
                    <span class="material-icons-round profile-playlist-card__cover-icon">${pl.icon}</span>
                    <span class="profile-playlist-card__cover-count">${pl.count} not</span>
                </div>
                <div class="profile-playlist-card__body">
                    <h3 class="profile-playlist-card__title">${escapeHTML(pl.title)}</h3>
                    <p class="profile-playlist-card__desc">${escapeHTML(pl.desc)}</p>
                </div>
            </div>
        `).join('');
    }

    // Tab switching
    document.querySelectorAll('.profile-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.profileTab;
            document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('profile-tab--active'));
            document.querySelectorAll('.profile-tab-panel').forEach(p => {
                p.classList.remove('profile-tab-panel--active');
            });
            tab.classList.add('profile-tab--active');
            const panel = document.getElementById(target === 'notes' ? 'profilePanelNotes' : 'profilePanelPlaylists');
            if (panel) panel.classList.add('profile-tab-panel--active');
        });
    });

    // Close button
    if (profilePageClose) profilePageClose.addEventListener('click', closeProfilePage);
    // Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && profilePageOverlay && !profilePageOverlay.hidden) {
            closeProfilePage();
        }
    });

    // Wire up user dropdown → profile page
    const userProfilePageBtn = document.getElementById('userProfilePageBtn');
    const userDropdownHeader = document.getElementById('userDropdownHeader');

    if (userProfilePageBtn) {
        userProfilePageBtn.addEventListener('click', () => {
            if (userDropdown) userDropdown.hidden = true;
            openProfilePage('self');
        });
    }

    if (userDropdownHeader) {
        userDropdownHeader.addEventListener('click', () => {
            if (userDropdown) userDropdown.hidden = true;
            openProfilePage('self');
        });
    }

    // ===================== SEARCH DROPDOWN WITH USER RESULTS =====================
    const searchDropdown = document.getElementById('searchDropdown');
    const globalSearchInput = document.getElementById('globalSearch');

    function getSearchableNotes() {
        const feedGrid = document.getElementById('feedGrid');
        if (!feedGrid) return [];
        return Array.from(feedGrid.querySelectorAll('.card')).map(card => ({
            title: card.querySelector('.card__title')?.textContent?.trim() || '',
            course: card.querySelector('.card__course')?.textContent?.trim() || '',
            el: card
        }));
    }

    function renderSearchDropdown(query) {
        if (!searchDropdown || !query) {
            if (searchDropdown) searchDropdown.hidden = true;
            return;
        }

        const q = query.toLowerCase();
        let html = '';
        let hasResults = false;

        // Search users
        const allUsers = [getSelfProfile(), USERS_DB['elif-demir']];
        const matchedUsers = allUsers.filter(u =>
            u.name.toLowerCase().includes(q) ||
            u.university.toLowerCase().includes(q) ||
            u.department.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q)
        );

        if (matchedUsers.length) {
            hasResults = true;
            html += `<div class="search-dropdown__section">
                <div class="search-dropdown__label">
                    <span class="material-icons-round">people</span>
                    <span data-i18n="search_users_title">${t('search_users_title')}</span>
                </div>`;
            matchedUsers.forEach(u => {
                html += `<button class="search-user-item" data-user-id="${u.id}" type="button">
                    <img class="search-user-item__avatar" src="${u.avatar}" alt="" width="36" height="36">
                    <div class="search-user-item__info">
                        <span class="search-user-item__name">${escapeHTML(u.name)}</span>
                        <span class="search-user-item__school">${escapeHTML(u.university)} · ${escapeHTML(u.department)}</span>
                    </div>
                    <span class="material-icons-round search-user-item__arrow">chevron_right</span>
                </button>`;
            });
            html += '</div>';
        }

        // Search notes
        const notes = getSearchableNotes();
        const matchedNotes = notes.filter(n =>
            n.title.toLowerCase().includes(q) || n.course.toLowerCase().includes(q)
        ).slice(0, 5);

        if (matchedNotes.length) {
            hasResults = true;
            html += `<div class="search-dropdown__section">
                <div class="search-dropdown__label">
                    <span class="material-icons-round">description</span>
                    <span data-i18n="search_notes_title">${t('search_notes_title')}</span>
                </div>`;
            matchedNotes.forEach(n => {
                html += `<button class="search-note-item" data-card-id="${n.el.id}" type="button">
                    <div class="search-note-item__icon">
                        <span class="material-icons-round">description</span>
                    </div>
                    <span class="search-note-item__title">${escapeHTML(n.title)}</span>
                </button>`;
            });
            html += '</div>';
        }

        if (!hasResults) {
            html = `<div class="search-dropdown__empty">
                <span class="material-icons-round">search_off</span>
                <span data-i18n="search_no_results">${t('search_no_results')}</span>
            </div>`;
        }

        searchDropdown.innerHTML = html;
        searchDropdown.hidden = false;

        // Attach click handlers for user results
        searchDropdown.querySelectorAll('.search-user-item').forEach(item => {
            item.addEventListener('click', () => {
                const userId = item.dataset.userId;
                searchDropdown.hidden = true;
                if (globalSearchInput) globalSearchInput.value = '';
                openProfilePage(userId);
            });
        });

        // Attach click handlers for note results — scroll to card
        searchDropdown.querySelectorAll('.search-note-item').forEach(item => {
            item.addEventListener('click', () => {
                const cardId = item.dataset.cardId;
                const card = document.getElementById(cardId);
                searchDropdown.hidden = true;
                if (globalSearchInput) globalSearchInput.value = '';
                if (card) {
                    // Reset search filter
                    document.querySelectorAll('.card').forEach(c => delete c.dataset.searchHidden);
                    goToPage(1);
                    setTimeout(() => {
                        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        card.style.animation = 'none';
                        card.offsetHeight;
                        card.style.animation = 'cardPulse 0.6s ease';
                    }, 100);
                }
            });
        });
    }

    // Enhance the global search to also show the dropdown
    if (globalSearchInput && searchDropdown) {
        let searchDropdownTimeout;
        globalSearchInput.addEventListener('input', () => {
            clearTimeout(searchDropdownTimeout);
            searchDropdownTimeout = setTimeout(() => {
                const query = globalSearchInput.value.trim();
                if (query.length >= 1) {
                    renderSearchDropdown(query);
                } else {
                    searchDropdown.hidden = true;
                }
            }, 200);
        });

        // Hide dropdown on blur (with delay for click handling)
        globalSearchInput.addEventListener('blur', () => {
            setTimeout(() => {
                if (searchDropdown) searchDropdown.hidden = true;
            }, 250);
        });

        // Show again on focus if there's a query
        globalSearchInput.addEventListener('focus', () => {
            const query = globalSearchInput.value.trim();
            if (query.length >= 1) {
                renderSearchDropdown(query);
            }
        });
    }

    // ===================== STICKY NOTES MODULE =====================
    const STICKY_STORAGE_KEY = 'notebazaar_stickynotes';
    const STICKY_COLORS = {
        yellow: '#fef08a',
        pink: '#fda4af',
        blue: '#93c5fd',
        green: '#86efac',
        purple: '#c4b5fd',
        orange: '#fdba74'
    };

    const stickyManagerEl = document.getElementById('stickyManager');
    const stickyManagerClose = document.getElementById('stickyManagerClose');
    const stickyManagerList = document.getElementById('stickyManagerList');
    const stickyManagerEmpty = document.getElementById('stickyManagerEmpty');
    const stickyAddBtn = document.getElementById('stickyAddBtn');
    const stickyColorPicker = document.getElementById('stickyColorPicker');
    const stickyShapePicker = document.getElementById('stickyShapePicker');

    let stickyNotes = [];
    let stickySelectedColor = 'yellow';
    let stickySelectedShape = 'square';
    let stickyMaxZ = 1000;

    // Load from localStorage
    try {
        stickyNotes = JSON.parse(localStorage.getItem(STICKY_STORAGE_KEY) || '[]');
    } catch (e) {
        stickyNotes = [];
    }

    function saveStickyNotes() {
        localStorage.setItem(STICKY_STORAGE_KEY, JSON.stringify(stickyNotes));
    }

    // ---- Open / Close Manager ----
    function openStickyManager() {
        if (!stickyManagerEl) return;
        stickyManagerEl.hidden = false;
        renderStickyManagerList();
    }

    function closeStickyManager() {
        if (!stickyManagerEl) return;
        stickyManagerEl.hidden = true;
    }

    window.openStickyManager = openStickyManager;
    window.closeStickyManager = closeStickyManager;

    if (stickyManagerClose) {
        stickyManagerClose.addEventListener('click', closeStickyManager);
    }

    // ---- Color picker in manager ----
    if (stickyColorPicker) {
        stickyColorPicker.addEventListener('click', (e) => {
            const btn = e.target.closest('.sticky-color-btn');
            if (!btn) return;
            stickyColorPicker.querySelectorAll('.sticky-color-btn').forEach(b => b.classList.remove('sticky-color-btn--active'));
            btn.classList.add('sticky-color-btn--active');
            stickySelectedColor = btn.dataset.color;
        });
    }

    // ---- Shape picker in manager ----
    if (stickyShapePicker) {
        stickyShapePicker.addEventListener('click', (e) => {
            const btn = e.target.closest('.sticky-shape-btn');
            if (!btn) return;
            stickyShapePicker.querySelectorAll('.sticky-shape-btn').forEach(b => b.classList.remove('sticky-shape-btn--active'));
            btn.classList.add('sticky-shape-btn--active');
            stickySelectedShape = btn.dataset.shape;
        });
    }

    // ---- Add Note ----
    if (stickyAddBtn) {
        stickyAddBtn.addEventListener('click', () => {
            addStickyNote(stickySelectedColor, stickySelectedShape);
        });
    }

    function addStickyNote(color, shape) {
        const id = 'sticky-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
        // Position near center with random offset
        const baseX = Math.max(100, Math.floor(window.innerWidth / 2 - 100 + (Math.random() - 0.5) * 200));
        const baseY = Math.max(100, Math.floor(window.innerHeight / 2 - 100 + (Math.random() - 0.5) * 200));

        const note = {
            id: id,
            text: '',
            color: color || 'yellow',
            shape: shape || 'square',
            x: baseX,
            y: baseY,
            visible: true,
            zIndex: ++stickyMaxZ,
            createdAt: Date.now()
        };

        stickyNotes.push(note);
        saveStickyNotes();
        renderStickyNoteOnPage(note);
        renderStickyManagerList();
    }

    // ---- Delete Note ----
    function deleteStickyNote(id) {
        // Animate out the on-page note
        const noteEl = document.querySelector(`[data-sticky-id="${id}"]`);
        if (noteEl) {
            noteEl.classList.add('sticky-note--removing');
            setTimeout(() => noteEl.remove(), 350);
        }

        setTimeout(() => {
            stickyNotes = stickyNotes.filter(n => n.id !== id);
            saveStickyNotes();
            renderStickyManagerList();
        }, noteEl ? 350 : 0);
    }

    // ---- Toggle Visibility ----
    function toggleStickyVisibility(id) {
        const note = stickyNotes.find(n => n.id === id);
        if (!note) return;

        note.visible = !note.visible;
        saveStickyNotes();

        const noteEl = document.querySelector(`[data-sticky-id="${id}"]`);
        if (note.visible) {
            if (!noteEl) renderStickyNoteOnPage(note);
        } else {
            if (noteEl) {
                noteEl.classList.add('sticky-note--removing');
                setTimeout(() => noteEl.remove(), 350);
            }
        }

        renderStickyManagerList();
    }

    // ---- Change Color ----
    function changeStickyColor(id, newColor) {
        const note = stickyNotes.find(n => n.id === id);
        if (!note) return;

        const oldColor = note.color;
        note.color = newColor;
        saveStickyNotes();

        // Update on-page element
        const noteEl = document.querySelector(`[data-sticky-id="${id}"]`);
        if (noteEl) {
            noteEl.classList.remove('sticky-note--' + oldColor);
            noteEl.classList.add('sticky-note--' + newColor);
        }

        renderStickyManagerList();
    }

    // ---- Change Shape ----
    function changeStickyShape(id, newShape) {
        const note = stickyNotes.find(n => n.id === id);
        if (!note) return;

        const oldShape = note.shape;
        note.shape = newShape;
        saveStickyNotes();

        // Re-render on page for clean size update
        const noteEl = document.querySelector(`[data-sticky-id="${id}"]`);
        if (noteEl) {
            noteEl.classList.remove('sticky-note--' + oldShape);
            noteEl.classList.add('sticky-note--' + newShape);
        }

        renderStickyManagerList();
    }

    // ---- Render Manager List ----
    function renderStickyManagerList() {
        if (!stickyManagerList || !stickyManagerEmpty) return;

        if (stickyNotes.length === 0) {
            stickyManagerList.innerHTML = '';
            stickyManagerEmpty.classList.add('sticky-manager__empty--visible');
            return;
        }

        stickyManagerEmpty.classList.remove('sticky-manager__empty--visible');

        stickyManagerList.innerHTML = stickyNotes.map(note => {
            const colorHex = STICKY_COLORS[note.color] || STICKY_COLORS.yellow;
            const displayText = stripHTML(note.text) || t('sticky_placeholder');
            const visIcon = note.visible ? 'visibility' : 'visibility_off';
            const visTitle = note.visible ? t('sticky_toggle_hide') : t('sticky_toggle_show');
            const hiddenClass = note.visible ? '' : ' sticky-manager__list-item--hidden';

            return `
                <div class="sticky-manager__list-item${hiddenClass}" data-note-id="${note.id}" role="listitem">
                    <span class="sticky-manager__list-color" 
                          style="background: ${colorHex};"
                          data-action="color" 
                          data-note-id="${note.id}"
                          title="${t('sticky_change_color')}"></span>
                    <span class="sticky-manager__list-text">${escapeHTML(displayText)}</span>
                    <div class="sticky-manager__list-actions">
                        <button class="sticky-manager__list-btn sticky-manager__list-btn--visibility" 
                                data-action="toggle" data-note-id="${note.id}" 
                                type="button" title="${visTitle}">
                            <span class="material-icons-round">${visIcon}</span>
                        </button>
                        <button class="sticky-manager__list-btn sticky-manager__list-btn--delete" 
                                data-action="delete" data-note-id="${note.id}" 
                                type="button" title="${t('sticky_delete')}">
                            <span class="material-icons-round">delete_outline</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // ---- HTML Escape helper ----
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ---- Strip HTML helper (for manager preview) ----
    function stripHTML(html) {
        if (!html) return '';
        const div = document.createElement('div');
        div.innerHTML = html;
        return div.textContent || div.innerText || '';
    }

    // ---- Manager List Click Handler ----
    if (stickyManagerList) {
        stickyManagerList.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;

            const action = btn.dataset.action;
            const noteId = btn.dataset.noteId;

            if (action === 'toggle') {
                toggleStickyVisibility(noteId);
            } else if (action === 'delete') {
                deleteStickyNote(noteId);
            } else if (action === 'color') {
                showStickyColorDropdown(btn, noteId);
            }
        });
    }

    // ---- Color Change Dropdown ----
    function showStickyColorDropdown(anchorEl, noteId) {
        // Remove any existing dropdown
        const existingDrop = document.querySelector('.sticky-color-dropdown');
        if (existingDrop) existingDrop.remove();

        const dropdown = document.createElement('div');
        dropdown.className = 'sticky-color-dropdown';

        Object.keys(STICKY_COLORS).forEach(colorName => {
            const btn = document.createElement('button');
            btn.className = 'sticky-color-dropdown__btn';
            btn.style.background = STICKY_COLORS[colorName];
            btn.type = 'button';
            btn.title = t('sticky_color_' + colorName);
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                changeStickyColor(noteId, colorName);
                dropdown.remove();
            });
            dropdown.appendChild(btn);
        });

        anchorEl.style.position = 'relative';
        anchorEl.appendChild(dropdown);

        // Close on outside click
        const closeHandler = (e) => {
            if (!dropdown.contains(e.target) && e.target !== anchorEl) {
                dropdown.remove();
                document.removeEventListener('click', closeHandler);
            }
        };
        setTimeout(() => document.addEventListener('click', closeHandler), 10);
    }

    // ---- Render a Single Sticky Note on Page ----
    function renderStickyNoteOnPage(note) {
        // Don't duplicate
        const existing = document.querySelector(`[data-sticky-id="${note.id}"]`);
        if (existing) existing.remove();

        if (!note.visible) return;

        const el = document.createElement('div');
        el.className = `sticky-note sticky-note--${note.color} sticky-note--${note.shape}`;
        el.dataset.stickyId = note.id;
        el.style.left = note.x + 'px';
        el.style.top = note.y + 'px';
        el.style.zIndex = note.zIndex || stickyMaxZ;

        const placeholder = t('sticky_placeholder');

        el.innerHTML = `
            <div class="sticky-note__header">
                <div class="sticky-note__header-left">
                    <span class="material-icons-round sticky-note__drag-icon">drag_indicator</span>
                </div>
                <div class="sticky-note__header-actions">
                    <button class="sticky-note__btn sticky-note__btn--close" type="button" title="${t('sticky_toggle_hide')}">
                        <span class="material-icons-round">close</span>
                    </button>
                </div>
            </div>
            <div class="sticky-note__body" contenteditable="true" data-placeholder="${placeholder}">${note.text || ''}</div>
        `;

        document.body.appendChild(el);

        // ---- Drag Handling ----
        const header = el.querySelector('.sticky-note__header');
        initStickyDrag(el, note, header);

        // ---- Close (hide) button on the note itself ----
        const closeBtn = el.querySelector('.sticky-note__btn--close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleStickyVisibility(note.id);
            });
        }

        // ---- Text Editing ----
        const body = el.querySelector('.sticky-note__body');
        if (body) {
            body.addEventListener('input', () => {
                note.text = body.innerHTML;
                saveStickyNotes();
                // Update manager preview if open
                if (stickyManagerEl && !stickyManagerEl.hidden) {
                    renderStickyManagerList();
                }
            });

            // Bring to front on focus
            body.addEventListener('focus', () => {
                note.zIndex = ++stickyMaxZ;
                el.style.zIndex = note.zIndex;
                el.classList.add('sticky-note--focused');
                saveStickyNotes();
            });

            body.addEventListener('blur', () => {
                el.classList.remove('sticky-note--focused');
            });
        }

        // Bring to front on click
        el.addEventListener('mousedown', () => {
            note.zIndex = ++stickyMaxZ;
            el.style.zIndex = note.zIndex;
            saveStickyNotes();
        });
    }

    // ---- Drag Logic ----
    function initStickyDrag(el, note, handleEl) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        function onPointerDown(e) {
            // Don't drag if clicking on a button
            if (e.target.closest('button')) return;

            isDragging = true;
            el.classList.add('sticky-note--dragging');

            const rect = el.getBoundingClientRect();
            startLeft = rect.left;
            startTop = rect.top;

            if (e.type === 'touchstart') {
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
            } else {
                startX = e.clientX;
                startY = e.clientY;
            }

            // Bring to front
            note.zIndex = ++stickyMaxZ;
            el.style.zIndex = note.zIndex;

            e.preventDefault();
        }

        function onPointerMove(e) {
            if (!isDragging) return;

            let clientX, clientY;
            if (e.type === 'touchmove') {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
            } else {
                clientX = e.clientX;
                clientY = e.clientY;
            }

            const dx = clientX - startX;
            const dy = clientY - startY;

            let newLeft = startLeft + dx;
            let newTop = startTop + dy;

            // Clamp to viewport
            newLeft = Math.max(0, Math.min(newLeft, window.innerWidth - 40));
            newTop = Math.max(0, Math.min(newTop, window.innerHeight - 40));

            el.style.left = newLeft + 'px';
            el.style.top = newTop + 'px';
        }

        function onPointerUp() {
            if (!isDragging) return;
            isDragging = false;
            el.classList.remove('sticky-note--dragging');

            // Save position
            note.x = parseInt(el.style.left, 10);
            note.y = parseInt(el.style.top, 10);
            saveStickyNotes();
        }

        handleEl.addEventListener('mousedown', onPointerDown);
        handleEl.addEventListener('touchstart', onPointerDown, { passive: false });
        document.addEventListener('mousemove', onPointerMove);
        document.addEventListener('touchmove', onPointerMove, { passive: false });
        document.addEventListener('mouseup', onPointerUp);
        document.addEventListener('touchend', onPointerUp);
    }

    // ---- Render All Visible Sticky Notes on Page Load ----
    function initStickyNotes() {
        // Calculate max z-index
        stickyNotes.forEach(note => {
            if (note.zIndex && note.zIndex > stickyMaxZ) {
                stickyMaxZ = note.zIndex;
            }
        });

        // Render all visible notes
        stickyNotes.forEach(note => {
            if (note.visible) {
                renderStickyNoteOnPage(note);
            }
        });
    }

    // Initialize on load
    initStickyNotes();

    // Close sticky manager with Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && stickyManagerEl && !stickyManagerEl.hidden) {
            closeStickyManager();
        }
    });

    // ===================== STICKY FORMAT TOOLBAR =====================
    // Floating toolbar that appears on text selection inside sticky notes.
    // Offers font-size presets and text-color swatches.

    const STICKY_TEXT_SIZES = [
        { name: '14', size: '14px', dataSize: 'small' },
        { name: '18', size: '18px', dataSize: 'medium' },
        { name: '24', size: '24px', dataSize: 'large' },
        { name: '32', size: '32px', dataSize: 'xlarge' },
    ];

    const STICKY_TEXT_COLORS = [
        { name: 'Black', hex: '#1a1a2e' },
        { name: 'Dark Gray', hex: '#4b5563' },
        { name: 'Red', hex: '#dc2626' },
        { name: 'Blue', hex: '#2563eb' },
        { name: 'Green', hex: '#059669' },
        { name: 'Purple', hex: '#7c3aed' },
        { name: 'Orange', hex: '#ea580c' },
        { name: 'Pink', hex: '#db2777' },
    ];

    let stickyFormatToolbar = null;
    let stickyFormatActiveBody = null;
    let stickyFormatSavedRange = null;

    function createFormatToolbar() {
        if (stickyFormatToolbar) return stickyFormatToolbar;

        const toolbar = document.createElement('div');
        toolbar.className = 'sticky-format-toolbar';
        toolbar.style.display = 'none';

        // Size input wrapper
        const sizeWrapper = document.createElement('div');
        sizeWrapper.className = 'sticky-format-toolbar__size-wrapper';
        
        const sizeInput = document.createElement('input');
        sizeInput.type = 'number';
        sizeInput.className = 'sticky-format-toolbar__size-input';
        sizeInput.min = '2';
        sizeInput.max = '30';
        sizeInput.step = '2';
        sizeInput.value = '14'; // Default
        sizeInput.title = 'Font Size';

        sizeInput.addEventListener('change', (e) => {
            let val = parseInt(sizeInput.value, 10);
            if (isNaN(val)) val = 14;
            if (val < 2) val = 2;
            if (val > 30) val = 30;
            if (val % 2 !== 0) val += 1; // force even
            sizeInput.value = val;
            
            // Restore selection before applying
            if (stickyFormatSavedRange) {
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(stickyFormatSavedRange);
            }
            
            applyStickyFontSize(val + 'pt');
        });

        // Update range on input interactions just in case
        sizeInput.addEventListener('mousedown', (e) => {
            // Do not prevent default so input can be focused
        });

        sizeWrapper.appendChild(sizeInput);
        toolbar.appendChild(sizeWrapper);

        // Divider
        const divider = document.createElement('span');
        divider.className = 'sticky-format-toolbar__divider';
        toolbar.appendChild(divider);

        // Color buttons
        STICKY_TEXT_COLORS.forEach(c => {
            const btn = document.createElement('button');
            btn.className = 'sticky-format-toolbar__color-btn';
            btn.type = 'button';
            btn.style.background = c.hex;
            btn.title = c.name;
            btn.dataset.color = c.hex;
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault(); // Prevent losing selection
                applyStickyTextColor(c.hex);
            });
            toolbar.appendChild(btn);
        });

        document.body.appendChild(toolbar);
        stickyFormatToolbar = toolbar;
        return toolbar;
    }

    function showFormatToolbar(selectionRect) {
        const toolbar = createFormatToolbar();
        const wasHidden = toolbar.style.display === 'none' || !toolbar.style.display;
        toolbar.style.display = 'flex';

        if (wasHidden) {
            // Position above the selection
            const toolbarRect = toolbar.getBoundingClientRect();
            let left = selectionRect.left + (selectionRect.width / 2) - (toolbarRect.width / 2);
            let top = selectionRect.top - toolbarRect.height - 12;

            // Clamp to viewport
            left = Math.max(8, Math.min(left, window.innerWidth - toolbarRect.width - 8));
            if (top < 8) {
                top = selectionRect.bottom + 12; // Show below if no room above
            }

            toolbar.style.left = left + 'px';
            toolbar.style.top = top + 'px';

            // Re-animate only if it was hidden
            toolbar.style.animation = 'none';
            toolbar.offsetHeight; // force reflow
            toolbar.style.animation = '';
        }
    }

    function hideFormatToolbar() {
        if (stickyFormatToolbar) {
            stickyFormatToolbar.style.display = 'none';
        }
        stickyFormatActiveBody = null;
        stickyFormatSavedRange = null;
    }

    // Apply font size using execCommand + span replacement
    function applyStickyFontSize(sizeValue) {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !stickyFormatActiveBody) return;

        // Use execCommand fontSize with value 7, then replace <font> tags with spans
        document.execCommand('fontSize', false, '7');

        // Find all <font size="7"> elements inside the active body and replace with styled spans
        const fontEls = stickyFormatActiveBody.querySelectorAll('font[size="7"]');
        let firstSpan = null;
        let lastSpan = null;
        
        fontEls.forEach(fontEl => {
            const span = document.createElement('span');
            span.style.fontSize = sizeValue;
            span.innerHTML = fontEl.innerHTML;
            fontEl.replaceWith(span);
            if (!firstSpan) firstSpan = span;
            lastSpan = span;
        });

        // Restore selection to the new spans
        if (firstSpan && lastSpan) {
            const newRange = document.createRange();
            newRange.setStart(firstSpan, 0);
            newRange.setEnd(lastSpan, lastSpan.childNodes.length);
            sel.removeAllRanges();
            sel.addRange(newRange);
            // Update saved range too
            stickyFormatSavedRange = newRange.cloneRange();
        }

        // Trigger save
        triggerStickyInputEvent(stickyFormatActiveBody);
        updateToolbarActiveStates();
    }

    // Apply text color
    function applyStickyTextColor(colorHex) {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !stickyFormatActiveBody) return;

        document.execCommand('foreColor', false, colorHex);

        // Trigger save
        triggerStickyInputEvent(stickyFormatActiveBody);
        updateToolbarActiveStates();
    }

    // Trigger an input event so the note auto-saves
    function triggerStickyInputEvent(el) {
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Highlight active size & color based on current selection
    function updateToolbarActiveStates() {
        if (!stickyFormatToolbar) return;

        // Detect current font size at cursor
        let currentSize = null;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            const node = sel.anchorNode;
            const el = node && node.nodeType === 3 ? node.parentElement : node;
            if (el) {
                currentSize = window.getComputedStyle(el).fontSize;
            }
        }

        // Update size input
        const sizeInput = stickyFormatToolbar.querySelector('.sticky-format-toolbar__size-input');
        if (sizeInput && currentSize) {
            let sizeVal = parseFloat(currentSize);
            if (currentSize.endsWith('px')) {
                sizeVal = Math.round(sizeVal * 0.75); // px to pt
            }
            if (!isNaN(sizeVal) && sizeVal >= 2 && sizeVal <= 30) {
                // round to nearest even
                sizeVal = Math.round(sizeVal / 2) * 2;
                sizeInput.value = sizeVal;
            }
        }

        // Detect current text color
        let currentColor = null;
        if (sel && sel.rangeCount > 0) {
            const node = sel.anchorNode;
            const el = node && node.nodeType === 3 ? node.parentElement : node;
            if (el) {
                currentColor = window.getComputedStyle(el).color;
            }
        }

        // Update color buttons
        stickyFormatToolbar.querySelectorAll('.sticky-format-toolbar__color-btn').forEach(btn => {
            // Compare by converting both to rgb
            const btnColor = hexToRgb(btn.dataset.color);
            btn.classList.toggle('sticky-format-toolbar__color-btn--active',
                currentColor === btnColor
            );
        });
    }

    // Convert hex to rgb string for comparison
    function hexToRgb(hex) {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgb(${r}, ${g}, ${b})`;
    }

    // Listen for text selection inside sticky note bodies
    document.addEventListener('selectionchange', () => {
        // If the focused element is within the toolbar, do nothing.
        if (document.activeElement && document.activeElement.closest('.sticky-format-toolbar')) {
            return;
        }

        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) {
            // Delay hide to allow toolbar button clicks
            setTimeout(() => {
                if (document.activeElement && document.activeElement.closest('.sticky-format-toolbar')) {
                    return;
                }
                const sel2 = window.getSelection();
                if (!sel2 || sel2.isCollapsed) {
                    hideFormatToolbar();
                }
            }, 150);
            return;
        }

        // Check if selection is inside a sticky note body
        const anchorNode = sel.anchorNode;
        const stickyBody = anchorNode && (anchorNode.nodeType === 3 ? anchorNode.parentElement : anchorNode);
        const noteBody = stickyBody ? stickyBody.closest('.sticky-note__body') : null;

        if (!noteBody) {
            // If focused on the size input, don't hide
            const isToolbar = anchorNode && anchorNode.nodeType === 1 ? anchorNode.closest('.sticky-format-toolbar') : (anchorNode && anchorNode.parentElement ? anchorNode.parentElement.closest('.sticky-format-toolbar') : null);
            if (isToolbar) return;

            hideFormatToolbar();
            return;
        }

        stickyFormatActiveBody = noteBody;

        // Get selection rect
        const range = sel.getRangeAt(0);
        stickyFormatSavedRange = range.cloneRange();
        const rect = range.getBoundingClientRect();

        if (rect.width === 0 && rect.height === 0) {
            hideFormatToolbar();
            return;
        }

        showFormatToolbar(rect);
        updateToolbarActiveStates();
    });

    // Hide toolbar when clicking outside
    document.addEventListener('mousedown', (e) => {
        if (stickyFormatToolbar && !stickyFormatToolbar.contains(e.target) && !e.target.closest('.sticky-note__body')) {
            hideFormatToolbar();
        }
    });

})();

