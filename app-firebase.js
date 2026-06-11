// DevHub App - Firebase Version
let projectsCache = [];
let projectsListener = null;

document.addEventListener("DOMContentLoaded", async () => {
  // Initialize Firebase
  await firebaseService.initializeFirebase();

  setupMobileNav();
  setupLightbox();

  const page = document.body.dataset.page;

  if (page === "home") {
    setupHomePage();
  }

  if (page === "projects") {
    setupProjectsPage();
  }

  if (page === "project") {
    setupProjectPage();
  }

  if (page === "admin") {
    initAdminPage();
  }
});

// Override auth state change callback
window.onAuthStateChanged = (user) => {
  const adminDashboard = document.getElementById("admin-dashboard");
  if (adminDashboard) {
    syncAdminVisibility();
  }
};

function setupMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-nav");

  if (!toggle || !nav) {
    return;
  }

  const closeNav = () => {
    document.body.classList.remove("nav-open");
    toggle.setAttribute("aria-expanded", "false");
  };

  toggle.addEventListener("click", () => {
    const isOpen = document.body.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth <= 860) {
        closeNav();
      }
    });
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) {
      closeNav();
    }
  });
}

function setupLightbox() {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) {
    return;
  }

  const image = document.getElementById("lightbox-image");
  const title = document.getElementById("lightbox-title");
  const caption = document.getElementById("lightbox-caption");
  const closeButton = lightbox.querySelector("[data-lightbox-close]");
  const triggers = () => document.querySelectorAll("[data-lightbox-src]");
  let lastFocus = null;

  const close = () => {
    lightbox.hidden = true;
    lightbox.classList.remove("is-open");
    document.body.style.overflow = "";

    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  };

  const open = (trigger) => {
    const src = trigger.dataset.lightboxSrc || "";
    if (!src) {
      return;
    }

    lastFocus = trigger;
    if (image) {
      image.src = src;
      image.alt = trigger.dataset.lightboxTitle || "صورة المشروع";
    }

    if (title) {
      title.textContent = trigger.dataset.lightboxTitle || "صورة المشروع";
    }

    if (caption) {
      caption.textContent = trigger.dataset.lightboxCaption || "معاينة الصورة";
    }

    lightbox.hidden = false;
    lightbox.classList.add("is-open");
    document.body.style.overflow = "hidden";
  };

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest?.("[data-lightbox-src]");
    if (trigger) {
      event.preventDefault();
      open(trigger);
      return;
    }

    if (event.target === lightbox) {
      close();
    }
  });

  closeButton?.addEventListener("click", close);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !lightbox.hidden) {
      close();
    }
  });
}

// ========================
// Home Page Setup
// ========================

function setupHomePage() {
  setupProjectsListener(() => renderHomePage(projectsCache));
}

function renderHomePage(projects) {
  const latestUpdateTarget = document.getElementById("latest-update");
  const featuredTarget = document.getElementById("featured-project");
  const projectsCountTarget = document.getElementById("home-project-count");
  const updatesCountTarget = document.getElementById("home-update-count");
  const latestProjectLink = document.getElementById("home-latest-project-link");

  const sortedProjects = sortProjects(projects);
  const latestProject = sortedProjects[0];
  const latestUpdate = getLatestUpdate(sortedProjects);
  const totalUpdates = sortedProjects.reduce((sum, project) => sum + (project.updates?.length || 0), 0);

  if (projectsCountTarget) {
    projectsCountTarget.textContent = String(sortedProjects.length);
  }

  if (updatesCountTarget) {
    updatesCountTarget.textContent = String(totalUpdates);
  }

  if (latestUpdateTarget) {
    if (latestProject && latestUpdate) {
      latestUpdateTarget.innerHTML = `
        <div class="latest-update-card">
          <img class="cover-image" src="${escapeHtml(projectCover(latestProject))}" alt="${escapeHtml(latestProject.title)}">
          <div class="project-meta-row">
            <span class="chip">${escapeHtml(latestProject.status)}</span>
            <span class="chip">${escapeHtml(formatDate(latestUpdate.date))}</span>
          </div>
          <h3>${escapeHtml(latestProject.title)}</h3>
          <p class="muted">${escapeHtml(latestUpdate.title)}</p>
          <p>${escapeHtml(latestUpdate.note)}</p>
        </div>
      `;
    } else {
      latestUpdateTarget.innerHTML = `<p class="empty-state">لا توجد تحديثات منشورة بعد.</p>`;
    }
  }

  if (featuredTarget && latestProject) {
    const progress = clampNumber(latestProject.progress, 0, 100);
    featuredTarget.innerHTML = `
      <div class="project-cover">
        <img src="${escapeHtml(projectCover(latestProject))}" alt="${escapeHtml(latestProject.title)}">
      </div>
      <div class="project-body">
        <span class="chip">${escapeHtml(latestProject.category)}</span>
        <h3>${escapeHtml(latestProject.title)}</h3>
        <p>${escapeHtml(latestProject.summary)}</p>
        <div class="project-meta">
          <span class="chip">${escapeHtml(latestProject.status)}</span>
          <span class="chip">${escapeHtml(String(latestProject.progress || 0))}%</span>
          <span class="chip">${escapeHtml(String((latestProject.gallery || []).length))} صورة</span>
        </div>
        <div class="progress-meter" aria-label="نسبة التقدم">
          <div class="progress-meter-track">
            <span class="progress-meter-fill" style="width: ${progress}%"></span>
          </div>
          <span class="progress-meter-label">${progress}% مكتمل</span>
        </div>
        <div class="project-actions">
          <a class="button button-primary" href="project.html?slug=${encodeURIComponent(latestProject.slug)}">افتح الصفحة</a>
        </div>
      </div>
    `;
  }

  if (latestProjectLink && latestProject) {
    latestProjectLink.href = `project.html?slug=${encodeURIComponent(latestProject.slug)}`;
  }
}

