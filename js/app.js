/**
 * 一屏极简杂志风个人网站交互逻辑
 * 首页免下拉完整展示精简摘要，点击各卡片在弹窗中按需展开完整内容
 */
(function () {
  "use strict";

  const data = window.SITE_DATA;
  if (!data) {
    console.error("未找到 window.SITE_DATA，请检查 data/site-data.js 是否正常加载。");
    return;
  }

  const state = {
    achievementCategory: "全部",
    articleCategory: "全部",
    galleryCategory: "全部",
    activeGalleryList: [],
    currentPhotoIndex: 0,
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderMarkdown(rawText) {
    const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let inList = false;

    const formatInline = (text) => {
      let safe = escapeHtml(text);
      safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
      safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      return safe;
    };

    const closeList = () => {
      if (inList) {
        html.push("</ul>");
        inList = false;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) {
        closeList();
        continue;
      }
      if (line.startsWith("### ")) {
        closeList();
        html.push(`<h3>${formatInline(line.slice(4))}</h3>`);
      } else if (line.startsWith("## ")) {
        closeList();
        html.push(`<h2>${formatInline(line.slice(3))}</h2>`);
      } else if (line.startsWith("> ")) {
        closeList();
        html.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`);
      } else if (line.startsWith("- ") || line.startsWith("* ")) {
        if (!inList) {
          html.push("<ul>");
          inList = true;
        }
        html.push(`<li>${formatInline(line.slice(2))}</li>`);
      } else {
        closeList();
        html.push(`<p>${formatInline(line)}</p>`);
      }
    }

    closeList();
    return html.join("\n");
  }

  // Toast 轻提示
  let toastTimer = null;
  function showToast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2000);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement("textarea");
        input.value = text;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      showToast(successMsg);
    } catch (e) {
      showToast("复制失败，请手动复制");
    }
  }

  // 弹窗显隐管理
  function syncScrollLock() {
    const anyOpen =
      !$("#about-modal").hidden ||
      !$("#achievements-modal").hidden ||
      !$("#articles-modal").hidden ||
      !$("#reader-modal").hidden ||
      !$("#gallery-modal").hidden ||
      !$("#lightbox").hidden;
    document.body.classList.toggle("no-scroll", anyOpen);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    el.scrollTop = 0;
    syncScrollLock();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el || el.hidden) return;
    el.hidden = true;
    syncScrollLock();
  }

  // ==========================================================================
  // 1. 渲染一屏首页（精简视图）
  // ==========================================================================
  function renderHome() {
    const { site, profile, achievements = [], articles = [], gallery = [] } = data;
    const sections = site.sections || {};

    document.title = site.title || `${profile.name} · 个人主页`;
    $("#brand-mark").textContent = site.brandMark || profile.englishName || profile.name;
    $("#profile-status").textContent = profile.status || profile.role || "";

    // 左侧个人名片卡
    const heroImg = $("#hero-image");
    if (profile.heroImage && profile.heroImage.src) {
      heroImg.src = profile.heroImage.src;
      heroImg.alt = profile.heroImage.alt || profile.name;
    }
    $("#profile-name").textContent = profile.name || "";
    $("#profile-en-name").textContent = profile.englishName || "";
    $("#profile-meta-line").textContent = [profile.role, profile.location].filter(Boolean).join(" · ");
    $("#profile-short-bio").textContent = profile.shortBio || (profile.aboutParagraphs || [])[0] || "";
    $("#profile-mini-tags").innerHTML = (profile.tags || [])
      .slice(0, 3)
      .map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`)
      .join("");

    // 模块开关与网格适配
    const showAchievements = sections.achievements !== false;
    const showArticles = sections.articles !== false;
    const showGallery = sections.gallery !== false;

    $("#card-achievements").hidden = !showAchievements;
    $("#card-articles").hidden = !showArticles;
    $("#card-gallery").hidden = !showGallery;

    const showBottom = showArticles || showGallery;
    $("#bottom-row").hidden = !showBottom;
    if (showArticles !== showGallery) {
      $("#bottom-row").classList.add("single-col");
    }
    if (!showAchievements) $("#right-column").classList.add("no-top");
    if (!showBottom) $("#right-column").classList.add("no-bottom");

    // 01 成就缩略（最多显示 3 条）
    $("#achievements-count").textContent = `${achievements.length} 项`;
    const achPreview = $("#achievements-preview");
    if (!achievements.length) {
      achPreview.innerHTML = `<li class="empty-state">暂无成就记录</li>`;
    } else {
      achPreview.innerHTML = achievements
        .slice(0, 3)
        .map(
          (item) => `
          <li class="compact-item" tabindex="0" role="button" data-open-achievements="true">
            <span class="compact-item-date">${escapeHtml(item.year)}</span>
            <span class="compact-item-title">${escapeHtml(item.title)}</span>
            ${item.shortTag ? `<span class="compact-item-tag">${escapeHtml(item.shortTag)}</span>` : ""}
          </li>
        `
        )
        .join("");

      achPreview.querySelectorAll(".compact-item").forEach((el) => {
        const open = () => openAchievementsModal();
        el.addEventListener("click", open);
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        });
      });
    }

    // 02 文章缩略（最多显示 3 篇标题，点击直接进入阅读器）
    $("#articles-count").textContent = `${articles.length} 篇`;
    const artPreview = $("#articles-preview");
    if (!articles.length) {
      artPreview.innerHTML = `<li class="empty-state">暂无文章</li>`;
    } else {
      artPreview.innerHTML = articles
        .slice(0, 3)
        .map((art) => {
          const shortDate = art.shortDate || (art.date ? art.date.slice(2, 7).replace("-", ".") : "");
          return `
            <li class="compact-item" tabindex="0" role="button" data-article-id="${escapeHtml(art.id)}">
              <span class="compact-item-date">${escapeHtml(shortDate)}</span>
              <span class="compact-item-title">${escapeHtml(art.title)}</span>
            </li>
          `;
        })
        .join("");

      artPreview.querySelectorAll(".compact-item").forEach((el) => {
        const open = () => openArticleReader(el.dataset.articleId);
        el.addEventListener("click", open);
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        });
      });
    }

    // 03 相册 2×2 缩略图（点击直接看大图）
    $("#gallery-count").textContent = `${gallery.length} 张`;
    const galPreview = $("#gallery-preview");
    if (!gallery.length) {
      galPreview.innerHTML = `<div class="empty-state">暂无照片</div>`;
    } else {
      galPreview.innerHTML = gallery
        .slice(0, 4)
        .map(
          (photo, idx) => `
          <button type="button" class="mini-photo-btn" data-photo-index="${idx}" aria-label="查看大图：${escapeHtml(photo.title)}">
            <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.title)}" loading="eager" />
            <span class="mini-photo-caption">${escapeHtml(photo.title)}</span>
          </button>
        `
        )
        .join("");

      galPreview.querySelectorAll(".mini-photo-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.activeGalleryList = gallery;
          openLightbox(Number(btn.dataset.photoIndex));
        });
      });
    }

    // 极简底部栏
    const year = new Date().getFullYear();
    $("#footer-copyright").textContent = `© ${year} ${site.copyrightName || profile.name}`;

    const emailBtn = $("#footer-email-btn");
    if (profile.email) {
      emailBtn.textContent = profile.email;
      emailBtn.title = "点击复制邮箱";
      emailBtn.addEventListener("click", () => copyText(profile.email, "邮箱地址已复制"));
    } else {
      emailBtn.hidden = true;
    }

    $("#footer-socials").innerHTML = (profile.socials || [])
      .map(
        (s) =>
          `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)} ↗</a>`
      )
      .join("");
  }

  // ==========================================================================
  // 2. 展开弹窗：关于我与联系方式
  // ==========================================================================
  function renderAboutModal() {
    const { profile } = data;
    if (profile.heroImage && profile.heroImage.src) {
      $("#about-modal-img").src = profile.heroImage.src;
      $("#about-modal-img").alt = profile.heroImage.alt || profile.name;
      $("#about-modal-caption").textContent = profile.heroImage.caption || "";
    }
    $("#about-modal-name").textContent = profile.name || "";
    $("#about-modal-en").textContent = profile.englishName || "";
    $("#about-modal-role").textContent = [profile.role, profile.location].filter(Boolean).join(" · ");

    $("#about-modal-paragraphs").innerHTML = (profile.aboutParagraphs || [])
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("");

    $("#about-modal-tags").innerHTML = (profile.tags || [])
      .map((tag) => `<span class="tag-pill">${escapeHtml(tag)}</span>`)
      .join("");

    if (profile.email) {
      const link = $("#about-email-link");
      link.href = `mailto:${profile.email}`;
      link.textContent = profile.email;
      $("#about-copy-email").addEventListener("click", () => copyText(profile.email, "邮箱地址已复制"));
    } else {
      $("#about-email-link").hidden = true;
      $("#about-copy-email").hidden = true;
    }

    $("#about-socials").innerHTML = (profile.socials || [])
      .map(
        (s) =>
          `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)} ↗</a>`
      )
      .join("");
  }

  // ==========================================================================
  // 3. 展开弹窗：完整成就列表
  // ==========================================================================
  function renderAchievementsModal() {
    const achievements = data.achievements || [];
    const categories = ["全部", ...new Set(achievements.map((a) => a.category).filter(Boolean))];
    const filterEl = $("#achievements-filters");

    filterEl.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="filter-btn ${cat === state.achievementCategory ? "is-active" : ""}"
          role="tab"
          aria-selected="${cat === state.achievementCategory}"
          data-category="${escapeHtml(cat)}"
        >${escapeHtml(cat)}</button>
      `
      )
      .join("");

    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.achievementCategory = btn.dataset.category;
        renderAchievementsModal();
      });
    });

    const filtered =
      state.achievementCategory === "全部"
        ? achievements
        : achievements.filter((a) => a.category === state.achievementCategory);

    const listEl = $("#achievements-full-list");
    if (!filtered.length) {
      listEl.innerHTML = `<li class="empty-state">该分类下暂无成就记录。</li>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((item) => {
        const titleHtml = item.link
          ? `<a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title)} ↗</a>`
          : escapeHtml(item.title);
        return `
          <li class="full-achievement-item">
            <span class="achievement-year">${escapeHtml(item.year)}</span>
            <div>
              <div class="achievement-head">
                <h3 class="achievement-title">${titleHtml}</h3>
                ${item.category ? `<span class="badge">${escapeHtml(item.category)}</span>` : ""}
                ${item.shortTag ? `<span class="compact-item-tag">${escapeHtml(item.shortTag)}</span>` : ""}
              </div>
              <p class="achievement-summary">${escapeHtml(item.summary)}</p>
            </div>
          </li>
        `;
      })
      .join("");
  }

  function openAchievementsModal() {
    renderAchievementsModal();
    openModal("achievements-modal");
  }

  // ==========================================================================
  // 4. 展开弹窗：全部文章列表 & 沉浸式阅读器
  // ==========================================================================
  function renderArticlesModal() {
    const articles = data.articles || [];
    const categories = ["全部", ...new Set(articles.map((a) => a.category).filter(Boolean))];
    const filterEl = $("#articles-filters");

    filterEl.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="filter-btn ${cat === state.articleCategory ? "is-active" : ""}"
          role="tab"
          aria-selected="${cat === state.articleCategory}"
          data-category="${escapeHtml(cat)}"
        >${escapeHtml(cat)}</button>
      `
      )
      .join("");

    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.articleCategory = btn.dataset.category;
        renderArticlesModal();
      });
    });

    const filtered =
      state.articleCategory === "全部"
        ? articles
        : articles.filter((a) => a.category === state.articleCategory);

    const listEl = $("#articles-full-list");
    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state">该分类下暂无文章。</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (article) => `
        <article class="full-article-row" tabindex="0" role="button" data-article-id="${escapeHtml(article.id)}">
          <div class="mono-meta">${escapeHtml(article.date)}</div>
          <div>
            <h3 class="full-article-title">${escapeHtml(article.title)}</h3>
            <p class="full-article-excerpt">${escapeHtml(article.excerpt)}</p>
            <div>
              ${article.category ? `<span class="badge">${escapeHtml(article.category)}</span>` : ""}
              ${article.readTime ? `<span class="mono-meta" style="margin-left:8px">${escapeHtml(article.readTime)}</span>` : ""}
            </div>
          </div>
          <span class="mono-meta">→</span>
        </article>
      `
      )
      .join("");

    listEl.querySelectorAll(".full-article-row").forEach((row) => {
      const open = () => openArticleReader(row.dataset.articleId);
      row.addEventListener("click", open);
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function openArticlesModal() {
    renderArticlesModal();
    openModal("articles-modal");
  }

  function openArticleReader(articleId, updateHash = true) {
    const articles = data.articles || [];
    const index = articles.findIndex((a) => a.id === articleId);
    if (index === -1) return;

    const article = articles[index];
    $("#reader-category").textContent = article.category || "文章";
    $("#reader-date").textContent = article.date || "";
    $("#reader-readtime").textContent = article.readTime ? `约 ${article.readTime}` : "";
    $("#reader-title").textContent = article.title;

    const coverWrap = $("#reader-cover-wrap");
    const coverImg = $("#reader-cover");
    if (article.cover) {
      coverImg.src = article.cover;
      coverImg.alt = article.title;
      coverWrap.hidden = false;
    } else {
      coverWrap.hidden = true;
    }

    $("#reader-content").innerHTML = renderMarkdown(article.content);

    const prevArticle = articles[index - 1] || null;
    const nextArticle = articles[index + 1] || null;
    const prevBtn = $("#reader-prev-btn");
    const nextBtn = $("#reader-next-btn");

    if (prevArticle) {
      prevBtn.disabled = false;
      prevBtn.innerHTML = `<span class="reader-nav-label">← 上一篇</span><span class="reader-nav-title">${escapeHtml(prevArticle.title)}</span>`;
      prevBtn.onclick = () => openArticleReader(prevArticle.id);
    } else {
      prevBtn.disabled = true;
      prevBtn.innerHTML = `<span class="reader-nav-label">← 上一篇</span><span class="reader-nav-title">已是最新一篇</span>`;
      prevBtn.onclick = null;
    }

    if (nextArticle) {
      nextBtn.disabled = false;
      nextBtn.innerHTML = `<span class="reader-nav-label">下一篇 →</span><span class="reader-nav-title">${escapeHtml(nextArticle.title)}</span>`;
      nextBtn.onclick = () => openArticleReader(nextArticle.id);
    } else {
      nextBtn.disabled = true;
      nextBtn.innerHTML = `<span class="reader-nav-label">下一篇 →</span><span class="reader-nav-title">已是最后一篇</span>`;
      nextBtn.onclick = null;
    }

    openModal("reader-modal");
    if (updateHash) {
      history.replaceState(null, "", `#article/${encodeURIComponent(article.id)}`);
    }
  }

  function closeArticleReader() {
    closeModal("reader-modal");
    if (location.hash.startsWith("#article/")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  // ==========================================================================
  // 5. 展开弹窗：完整相册 & 全屏灯箱 Lightbox
  // ==========================================================================
  function renderGalleryModal() {
    const gallery = data.gallery || [];
    const categories = ["全部", ...new Set(gallery.map((g) => g.category).filter(Boolean))];
    const filterEl = $("#gallery-filters");

    filterEl.innerHTML = categories
      .map(
        (cat) => `
        <button
          type="button"
          class="filter-btn ${cat === state.galleryCategory ? "is-active" : ""}"
          role="tab"
          aria-selected="${cat === state.galleryCategory}"
          data-category="${escapeHtml(cat)}"
        >${escapeHtml(cat)}</button>
      `
      )
      .join("");

    filterEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.galleryCategory = btn.dataset.category;
        renderGalleryModal();
      });
    });

    const filtered =
      state.galleryCategory === "全部"
        ? gallery
        : gallery.filter((g) => g.category === state.galleryCategory);

    const gridEl = $("#gallery-full-grid");
    if (!filtered.length) {
      gridEl.innerHTML = `<div class="empty-state">该分类下暂无照片。</div>`;
      return;
    }

    gridEl.innerHTML = filtered
      .map(
        (photo, idx) => `
        <figure class="full-gallery-card" tabindex="0" role="button" data-index="${idx}">
          <div class="full-gallery-thumb">
            <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.title)}" loading="lazy" />
            ${photo.category ? `<span class="gallery-overlay-tag">${escapeHtml(photo.category)}</span>` : ""}
          </div>
          <figcaption class="full-gallery-info">
            <div class="full-gallery-head">
              <h3>${escapeHtml(photo.title)}</h3>
              <span class="mono-meta">${escapeHtml([photo.location, photo.date].filter(Boolean).join(" · "))}</span>
            </div>
            ${photo.caption ? `<p>${escapeHtml(photo.caption)}</p>` : ""}
          </figcaption>
        </figure>
      `
      )
      .join("");

    gridEl.querySelectorAll(".full-gallery-card").forEach((card) => {
      const open = () => {
        state.activeGalleryList = filtered;
        openLightbox(Number(card.dataset.index));
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function openGalleryModal() {
    renderGalleryModal();
    openModal("gallery-modal");
  }

  function openLightbox(index) {
    const list = state.activeGalleryList;
    if (!list || !list.length) return;
    state.currentPhotoIndex = (index + list.length) % list.length;
    updateLightbox();
    $("#lightbox").hidden = false;
    syncScrollLock();
  }

  function updateLightbox() {
    const list = state.activeGalleryList;
    const photo = list[state.currentPhotoIndex];
    if (!photo) return;
    $("#lightbox-counter").textContent = `${String(state.currentPhotoIndex + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
    const img = $("#lightbox-img");
    img.src = photo.src;
    img.alt = photo.title;
    $("#lightbox-title").textContent = photo.title || "";
    $("#lightbox-meta").textContent = [photo.location, photo.date].filter(Boolean).join(" · ");
    $("#lightbox-desc").textContent = photo.caption || "";
  }

  function stepLightbox(delta) {
    const list = state.activeGalleryList;
    if (!list || !list.length) return;
    state.currentPhotoIndex = (state.currentPhotoIndex + delta + list.length) % list.length;
    updateLightbox();
  }

  function closeLightbox() {
    const lb = $("#lightbox");
    if (lb.hidden) return;
    lb.hidden = true;
    syncScrollLock();
  }

  // ==========================================================================
  // 6. 绑定全部事件与快捷键
  // ==========================================================================
  function bindEvents() {
    // 主题切换
    $("#theme-toggle").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("site-theme", next);
      } catch (e) {}
      showToast(next === "dark" ? "已切换为深色模式" : "已切换为浅色纸感模式");
    });

    // 打开各模块弹窗
    const openAbout = () => openModal("about-modal");
    $("#open-about-top").addEventListener("click", openAbout);
    $("#profile-card").addEventListener("click", openAbout);
    $("#profile-card").addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openAbout();
      }
    });

    $("#open-achievements-btn").addEventListener("click", openAchievementsModal);
    $("#open-articles-btn").addEventListener("click", openArticlesModal);
    $("#open-gallery-btn").addEventListener("click", openGalleryModal);

    // 通用关闭按钮与遮罩点击关闭
    $$("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    ["about-modal", "achievements-modal", "articles-modal", "gallery-modal"].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener("click", (e) => {
        if (e.target === el) closeModal(id);
      });
    });

    // 文章阅读器关闭与分享
    $("#reader-close-btn").addEventListener("click", closeArticleReader);
    $("#reader-modal").addEventListener("click", (e) => {
      if (e.target === $("#reader-modal")) closeArticleReader();
    });
    $("#reader-share-btn").addEventListener("click", () => copyText(window.location.href, "文章链接已复制"));

    // 灯箱控制与手势滑动
    $("#lightbox-close").addEventListener("click", closeLightbox);
    $("#lightbox-prev").addEventListener("click", () => stepLightbox(-1));
    $("#lightbox-next").addEventListener("click", () => stepLightbox(1));
    $("#lightbox").addEventListener("click", (e) => {
      if (e.target === $("#lightbox")) closeLightbox();
    });

    let touchStartX = 0;
    $("#lightbox").addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    $("#lightbox").addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) stepLightbox(dx < 0 ? 1 : -1);
      },
      { passive: true }
    );

    // 键盘快捷键（按层级逐个关闭，不会误关底层）
    document.addEventListener("keydown", (e) => {
      if (!$("#lightbox").hidden) {
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") stepLightbox(-1);
        if (e.key === "ArrowRight") stepLightbox(1);
        return;
      }
      if (e.key === "Escape") {
        if (!$("#reader-modal").hidden) return closeArticleReader();
        ["gallery-modal", "articles-modal", "achievements-modal", "about-modal"].forEach((id) => {
          if (!document.getElementById(id).hidden) closeModal(id);
        });
      }
    });

    // 支持直接通过 #article/<id> 分享单篇文章
    const checkHash = () => {
      const match = location.hash.match(/^#article\/(.+)$/);
      if (match) {
        openArticleReader(decodeURIComponent(match[1]), false);
      }
    };
    window.addEventListener("hashchange", checkHash);
    checkHash();
  }

  renderHome();
  renderAboutModal();
  bindEvents();
})();
