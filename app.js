/* ==========================================================================
   数字の裏にある、40万人のリアル — Interactive Stage Engine v3
   - Tap Left Half = Previous Slide | Tap Right Half = Next Slide
   - Swipe Right -> Left = Next Slide | Swipe Left -> Right = Previous Slide
   - Triple-Tap Anywhere = Toggle Fullscreen (keeps current slide intact)
   - Two-Way Real-Time Remote Sync with Mobile Teleprompter (script.html)
   ========================================================================== */

(() => {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const totalSlides = slides.length;
  if (!totalSlides) return;

  const deckEl = document.getElementById("deck");
  const progressBar = document.getElementById("progressBar");
  const hudChapter = document.getElementById("hudChapter");
  const hudSources = document.getElementById("hudSources");
  const startDeckBtn = document.getElementById("startDeckBtn");
  const tapFeedbackLeft = document.getElementById("tapFeedbackLeft");
  const tapFeedbackRight = document.getElementById("tapFeedbackRight");
  const fsToast = document.getElementById("fsToast");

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
  const crimeStep1Explain = document.getElementById("crimeStep1Explain");
  const crimePhotoLayers = Array.from(document.querySelectorAll("[data-photo-phase]"));

  let currentIdx = 0;
  let crimePhase = 1;
  let feedbackTimer = null;
  let toastTimer = null;

  const fmtInt = (n) => Math.round(n).toLocaleString("ja-JP");

  function flashEdge(side) {
    const el = side === "left" ? tapFeedbackLeft : tapFeedbackRight;
    if (!el) return;
    if (tapFeedbackLeft) tapFeedbackLeft.classList.remove("is-flash");
    if (tapFeedbackRight) tapFeedbackRight.classList.remove("is-flash");
    void el.offsetWidth;
    el.classList.add("is-flash");
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => el.classList.remove("is-flash"), 280);
  }

  function showToast(text) {
    if (!fsToast) return;
    fsToast.textContent = text;
    fsToast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => fsToast.classList.remove("is-show"), 1400);
  }

  /* ------------------------------------------------------------------------
     Two-Way Real-Time Remote Sync (Phone script.html <-> 60" Board index.html)
     Layer 1: BroadcastChannel + localStorage (instant same-browser sync)
     Layer 2: ntfy.sh HTTPS SSE/POST (cross-device over school Wi-Fi / 4G)
     ------------------------------------------------------------------------ */
  const params = new URLSearchParams(window.location.search);
  const SYNC_ROOM = (params.get("room") || "jp40man-chin-fan-202612").replace(/[^a-zA-Z0-9_-]/g, "");
  const CLIENT_ID = "deck-" + Math.random().toString(36).slice(2, 10);
  const STORAGE_KEY = "jp40man_sync_" + SYNC_ROOM;
  let lastAppliedTs = 0;
  let syncPostTimer = null;
  let bc = null;

  try {
    if ("BroadcastChannel" in window) {
      bc = new BroadcastChannel("jp40man:" + SYNC_ROOM);
      bc.onmessage = (ev) => applyRemoteSync(ev.data);
    }
  } catch (_) {}

  window.addEventListener("storage", (ev) => {
    if (ev.key !== STORAGE_KEY || !ev.newValue) return;
    try {
      applyRemoteSync(JSON.parse(ev.newValue));
    } catch (_) {}
  });

  function applyRemoteSync(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.sender === CLIENT_ID) return;
    const ts = Number(msg.ts || 0);
    if (ts && ts <= lastAppliedTs) return;
    if (ts) lastAppliedTs = ts;

    if (typeof msg.slide === "number" && Number.isFinite(msg.slide)) {
      const target = Math.max(0, Math.min(totalSlides - 1, Math.round(msg.slide)));
      const targetPhase = typeof msg.phase === "number" ? msg.phase : 1;
      const goingForward = target > currentIdx || (target === currentIdx && targetPhase > crimePhase);

      if (target !== currentIdx) {
        goToSlide(target, { crimePhase: targetPhase, fromRemote: true });
        flashEdge(goingForward ? "right" : "left");
      } else if (slides[currentIdx] && slides[currentIdx].dataset.slide === "6" && targetPhase !== crimePhase) {
        setCrimePhase(targetPhase, { fromRemote: true });
        flashEdge(goingForward ? "right" : "left");
      }
    }
  }

  function publishSyncState() {
    const msg = {
      slide: currentIdx,
      phase: crimePhase,
      sender: CLIENT_ID,
      ts: Date.now()
    };
    lastAppliedTs = Math.max(lastAppliedTs, msg.ts);

    try {
      if (bc) bc.postMessage(msg);
    } catch (_) {}
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(msg));
    } catch (_) {}

    // Cross-device HTTPS push (debounced slightly so triple-tap doesn't send intermediate jumps)
    clearTimeout(syncPostTimer);
    syncPostTimer = setTimeout(() => {
      try {
        fetch(`https://ntfy.sh/${encodeURIComponent(SYNC_ROOM)}`, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify(msg),
          keepalive: true
        }).catch(() => {});
      } catch (_) {}
    }, 240);
  }

  function connectRemoteSSE() {
    if (typeof EventSource === "undefined") return;
    try {
      const es = new EventSource(`https://ntfy.sh/${encodeURIComponent(SYNC_ROOM)}/sse`);
      es.onmessage = (ev) => {
        try {
          const outer = JSON.parse(ev.data);
          if (outer && outer.event === "message" && outer.message) {
            applyRemoteSync(JSON.parse(outer.message));
          }
        } catch (_) {}
      };
      es.onerror = () => {
        try { es.close(); } catch (_) {}
        setTimeout(connectRemoteSSE, 4000);
      };
    } catch (_) {}
  }

  /* ------------------------------------------------------------------------
     Count-up KPI animation
     ------------------------------------------------------------------------ */
  function animateCounts(slideEl) {
    const els = slideEl.querySelectorAll("[data-count]");
    els.forEach((el) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const duration = 900;
      const start = performance.now();
      el.textContent = "0";
      const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        el.textContent = fmtInt(target * eased);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------------------
     Animated Bars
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
      }, 140 + i * 65);
    });
  }

  /* ------------------------------------------------------------------------
     Slide 06: 3-Phase Interactive Crime Reversal Engine
     ------------------------------------------------------------------------ */
  function setCrimePhase(phase, opts = {}) {
    crimePhase = Math.max(1, Math.min(3, phase));

    crimeTabs.forEach((tab) => {
      const p = Number(tab.dataset.crimePhase);
      tab.classList.toggle("is-active", p === crimePhase);
    });

    crimePhotoLayers.forEach((layer) => {
      const p = Number(layer.dataset.photoPhase);
      layer.classList.toggle("is-active", p === crimePhase);
    });

    if (crimeStep1Explain) {
      crimeStep1Explain.style.display = crimePhase === 1 ? "flex" : "none";
    }

    if (crimePhase === 1 || crimePhase === 2) {
      if (crimeBarsPanel) crimeBarsPanel.style.display = "block";
      if (crimeTrendPanel) crimeTrendPanel.style.display = "none";
      if (crimeTrendSvg) crimeTrendSvg.classList.remove("is-drawn");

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
        if (crimePhaseBadge) {
          crimePhaseBadge.textContent = "STEP 1：全体平均との単純比較";
          crimePhaseBadge.className = "tag-pill tag-pill--crimson";
        }
        if (crimeStamp) {
          crimeStamp.textContent = "⚠ 表面比較の錯覚";
          crimeStamp.className = "crime-stamp crime-stamp--trap";
        }
        if (crimeInsightCard) crimeInsightCard.className = "card card--tint-crimson";
        if (crimeInsightTitle) crimeInsightTitle.textContent = "「留学生は日本人より犯罪率が高い」は本当か？";
        if (crimeInsightBody) {
          crimeInsightBody.innerHTML =
            '日本全体の人口比（172.8）と全留学生（208.1）だけを並べると一見高く見えますが、日本総人口には<strong>犯罪率の低い65歳以上が約3割</strong>含まれます。<strong>「ステップ2」</strong>で同世代比較を。';
        }
        if (crimeNextPhaseBtn) crimeNextPhaseBtn.textContent = "次へ：同世代（20代）と比較する →";
      } else {
        if (crimePhaseBadge) {
          crimePhaseBadge.textContent = "STEP 2：同世代（20代・10代）との厳密比較";
          crimePhaseBadge.className = "tag-pill tag-pill--navy";
        }
        if (crimeStamp) {
          crimeStamp.textContent = "✓ 同世代比較で完全逆転";
          crimeStamp.className = "crime-stamp crime-stamp--truth";
        }
        if (crimeInsightCard) crimeInsightCard.className = "card card--tint-navy";
        if (crimeInsightTitle) crimeInsightTitle.textContent = "同世代の日本人より、留学生の検挙率は低い";
        if (crimeInsightBody) {
          crimeInsightBody.innerHTML =
            '年齢を揃えると日本20代は<strong>265.9人</strong>、14〜19歳は<strong>341.5人</strong>。全留学生は<strong>208.1人</strong>、中国籍は<strong>183.8人</strong>と明確に低く、<strong>99.7%以上が無犯罪</strong>です。';
        }
        if (crimeNextPhaseBtn) crimeNextPhaseBtn.textContent = "次へ：10年間の推移を見る →";
      }
    } else {
      if (crimeBarsPanel) crimeBarsPanel.style.display = "none";
      if (crimeTrendPanel) crimeTrendPanel.style.display = "flex";
      if (crimeTrendSvg) {
        crimeTrendSvg.classList.remove("is-drawn");
        requestAnimationFrame(() => {
          setTimeout(() => crimeTrendSvg.classList.add("is-drawn"), 60);
        });
      }

      if (crimeStamp) {
        crimeStamp.textContent = "✓ 10年で10万人比 -56.4%（半減以下）";
        crimeStamp.className = "crime-stamp crime-stamp--truth";
      }
      if (crimeInsightCard) crimeInsightCard.className = "card card--tint-navy";
      if (crimeInsightTitle) crimeInsightTitle.textContent = "人口10万人比で見ると、10年で半分以下に低下";
      if (crimeInsightBody) {
        crimeInsightBody.innerHTML =
          '実数ではなく同じ<strong>人口10万人比</strong>で追うと、全留学生は<strong>503.7人→219.7人（-56.4%）</strong>、中国籍も<strong>361.5人→206.0人（-43.0%）</strong>へ大幅低下。近年も日本20代（265.9人）を下回る低水準を維持しています。';
      }
      if (crimeNextPhaseBtn) crimeNextPhaseBtn.textContent = "次のスライドへ（経済の限界）→";
    }

    if (!opts.fromRemote && !opts.silentSync) {
      publishSyncState();
    }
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
     Bottom Clickable Sources
     ------------------------------------------------------------------------ */
  function renderSources(slideEl) {
    if (!hudSources) return;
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
    if (!active) return;

    document.body.dataset.chapter = active.dataset.chapter || "intro";
    if (hudChapter) hudChapter.textContent = active.dataset.chapterLabel || "";
    if (progressBar) progressBar.style.width = `${((currentIdx + 1) / totalSlides) * 100}%`;

    renderSources(active);
    animateCounts(active);
    animateBars(active);

    if (active.dataset.slide === "6") {
      setCrimePhase(opts.crimePhase || 1, { fromRemote: true, silentSync: true });
    } else {
      crimePhase = 1;
    }

    try {
      if (history.replaceState) {
        history.replaceState(null, "", `#s${currentIdx + 1}`);
      }
    } catch (_) {}

    if (!opts.fromRemote && !opts.silentSync) {
      publishSyncState();
    }
  }

  function stepNext() {
    const active = slides[currentIdx];
    if (active && active.dataset.slide === "6" && crimePhase < 3) {
      setCrimePhase(crimePhase + 1);
      flashEdge("right");
      return;
    }
    if (currentIdx < totalSlides - 1) {
      goToSlide(currentIdx + 1);
      flashEdge("right");
    }
  }

  function stepPrev() {
    const active = slides[currentIdx];
    if (active && active.dataset.slide === "6" && crimePhase > 1) {
      setCrimePhase(crimePhase - 1);
      flashEdge("left");
      return;
    }
    if (currentIdx > 0) {
      const targetIdx = currentIdx - 1;
      const targetSlide = slides[targetIdx];
      goToSlide(targetIdx, { crimePhase: targetSlide && targetSlide.dataset.slide === "6" ? 3 : 1 });
      flashEdge("left");
    }
  }

  /* ------------------------------------------------------------------------
     Cover Start Button: Always Advance First, Then Request Fullscreen Safely
     ------------------------------------------------------------------------ */
  if (startDeckBtn) {
    startDeckBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      goToSlide(1);
      flashEdge("right");
      enterFullscreen();
    });
  }

  /* ------------------------------------------------------------------------
     Gestures:
       1. Swipe Right -> Left = Next Slide | Left -> Right = Prev Slide
          (Supports BOTH TouchEvents and Mouse/Pen Pointer drag)
       2. Tap Left Half = Prev | Tap Right Half = Next
       3. Triple-Tap Anywhere = Toggle Fullscreen (restores pre-burst slide!)
     ------------------------------------------------------------------------ */
  let touchStartX = 0;
  let touchStartY = 0;
  let touchActive = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerActive = false;
  let justSwipedAt = 0;

  // Triple-tap tracker
  let tapStreak = 0;
  let lastTapAt = 0;
  let burstStartAt = 0;
  let burstX = 0;
  let burstY = 0;
  let burstStartSlide = 0;
  let burstStartPhase = 1;

  function handleSwipeDelta(dx, dy) {
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      justSwipedAt = Date.now();
      tapStreak = 0;
      if (dx < 0) {
        // Right -> Left = Next Slide
        stepNext();
      } else {
        // Left -> Right = Previous Slide
        stepPrev();
      }
      return true;
    }
    return false;
  }

  if (deckEl) {
    deckEl.addEventListener("dragstart", (e) => e.preventDefault());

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
      handleSwipeDelta(dx, dy);
    }, { passive: true });

    // Mouse / stylus pointer drag support (skip touch to avoid double-trigger)
    deckEl.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if (e.target.closest("a, button, [role='tab']")) return;
      pointerActive = true;
      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
    });

    deckEl.addEventListener("pointerup", (e) => {
      if (!pointerActive || e.pointerType === "touch") return;
      pointerActive = false;
      const dx = e.clientX - pointerStartX;
      const dy = e.clientY - pointerStartY;
      handleSwipeDelta(dx, dy);
    });

    deckEl.addEventListener("click", (e) => {
      if (Date.now() - justSwipedAt < 420) return;
      if (e.target.closest("a, button, [role='tab']")) {
        tapStreak = 0;
        return;
      }

      const now = Date.now();
      const nearPrev = Math.hypot(e.clientX - burstX, e.clientY - burstY) < 120;

      if (tapStreak > 0 && (now - lastTapAt) < 420 && (now - burstStartAt) < 820 && nearPrev) {
        tapStreak += 1;
        lastTapAt = now;
      } else {
        // Fresh tap sequence — snapshot slide/phase BEFORE Tap 1 acts
        burstStartSlide = currentIdx;
        burstStartPhase = crimePhase;
        burstStartAt = now;
        lastTapAt = now;
        burstX = e.clientX;
        burstY = e.clientY;
        tapStreak = 1;
      }

      if (tapStreak >= 3) {
        tapStreak = 0;
        // Revert to slide before triple-tap so screen stays on exact slide
        if (currentIdx !== burstStartSlide || crimePhase !== burstStartPhase) {
          goToSlide(burstStartSlide, { crimePhase: burstStartPhase });
        }
        toggleFullscreen();
        return;
      }

      // Single tap: Left half = Previous, Right half = Next
      if (e.clientX < window.innerWidth * 0.5) {
        stepPrev();
      } else {
        stepNext();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Keyboard Controls (Backup for Clickers / Laptops)
     ------------------------------------------------------------------------ */
  window.addEventListener("keydown", (e) => {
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
    }
  });

  /* ------------------------------------------------------------------------
     Fullscreen API (Triple-Tap & F Key — Zero HUD Button Clutter)
     ------------------------------------------------------------------------ */
  function isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.msFullscreenElement
    );
  }

  function enterFullscreen() {
    try {
      const el = document.documentElement;
      if (isFullscreenActive()) return;
      const reqFn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (typeof reqFn === "function") {
        const res = reqFn.call(el);
        if (res && typeof res.catch === "function") {
          res.catch(() => {});
        }
      }
    } catch (_) {}
  }

  function exitFullscreenSafe() {
    try {
      if (!isFullscreenActive()) return;
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (typeof exitFn === "function") {
        const res = exitFn.call(document);
        if (res && typeof res.catch === "function") {
          res.catch(() => {});
        }
      }
    } catch (_) {}
  }

  function toggleFullscreen() {
    if (!isFullscreenActive()) {
      enterFullscreen();
      showToast("⛶ 全画面モード（3連タップで終了）");
    } else {
      exitFullscreenSafe();
      showToast("全画面を終了しました（3連タップで再開）");
    }
  }

  /* ------------------------------------------------------------------------
     Initialize from URL Hash & Sync on hashchange
     ------------------------------------------------------------------------ */
  function readHashSlide() {
    const m = window.location.hash.match(/s(\d+)/i);
    return m ? Math.max(0, Math.min(totalSlides - 1, Number(m[1]) - 1)) : 0;
  }

  window.addEventListener("hashchange", () => {
    const target = readHashSlide();
    if (target !== currentIdx) goToSlide(target, { silentSync: true });
  });

  goToSlide(readHashSlide(), { silentSync: true });
  connectRemoteSSE();
})();