// ========================
// Projects Page Setup
// ========================

function setupProjectsPage() {
  setupProjectsListener(() => renderProjectsPage(projectsCache));
}

function renderProjectsPage(projects) {
  const grid = document.getElementById("projects-grid");
  const searchInput = document.getElementById("projects-search");
  const resultsTarget = document.getElementById("projects-results");
  const filterButtons = Array.from(document.querySelectorAll("[data-project-filter]"));
  if (!grid) {
    return;
  }

  const sortedProjects = sortProjects(projects);
  let activeFilter = "all";
  let searchValue = "";

  const applyFilters = () => {
    const normalizedSearch = cleanText(searchValue).toLowerCase();
    const filteredProjects = sortedProjects.filter((project) => {
      const haystack = [
        project.title,
        project.summary,
        project.category,
        project.status,
        String(project.progress || 0),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = !normalizedSearch || haystack.includes(normalizedSearch);
      const matchesFilter = activeFilter === "all" || project.status === activeFilter;
      return matchesSearch && matchesFilter;
    });

    if (!sortedProjects.length) {
      grid.innerHTML = `
        <div class="empty-panel">
          <h2>لا توجد مشاريع بعد</h2>
          <p>عندما تضيفين مشروعًا من لوحة الإدارة سيظهر هنا تلقائيًا.</p>
        </div>
      `;
      if (resultsTarget) {
        resultsTarget.textContent = "لا توجد مشاريع للعرض بعد.";
      }
      return;
    }

    if (!filteredProjects.length) {
      grid.innerHTML = `
        <div class="empty-panel">
          <h2>لا توجد نتائج مطابقة</h2>
          <p>جرّبي تغيير كلمة البحث أو التصفية الحالية.</p>
          <button type="button" class="button button-primary" data-project-filter-reset>إعادة عرض الكل</button>
        </div>
      `;
      if (resultsTarget) {
        resultsTarget.textContent = "لا توجد نتائج مطابقة للبحث الحالي.";
      }
      return;
    }

    grid.innerHTML = filteredProjects
      .map((project) => {
        const progress = clampNumber(project.progress, 0, 100);
        return `
          <article class="project-card">
            <div class="project-cover">
              <img src="${escapeHtml(projectCover(project))}" alt="${escapeHtml(project.title)}">
            </div>
            <div class="project-body">
              <div class="project-topline">
                <span class="chip">${escapeHtml(project.category)}</span>
                <span class="chip chip-soft">${escapeHtml(formatDate(project.updatedAt))}</span>
              </div>
              <h2>${escapeHtml(project.title)}</h2>
              <p>${escapeHtml(project.summary)}</p>
              <div class="project-meta">
                <span class="chip">${escapeHtml(project.status)}</span>
                <span class="chip">${escapeHtml(String(progress))}%</span>
                <span class="chip">${escapeHtml(String(project.updates?.length || 0))} تحديث</span>
              </div>
              <div class="progress-meter" aria-label="نسبة التقدم">
                <div class="progress-meter-track">
                  <span class="progress-meter-fill" style="width: ${progress}%"></span>
                </div>
                <span class="progress-meter-label">${progress}% مكتمل</span>
              </div>
              <div class="project-actions">
                <a class="button button-secondary" href="project.html?slug=${encodeURIComponent(project.slug)}">فتح الصفحة</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    if (resultsTarget) {
      resultsTarget.textContent = `يتم عرض ${filteredProjects.length} من ${sortedProjects.length} مشروع.`;
    }
  };

  searchInput?.addEventListener("input", () => {
    searchValue = searchInput.value;
    applyFilters();
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.projectFilter || "all";
      filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
      applyFilters();
    });
  });

  grid.addEventListener("click", (event) => {
    const resetButton = event.target.closest?.("[data-project-filter-reset]");
    if (!resetButton) {
      return;
    }

    activeFilter = "all";
    searchValue = "";

    if (searchInput) {
      searchInput.value = "";
    }

    filterButtons.forEach((item) => item.classList.toggle("is-active", item.dataset.projectFilter === "all"));
    applyFilters();
  });

  if (!sortedProjects.length) {
    applyFilters();
    return;
  }

  applyFilters();
}

// ========================
// Project Page Setup
// ========================

function setupProjectPage() {
  setupProjectsListener(() => renderProjectPage(projectsCache));
}

function renderProjectPage(projects) {
  const shell = document.getElementById("project-shell");
  if (!shell) {
    return;
  }

  const slugFromUrl = new URLSearchParams(window.location.search).get("slug") || "smart-home";
  const project = projects.find((item) => item.slug === slugFromUrl) || projects[0];

  if (!project) {
    document.title = "DevHub | المشروع غير موجود";
    shell.innerHTML = `
      <section class="container section">
        <div class="empty-panel">
          <h1>المشروع غير موجود</h1>
          <p>الصفحة المطلوبة غير متوفرة. جرّبي العودة إلى صفحة المشاريع.</p>
          <a class="button button-primary" href="projects.html">العودة إلى المشاريع</a>
        </div>
      </section>
    `;
    return;
  }

  const gallery = projectGallery(project);
  document.title = `DevHub | ${project.title}`;
  const progress = clampNumber(project.progress, 0, 100);
  const updateItems = (project.updates || [])
    .map(
      (update) => `
        <article class="timeline-item">
          <time datetime="${escapeHtml(update.date)}">${escapeHtml(formatDate(update.date))}</time>
          <div>
            <div class="timeline-topline">
              <h3>${escapeHtml(update.title)}</h3>
              <span class="chip">${escapeHtml(update.status)}</span>
            </div>
            <p>${escapeHtml(update.note)}</p>
            ${
              update.images?.length
                ? `<div class="update-attachments">${update.images
                    .map(
                      (image, index) => `
                        <button type="button" class="mini-gallery-item" data-lightbox-src="${escapeHtml(image)}" data-lightbox-title="${escapeHtml(update.title)}" data-lightbox-caption="مرفق ${index + 1}">
                          <img src="${escapeHtml(image)}" alt="${escapeHtml(update.title)}">
                        </button>
                      `
                    )
                    .join("")}</div>`
                : ""
            }
          </div>
        </article>
      `
    )
    .join("");

  shell.innerHTML = `
    <section class="container breadcrumbs">
      <a href="index.html">الرئيسية</a>
      <span>/</span>
      <a href="projects.html">المشاريع</a>
      <span>/</span>
      <span>${escapeHtml(project.title)}</span>
    </section>

    <section class="container project-grid">
      <article class="project-main glass-card">
        <div class="project-cover project-cover-large">
          <img src="${escapeHtml(projectCover(project))}" alt="${escapeHtml(project.title)}">
        </div>
        <div class="project-body">
          <div class="project-topline">
            <span class="chip">${escapeHtml(project.category)}</span>
            <span class="chip chip-soft">${escapeHtml(formatDate(project.updatedAt))}</span>
          </div>
          <h1 class="project-title">${escapeHtml(project.title)}</h1>
          <p class="project-summary">${escapeHtml(project.summary)}</p>
          <div class="progress-meter" aria-label="نسبة التقدم">
            <div class="progress-meter-track">
              <span class="progress-meter-fill" style="width: ${progress}%"></span>
            </div>
            <span class="progress-meter-label">${progress}% مكتمل</span>
          </div>
          <div class="stats-grid">
            <div class="stat-card">
              <strong>${escapeHtml(String(progress))}%</strong>
              <span>نسبة التقدم</span>
            </div>
            <div class="stat-card">
              <strong>${escapeHtml(String(project.updates?.length || 0))}</strong>
              <span>تحديثات منشورة</span>
            </div>
            <div class="stat-card">
              <strong>${escapeHtml(String(gallery.length))}</strong>
              <span>صور للمعاينة</span>
            </div>
          </div>
          <div class="notice">هذه الصفحة للعرض فقط. الزائر يشاهد الصور والتحديثات، وأنتِ تنشرينها من لوحة الإدارة المنفصلة.</div>
          <div class="content-block">
            <div class="section-head section-head-inline">
              <div>
                <span class="eyebrow eyebrow-inline">وصف المشروع</span>
                <h2>تفاصيل مختصرة عن العمل</h2>
              </div>
            </div>
            <p class="rich-text">${escapeHtml(project.description)}</p>
          </div>
          <div class="content-block">
            <div class="section-head section-head-inline">
              <div>
                <span class="eyebrow eyebrow-inline">معرض الصور</span>
                <h2>صور المشروع</h2>
              </div>
            </div>
            <div class="gallery-grid">
              ${gallery
                .map(
                  (image, index) => `
                    <button type="button" class="gallery-card" data-lightbox-src="${escapeHtml(image)}" data-lightbox-title="${escapeHtml(project.title)}" data-lightbox-caption="صورة رقم ${index + 1}">
                      <figure>
                        <img src="${escapeHtml(image)}" alt="${escapeHtml(project.title)} - صورة ${index + 1}">
                        <figcaption>صورة ${index + 1}</figcaption>
                      </figure>
                    </button>
                  `
                )
                .join("")}
            </div>
          </div>
          <div class="content-block">
            <div class="section-head section-head-inline">
              <div>
                <span class="eyebrow eyebrow-inline">آخر التحديثات</span>
                <h2>خط زمني للمشروع</h2>
              </div>
            </div>
            <div class="timeline">${updateItems || `<p class="empty-state">لا توجد تحديثات بعد.</p>`}</div>
          </div>
        </div>
      </article>

      <aside class="project-sidebar glass-card">
        <div class="sidebar-cover">
          <img src="${escapeHtml(projectCover(project, "rose"))}" alt="${escapeHtml(project.title)}">
        </div>
        <h2>ملخص سريع</h2>
        <div class="side-stats">
          <div class="stat-card"><strong>${escapeHtml(project.status)}</strong><span>حالة المشروع</span></div>
          <div class="stat-card"><strong>${escapeHtml(String(project.progress || 0))}%</strong><span>نسبة التقدم</span></div>
          <div class="stat-card"><strong>${escapeHtml(String(project.updates?.length || 0))}</strong><span>عدد التحديثات</span></div>
        </div>
        <div class="sidebar-note">
          <h3>ملاحظة للزائر</h3>
          <p>الصفحة تعرض المعلومات فقط. الإضافة والرفع والتحديثات الجديدة تتم من لوحة الإدارة الخاصة.</p>
        </div>
        <a class="button button-secondary button-full" href="projects.html">رجوع إلى المشاريع</a>
      </aside>
    </section>
  `;
}

// ========================
// Admin Page Setup
// ========================

function initAdminPage() {
  const loginCard = document.getElementById("admin-login-card");
  const dashboard = document.getElementById("admin-dashboard");
  const loginForm = document.getElementById("admin-login-form");
  const logoutButton = document.getElementById("admin-logout");
  const flash = document.getElementById("admin-flash");
  const createProjectForm = document.getElementById("admin-create-project-form");
  const updateForm = document.getElementById("admin-add-update-form");
  const adminProjectsList = document.getElementById("admin-projects-list");
  const cancelEditButton = document.getElementById("admin-cancel-edit");
  const projectSubmitButton = document.getElementById("admin-project-submit");
  const projectTitleInput = document.getElementById("admin-project-title");
  const projectSlugInput = document.getElementById("admin-project-slug");
  const projectCategoryInput = document.getElementById("admin-project-category");
  const projectStatusInput = document.getElementById("admin-project-status");
  const projectProgressInput = document.getElementById("admin-project-progress");
  const projectSummaryInput = document.getElementById("admin-project-summary");
  const projectDescriptionInput = document.getElementById("admin-project-description");
  const projectCoverInput = document.getElementById("admin-cover-image");
  const projectGalleryInput = document.getElementById("admin-gallery-images");
  let editingProjectId = "";
  let uploadedCoverUrls = [];
  let uploadedGalleryUrls = [];

  if (!loginCard || !dashboard || !loginForm || !flash || !createProjectForm || !updateForm) {
    return;
  }

  // If a simple adminPassword is defined in `firebase-config.js`, enable
  // a password-only fallback. This is client-side only and not secure.
  const hasAdminPassword = typeof adminPassword !== "undefined" && adminPassword;
  const emailField = document.getElementById("admin-email");
  const emailFieldWrapper = emailField?.closest?.(".field");
  if (hasAdminPassword && emailFieldWrapper) {
    // hide email input when password-only mode enabled
    emailFieldWrapper.style.display = "none";
  }
  // Restore local admin session if present
  if (hasAdminPassword && sessionStorage.getItem("localAdminAuth") === "1") {
    window.localAdminAuthenticated = true;
    if (window.firebaseService) {
      window.firebaseService.currentUser = { uid: "local-admin", email: null };
    }
  }

  const setFlash = (type, message) => {
    flash.innerHTML = `<div class="flash ${escapeHtml(type)}">${escapeHtml(message)}</div>`;
  };

  const syncAdminVisibility = () => {
    const isLoggedIn = firebaseService.isAdminLoggedIn();
    loginCard.hidden = isLoggedIn;
    dashboard.hidden = !isLoggedIn;

    if (isLoggedIn) {
      refreshAdminDashboard();
      setupProjectsListener(() => refreshAdminDashboard());
    }
  };

  const resetProjectForm = () => {
    createProjectForm.reset();
    uploadedCoverUrls = [];
    uploadedGalleryUrls = [];

    if (projectSubmitButton) {
      projectSubmitButton.textContent = "حفظ المشروع";
    }

    if (cancelEditButton) {
      cancelEditButton.hidden = true;
    }

    editingProjectId = "";

    if (projectSlugInput?.dataset) {
      delete projectSlugInput.dataset.manual;
    }
  };

  const openProjectForEdit = (projectId) => {
    const project = projectsCache.find((item) => item.id === projectId);
    if (!project) {
      setFlash("error", "تعذر العثور على المشروع المراد تعديله.");
      return;
    }

    editingProjectId = project.id;
    uploadedCoverUrls = [project.cover] || [];
    uploadedGalleryUrls = project.gallery || [];

    if (projectTitleInput) projectTitleInput.value = project.title;
    if (projectSlugInput) {
      projectSlugInput.value = project.slug;
      projectSlugInput.dataset.manual = "1";
    }
    if (projectCategoryInput) projectCategoryInput.value = project.category;
    if (projectStatusInput) projectStatusInput.value = project.status;
    if (projectProgressInput) projectProgressInput.value = String(project.progress ?? 0);
    if (projectSummaryInput) projectSummaryInput.value = project.summary;
    if (projectDescriptionInput) projectDescriptionInput.value = project.description;
    if (projectSubmitButton) projectSubmitButton.textContent = "حفظ التعديلات";
    if (cancelEditButton) cancelEditButton.hidden = false;

    setFlash("success", `تم فتح ${project.title} للتعديل.`);
    createProjectForm.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const deleteProject = (projectId) => {
    const project = projectsCache.find((item) => item.id === projectId);

    if (!project) {
      setFlash("error", "المشروع المطلوب غير موجود.");
      return;
    }

    const confirmed = window.confirm(`هل تريدين حذف "${project.title}" نهائيًا؟`);
    if (!confirmed) {
      return;
    }

    firebaseService.deleteProject(projectId).then((result) => {
      if (result.success) {
        if (editingProjectId === projectId) {
          resetProjectForm();
        }
        setFlash("success", "تم حذف المشروع.");
      } else {
        setFlash("error", result.error || "تعذر حذف المشروع.");
      }
    });
  };

  const refreshAdminDashboard = () => {
    renderAdminStats(projectsCache);
    renderAdminProjects(projectsCache, editingProjectId);
    renderAdminLatest(projectsCache);
    renderProjectSelect(projectsCache);
  };

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const email = cleanText(formData.get("email") || "");
    const password = cleanText(formData.get("password") || "");

    // Password-only fallback
    if (hasAdminPassword && !email) {
      if (!password) {
        setFlash("error", "أدخلي كلمة المرور.");
        return;
      }

      if (password === adminPassword) {
        // Create a lightweight local session so existing code behaves as "logged in"
        window.localAdminAuthenticated = true;
        sessionStorage.setItem("localAdminAuth", "1");
        // set a synthetic currentUser so firebaseService checks pass
        if (window.firebaseService) {
          window.firebaseService.currentUser = { uid: "local-admin", email: null };
        }

        setFlash("success", "تم فتح لوحة الإدارة (وضع محلي).");
        loginForm.reset();
        syncAdminVisibility();
      } else {
        setFlash("error", "كلمة المرور غير صحيحة.");
      }

      return;
    }

    // Default: Firebase email/password auth
    if (!email || !password) {
      setFlash("error", "أدخلي البريد الإلكتروني وكلمة المرور.");
      return;
    }

    const result = await firebaseService.loginAdmin(email, password);
    if (result.success) {
      setFlash("success", "تم فتح لوحة الإدارة.");
      loginForm.reset();
      syncAdminVisibility();
    } else {
      setFlash("error", result.error || "فشل تسجيل الدخول.");
    }
  });

  logoutButton?.addEventListener("click", async () => {
    const result = await firebaseService.logoutAdmin();
    if (result.success) {
      setFlash("success", "تم تسجيل الخروج.");
      resetProjectForm();
      syncAdminVisibility();
    }
  });

  cancelEditButton?.addEventListener("click", () => {
    resetProjectForm();
    setFlash("success", "تم إلغاء وضع التعديل.");
    refreshAdminDashboard();
  });

  adminProjectsList?.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-admin-action]");
    if (!button) {
      return;
    }

    const action = button.dataset.adminAction || "";
    const id = button.dataset.id || "";

    if (!id) {
      return;
    }

    if (action === "edit-project") {
      openProjectForEdit(id);
      return;
    }

    if (action === "delete-project") {
      deleteProject(id);
    }
  });

  createProjectForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(createProjectForm);

    try {
      const title = cleanText(formData.get("title"));
      const summary = cleanText(formData.get("summary"));
      const description = cleanText(formData.get("description"));
      const category = cleanText(formData.get("category")) || "عام";
      const status = cleanText(formData.get("status")) || "قيد التنفيذ";
      const progress = clampNumber(formData.get("progress"), 0, 100);
      const slugInput = cleanText(formData.get("slug"));
      const slug = slugInput || slugify(title);

      if (!title || !summary || !description) {
        throw new Error("املئي العنوان والملخص والوصف.");
      }

      // Upload new cover image
      const coverFiles = getFilesFromInput("admin-cover-image");
      if (coverFiles.length > 0) {
        const uploadedUrls = await firebaseService.uploadMultipleImages(Array.from(coverFiles), "covers");
        uploadedCoverUrls = uploadedUrls;
      }

      // Upload new gallery images
      const galleryFiles = getFilesFromInput("admin-gallery-images");
      if (galleryFiles.length > 0) {
        const uploadedUrls = await firebaseService.uploadMultipleImages(Array.from(galleryFiles), "gallery");
        uploadedGalleryUrls = [...uploadedUrls, ...uploadedGalleryUrls];
      }

      const projectData = {
        slug,
        title,
        category,
        status,
        summary,
        description,
        progress,
        cover: uploadedCoverUrls[0] || uploadedGalleryUrls[0] || placeholderImage(title, "غلاف المشروع", "teal"),
        gallery: uploadedGalleryUrls.slice(0, 12),
      };

      if (editingProjectId) {
        const result = await firebaseService.updateProject(editingProjectId, projectData);
        if (result.success) {
          resetProjectForm();
          setFlash("success", "تم حفظ التعديلات بنجاح.");
        } else {
          throw new Error(result.error || "تعذر حفظ التعديلات.");
        }
      } else {
        const result = await firebaseService.addProject(projectData);
        if (result.success) {
          resetProjectForm();
          setFlash("success", "تمت إضافة المشروع بنجاح.");
        } else {
          throw new Error(result.error || "تعذر إضافة المشروع.");
        }
      }
    } catch (error) {
      setFlash("error", error instanceof Error ? error.message : "تعذر حفظ المشروع.");
    }
  });

  updateForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    try {
      const formData = new FormData(updateForm);
      const projectId = cleanText(formData.get("projectId"));
      const updateTitle = cleanText(formData.get("updateTitle"));
      const updateStatus = cleanText(formData.get("updateStatus")) || "قيد التنفيذ";
      const updateNote = cleanText(formData.get("updateNote"));
      const updateProgressValue = cleanText(formData.get("updateProgress"));

      if (!projectId) {
        throw new Error("اختاري مشروعًا أولًا.");
      }
      if (!updateTitle || !updateNote) {
        throw new Error("اكتبي عنوان التحديث والملاحظة.");
      }

      // Upload update images
      const updateFiles = getFilesFromInput("admin-update-images");
      let attachments = [];
      if (updateFiles.length > 0) {
        attachments = await firebaseService.uploadMultipleImages(Array.from(updateFiles), "updates");
      }

      const updateData = {
        title: updateTitle,
        status: updateStatus,
        note: updateNote,
        images: attachments,
      };

      const result = await firebaseService.addProjectUpdate(projectId, updateData);

      if (result.success) {
        // Update project status and progress if provided
        if (updateProgressValue) {
          await firebaseService.updateProject(projectId, {
            status: updateStatus,
            progress: clampNumber(updateProgressValue, 0, 100),
          });
        }

        updateForm.reset();
        setFlash("success", "تم نشر التحديث بنجاح.");
      } else {
        throw new Error(result.error || "تعذر نشر التحديث.");
      }
    } catch (error) {
      setFlash("error", error instanceof Error ? error.message : "تعذر نشر التحديث.");
    }
  });

  syncAdminVisibility();
}

function syncAdminVisibility() {
  const loginCard = document.getElementById("admin-login-card");
  const dashboard = document.getElementById("admin-dashboard");
  
  if (!loginCard || !dashboard) return;

  const isLoggedIn = firebaseService.isAdminLoggedIn();
  loginCard.hidden = isLoggedIn;
  dashboard.hidden = !isLoggedIn;

  if (isLoggedIn) {
    setupProjectsListener(() => {
      renderAdminStats(projectsCache);
      renderAdminProjects(projectsCache);
      renderAdminLatest(projectsCache);
      renderProjectSelect(projectsCache);
    });
  }
}

// ========================
// Real-time Listener Setup
// ========================

function setupProjectsListener(callback) {
  if (projectsListener) {
    projectsListener(); // Unsubscribe from previous listener
  }

  projectsListener = firebaseService.listenToProjects((result) => {
    if (result.success && Array.isArray(result.data)) {
      projectsCache = result.data;
      callback(result.data);
    } else if (!result.success) {
      console.warn("Projects listener error:", result.error);
      projectsCache = [];
      callback([]);
    }
  });
}

// ========================
// Render Functions
// ========================

function renderAdminStats(projects) {
  const totalProjects = document.getElementById("admin-total-projects");
  const totalUpdates = document.getElementById("admin-total-updates");
  const latestEdit = document.getElementById("admin-latest-edit");

  if (totalProjects) {
    totalProjects.textContent = String(projects.length);
  }

  const updatesCount = projects.reduce((sum, project) => sum + (project.updates?.length || 0), 0);
  if (totalUpdates) {
    totalUpdates.textContent = String(updatesCount);
  }

  const latestProject = sortProjects(projects)[0];
  if (latestEdit) {
    latestEdit.textContent = latestProject ? formatShortDate(latestProject.updatedAt) : "غير محدد";
  }
}

function renderAdminProjects(projects, editingId = "") {
  const list = document.getElementById("admin-projects-list");
  if (!list) {
    return;
  }

  if (!projects.length) {
    list.innerHTML = `<p class="empty-state">لا توجد مشاريع بعد.</p>`;
    return;
  }

  list.innerHTML = projects
    .map(
      (project) => `
        <article class="mini-project${project.id === editingId ? " is-editing" : ""}">
          <img src="${escapeHtml(projectCover(project))}" alt="${escapeHtml(project.title)}">
          <div>
            <strong>${escapeHtml(project.title)}</strong>
            <span>${escapeHtml(project.status)} · ${escapeHtml(String(project.progress || 0))}%</span>
            <div class="mini-project-actions">
              <a class="button button-secondary" href="project.html?slug=${encodeURIComponent(project.slug)}">فتح</a>
              <button class="button button-secondary" type="button" data-admin-action="edit-project" data-id="${escapeHtml(project.id)}">تعديل</button>
              <button class="button button-secondary" type="button" data-admin-action="delete-project" data-id="${escapeHtml(project.id)}">حذف</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");
}

function renderAdminLatest(projects) {
  const outlet = document.getElementById("admin-latest-update");
  if (!outlet) {
    return;
  }

  const project = sortProjects(projects)[0];
  const update = getLatestUpdate(projects);

  if (!project || !update) {
    outlet.innerHTML = `<p class="empty-state">لا توجد تحديثات بعد.</p>`;
    return;
  }

  outlet.innerHTML = `
    <div class="sidebar-update">
      <strong>${escapeHtml(update.title)}</strong>
      <span>${escapeHtml(project.title)} · ${escapeHtml(update.status)} · ${escapeHtml(formatShortDate(update.date))}</span>
      <p>${escapeHtml(update.note)}</p>
    </div>
  `;
}

function renderProjectSelect(projects) {
  const select = document.getElementById("admin-update-project");
  if (!select) {
    return;
  }

  if (!projects.length) {
    select.innerHTML = `<option value="">لا توجد مشاريع</option>`;
    return;
  }

  select.innerHTML = projects
    .map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.title)}</option>`)
    .join("");
}

// ========================
// Utility Functions
// ========================

function sortProjects(projects) {
  if (!Array.isArray(projects)) {
    console.warn("sortProjects: projects is not an array", projects);
    return [];
  }
  return [...projects].sort((a, b) => new Date(b.updatedAt || Date.now()) - new Date(a.updatedAt || Date.now()));
}

function getLatestUpdate(projects) {
  const latestProject = sortProjects(projects)[0];
  if (!latestProject || !latestProject.updates?.length) {
    return null;
  }

  return latestProject.updates[0];
}

function projectGallery(project) {
  if (Array.isArray(project.gallery) && project.gallery.length) {
    return project.gallery;
  }

  return [
    placeholderImage(project.title, "لقطة 1", "blue"),
    placeholderImage(project.title, "لقطة 2", "amber"),
    placeholderImage(project.title, "لقطة 3", "rose"),
    placeholderImage(project.title, "لقطة 4", "teal"),
  ];
}

function projectCover(project, theme = "teal") {
  return project.cover || placeholderImage(project.title, "غلاف المشروع", theme);
}

function placeholderImage(title, subtitle = "DevHub", theme = "teal") {
  const themes = {
    teal: ["#061019", "#0e2a39", "#154555", "#4de1c1"],
    blue: ["#07111b", "#102d49", "#1d4474", "#7cb7ff"],
    amber: ["#140f07", "#342012", "#553216", "#ffbf5e"],
    rose: ["#170b12", "#311320", "#501934", "#ff7c93"],
  };

  const [a, b, c, d] = themes[theme] || themes.teal;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" role="img" aria-labelledby="title desc">
      <title>${escapeXml(title)}</title>
      <desc>${escapeXml(subtitle)}</desc>
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${a}" />
          <stop offset="58%" stop-color="${b}" />
          <stop offset="100%" stop-color="${c}" />
        </linearGradient>
        <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${d}" />
          <stop offset="100%" stop-color="#ffffff" />
        </linearGradient>
        <filter id="blur">
          <feGaussianBlur stdDeviation="36" />
        </filter>
      </defs>
      <rect width="1200" height="800" fill="url(#bg)" />
      <circle cx="920" cy="120" r="230" fill="${d}" opacity="0.16" filter="url(#blur)" />
      <circle cx="220" cy="680" r="260" fill="${d}" opacity="0.12" filter="url(#blur)" />
      <rect x="110" y="100" width="380" height="56" rx="28" fill="rgba(255,255,255,0.11)" />
      <text x="150" y="138" fill="#ffffff" font-size="28" font-family="Segoe UI, Arial, sans-serif" font-weight="700">DevHub</text>
      <text x="110" y="280" fill="#ffffff" font-size="64" font-family="Segoe UI, Arial, sans-serif" font-weight="800">${escapeXml(title)}</text>
      <text x="110" y="340" fill="rgba(255,255,255,0.78)" font-size="32" font-family="Segoe UI, Arial, sans-serif">${escapeXml(subtitle)}</text>
      <rect x="110" y="430" width="560" height="220" rx="34" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.14)" />
      <rect x="154" y="472" width="440" height="28" rx="14" fill="rgba(255,255,255,0.24)" />
      <rect x="154" y="518" width="370" height="18" rx="9" fill="rgba(255,255,255,0.16)" />
      <rect x="154" y="552" width="320" height="18" rx="9" fill="rgba(255,255,255,0.16)" />
      <rect x="154" y="586" width="280" height="18" rx="9" fill="rgba(255,255,255,0.16)" />
      <rect x="770" y="180" width="300" height="300" rx="52" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" />
      <circle cx="920" cy="330" r="86" fill="url(#accent)" />
      <circle cx="920" cy="330" r="34" fill="rgba(8,19,31,0.92)" />
      <rect x="804" y="520" width="230" height="24" rx="12" fill="rgba(255,255,255,0.18)" />
      <rect x="804" y="560" width="180" height="20" rx="10" fill="rgba(255,255,255,0.14)" />
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getFilesFromInput(id) {
  const input = document.getElementById(id);
  return input instanceof HTMLInputElement ? input.files : [];
}

function slugify(value) {
  return cleanText(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s-]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || `project-${Date.now().toString(36)}`;
}

function cleanText(value) {
  return String(value ?? "").trim();
}

function clampNumber(value, min, max) {
  const number = Number.parseInt(String(value ?? "0"), 10);
  if (Number.isNaN(number)) {
    return min;
  }

  return Math.max(min, Math.min(max, number));
}

function formatDate(value) {
  if (!value) {
    return "غير محدد";
  }

  try {
    return new Intl.DateTimeFormat("ar", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function formatShortDate(value) {
  if (!value) {
    return "غير محدد";
  }

  try {
    return new Intl.DateTimeFormat("ar", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
