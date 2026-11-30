(function () {
  "use strict";

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ========================================================================
     1. Adaptive Header (Dark Cover / CTA -> Warm Paper) & Scroll-Spy
     ======================================================================== */
  var header = document.getElementById("site-header");
  var heroSection = document.getElementById("home");
  var ctaSection = document.getElementById("cta");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".header-nav a[data-nav]"));

  var spyTargets = [
    { id: "home", nav: "home" },
    { id: "challenges", nav: "home" },
    { id: "connectivity", nav: "home" },
    { id: "capabilities", nav: "capabilities" },
    { id: "demo", nav: "capabilities" },
    { id: "solutions", nav: "solutions" },
    { id: "architecture", nav: "architecture" },
    { id: "security", nav: "architecture" },
    { id: "ecosystem", nav: "architecture" },
    { id: "cta", nav: "architecture" }
  ];

  function updateHeaderState() {
    if (!header) return;
    var scrollY = window.scrollY || window.pageYOffset;
    var headerH = header.offsetHeight || 64;

    if (scrollY > 8) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }

    var inDark = false;
    if (heroSection) {
      var hr = heroSection.getBoundingClientRect();
      if (hr.top <= headerH * 0.5 && hr.bottom > headerH * 0.65) {
        inDark = true;
      }
    }
    if (!inDark && ctaSection) {
      var cr = ctaSection.getBoundingClientRect();
      if (cr.top <= headerH * 0.65 && cr.bottom > headerH * 0.65) {
        inDark = true;
      }
    }

    header.classList.toggle("is-dark", inDark);
    header.classList.toggle("is-light", !inDark);

    // Scroll-spy
    var activeNav = "home";
    for (var i = 0; i < spyTargets.length; i++) {
      var el = document.getElementById(spyTargets[i].id);
      if (!el) continue;
      var rect = el.getBoundingClientRect();
      if (rect.top <= headerH + 120) {
        activeNav = spyTargets[i].nav;
      }
    }
    navLinks.forEach(function (link) {
      var isActive = link.getAttribute("data-nav") === activeNav;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  var scrollTicking = false;
  function onScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(function () {
        updateHeaderState();
        scrollTicking = false;
      });
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", updateHeaderState, { passive: true });
  updateHeaderState();

  /* ========================================================================
     2. Mobile Accessible Drawer (Esc + Focus Restoration)
     ======================================================================== */
  var menuToggle = document.getElementById("menuToggle");
  var mobileDrawer = document.getElementById("mobileDrawer");
  var drawerClose = document.getElementById("drawerClose");
  var drawerLinks = Array.prototype.slice.call(document.querySelectorAll("[data-drawer-link]"));

  function openDrawer() {
    if (!mobileDrawer || !menuToggle) return;
    mobileDrawer.hidden = false;
    mobileDrawer.setAttribute("aria-hidden", "false");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "关闭导航菜单");
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(function () {
      mobileDrawer.classList.add("is-open");
      if (drawerLinks[0]) drawerLinks[0].focus();
    });
  }

  function closeDrawer(restoreFocus) {
    if (!mobileDrawer || !menuToggle || mobileDrawer.hidden) return;
    mobileDrawer.classList.remove("is-open");
    mobileDrawer.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "打开导航菜单");
    document.body.style.overflow = "";
    window.setTimeout(function () {
      if (!mobileDrawer.classList.contains("is-open")) {
        mobileDrawer.hidden = true;
      }
    }, prefersReduced ? 10 : 220);
    if (restoreFocus) {
      menuToggle.focus();
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      var expanded = menuToggle.getAttribute("aria-expanded") === "true";
      if (expanded) closeDrawer(true);
      else openDrawer();
    });
  }

  if (drawerClose) {
    drawerClose.addEventListener("click", function () {
      closeDrawer(true);
    });
  }

  drawerLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      closeDrawer(false);
    });
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 860 && mobileDrawer && !mobileDrawer.hidden) {
      closeDrawer(false);
    }
  });

  /* ========================================================================
     3. Hero 3-Stage Once-Only Reveal + Monospace Replay
     ======================================================================== */
  var heroStages = Array.prototype.slice.call(document.querySelectorAll("[data-hero-stage]"));
  var heroReplayBtn = document.getElementById("heroReplayBtn");
  var heroTimers = [];

  function clearHeroTimers() {
    heroTimers.forEach(function (t) { window.clearTimeout(t); });
    heroTimers = [];
  }

  function playHeroSequence() {
    clearHeroTimers();
    if (prefersReduced) {
      heroStages.forEach(function (el) { el.classList.remove("is-hidden"); });
      return;
    }
    heroStages.forEach(function (el) { el.classList.add("is-hidden"); });
    heroStages.forEach(function (el, idx) {
      var timer = window.setTimeout(function () {
        el.classList.remove("is-hidden");
      }, 120 + idx * 320);
      heroTimers.push(timer);
    });
  }

  // Play once on load
  playHeroSequence();

  if (heroReplayBtn) {
    heroReplayBtn.addEventListener("click", function () {
      playHeroSequence();
    });
  }

  /* ========================================================================
     4. Connectivity Interactive Topology (查记录 / 找依据 / 确认修改)
     ======================================================================== */
  var topoModes = {
    read: {
      code: "MODE: 查记录 · READ_ONLY_SCOPE",
      note: "按账号权限发现已发布的只读业务工具或授权数据表，拉取事实记录并输出结构化摘要或图表，不修改源系统数据。",
      mobile: "当前路径：业务系统 / 结构化数据 / 模型与技能 → [工具授权 · 只读查询] → IntegerAI · 任务编排 → 图表与报告",
      sources: ["biz", "data", "models"],
      edges: ["tool", "ro"],
      outputs: ["report"]
    },
    policy: {
      code: "MODE: 找依据 · KNOWLEDGE_CITATIONS",
      note: "在员工选定且获授权的知识库中检索制度条款，必要时定向补查缺项，回答附带原文出处并在打开引用时再次核验权限。",
      mobile: "当前路径：制度知识 / 模型与技能 → [库级可见 · 原文定位] → IntegerAI · 任务编排 → 引用",
      sources: ["knowledge", "models"],
      edges: ["kb"],
      outputs: ["citation"]
    },
    write: {
      code: "MODE: 确认修改 · SINGLE_RECORD_WRITE",
      note: "命中已发布单条写操作时，结合业务记录与制度依据生成冻结提案卡，经本人显式确认（及适用组织审批）后执行并返回源端回执或待核验。",
      mobile: "当前路径：业务系统 / 制度知识 / 模型与技能 → [工具授权 · 确认后执行] → IntegerAI · 任务编排 → 经确认的业务结果",
      sources: ["biz", "knowledge", "models"],
      edges: ["tool", "confirm"],
      outputs: ["result"]
    }
  };

  var topoOrder = ["read", "policy", "write"];
  var currentTopoMode = "read";
  var topoButtons = Array.prototype.slice.call(document.querySelectorAll("[data-topo-mode]"));
  var topoCanvas = document.getElementById("topologyCanvas");
  var topoProtocolCode = document.getElementById("topoProtocolCode");
  var topoProtocolNote = document.getElementById("topoProtocolNote");
  var topoMobileFlow = document.getElementById("topoMobileFlow");
  var topoCycleBtn = document.getElementById("topoCycleBtn");

  function setTopoMode(mode) {
    var cfg = topoModes[mode];
    if (!cfg || !topoCanvas) return;
    currentTopoMode = mode;
    topoCanvas.setAttribute("data-active-mode", mode);

    topoButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-topo-mode") === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    topoCanvas.querySelectorAll("[data-topo-node]").forEach(function (node) {
      var id = node.getAttribute("data-topo-node");
      var on = cfg.sources.indexOf(id) !== -1;
      node.classList.toggle("is-active", on);
      node.classList.toggle("is-dim", !on);
    });

    topoCanvas.querySelectorAll("[data-topo-wire]").forEach(function (wire) {
      var id = wire.getAttribute("data-topo-wire");
      var on = cfg.sources.indexOf(id) !== -1;
      wire.classList.toggle("is-active", on);
      wire.classList.toggle("is-dim", !on);
    });

    topoCanvas.querySelectorAll("[data-topo-label]").forEach(function (lbl) {
      var id = lbl.getAttribute("data-topo-label");
      lbl.classList.toggle("is-active", cfg.sources.indexOf(id) !== -1);
    });

    topoCanvas.querySelectorAll("[data-edge-tag]").forEach(function (tag) {
      var id = tag.getAttribute("data-edge-tag");
      tag.classList.toggle("is-active", cfg.edges.indexOf(id) !== -1);
    });

    topoCanvas.querySelectorAll("[data-topo-out]").forEach(function (out) {
      var id = out.getAttribute("data-topo-out");
      var on = cfg.outputs.indexOf(id) !== -1;
      out.classList.toggle("is-active", on);
      out.classList.toggle("is-dim", !on);
    });

    topoCanvas.querySelectorAll("[data-topo-outwire]").forEach(function (wire) {
      var id = wire.getAttribute("data-topo-outwire");
      var on = cfg.outputs.indexOf(id) !== -1;
      wire.classList.toggle("is-active", on);
      wire.classList.toggle("is-dim", !on);
    });

    topoCanvas.querySelectorAll("[data-topo-outlabel]").forEach(function (lbl) {
      var id = lbl.getAttribute("data-topo-outlabel");
      lbl.classList.toggle("is-active", cfg.outputs.indexOf(id) !== -1);
    });

    if (topoProtocolCode) topoProtocolCode.textContent = cfg.code;
    if (topoProtocolNote) topoProtocolNote.textContent = cfg.note;
    if (topoMobileFlow) topoMobileFlow.textContent = cfg.mobile;
  }

  topoButtons.forEach(function (btn, idx) {
    btn.addEventListener("click", function () {
      setTopoMode(btn.getAttribute("data-topo-mode"));
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = e.key === "ArrowRight"
          ? (idx + 1) % topoButtons.length
          : (idx - 1 + topoButtons.length) % topoButtons.length;
        topoButtons[next].focus();
        setTopoMode(topoButtons[next].getAttribute("data-topo-mode"));
      }
    });
  });

  if (topoCycleBtn) {
    topoCycleBtn.addEventListener("click", function () {
      var nextIdx = (topoOrder.indexOf(currentTopoMode) + 1) % topoOrder.length;
      setTopoMode(topoOrder[nextIdx]);
    });
  }

  setTopoMode("read");

  /* ========================================================================
     5. Capabilities 5-Step Editorial Tabs (Keyboard + Click)
     ======================================================================== */
  var capTabs = Array.prototype.slice.call(document.querySelectorAll("[data-cap-tab]"));
  var capPanels = Array.prototype.slice.call(document.querySelectorAll(".cap-panel"));
  var capNextBtn = document.getElementById("capNextBtn");
  var currentCap = 0;

  function activateCap(index) {
    currentCap = index;
    capTabs.forEach(function (tab, i) {
      var active = i === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    capPanels.forEach(function (panel, i) {
      panel.classList.toggle("is-active", i === index);
    });
  }

  capTabs.forEach(function (tab, idx) {
    tab.addEventListener("click", function () {
      activateCap(idx);
    });
    tab.addEventListener("keydown", function (e) {
      var target = null;
      if (e.key === "ArrowRight") target = (idx + 1) % capTabs.length;
      else if (e.key === "ArrowLeft") target = (idx - 1 + capTabs.length) % capTabs.length;
      else if (e.key === "Home") target = 0;
      else if (e.key === "End") target = capTabs.length - 1;
      if (target !== null) {
        e.preventDefault();
        activateCap(target);
        capTabs[target].focus();
      }
    });
  });

  if (capNextBtn) {
    capNextBtn.addEventListener("click", function () {
      activateCap((currentCap + 1) % capTabs.length);
    });
  }

  activateCap(0);

  /* ========================================================================
     6. Interactive Demo State Machine (Section 12 Complete Spec)
     ======================================================================== */
  var demoState = {
    step: 0, // 0..5
    excerptOpen: false,
    selectedBranch: "normal", // normal | pending | conflict
    outcome: null, // null | normal | cancel | pending | conflict
    normalSubstage: "sent", // sent | verified
    gateWarning: false
  };

  var demoVerifyTimer = 0;

  var demoLeft = document.getElementById("demoLeftPane");
  var demoRight = document.getElementById("demoRightPane");
  var demoTopPath = document.getElementById("demoTopPath");
  var demoStatusChip = document.getElementById("demoStatusChip");
  var demoPrevBtn = document.getElementById("demoPrevBtn");
  var demoNextBtn = document.getElementById("demoNextBtn");
  var demoResetBtn = document.getElementById("demoResetBtn");
  var demoCornerReset = document.getElementById("demoCornerReset");
  var demoLiveRegion = document.getElementById("demoLiveRegion");
  var stepPills = Array.prototype.slice.call(document.querySelectorAll("[data-demo-jump]"));

  function clearDemoTimer() {
    if (demoVerifyTimer) {
      window.clearTimeout(demoVerifyTimer);
      demoVerifyTimer = 0;
    }
  }

  function setStatusChip(text, variant) {
    if (!demoStatusChip) return;
    demoStatusChip.className = "chip" + (variant ? " " + variant : "");
    demoStatusChip.innerHTML = (variant ? '<span class="chip-dot" aria-hidden="true"></span>' : "") + text;
  }

  function announceDemo(text) {
    if (demoLiveRegion) {
      demoLiveRegion.textContent = text;
    }
  }

  function renderDemo() {
    if (!demoLeft || !demoRight) return;

    var step = demoState.step;
    var isCancelled = step === 5 && demoState.outcome === "cancel";
    var isResolved = demoState.outcome !== null;

    // Update top stepper pills
    stepPills.forEach(function (pill) {
      var n = parseInt(pill.getAttribute("data-demo-jump"), 10);
      pill.classList.remove("is-current", "is-done", "is-locked");
      pill.setAttribute("aria-current", n === step ? "step" : "false");

      if (isCancelled) {
        if (n < 4) pill.classList.add("is-done");
        else if (n === 5) pill.classList.add("is-current");
        else pill.classList.add("is-locked");
        pill.disabled = true;
      } else {
        pill.disabled = false;
        if (n === step) {
          pill.classList.add("is-current");
        } else if (n < step) {
          pill.classList.add("is-done");
        }
        // Step 5 is strictly locked until user explicitly confirms or cancels at Step 4
        if (n === 5 && !isResolved) {
          pill.classList.add("is-locked");
        }
      }
    });

    // Update bottom controls
    if (demoPrevBtn) {
      demoPrevBtn.disabled = step === 0 || isCancelled;
    }
    if (demoNextBtn) {
      if (step === 0) {
        demoNextBtn.textContent = "开始演示";
        demoNextBtn.disabled = false;
      } else if (step === 5) {
        demoNextBtn.textContent = "已完成";
        demoNextBtn.disabled = true;
      } else {
        demoNextBtn.textContent = "下一步";
        demoNextBtn.disabled = false;
      }
    }

    // Render step content
    if (step === 0) {
      if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 0 · 准备";
      setStatusChip("准备就绪", "");
      demoLeft.innerHTML =
        '<div class="demo-start-card">' +
          '<span class="chip chip-accent">步骤 0 / 准备</span>' +
          '<h4>查看一项工单任务。演示中的记录和人员均为示例。</h4>' +
          '<p>依次经历：提出任务 → 只读读取工单 → 核对《示例 SLA 手册》原文 → 冻结提案并显式确认 → 查看源系统结果。演示默认不自动播放。</p>' +
          '<button type="button" class="btn btn-primary" id="demoStartInner">' +
            '开始演示' +
            '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 10h11M11 6l4 4-4 4"/></svg>' +
          '</button>' +
        '</div>';

      demoRight.innerHTML =
        '<div class="win-section-title">右侧面板 · 任务依据与状态</div>' +
        '<div class="proposal-box">' +
          '<div class="proposal-head">' +
            '<span class="proposal-title">准备态 · 无源系统连接</span>' +
            '<span class="chip chip-demo">演示数据</span>' +
          '</div>' +
          '<dl class="kv-list">' +
            '<div class="kv-row"><dt>示例场景</dt><dd>售后 P1 工单查询与指派</dd></div>' +
            '<div class="kv-row"><dt>涉及能力</dt><dd>只读工具 · 知识引用 · 单条确认写</dd></div>' +
            '<div class="kv-row"><dt>可验证分支</dt><dd>正常核验 / 用户取消 / 待核验 / 版本冲突</dd></div>' +
            '<div class="kv-row"><dt>门禁规则</dt><dd>第 4 步未确认无法跳至结果</dd></div>' +
          '</dl>' +
          '<p class="proposal-notice">点击「开始演示」开始第一步；随时可点击「重新开始」清空状态。</p>' +
        '</div>';

      announceDemo("当前状态：步骤 0（准备）。演示中的记录和人员均为示例。");
      var innerStart = document.getElementById("demoStartInner");
      if (innerStart) {
        innerStart.addEventListener("click", function () {
          goToStep(1, true);
        });
      }
      return;
    }

    if (step === 1) {
      if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 1 · 提出任务";
      setStatusChip("任务已拆解", "chip-accent");
      demoLeft.innerHTML =
        '<div class="msg-user">' +
          '<div class="msg-meta"><span>01 · 员工提出任务</span><span>售后调度员（演示）</span></div>' +
          '<p>查一下今天未处理的 P1 工单和 SLA。准备把示例工单 DEMO-1042 指派给值班工程师，提交前给我确认。</p>' +
        '</div>' +
        '<div class="msg-agent">' +
          '<div class="msg-meta"><span>Agent 任务计划</span><span class="mono">3 项待办</span></div>' +
          '<p>已理解任务目标与确认要求，按当前账号授权规划执行步骤：</p>' +
          '<div class="demo-todo" style="margin-top:10px;">' +
            '<span class="todo-item"><span class="mono">01</span>查工单</span>' +
            '<span class="todo-item"><span class="mono">02</span>找 SLA</span>' +
            '<span class="todo-item"><span class="mono">03</span>准备指派（提交前确认）</span>' +
          '</div>' +
        '</div>';

      demoRight.innerHTML =
        '<div class="win-section-title">任务计划与准入范围</div>' +
        '<div class="proposal-box">' +
          '<div class="proposal-head">' +
            '<span class="proposal-title">已发现的获授权能力</span>' +
            '<span class="chip chip-ok">准备执行</span>' +
          '</div>' +
          '<dl class="kv-list">' +
            '<div class="kv-row"><dt>工单工具</dt><dd class="mono">ticket.list_open_p1 (只读)</dd></div>' +
            '<div class="kv-row"><dt>知识库</dt><dd>售后服务制度库（可见）</dd></div>' +
            '<div class="kv-row"><dt>写入工具</dt><dd class="mono">ticket.assign_single (需确认)</dd></div>' +
          '</dl>' +
          '<p class="proposal-notice">此时尚未读取记录，也未发起任何修改请求。</p>' +
        '</div>';

      announceDemo("步骤 1（提出任务）：已生成查工单、找 SLA、准备指派三项待办。");
      return;
    }

    if (step === 2) {
      if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 2 · 读取工单";
      setStatusChip("只读查询完成", "chip-ok");
      demoLeft.innerHTML =
        '<div class="msg-user">' +
          '<div class="msg-meta"><span>01 · 员工提出任务</span><span>已完成拆解</span></div>' +
          '<p>查一下今天未处理的 P1 工单和 SLA。准备把示例工单 DEMO-1042 指派给值班工程师，提交前给我确认。</p>' +
        '</div>' +
        '<div class="msg-agent">' +
          '<div class="msg-meta"><span>02 · 读取工单</span><span class="chip chip-ok">只读查询</span></div>' +
          '<p>通过已授权的工单查询工具，找到 2 条待处理记录。当前仅完成只读查询，尚未提交修改。</p>' +
          '<div class="demo-todo" style="margin-top:10px;">' +
            '<span class="todo-item is-done">✓ 查工单（2 条）</span>' +
            '<span class="todo-item"><span class="mono">02</span>找 SLA</span>' +
            '<span class="todo-item"><span class="mono">03</span>准备指派</span>' +
          '</div>' +
        '</div>';

      demoRight.innerHTML =
        '<div class="win-section-title">工单查询结果 · 只读查询</div>' +
        '<div class="ticket-list">' +
          '<div class="ticket-item is-selected">' +
            '<div class="ticket-top">' +
              '<span class="ticket-id">DEMO-1042</span>' +
              '<span class="chip chip-danger">P1 · 待指派</span>' +
            '</div>' +
            '<p class="ticket-desc">结算回调队列持续超时，影响华东示例渠道对账。</p>' +
            '<div class="ticket-meta">来源：工单系统（已授权） · 版本 v4 · 状态：待处理</div>' +
          '</div>' +
          '<div class="ticket-item">' +
            '<div class="ticket-top">' +
              '<span class="ticket-id">DEMO-1045</span>' +
              '<span class="chip chip-warn">P1 · 待核查</span>' +
            '</div>' +
            '<p class="ticket-desc">示例客户批量开票状态回传延迟 12 分钟。</p>' +
            '<div class="ticket-meta">来源：工单系统（已授权） · 版本 v2 · 状态：待处理</div>' +
          '</div>' +
        '</div>' +
        '<p class="proposal-notice">状态：读取完成，尚未提交修改。</p>';

      announceDemo("步骤 2（读取工单）：通过已授权工单查询工具找到 DEMO-1042 和 DEMO-1045 两条待处理 P1 记录，标记为只读查询。");
      return;
    }

    if (step === 3) {
      if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 3 · 核对知识依据";
      setStatusChip("引用可核对", "chip-accent");
      demoLeft.innerHTML =
        '<div class="msg-agent">' +
          '<div class="msg-meta"><span>03 · 核对知识依据</span><span class="chip chip-ok">已附出处</span></div>' +
          '<p>这类故障优先处理。依据<strong>《示例 SLA 手册》</strong>中的 P1 响应条款<span class="cite-badge">[1]</span>，P1 工单须在 15 分钟内指派值班工程师并更新为“处理中”。</p>' +
          '<div class="demo-todo" style="margin-top:10px;">' +
            '<span class="todo-item is-done">✓ 查工单</span>' +
            '<span class="todo-item is-done">✓ 找 SLA</span>' +
            '<span class="todo-item"><span class="mono">03</span>准备指派</span>' +
          '</div>' +
        '</div>' +
        '<div class="proposal-box">' +
          '<div class="proposal-head">' +
            '<span class="proposal-title">《示例 SLA 手册》· 第 2.1 节</span>' +
            '<button type="button" class="btn-mono" id="demoToggleExcerpt">' +
              (demoState.excerptOpen ? "收起来源摘录" : "查看来源") +
            '</button>' +
          '</div>' +
          '<p style="font-size:13px;color:var(--c-ink-500);">知识库：售后服务制度库 · 打开引用时再次核验账号权限（仅显示脱敏合成证据）。</p>' +
        '</div>';

      if (demoState.excerptOpen) {
        demoRight.innerHTML =
          '<div class="win-section-title">制度原文来源 · 展开视图</div>' +
          '<div class="excerpt-drawer">' +
            '<div class="proposal-head">' +
              '<span class="proposal-title">《示例 SLA 手册》§2.1 P1 响应条款</span>' +
              '<span class="chip chip-ok">权限复核通过</span>' +
            '</div>' +
            '<p class="excerpt-quote">' +
              '“2.1.1 优先级判定：影响核心结算、订单履约或大面积接口超时的故障定级为 P1。<br>' +
              '2.1.2 响应时限：P1 工单创建后 15 分钟内须明确值班工程师，并将状态置为‘处理中’，在备注栏注明按 P1 响应要求跟进。<br>' +
              '2.1.3 变更留痕：任何指派操作须由值班调度员核对目标工单号与负责人后确认执行。”' +
            '</p>' +
            '<div style="margin-top:12px;">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="demoCloseExcerpt">返回步骤视图</button>' +
            '</div>' +
          '</div>';
      } else {
        demoRight.innerHTML =
          '<div class="win-section-title">引用摘要与核对状态</div>' +
          '<div class="proposal-box is-verified">' +
            '<div class="proposal-head">' +
              '<span class="proposal-title">命中制度依据 [1]</span>' +
              '<span class="chip chip-accent">可核对原文</span>' +
            '</div>' +
            '<dl class="kv-list">' +
              '<div class="kv-row"><dt>文档名称</dt><dd>《示例 SLA 手册》</dd></div>' +
              '<div class="kv-row"><dt>定位章节</dt><dd>§2.1 P1 响应条款</dd></div>' +
              '<div class="kv-row"><dt>核心要求</dt><dd>15 分钟内指派值班工程师</dd></div>' +
              '<div class="kv-row"><dt>权限复核</dt><dd>当前演示账号可见</dd></div>' +
            '</dl>' +
            '<div style="margin-top:12px;">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="demoOpenExcerptRight">查看来源</button>' +
            '</div>' +
          '</div>';
      }

      announceDemo(
        demoState.excerptOpen
          ? "步骤 3（核对知识依据）：已展开《示例 SLA 手册》P1 响应条款原文摘录。"
          : "步骤 3（核对知识依据）：已定位《示例 SLA 手册》P1 响应条款，可点击查看来源展开原文。"
      );

      var btnToggle = document.getElementById("demoToggleExcerpt");
      var btnOpenR = document.getElementById("demoOpenExcerptRight");
      var btnClose = document.getElementById("demoCloseExcerpt");
      if (btnToggle) {
        btnToggle.addEventListener("click", function () {
          demoState.excerptOpen = !demoState.excerptOpen;
          renderDemo();
        });
      }
      if (btnOpenR) {
        btnOpenR.addEventListener("click", function () {
          demoState.excerptOpen = true;
          renderDemo();
        });
      }
      if (btnClose) {
        btnClose.addEventListener("click", function () {
          demoState.excerptOpen = false;
          renderDemo();
        });
      }
      return;
    }

    if (step === 4) {
      if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 4 · 核对并确认提案";
      setStatusChip("待本人确认", "chip-warn");

      demoLeft.innerHTML =
        '<div class="msg-agent">' +
          '<div class="msg-meta"><span>04 · 确认门禁（硬暂停）</span><span class="chip chip-warn">待本人确认</span></div>' +
          '<p>已根据工单 DEMO-1042 与《示例 SLA 手册》条款生成<strong>冻结单条指派提案</strong>。记录及拟修改字段已锁定，需由您核对后显式点击「确认演示操作」或「取消本次演示」。</p>' +
          '<div class="demo-todo" style="margin-top:10px;">' +
            '<span class="todo-item is-done">✓ 查工单</span>' +
            '<span class="todo-item is-done">✓ 找 SLA</span>' +
            '<span class="todo-item" style="border-color:var(--warn);color:var(--warn-text);">● 等待本人确认</span>' +
          '</div>' +
        '</div>' +
        '<fieldset class="branch-selector">' +
          '<legend>确认前可选的演示结果分支</legend>' +
          '<div class="branch-options">' +
            '<label class="branch-opt">' +
              '<input type="radio" name="demoBranch" value="normal"' + (demoState.selectedBranch === "normal" ? " checked" : "") + '>' +
              '<span>正常提交（源端核验成功）</span>' +
            '</label>' +
            '<label class="branch-opt">' +
              '<input type="radio" name="demoBranch" value="pending"' + (demoState.selectedBranch === "pending" ? " checked" : "") + '>' +
              '<span>查看待核验示例（源端响应超时 · 不自动重发）</span>' +
            '</label>' +
            '<label class="branch-opt">' +
              '<input type="radio" name="demoBranch" value="conflict"' + (demoState.selectedBranch === "conflict" ? " checked" : "") + '>' +
              '<span>查看记录冲突示例（源端版本已变更）</span>' +
            '</label>' +
          '</div>' +
        '</fieldset>';

      demoRight.innerHTML =
        '<div class="win-section-title">冻结确认卡 · 提交前核对</div>' +
        '<div class="proposal-box" id="demoConfirmCard" tabindex="-1">' +
          '<div class="proposal-head">' +
            '<span class="proposal-title">工单 DEMO-1042</span>' +
            '<span class="chip chip-warn"><span class="chip-dot" aria-hidden="true"></span>待本人确认</span>' +
          '</div>' +
          '<dl class="kv-list">' +
            '<div class="kv-row"><dt>目标工单</dt><dd class="mono">工单 DEMO-1042</dd></div>' +
            '<div class="kv-row"><dt>负责人</dt><dd>值班工程师</dd></div>' +
            '<div class="kv-row"><dt>状态</dt><dd>处理中</dd></div>' +
            '<div class="kv-row"><dt>备注</dt><dd>按 P1 响应要求跟进</dd></div>' +
          '</dl>' +
          '<p class="proposal-notice"><strong>确认后才发出这次提交。</strong>未确认前，“下一步”和步骤跳转均不能跳过这一步。</p>' +
          (demoState.gateWarning
            ? '<div class="gate-alert" role="alert">未确认无法进入下一步：请在此显式点击「确认演示操作」或「取消本次演示」。</div>'
            : '') +
          '<div class="gate-actions">' +
            '<button type="button" class="btn btn-primary btn-md" id="demoConfirmBtn">确认演示操作</button>' +
            '<button type="button" class="btn btn-secondary btn-md" id="demoCancelBtn">取消本次演示</button>' +
          '</div>' +
        '</div>';

      announceDemo(
        demoState.gateWarning
          ? "步骤 4 门禁拦截：未确认时不能跳到第 5 步，请点击确认演示操作或取消本次演示。"
          : "步骤 4（核对并确认提案）：状态为待本人确认，请核对工单 DEMO-1042 字段后确认或取消。"
      );

      // Bind branch radios
      demoLeft.querySelectorAll('input[name="demoBranch"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
          demoState.selectedBranch = radio.value;
        });
      });

      var confirmBtn = document.getElementById("demoConfirmBtn");
      var cancelBtn = document.getElementById("demoCancelBtn");
      if (confirmBtn) {
        confirmBtn.addEventListener("click", function () {
          clearDemoTimer();
          demoState.gateWarning = false;
          demoState.outcome = demoState.selectedBranch;
          demoState.step = 5;
          if (demoState.outcome === "normal") {
            demoState.normalSubstage = prefersReduced ? "verified" : "sent";
            renderDemo();
            if (!prefersReduced) {
              demoVerifyTimer = window.setTimeout(function () {
                if (demoState.step === 5 && demoState.outcome === "normal") {
                  demoState.normalSubstage = "verified";
                  renderDemo();
                }
              }, 560);
            }
          } else {
            renderDemo();
          }
        });
      }
      if (cancelBtn) {
        cancelBtn.addEventListener("click", function () {
          clearDemoTimer();
          demoState.gateWarning = false;
          demoState.outcome = "cancel";
          demoState.step = 5;
          renderDemo();
        });
      }
      return;
    }

    if (step === 5) {
      if (demoState.outcome === "normal") {
        var verified = demoState.normalSubstage === "verified";
        if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 5 · 查看结果（正常核验）";
        setStatusChip(verified ? "已核验" : "请求已发出", verified ? "chip-ok" : "chip-accent");

        demoLeft.innerHTML =
          '<div class="msg-agent">' +
            '<div class="msg-meta"><span>05 · 源端执行与核验结果</span><span class="chip ' + (verified ? "chip-ok" : "chip-accent") + '">' + (verified ? "已核验" : "请求已发出") + '</span></div>' +
            '<p id="demoResultHeading" tabindex="-1">' +
              (verified
                ? "<strong>源系统已接受，并已核对记录。</strong>回执 DEMO-R1042 · 指派成功。"
                : "<strong>请求已发出</strong>：正在等待源系统返回并读回核对工单 DEMO-1042 记录……") +
            '</p>' +
          '</div>' +
          '<div class="result-timeline">' +
            '<div class="result-stage-row">' +
              '<span><span class="mono" style="margin-right:8px;">STAGE 1</span>请求已发出（携带幂等键 IDEM-DEMO-1042）</span>' +
              '<span class="chip chip-ok">已完成</span>' +
            '</div>' +
            '<div class="result-stage-row">' +
              '<span><span class="mono" style="margin-right:8px;">STAGE 2</span>源端读回核对工单记录字段一致</span>' +
              '<span class="chip ' + (verified ? "chip-ok" : "chip-accent") + '">' + (verified ? "已核验" : "核对中") + '</span>' +
            '</div>' +
          '</div>' +
          '<div><button type="button" class="btn btn-secondary btn-sm" id="demoRestartInner">重新开始</button></div>';

        demoRight.innerHTML =
          '<div class="win-section-title">源端业务回执</div>' +
          '<div class="proposal-box is-verified">' +
            '<div class="proposal-head">' +
              '<span class="proposal-title">回执 DEMO-R1042 · 指派成功</span>' +
              '<span class="chip ' + (verified ? "chip-ok" : "chip-accent") + '">' + (verified ? "已核验" : "请求已发出") + '</span>' +
            '</div>' +
            '<dl class="kv-list">' +
              '<div class="kv-row"><dt>工单号</dt><dd class="mono">DEMO-1042</dd></div>' +
              '<div class="kv-row"><dt>负责人</dt><dd>值班工程师</dd></div>' +
              '<div class="kv-row"><dt>状态</dt><dd>处理中</dd></div>' +
              '<div class="kv-row"><dt>备注</dt><dd>按 P1 响应要求跟进</dd></div>' +
              '<div class="kv-row"><dt>数据来源</dt><dd>工单系统（演示数据）</dd></div>' +
            '</dl>' +
            '<p class="proposal-notice">“请求已发出”与“已核验”采用不同状态文案区分，避免把发包等同于生效。</p>' +
          '</div>';

        announceDemo(
          verified
            ? "步骤 5（查看结果）：源系统已接受，并已核对记录。回执 DEMO-R1042，指派成功。"
            : "步骤 5（查看结果）：请求已发出，正在核对源系统记录。"
        );
      } else if (demoState.outcome === "cancel") {
        if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 5 · 已取消";
        setStatusChip("已取消", "");

        demoLeft.innerHTML =
          '<div class="msg-agent">' +
            '<div class="msg-meta"><span>05 · 操作已取消</span><span class="chip">未提交修改</span></div>' +
            '<p id="demoResultHeading" tabindex="-1"><strong>已取消，本次演示没有提交修改。</strong></p>' +
            '<p style="margin-top:8px;color:var(--c-ink-500);">源系统记录 DEMO-1042 保持原样。点击下方「重新开始」回到准备态。</p>' +
          '</div>' +
          '<div><button type="button" class="btn btn-primary btn-sm" id="demoRestartInner">重新开始</button></div>';

        demoRight.innerHTML =
          '<div class="win-section-title">取消记录</div>' +
          '<div class="proposal-box">' +
            '<div class="proposal-head">' +
              '<span class="proposal-title">工单 DEMO-1042 · 未变更</span>' +
              '<span class="chip">已取消</span>' +
            '</div>' +
            '<dl class="kv-list">' +
              '<div class="kv-row"><dt>提交请求</dt><dd>未发出</dd></div>' +
              '<div class="kv-row"><dt>确认状态</dt><dd>用户主动取消</dd></div>' +
              '<div class="kv-row"><dt>后续操作</dt><dd>仅“重新开始”回到准备态</dd></div>' +
            '</dl>' +
          '</div>';

        announceDemo("已取消，本次演示没有提交修改。请点击重新开始回到准备态。");
      } else if (demoState.outcome === "pending") {
        if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 5 · 待核验示例";
        setStatusChip("待核验", "chip-warn");

        demoLeft.innerHTML =
          '<div class="msg-agent">' +
            '<div class="msg-meta"><span>05 · 结果未知分支</span><span class="chip chip-warn"><span class="chip-dot" aria-hidden="true"></span>待核验</span></div>' +
            '<p id="demoResultHeading" tabindex="-1"><strong>提交请求已发出，尚未确认是否生效。请核对源系统记录。</strong></p>' +
            '<p style="margin-top:8px;color:var(--c-ink-500);">平台不会自动重发写请求，以防源端已落库却造成重复提交。</p>' +
          '</div>' +
          '<div><button type="button" class="btn btn-secondary btn-sm" id="demoRestartInner">重新开始</button></div>';

        demoRight.innerHTML =
          '<div class="win-section-title">待核验详情</div>' +
          '<div class="proposal-box">' +
            '<div class="proposal-head">' +
              '<span class="proposal-title">工单 DEMO-1042 · 状态未知</span>' +
              '<span class="chip chip-warn">待核验</span>' +
            '</div>' +
            '<dl class="kv-list">' +
              '<div class="kv-row"><dt>请求状态</dt><dd>请求已发出</dd></div>' +
              '<div class="kv-row"><dt>待核验原因</dt><dd>源端回执响应超时，未读回最终状态</dd></div>' +
              '<div class="kv-row"><dt>自动重发</dt><dd>已禁止（幂等保护）</dd></div>' +
              '<div class="kv-row"><dt>建议下一步</dt><dd>打开源系统核对后再决定后续动作</dd></div>' +
            '</dl>' +
          '</div>';

        announceDemo("步骤 5（待核验示例）：提交请求已发出，尚未确认是否生效。请核对源系统记录。页面无自动重发。");
      } else if (demoState.outcome === "conflict") {
        if (demoTopPath) demoTopPath.textContent = "IntegerAI 任务演示 / 步骤 5 · 记录冲突示例";
        setStatusChip("失败 · 记录版本冲突", "chip-danger");

        demoLeft.innerHTML =
          '<div class="msg-agent">' +
            '<div class="msg-meta"><span>05 · 源端冲突分支</span><span class="chip chip-danger"><span class="chip-dot" aria-hidden="true"></span>失败 · 记录版本冲突</span></div>' +
            '<p id="demoResultHeading" tabindex="-1"><strong>记录已发生变化，操作未完成。请读取最新记录后重新发起确认。</strong></p>' +
            '<p style="margin-top:8px;color:var(--c-ink-500);">冻结提案绑定的源端版本与当前记录版本不一致，平台已中止覆盖。</p>' +
          '</div>' +
          '<div><button type="button" class="btn btn-secondary btn-sm" id="demoRestartInner">重新开始</button></div>';

        demoRight.innerHTML =
          '<div class="win-section-title">版本冲突详情</div>' +
          '<div class="proposal-box is-conflict">' +
            '<div class="proposal-head">' +
              '<span class="proposal-title">工单 DEMO-1042 · 写入中止</span>' +
              '<span class="chip chip-danger">失败 · 记录版本冲突</span>' +
            '</div>' +
            '<dl class="kv-list">' +
              '<div class="kv-row"><dt>提案锁定版本</dt><dd class="mono">etag: v4</dd></div>' +
              '<div class="kv-row"><dt>源端最新版本</dt><dd class="mono">etag: v5（已被其他同事更新）</dd></div>' +
              '<div class="kv-row"><dt>处理结果</dt><dd>未覆盖源系统数据</dd></div>' +
              '<div class="kv-row"><dt>恢复方式</dt><dd>重新读取最新记录并再次确认</dd></div>' +
            '</dl>' +
          '</div>';

        announceDemo("步骤 5（记录冲突示例）：记录已发生变化，操作未完成。请读取最新记录后重新发起确认。");
      }

      var restartInner = document.getElementById("demoRestartInner");
      if (restartInner) {
        restartInner.addEventListener("click", function () {
          resetDemo(true);
        });
      }
    }
  }

  function goToStep(targetStep, moveFocus) {
    // Hard Confirmation Gate: cannot enter Step 5 unless outcome is explicitly set via Step 4 buttons
    if (targetStep === 5 && demoState.outcome === null) {
      demoState.step = 4;
      demoState.gateWarning = true;
      renderDemo();
      var confirmCard = document.getElementById("demoConfirmCard");
      if (confirmCard) confirmCard.focus();
      return;
    }

    // In cancelled state, only reset returns to Step 0
    if (demoState.step === 5 && demoState.outcome === "cancel") {
      return;
    }

    clearDemoTimer();
    demoState.step = Math.max(0, Math.min(5, targetStep));
    if (demoState.step < 4) {
      demoState.gateWarning = false;
    }
    if (demoState.step < 5 && demoState.step !== 4) {
      demoState.excerptOpen = false;
    }
    renderDemo();

    if (moveFocus) {
      if (demoState.step === 4) {
        var btn = document.getElementById("demoConfirmBtn");
        if (btn) btn.focus();
      } else if (demoState.step === 5) {
        var res = document.getElementById("demoResultHeading");
        if (res) res.focus();
      }
    }
  }

  function resetDemo(moveFocus) {
    clearDemoTimer();
    demoState.step = 0;
    demoState.excerptOpen = false;
    demoState.selectedBranch = "normal";
    demoState.outcome = null;
    demoState.normalSubstage = "sent";
    demoState.gateWarning = false;
    renderDemo();
    if (moveFocus) {
      var startBtn = document.getElementById("demoStartInner");
      if (startBtn) startBtn.focus();
    }
  }

  if (demoPrevBtn) {
    demoPrevBtn.addEventListener("click", function () {
      if (demoState.step > 0 && !(demoState.step === 5 && demoState.outcome === "cancel")) {
        goToStep(demoState.step - 1, false);
      }
    });
  }

  if (demoNextBtn) {
    demoNextBtn.addEventListener("click", function () {
      if (demoState.step < 4) {
        goToStep(demoState.step + 1, false);
      } else if (demoState.step === 4) {
        // Explicit enforcement: Next MUST NOT bypass Step 4
        demoState.gateWarning = true;
        renderDemo();
        var confirmCard = document.getElementById("demoConfirmCard");
        if (confirmCard) confirmCard.focus();
      }
    });
  }

  if (demoResetBtn) {
    demoResetBtn.addEventListener("click", function () { resetDemo(true); });
  }
  if (demoCornerReset) {
    demoCornerReset.addEventListener("click", function () { resetDemo(true); });
  }

  stepPills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      var n = parseInt(pill.getAttribute("data-demo-jump"), 10);
      goToStep(n, true);
    });
  });

  // Initial static Step 0 render
  renderDemo();

  /* ========================================================================
     7. Solutions Expandable Processes & S7 Org Approval Branch
     ======================================================================== */
  document.querySelectorAll("[data-expand-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panelId = btn.getAttribute("aria-controls");
      var panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      var expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      panel.hidden = expanded;
      var spans = btn.querySelectorAll("span");
      if (spans[0]) spans[0].textContent = expanded ? "查看处理过程" : "收起处理过程";
      if (spans[1]) spans[1].textContent = expanded ? "↓" : "↑";
    });
  });

  var s7States = {
    pending: {
      chip: "待指定审批人处理",
      variant: "chip-warn",
      title: "已本人确认，待指定审批人处理。",
      detail: "提交人已完成字段核对并确认；当前尚未向源系统发出写请求，等待配置中的采购主管审批决定。"
    },
    approved: {
      chip: "审批通过 · 已核验",
      variant: "chip-ok",
      title: "指定审批人已批准，源系统已接受补货单（回执 PO-R308）。",
      detail: "审批通过后才向源系统发出单条写入请求，并读回核验物料数量与单价与冻结提案一致。"
    },
    rejected: {
      chip: "审批未通过",
      variant: "chip-danger",
      title: "审批未通过，本次操作未向源系统提交修改。",
      detail: "指定审批人已退回提案，记录保持原状，业务活动日志完整保留本人确认与审批拒绝记录。"
    }
  };

  var s7Chip = document.getElementById("s7StatusChip");
  var s7Text = document.getElementById("s7StatusText");
  var s7Detail = document.getElementById("s7StatusDetail");

  document.querySelectorAll("[data-s7-state]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-s7-state");
      var cfg = s7States[key];
      if (!cfg) return;
      if (s7Chip) {
        s7Chip.className = "chip " + cfg.variant;
        s7Chip.textContent = cfg.chip;
      }
      if (s7Text) s7Text.textContent = cfg.title;
      if (s7Detail) s7Detail.textContent = cfg.detail;
    });
  });

  /* ========================================================================
     8. Architecture Technical Drawer (Keyboard + Esc + Focus Restoration)
     ======================================================================== */
  var techArchToggle = document.getElementById("techArchToggle");
  var techArchDrawer = document.getElementById("techArchDrawer");
  var techArchClose = document.getElementById("techArchClose");

  function setTechArch(open, restoreFocus) {
    if (!techArchToggle || !techArchDrawer) return;
    techArchDrawer.hidden = !open;
    techArchToggle.setAttribute("aria-expanded", open ? "true" : "false");
    techArchToggle.childNodes[0].nodeValue = open ? "收起技术架构 " : "查看技术架构 ";
    if (open) {
      techArchDrawer.focus();
    } else if (restoreFocus) {
      techArchToggle.focus();
    }
  }

  if (techArchToggle) {
    techArchToggle.addEventListener("click", function () {
      var open = techArchToggle.getAttribute("aria-expanded") === "true";
      setTechArch(!open, false);
    });
  }

  if (techArchClose) {
    techArchClose.addEventListener("click", function () {
      setTechArch(false, true);
    });
  }

  /* ========================================================================
     9. Security Governance Interactive State Line (身份 -> 权限 -> 提案 -> 结果)
     ======================================================================== */
  var govData = {
    identity: {
      badge: "01 · 身份核验",
      title: "本地账号、可配 OIDC 与个人访问凭据",
      desc: "所有会话请求均在 Gateway 层校验登录身份。调用外部业务系统时，使用已绑定的个人凭据或浏览器 OAuth 范围，不借用跨账号共享高权令牌。",
      bullets: [
        "区分个人资源与管理员发布资源，各自执行独立可见范围。",
        "定时或受信任后台路径采用显式后台授权，不冒用浏览器会话。",
        "对话协作模式不会豁免服务端身份校验与操作确认。"
      ],
      highlightRow: 0
    },
    permission: {
      badge: "02 · 权限范围",
      title: "工具授权、库级可见与只读数据边界",
      desc: "智能体仅能发现当前账号获准调用的业务工具版本；知识检索受所选知识库角色约束，打开引用时再次复核权限；数据分析在提问时冻结授权库表范围并校验只读 SQL。",
      bullets: [
        "未授权的工具、知识库和数据表不会暴露给当前运行。",
        "工作区文件按线程隔离，可按部署选择隔离执行环境（Sandbox）。",
        "查询预算与只读约束由服务端强制执行。"
      ],
      highlightRow: 1
    },
    proposal: {
      badge: "03 · 冻结提案",
      title: "单条写入先冻结字段，由本人确认再按策略审批",
      desc: "命中已发布的单条业务修改能力时，系统将记录标识、目标字段与源端版本冻结在确认卡中。本人确认后才继续执行，适用组织策略时追加指定人员审批门禁。",
      bullets: [
        "仅开放获批的单条确认写入，禁止绕过提案确认直接提交。",
        "绑定记录版本与幂等键，防止覆盖并发修改或重复提交。",
        "用户可随时取消，取消后不会向源系统发出任何请求。"
      ],
      highlightRow: 2
    },
    result: {
      badge: "04 · 结果核验",
      title: "区分请求已发出、已核验与待核验，留存可回看记录",
      desc: "执行后返回源系统回执并读回核对字段；若源端超时或响应不明确，明确标记“待核验”且不自动重发。工具步骤、个人业务活动与按部署启用的运行追踪可供复查。",
      bullets: [
        "清晰呈现每一步工具调用、来源出处与最终业务回执。",
        "待核验与版本冲突均给出明确原因与人工核对指引。",
        "外部追踪工具（如 Langfuse / LangSmith）及审计字段按模块与部署策略启用。"
      ],
      highlightRow: 3
    }
  };

  var govBtns = Array.prototype.slice.call(document.querySelectorAll("[data-gov-step]"));
  var govDetailBadge = document.getElementById("govDetailBadge");
  var govDetailTitle = document.getElementById("govDetailTitle");
  var govDetailDesc = document.getElementById("govDetailDesc");
  var govDetailBullets = document.getElementById("govDetailBullets");
  var govActivityRows = Array.prototype.slice.call(document.querySelectorAll("#govActivityLog .activity-row"));

  function setGovStep(stepKey) {
    var d = govData[stepKey];
    if (!d) return;
    govBtns.forEach(function (btn) {
      var active = btn.getAttribute("data-gov-step") === stepKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (govDetailBadge) govDetailBadge.textContent = d.badge;
    if (govDetailTitle) govDetailTitle.textContent = d.title;
    if (govDetailDesc) govDetailDesc.textContent = d.desc;
    if (govDetailBullets) {
      govDetailBullets.innerHTML = d.bullets.map(function (b) {
        return "<li>" + b + "</li>";
      }).join("");
    }
    govActivityRows.forEach(function (row, i) {
      row.style.background = i === d.highlightRow ? "var(--c-accent-100)" : "";
      row.style.paddingInline = i === d.highlightRow ? "8px" : "";
      row.style.borderRadius = i === d.highlightRow ? "4px" : "";
    });
  }

  govBtns.forEach(function (btn, idx) {
    btn.addEventListener("click", function () {
      setGovStep(btn.getAttribute("data-gov-step"));
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = e.key === "ArrowRight"
          ? (idx + 1) % govBtns.length
          : (idx - 1 + govBtns.length) % govBtns.length;
        govBtns[next].focus();
        setGovStep(govBtns[next].getAttribute("data-gov-step"));
      }
    });
  });

  setGovStep("identity");

  /* ========================================================================
     10. Ecosystem Config Scope Toggle
     ======================================================================== */
  var ecoScopeToggle = document.getElementById("ecoScopeToggle");
  var ecoScopePanel = document.getElementById("ecoScopePanel");

  if (ecoScopeToggle && ecoScopePanel) {
    ecoScopeToggle.addEventListener("click", function () {
      var open = ecoScopeToggle.getAttribute("aria-expanded") === "true";
      ecoScopeToggle.setAttribute("aria-expanded", open ? "false" : "true");
      ecoScopePanel.hidden = open;
      ecoScopeToggle.childNodes[0].nodeValue = open ? "查看配置范围 " : "收起配置范围 ";
    });
  }

  /* ========================================================================
     Global Escape Handler (Drawer & Tech Architecture Panel)
     ======================================================================== */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (mobileDrawer && !mobileDrawer.hidden) {
      closeDrawer(true);
      return;
    }
    if (techArchDrawer && !techArchDrawer.hidden) {
      setTechArch(false, true);
    }
  });

  /* ========================================================================
     11. Once-Only Scroll Reveal (IntersectionObserver)
     ======================================================================== */
  var rvItems = Array.prototype.slice.call(document.querySelectorAll(".rv"));
  if (prefersReduced || !("IntersectionObserver" in window)) {
    rvItems.forEach(function (el) {
      el.classList.add("is-in");
      el.style.willChange = "auto";
    });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          el.classList.add("is-in");
          io.unobserve(el);
          window.setTimeout(function () {
            el.style.willChange = "auto";
          }, 800);
        }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.06 });

    rvItems.forEach(function (el) {
      io.observe(el);
    });
  }
})();
