(() => {
  "use strict";

  const root = document.documentElement;
  const modules = [...document.querySelectorAll(".module-card")];
  const filterButtons = [...document.querySelectorAll(".filter-button")];
  const lessonToggles = [...document.querySelectorAll(".lesson-toggle")];
  const progressPercent = document.querySelector("#progress-percent");
  const progressBar = document.querySelector("#progress-bar");
  const progressMessage = document.querySelector("#progress-message");
  const visibleCount = document.querySelector("#visible-count");
  const themeToggle = document.querySelector(".theme-toggle");
  const searchOverlay = document.querySelector("#search-overlay");
  const searchInput = document.querySelector("#search-input");
  const searchResults = document.querySelector("#search-results");
  const toast = document.querySelector("#toast");
  let selectedSearchIndex = -1;
  let visibleSearchResults = [];

  const storage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {}
    },
  };

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1800);
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    localStorage.setItem("ai-notes-theme", theme);
    document.querySelector('meta[name="theme-color"]').content =
      theme === "dark" ? "#101713" : "#f4f1e8";
  }

  themeToggle?.addEventListener("click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });

  const savedProgress = new Set(storage.get("ai-notes-progress", []));

  function updateProgress() {
    const completed = modules.filter((module) =>
      savedProgress.has(module.id),
    ).length;
    const percent = Math.round((completed / modules.length) * 100);

    progressPercent.textContent = percent;
    progressBar.style.width = `${percent}%`;
    progressMessage.textContent =
      completed === modules.length
        ? "六个章节已完成。现在用自测检验知识网络。"
        : completed === 0
          ? "完成第一课，建立你的 AI 知识坐标。"
          : `已完成 ${completed} / ${modules.length} 个章节，保持节奏。`;

    modules.forEach((module) => {
      const isComplete = savedProgress.has(module.id);
      const toggle = module.querySelector(".lesson-toggle");
      toggle.setAttribute("aria-pressed", String(isComplete));
      toggle.setAttribute(
        "aria-label",
        `${isComplete ? "取消完成" : "标记完成"} ${module.dataset.title}`,
      );
      const tocLink = document.querySelector(`[data-section="${module.id}"]`);
      tocLink?.classList.toggle("completed", isComplete);
    });

    storage.set("ai-notes-progress", [...savedProgress]);
  }

  lessonToggles.forEach((toggle) => {
    toggle.addEventListener("click", () => {
      const moduleId = toggle.closest(".module-card").id;
      if (savedProgress.has(moduleId)) {
        savedProgress.delete(moduleId);
        showToast("已取消完成标记");
      } else {
        savedProgress.add(moduleId);
        showToast("章节已完成 ✓");
      }
      updateProgress();
    });
  });

  updateProgress();

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((item) => item.classList.toggle("active", item === button));
      let count = 0;
      modules.forEach((module) => {
        const matches = filter === "all" || module.dataset.category === filter;
        module.hidden = !matches;
        if (matches) count += 1;
      });
      visibleCount.textContent = count;
    });
  });

  const revealObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add("visible");
              observer.unobserve(entry.target);
            });
          },
          { threshold: 0.08 },
        )
      : null;

  document.querySelectorAll(".reveal").forEach((element) => {
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add("visible");
  });

  const sectionLinks = [...document.querySelectorAll(".toc a")];
  const sectionObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              sectionLinks.forEach((link) =>
                link.classList.toggle("active", link.dataset.section === entry.target.id),
              );
            });
          },
          { rootMargin: "-25% 0px -60% 0px" },
        )
      : null;

  modules.forEach((module) => sectionObserver?.observe(module));

  function openSearch() {
    searchOverlay.classList.add("open");
    searchOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    window.setTimeout(() => searchInput.focus(), 50);
  }

  function closeSearch() {
    searchOverlay.classList.remove("open");
    searchOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    searchInput.value = "";
    renderSearchResults("");
  }

  function escapeHtml(value) {
    return value.replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[character],
    );
  }

  function searchModules(query) {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return [];
    return modules.filter((module) => {
      const haystack = [
        module.dataset.title,
        module.dataset.keywords,
        module.textContent,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }

  function renderSearchResults(query) {
    const matches = searchModules(query);
    visibleSearchResults = matches;
    selectedSearchIndex = matches.length ? 0 : -1;

    if (!query.trim()) {
      searchResults.innerHTML =
        '<p class="search-hint">试试搜索“梯度”“注意力”或“过拟合”</p>';
      return;
    }

    if (!matches.length) {
      searchResults.innerHTML =
        '<p class="search-hint">没有找到相关章节，换一个关键词试试。</p>';
      return;
    }

    searchResults.innerHTML = matches
      .map(
        (module, index) => `
          <button class="search-result${index === 0 ? " selected" : ""}" type="button" data-target="${module.id}">
            <span>${module.querySelector(".module-rail > span").textContent}</span>
            <div>
              <strong>${escapeHtml(module.dataset.title)}</strong>
              <small>${escapeHtml(module.querySelector(".module-meta span").textContent)}</small>
            </div>
            <i>↗</i>
          </button>
        `,
      )
      .join("");
  }

  function openSearchResult(targetId) {
    closeSearch();
    document.querySelector(`#${targetId}`)?.scrollIntoView({ behavior: "smooth" });
  }

  document.querySelectorAll(".search-trigger").forEach((button) => {
    button.addEventListener("click", openSearch);
  });

  searchOverlay.querySelector(".search-backdrop").addEventListener("click", closeSearch);
  searchInput.addEventListener("input", (event) => renderSearchResults(event.target.value));

  searchResults.addEventListener("click", (event) => {
    const result = event.target.closest(".search-result");
    if (result) openSearchResult(result.dataset.target);
  });

  searchInput.addEventListener("keydown", (event) => {
    const resultElements = [...searchResults.querySelectorAll(".search-result")];
    if (!resultElements.length) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      selectedSearchIndex =
        (selectedSearchIndex + direction + resultElements.length) % resultElements.length;
      resultElements.forEach((element, index) =>
        element.classList.toggle("selected", index === selectedSearchIndex),
      );
      resultElements[selectedSearchIndex].scrollIntoView({ block: "nearest" });
    }

    if (event.key === "Enter" && resultElements[selectedSearchIndex]) {
      event.preventDefault();
      openSearchResult(resultElements[selectedSearchIndex].dataset.target);
    }
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openSearch();
    }
    if (event.key === "Escape" && searchOverlay.classList.contains("open")) {
      closeSearch();
    }
    if (event.key === "/" && !searchOverlay.classList.contains("open")) {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;
      if (!isTyping) {
        event.preventDefault();
        openSearch();
      }
    }
  });

  document.querySelectorAll(".copy-button").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        showToast("公式已复制");
      } catch {
        showToast("复制失败，请手动选择");
      }
    });
  });

  const quizForm = document.querySelector("#quiz-form");
  const quizResult = document.querySelector("#quiz-result");

  quizForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const questions = [...quizForm.querySelectorAll(".quiz-question")];
    let answered = 0;
    let correct = 0;

    questions.forEach((question) => {
      question.classList.remove("answered-correct", "answered-wrong");
      const selected = question.querySelector('input[type="radio"]:checked');
      if (!selected) return;
      answered += 1;
      if (selected.value === question.dataset.answer) {
        correct += 1;
        question.classList.add("answered-correct");
      } else {
        question.classList.add("answered-wrong");
      }
    });

    if (answered < questions.length) {
      quizResult.textContent = `还有 ${questions.length - answered} 题未作答。`;
      quizResult.classList.remove("strong");
      return;
    }

    quizResult.textContent =
      correct === questions.length
        ? `4 / 4，全部正确。你已经把核心概念连起来了。`
        : `答对 ${correct} / 4 题。对照绿色与橙色标记复盘一下。`;
    quizResult.classList.add("strong");
  });

  document.querySelector("#current-year").textContent = new Date().getFullYear();
})();
