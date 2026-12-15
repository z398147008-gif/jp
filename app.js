/* ==========================================================================
   数字の裏にある、40万人のリアル — Interactive Stage Engine
   Optimized for 60" Iris Android Touch Board, Keyboard, Clicker & Desktop
   ========================================================================== */

(() => {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const totalSlides = slides.length;

  const progressBar = document.getElementById("progressBar");
  const hudChapter = document.getElementById("hudChapter");
  const hudSpeaker = document.getElementById("hudSpeaker");
  const hudSources = document.getElementById("hudSources");
  const slideCounter = document.getElementById("slideCounter");
  const stepDots = document.getElementById("stepDots");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const startDeckBtn = document.getElementById("startDeckBtn");
  const nextFromCoverBtn = document.getElementById("nextFromCoverBtn");
  const timerBtn = document.getElementById("timerBtn");
  const overviewBtn = document.getElementById("overviewBtn");
  const overviewModal = document.getElementById("overviewModal");
  const closeOverviewBtn = document.getElementById("closeOverviewBtn");
  const overviewGrid = document.getElementById("overviewGrid");

  // Slide 06 interactive crime reversal controls
  const crimeTabs = Array.from(document.querySelectorAll("[data-crime-phase]"));
  const crimeBarsPanel = document.getElementById("crimeBarsPanel");
  const crimeTrendPanel = document.getElementById("crimeTrendPanel");
  const crimeTrendSvg = document.getElementById("crimeTrendSvg");
  const crimePhaseBadge = document.getElementById("crimePhaseBadge");
  const crimeStamp = document.getElementById("crimeStamp");
  const crimeInsightCard = document.getElementById("crimeInsightCard");
  const crimeInsightTitle = document.getElementById("crimeInsightTitle");
  const crimeInsightBody = document.getElementById("crimeInsightBody");
  const crimeNextPhaseBtn = document.getElementById("crimeNextPhaseBtn");
  const crimeRows = Array.from(document.querySelectorAll(".crime-row"));

  let currentIdx = 0;
  let crimePhase = 1;

  // Format integer with commas
  const fmtInt = (n) => Math.round(n).toLocaleString("ja-JP");

  /* ------------------------------------------------------------------------
     Count-up KPI animation
     ------------------------------------------------------------------------ */
  function animateCounts(slideEl) {
    const els = slideEl.querySelectorAll("[data-count]");
    els.forEach((el) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const duration = 950;
      const start = performance.now();
      el.textContent = "0";
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        // easeOutExpo
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        el.textContent = fmtInt(target * eased);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------------------
     Animated Bars (reset on exit, fill smoothly on enter)
     ------------------------------------------------------------------------ */
  function resetBars(slideEl) {
    slideEl.querySelectorAll("[data-bar-width]").forEach((bar) => {
      bar.style.width = "0%";
    });
  }

  function animateBars(slideEl) {
    const bars = slideEl.querySelectorAll("[data-bar-width]");
    bars.forEach((bar, i) => {
      const targetW = bar.dataset.barWidth;
      bar.style.width = "0%";
      setTimeout(() => {
        bar.style.width = `${targetW}%`;
      }, 150 + i * 70);
    });
  }

  /* ------------------------------------------------------------------------
     Slide 06: 3-Phase Interactive Crime Reversal Engine
     ------------------------------------------------------------------------ */
  function setCrimePhase(phase) {
    crimePhase = Math.max(1, Math.min(3, phase));

    crimeTabs.forEach((tab) => {
      const p = Number(tab.dataset.crimePhase);
      tab.classList.toggle("is-active", p === crimePhase);
    });

    if (crimePhase === 1 || crimePhase === 2) {
      crimeBarsPanel.style.display = "block";
      crimeTrendPanel.style.display = "none";
      crimeTrendSvg.classList.remove("is-drawn");

      crimeRows.forEach((row) => {
        const showFrom = Number(row.dataset.showFrom || "1");
        const visible = crimePhase >= showFrom;
        row.classList.toggle("is-hidden-phase", !visible);
        const fill = row.querySelector("[data-crime-width]");
        if (fill) {
          if (visible) {
            fill.style.width = "0%";
            requestAnimationFrame(() => {
              setTimeout(() => {
                fill.style.width = `${fill.dataset.crimeWidth}%`;
              }, 80);
            });
          } else {
            fill.style.width = "0%";
          }
        }
      });

      if (crimePhase === 1) {
        crimePhaseBadge.textContent = "STEP 1：全体平均との単純比較";
        crimePhaseBadge.className = "tag-pill tag-pill--crimson";
        crimeStamp.textContent = "⚠ 表面比較の錯覚";
        crimeStamp.className = "crime-stamp crime-stamp--trap";
        crimeInsightCard.className = "card card--tint-crimson";
        crimeInsightTitle.textContent = "「留学生は日本人より犯罪率が高い」は本当か？";
        crimeInsightBody.innerHTML =
          '日本全体の人口比（172.8）と全留学生（208.1）だけを並べると、一見留学生が高く見えます。<br /><br />しかし日本総人口には<strong>犯罪率の極めて低い65歳以上が約3割</strong>含まれます。<strong>「ステップ2」</strong>で同世代と並べてみましょう。';
        crimeNextPhaseBtn.textContent = "次へ：同世代（20代）と比較する →";
      } else {
        crimePhaseBadge.textContent = "STEP 2：同世代（20代・10代）との厳密比較";
        crimePhaseBadge.className = "tag-pill tag-pill--navy";
        crimeStamp.textContent = "✓ 同世代比較で完全逆転";
        crimeStamp.className = "crime-stamp crime-stamp--truth";
        crimeInsightCard.className = "card card--tint-navy";
        crimeInsightTitle.textContent = "同世代の日本人より、留学生の検挙率は低い";
        crimeInsightBody.innerHTML =
          '年齢条件を揃えると、日本20代は<strong>265.9人</strong>、14〜19歳は<strong>341.5人</strong>。<br /><br />全留学生（正規滞在）は<strong>208.1人</strong>、中国籍留学生は<strong>183.8人</strong>と明確に低く、全体の<strong>99.7%以上が無犯罪</strong>です。';
        crimeNextPhaseBtn.textContent = "次へ：10年間の推移を見る →";
      }
    } else {
      // Phase 3: 10-year trend
      crimeBarsPanel.style.display = "none";
      crimeTrendPanel.style.display = "flex";
      crimeTrendSvg.classList.remove("is-drawn");
      requestAnimationFrame(() => {
        setTimeout(() => crimeTrendSvg.classList.add("is-drawn"), 60);
      });

      crimeStamp.textContent = "✓ 10年で検挙人員 ▲28.5%減";
      crimeStamp.className = "crime-stamp crime-stamp--truth";
      crimeInsightCard.className = "card card--tint-navy";
      crimeInsightTitle.textContent = "留学生は1.7倍に増えたのに、検挙実数は大幅減少";
      crimeInsightBody.innerHTML =
        '警察庁統計でも「留学」の刑法犯検挙人員は2016年の<strong>1,506人→1,077人（▲28.5%）</strong>へ減少（中国籍も<strong>▲24.2%</strong>）。殺人は46.4万人中わずか<strong>6人（0.0013%）</strong>。<br /><br />ただしコロナ禍後の急増に伴う<strong>窃盗・闇バイト</strong>対策は急務です。';
      crimeNextPhaseBtn.textContent = "次のスライドへ（経済の限界）→";
    }

    renderStepDots();
  }

  crimeTabs.forEach((tab) => {
    tab.addEventListener("click", (e) => {
      e.stopPropagation();
      setCrimePhase(Number(tab.dataset.crimePhase));
    });
  });

  if (crimeNextPhaseBtn) {
    crimeNextPhaseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (crimePhase < 3) {
        setCrimePhase(crimePhase + 1);
      } else {
        goToSlide(currentIdx + 1);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Slides 10 & 11: Tap-to-Spotlight Action Cards
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-spotlight-group]").forEach((group) => {
    const cards = Array.from(group.querySelectorAll(".action-card"));
    cards.forEach((card) => {
      const toggleSpotlight = (e) => {
        if (e.target.closest("a")) return;
        e.stopPropagation();
        const already = card.classList.contains("is-spotlight");
        cards.forEach((c) => c.classList.remove("is-spotlight", "is-dimmed"));
        if (!already) {
          card.classList.add("is-spotlight");
          cards.forEach((c) => {
            if (c !== card) c.classList.add("is-dimmed");
          });
        }
      };
      card.addEventListener("click", toggleSpotlight);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleSpotlight(e);
        }
      });
    });
  });

  /* ------------------------------------------------------------------------
     Step Dots & Bottom Source Chips
     ------------------------------------------------------------------------ */
  function renderStepDots() {
    stepDots.innerHTML = "";
    const activeSlide = slides[currentIdx];
    const maxPhase = Number(activeSlide.dataset.maxPhase || "0");
    if (maxPhase > 1) {
      for (let i = 1; i <= maxPhase; i++) {
        const d = document.createElement("span");
        d.className = "step-dot" + (i === crimePhase ? " is-current" : i < crimePhase ? " is-done" : "");
        stepDots.appendChild(d);
      }
    }
  }

  function renderSources(slideEl) {
    hudSources.innerHTML = "";
    let list = [];
    try {
      list = JSON.parse(slideEl.dataset.sources || "[]");
    } catch (_) {
      list = [];
    }
    if (!list.length) return;
    const prefix = document.createElement("span");
    prefix.style.cssText = "font-size:0.74rem;font-weight:700;color:var(--ink-muted);white-space:nowrap;";
    prefix.textContent = "出典:";
    hudSources.appendChild(prefix);

    list.forEach((item) => {
      const a = document.createElement("a");
      a.className = "source-chip";
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.innerHTML = `<span>${item.label}</span><span class="ext-arrow">↗</span>`;
      hudSources.appendChild(a);
    });
  }

  /* ------------------------------------------------------------------------
     Core Navigation
     ------------------------------------------------------------------------ */
  function goToSlide(idx, opts = {}) {
    const target = Math.max(0, Math.min(totalSlides - 1, idx));
    const prevSlide = slides[currentIdx];
    if (prevSlide && target !== currentIdx) {
      resetBars(prevSlide);
    }

    currentIdx = target;

    slides.forEach((slide, i) => {
      slide.classList.remove("is-active", "is-prev");
      if (i === currentIdx) {
        slide.classList.add("is-active");
      } else if (i < currentIdx) {
        slide.classList.add("is-prev");
      }
    });

    const active = slides[currentIdx];
    document.body.dataset.chapter = active.dataset.chapter || "intro";
    hudChapter.textContent = active.dataset.chapterLabel || "";
    hudSpeaker.dataset.speaker = active.dataset.speaker || "both";
    hudSpeaker.textContent = active.dataset.speakerLabel || "";

    const numStr = String(currentIdx + 1).padStart(2, "0");
    const totStr = String(totalSlides).padStart(2, "0");
    slideCounter.textContent = `${numStr} / ${totStr}`;
    progressBar.style.width = `${((currentIdx + 1) / totalSlides) * 100}%`;

    prevBtn.disabled = currentIdx === 0;
    nextBtn.disabled = currentIdx === totalSlides - 1;

    renderSources(active);
    animateCounts(active);
    animateBars(active);

    // Reset or apply Slide 06 phase
    if (active.dataset.slide === "6") {
      setCrimePhase(opts.crimePhase || 1);
    } else {
      renderStepDots();
    }

    // Clear action card spotlights on slide change
    active.querySelectorAll(".action-card").forEach((c) => {
      c.classList.remove("is-spotlight", "is-dimmed");
    });

    // Update URL hash cleanly without scroll jump
    if (history.replaceState) {
      history.replaceState(null, "", `#s${currentIdx + 1}`);
    }

    updateOverviewHighlight();
  }

  function stepNext() {
    const active = slides[currentIdx];
    if (active.dataset.slide === "6" && crimePhase < 3) {
      setCrimePhase(crimePhase + 1);
      return;
    }
    if (currentIdx < totalSlides - 1) {
      goToSlide(currentIdx + 1);
    }
  }

  function stepPrev() {
    const active = slides[currentIdx];
    if (active.dataset.slide === "6" && crimePhase > 1) {
      setCrimePhase(crimePhase - 1);
      return;
    }
    if (currentIdx > 0) {
      const targetIdx = currentIdx - 1;
      const targetSlide = slides[targetIdx];
      goToSlide(targetIdx, { crimePhase: targetSlide.dataset.slide === "6" ? 3 : 1 });
    }
  }

  prevBtn.addEventListener("click", stepPrev);
  nextBtn.addEventListener("click", stepNext);

  if (nextFromCoverBtn) {
    nextFromCoverBtn.addEventListener("click", () => goToSlide(1));
  }

  if (startDeckBtn) {
    startDeckBtn.addEventListener("click", () => {
      enterFullscreen();
      if (!timerRunning) startTimer();
      goToSlide(1);
    });
  }

  /* ------------------------------------------------------------------------
     Keyboard Controls
     ------------------------------------------------------------------------ */
  window.addEventListener("keydown", (e) => {
    if (overviewModal.classList.contains("is-open")) {
      if (e.key === "Escape" || e.key.toLowerCase() === "g") {
        e.preventDefault();
        closeOverview();
      }
      return;
    }

    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      if (document.activeElement && document.activeElement.tagName === "A") return;
      e.preventDefault();
      stepNext();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace") {
      e.preventDefault();
      stepPrev();
    } else if (e.key === "Home") {
      e.preventDefault();
      goToSlide(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goToSlide(totalSlides - 1);
    } else if (e.key.toLowerCase() === "f") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key.toLowerCase() === "g") {
      e.preventDefault();
      openOverview();
    }
  });

  /* ------------------------------------------------------------------------
     Touch Swipe Navigation (60-inch Iris Android Touch Interactive Board)
     ------------------------------------------------------------------------ */
  let touchStartX = 0;
  let touchStartY = 0;
  let touchActive = false;

  const deckEl = document.getElementById("deck");
  deckEl.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    touchActive = true;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  deckEl.addEventListener("touchend", (e) => {
    if (!touchActive || !e.changedTouches.length) return;
    touchActive = false;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) stepNext();
      else stepPrev();
    }
  }, { passive: true });

  /* ------------------------------------------------------------------------
     Fullscreen API
     ------------------------------------------------------------------------ */
  function enterFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      enterFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  fullscreenBtn.addEventListener("click", toggleFullscreen);

  document.addEventListener("fullscreenchange", () => {
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn.textContent = isFs ? "✕ 全画面終了" : "⛶ 全画面";
    fullscreenBtn.classList.toggle("is-active", isFs);
  });

  /* ------------------------------------------------------------------------
     10-Minute Presentation Countdown Timer
     ------------------------------------------------------------------------ */
  let remainingSec = 600;
  let timerRunning = false;
  let timerHandle = null;

  function renderTimer() {
    const sign = remainingSec < 0 ? "-" : "";
    const abs = Math.abs(remainingSec);
    const m = String(Math.floor(abs / 60)).padStart(2, "0");
    const s = String(abs % 60).padStart(2, "0");
    timerBtn.textContent = `${timerRunning ? "⏸" : "⏱"} ${sign}${m}:${s}`;
    timerBtn.style.color =
      remainingSec <= 30 ? "var(--accent-crimson)" :
      remainingSec <= 120 ? "var(--accent-amber)" : "";
  }

  function startTimer() {
    if (timerRunning) return;
    timerRunning = true;
    timerBtn.classList.add("is-active");
    renderTimer();
    timerHandle = setInterval(() => {
      remainingSec -= 1;
      renderTimer();
    }, 1000);
  }

  function pauseTimer() {
    timerRunning = false;
    timerBtn.classList.remove("is-active");
    clearInterval(timerHandle);
    timerHandle = null;
    renderTimer();
  }

  timerBtn.addEventListener("click", () => {
    if (timerRunning) pauseTimer();
    else startTimer();
  });

  timerBtn.addEventListener("dblclick", (e) => {
    e.preventDefault();
    pauseTimer();
    remainingSec = 600;
    renderTimer();
  });

  /* ------------------------------------------------------------------------
     Overview Modal Grid
     ------------------------------------------------------------------------ */
  function buildOverview() {
    overviewGrid.innerHTML = "";
    slides.forEach((slide, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "overview-tile";
      btn.dataset.idx = String(idx);
      const spk = slide.dataset.speaker || "both";
      const spkColor =
        spk === "chin" ? "var(--accent-navy)" :
        spk === "fan" ? "var(--accent-emerald)" : "var(--accent-crimson)";
      btn.innerHTML = `
        <div class="overview-tile-top">
          <span>SLIDE ${String(idx + 1).padStart(2, "0")} · ${slide.dataset.time || ""}</span>
          <span style="color:${spkColor};">${slide.dataset.speakerLabel || ""}</span>
        </div>
        <strong>${slide.dataset.title || ""}</strong>
      `;
      btn.addEventListener("click", () => {
        closeOverview();
        goToSlide(idx);
      });
      overviewGrid.appendChild(btn);
    });
  }

  function updateOverviewHighlight() {
    overviewGrid.querySelectorAll(".overview-tile").forEach((tile) => {
      tile.classList.toggle("is-current", Number(tile.dataset.idx) === currentIdx);
    });
  }

  function openOverview() {
    updateOverviewHighlight();
    overviewModal.classList.add("is-open");
  }

  function closeOverview() {
    overviewModal.classList.remove("is-open");
  }

  overviewBtn.addEventListener("click", openOverview);
  closeOverviewBtn.addEventListener("click", closeOverview);
  overviewModal.addEventListener("click", (e) => {
    if (e.target === overviewModal) closeOverview();
  });

  /* ------------------------------------------------------------------------
     Initialize from URL Hash & Sync on hashchange
     ------------------------------------------------------------------------ */
  function readHashSlide() {
    const m = window.location.hash.match(/s(\d+)/i);
    return m ? Math.max(0, Math.min(totalSlides - 1, Number(m[1]) - 1)) : 0;
  }

  window.addEventListener("hashchange", () => {
    const target = readHashSlide();
    if (target !== currentIdx) goToSlide(target);
  });

  buildOverview();
  renderTimer();
  goToSlide(readHashSlide());
})();
