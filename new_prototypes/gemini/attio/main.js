/* ==========================================================================
   IntegerAI (AIWP) Official Website Prototype — Attio Style
   Pure Vanilla JS · Zero External Dependencies · Full Offline file:// Support
   ========================================================================== */

(function () {
  'use strict';

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.add('js-ready');

  /* ------------------------------------------------------------------------
     1. Once-Only Scroll Reveal
     ------------------------------------------------------------------------ */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -4% 0px' }
    );
    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  /* ------------------------------------------------------------------------
     2. Sticky Header Scroll-Spy
     ------------------------------------------------------------------------ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-target]'));
  var trackedIds = ['home', 'capabilities', 'solutions', 'architecture'];
  var trackedSections = trackedIds
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  function setActiveNav(activeId) {
    navLinks.forEach(function (link) {
      var target = link.getAttribute('data-nav-target');
      if (target === activeId) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'location');
      } else {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      }
    });
  }

  if ('IntersectionObserver' in window && trackedSections.length) {
    var spyObserver = new IntersectionObserver(
      function (entries) {
        var visible = entries
          .filter(function (e) {
            return e.isIntersecting;
          })
          .sort(function (a, b) {
            return b.intersectionRatio - a.intersectionRatio;
          });
        if (visible.length > 0) {
          setActiveNav(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -60% 0px', threshold: [0.05, 0.25, 0.5] }
    );
    trackedSections.forEach(function (sec) {
      spyObserver.observe(sec);
    });
  }

  /* ------------------------------------------------------------------------
     3. Accessible Mobile Navigation Drawer (Esc + Focus Trap + Restore)
     ------------------------------------------------------------------------ */
  var navToggle = document.getElementById('nav-toggle');
  var drawer = document.getElementById('mobile-nav');
  var drawerBackdrop = document.getElementById('drawer-backdrop');
  var drawerClose = document.getElementById('drawer-close');
  var drawerOpen = false;

  function getFocusable(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function openDrawer() {
    if (!drawer || !navToggle) return;
    drawerOpen = true;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (drawerBackdrop) drawerBackdrop.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (drawerClose) drawerClose.focus();
  }

  function closeDrawer(restoreFocus) {
    if (!drawer || !navToggle || !drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (drawerBackdrop) drawerBackdrop.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restoreFocus !== false) {
      navToggle.focus();
    }
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      if (drawerOpen) closeDrawer(true);
      else openDrawer();
    });
  }
  if (drawerClose) {
    drawerClose.addEventListener('click', function () {
      closeDrawer(true);
    });
  }
  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', function () {
      closeDrawer(true);
    });
  }
  if (drawer) {
    drawer.querySelectorAll('[data-drawer-link]').forEach(function (link) {
      link.addEventListener('click', function () {
        closeDrawer(false);
      });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (drawerOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer(true);
        return;
      }
      if (e.key === 'Tab' && drawer) {
        var focusables = getFocusable(drawer);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });

  /* ------------------------------------------------------------------------
     4. Connectivity Schematic Path Switcher (查记录 / 找依据 / 确认修改)
     ------------------------------------------------------------------------ */
  var connModes = {
    read: {
      title: '查记录路径：',
      text: '按账号权限发现已发布业务工具或授权只读数据库，查询源记录并交付可核对引用、图表与报告。',
      nodes: ['business', 'data', 'out-citation', 'out-report'],
      wires: ['business', 'data', 'out-citation', 'out-report'],
      edges: ['tool-auth', 'readonly-sql', 'out-read-tag']
    },
    policy: {
      title: '找依据路径：',
      text: '在当前账号可见的知识库内检索制度条款，必要时定向补查，返回带原文片段与权限复核的引用。',
      nodes: ['knowledge', 'models', 'out-citation'],
      wires: ['knowledge', 'models', 'out-citation'],
      edges: ['kb-scope', 'out-read-tag']
    },
    write: {
      title: '确认修改路径：',
      text: '命中已发布的单条业务写操作时，先冻结入参等待本人确认（及适用的组织审批），再向源系统提交并核验回执。',
      nodes: ['business', 'models', 'out-result'],
      wires: ['business', 'models', 'out-result'],
      edges: ['tool-auth', 'confirm-exec']
    }
  };

  var connButtons = document.querySelectorAll('[data-conn-mode]');
  var connExplainTitle = document.getElementById('conn-explain-title');
  var connExplainText = document.getElementById('conn-explain-text');

  function applyConnMode(modeKey) {
    var cfg = connModes[modeKey];
    if (!cfg) return;

    connButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-conn-mode') === modeKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (connExplainTitle) connExplainTitle.textContent = cfg.title;
    if (connExplainText) connExplainText.textContent = cfg.text;

    document.querySelectorAll('[data-node]').forEach(function (el) {
      var on = cfg.nodes.indexOf(el.getAttribute('data-node')) !== -1;
      el.classList.toggle('is-highlighted', on);
      el.classList.toggle('is-dimmed', !on);
    });

    document.querySelectorAll('[data-m-node]').forEach(function (el) {
      var on = cfg.nodes.indexOf(el.getAttribute('data-m-node')) !== -1;
      el.classList.toggle('is-highlighted', on);
      el.classList.toggle('is-dimmed', !on);
    });

    document.querySelectorAll('[data-wire]').forEach(function (el) {
      var on = cfg.wires.indexOf(el.getAttribute('data-wire')) !== -1;
      el.classList.toggle('is-active', on);
      el.classList.toggle('is-dimmed', !on);
    });

    document.querySelectorAll('[data-edge], [data-m-edge]').forEach(function (el) {
      var key = el.getAttribute('data-edge') || el.getAttribute('data-m-edge');
      var on = cfg.edges.indexOf(key) !== -1;
      el.classList.toggle('is-active', on);
    });
  }

  connButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyConnMode(btn.getAttribute('data-conn-mode'));
    });
  });

  /* ------------------------------------------------------------------------
     5. Capabilities 5-Tab Interface (Keyboard Accessible)
     ------------------------------------------------------------------------ */
  var capTabs = Array.prototype.slice.call(document.querySelectorAll('.cap-tab'));
  var capPanels = Array.prototype.slice.call(document.querySelectorAll('.cap-panel'));

  function activateCapTab(tab, moveFocus) {
    var targetId = tab.getAttribute('aria-controls');
    capTabs.forEach(function (t) {
      var selected = t === tab;
      t.setAttribute('aria-selected', selected ? 'true' : 'false');
      t.setAttribute('tabindex', selected ? '0' : '-1');
    });
    capPanels.forEach(function (panel) {
      panel.hidden = panel.id !== targetId;
    });
    if (moveFocus) tab.focus();
  }

  capTabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      activateCapTab(tab, false);
    });
    tab.addEventListener('keydown', function (e) {
      var nextIndex = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        nextIndex = (index + 1) % capTabs.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        nextIndex = (index - 1 + capTabs.length) % capTabs.length;
      } else if (e.key === 'Home') {
        nextIndex = 0;
      } else if (e.key === 'End') {
        nextIndex = capTabs.length - 1;
      }
      if (nextIndex !== null) {
        e.preventDefault();
        activateCapTab(capTabs[nextIndex], true);
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. Interactive Ticket Demo State Machine (#demo — Section 12)
     ------------------------------------------------------------------------ */
  var demoState = {
    step: 0,               // 0..5
    maxAccessible: 0,      // highest step unlocked (never 5 until confirmed/cancelled)
    outcome: 'normal',     // 'normal' | 'pending' | 'conflict'
    decision: null,        // null | 'confirmed' | 'cancelled'
    sourceOpen: false,     // Step 3 source excerpt drawer
    gateBlocked: false,    // true when user tries to bypass Step 4 via Next
    receiptPhase: 'sent',  // 'sent' -> 'final' two-stage transition on Step 5
    receiptTimer: null
  };

  var demoStage = document.getElementById('demo-stage');
  var demoTopStatus = document.getElementById('demo-top-status');
  var demoLive = document.getElementById('demo-live-region');
  var demoPrevBtn = document.getElementById('demo-prev-btn');
  var demoNextBtn = document.getElementById('demo-next-btn');
  var demoConfirmBtn = document.getElementById('demo-confirm-btn');
  var demoCancelBtn = document.getElementById('demo-cancel-btn');
  var demoResetBtn = document.getElementById('demo-reset-btn');
  var demoStepBtns = Array.prototype.slice.call(document.querySelectorAll('[data-demo-step]'));

  function clearDemoTimer() {
    if (demoState.receiptTimer) {
      window.clearTimeout(demoState.receiptTimer);
      demoState.receiptTimer = null;
    }
  }

  function setTopStatus(dotClass, label) {
    if (!demoTopStatus) return;
    demoTopStatus.innerHTML =
      '<span class="status-dot ' + dotClass + '" aria-hidden="true"></span>' + label;
  }

  function announce(msg) {
    if (demoLive) demoLive.textContent = msg;
  }

  function updateStepperUI() {
    var lockedAfterCancel = demoState.decision === 'cancelled';
    demoStepBtns.forEach(function (btn) {
      var s = Number(btn.getAttribute('data-demo-step'));
      var isCurrent = s === demoState.step;
      var isDone = s < demoState.step;
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-done', isDone);

      if (lockedAfterCancel) {
        btn.disabled = !isCurrent;
      } else if (s === 5) {
        btn.disabled = demoState.decision === null;
      } else {
        btn.disabled = s > demoState.maxAccessible;
      }
      if (isCurrent) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  }

  function updateControlButtons() {
    var s = demoState.step;
    var isCancelled = demoState.decision === 'cancelled';

    if (demoPrevBtn) {
      demoPrevBtn.disabled = s === 0 || isCancelled;
    }

    if (demoNextBtn) {
      if (s === 5 || isCancelled) {
        demoNextBtn.hidden = true;
      } else {
        demoNextBtn.hidden = false;
        demoNextBtn.disabled = false;
        demoNextBtn.textContent = s === 0 ? '开始演示' : '下一步';
      }
    }

    if (demoConfirmBtn) {
      demoConfirmBtn.hidden = !(s === 4 && demoState.decision === null);
    }

    if (demoCancelBtn) {
      demoCancelBtn.hidden = !(s === 4 && demoState.decision === null);
    }

    if (demoResetBtn) {
      demoResetBtn.disabled = s === 0 && demoState.decision === null;
    }
  }

  function renderDemoStage(focusTarget) {
    if (!demoStage) return;
    var s = demoState.step;
    var html = '';

    if (s === 0) {
      setTopStatus('status-dot--blue', '准备态 · 等待开始');
      html =
        '<div class="demo-left">' +
          '<div class="dark-panel dark-panel--accent">' +
            '<span class="mono" style="color:var(--text-accent)">STEP 00 · 准备</span>' +
            '<h4>查看一项工单任务。演示中的记录和人员均为示例。</h4>' +
            '<p>本演示还原一条受控业务任务的完整路径：先按账号权限只读查询工单与 SLA 制度，随后冻结单条指派提案并停留等待本人确认，确认后才查看源系统核验结果。</p>' +
            '<div style="margin-top:6px">' +
              '<button type="button" class="btn btn-inverse" id="demo-start-btn">' +
                '开始演示' +
                '<svg class="btn-arrow" width="14" height="14" aria-hidden="true"><use href="#ic-arrow-right"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<p class="mono" style="color:var(--text-quaternary)">准备态 · 演示无源系统连接 · 不自动播放</p>' +
        '</div>' +
        '<div class="demo-right">' +
          '<div class="dark-panel">' +
            '<div style="display:flex;justify-content:space-between;align-items:center">' +
              '<h4>任务执行边界预览</h4>' +
              '<span class="mono" style="color:var(--text-quaternary)">5 步走查</span>' +
            '</div>' +
            '<div class="dark-kv">' +
              '<div class="dark-kv-row"><span>步骤 1–2</span><span>自然语言拆解与授权只读查询</span></div>' +
              '<div class="dark-kv-row"><span>步骤 3</span><span>检索制度条款并可展开原文来源</span></div>' +
              '<div class="dark-kv-row"><span>步骤 4</span><span>冻结单条提案 · 硬门禁等待本人确认</span></div>' +
              '<div class="dark-kv-row"><span>步骤 5</span><span>体验正常回执、取消、待核验或冲突结果</span></div>' +
            '</div>' +
            '<p>点击「开始演示」进入第 1 步，或使用下方控制栏逐步查看。</p>' +
          '</div>' +
        '</div>';
      announce('当前位于第 0 步（准备）：点击「开始演示」或「下一步」开始任务。');
    } else if (s === 1) {
      setTopStatus('status-dot--blue', '步骤 1 / 5 · 提出任务');
      html =
        '<div class="demo-left">' +
          '<div class="dark-panel dark-panel--accent">' +
            '<span class="mono" style="color:var(--text-accent)">STEP 01 · 员工提出任务</span>' +
            '<h4>「查一下今天未处理的 P1 工单和 SLA。准备把示例工单 DEMO-1042 指派给值班工程师，提交前给我确认。」</h4>' +
            '<p>工作台识别到该任务包含只读查询、制度检索与一项单条业务写操作，已按账号权限生成执行计划。</p>' +
          '</div>' +
        '</div>' +
        '<div class="demo-right">' +
          '<div class="dark-panel">' +
            '<div style="display:flex;justify-content:space-between;align-items:center">' +
              '<h4>任务待办清单</h4>' +
              '<span class="status-badge"><span class="status-dot status-dot--blue" aria-hidden="true"></span>计划已生成</span>' +
            '</div>' +
            '<div class="receipt-stages">' +
              '<div class="receipt-stage-row"><span>1. 查工单（调用获授权只读工单工具）</span><span class="mono" style="color:var(--text-accent)">下一步执行</span></div>' +
              '<div class="receipt-stage-row"><span>2. 找 SLA（检索已选知识库响应条款）</span><span class="mono" style="color:var(--text-quaternary)">待执行</span></div>' +
              '<div class="receipt-stage-row"><span>3. 准备指派（冻结单条提案并等待本人确认）</span><span class="mono" style="color:var(--text-quaternary)">需确认门禁</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      announce('第 1 步（提出任务）：已生成待办「查工单」「找 SLA」「准备指派」。');
    } else if (s === 2) {
      setTopStatus('status-dot--ok', '步骤 2 / 5 · 读取完成（只读）');
      html =
        '<div class="demo-left">' +
          '<div class="dark-panel dark-panel--ok">' +
            '<span class="mono" style="color:var(--text-accent)">STEP 02 · 读取工单</span>' +
            '<h4>通过已授权的工单查询工具，找到 2 条待处理记录。</h4>' +
            '<p>当前仅调用只读查询工具，尚未发起任何业务修改。每条记录均保留源系统名称与当前版本号。</p>' +
            '<div class="dark-kv">' +
              '<div class="dark-kv-row"><span>调用工具</span><span class="mono">ticket.list_open</span></div>' +
              '<div class="dark-kv-row"><span>操作类型</span><span>只读查询</span></div>' +
              '<div class="dark-kv-row"><span>账号范围</span><span>值班调度员 · 个人 OAuth</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="demo-right">' +
          '<div class="dark-panel">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<h4>待处理 P1 工单记录（合成数据）</h4>' +
              '<span class="status-badge"><span class="status-dot status-dot--ok" aria-hidden="true"></span>只读查询</span>' +
            '</div>' +
            '<div style="overflow-x:auto">' +
              '<table class="dark-table">' +
                '<thead><tr><th>工单号</th><th>级别</th><th>摘要</th><th>来源系统</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td class="td-strong mono num">DEMO-1042</td><td>P1</td><td>支付回调偶发超时 · 未指派</td><td>示例工单系统</td></tr>' +
                  '<tr><td class="td-strong mono num">DEMO-1045</td><td>P1</td><td>对账单导出排队延迟 · 未指派</td><td>示例工单系统</td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +
            '<p class="mono" style="color:var(--text-quaternary)">读取完成 · 尚未提交修改</p>' +
          '</div>' +
        '</div>';
      announce('第 2 步（读取工单）：通过只读查询找到 DEMO-1042 与 DEMO-1045 两条待处理 P1 工单，尚未提交修改。');
    } else if (s === 3) {
      setTopStatus('status-dot--ok', '步骤 3 / 5 · 制度出处已核对');
      html =
        '<div class="demo-left">' +
          '<div class="dark-panel dark-panel--accent">' +
            '<span class="mono" style="color:var(--text-accent)">STEP 03 · 核对知识依据</span>' +
            '<h4>这类故障优先处理。依据《示例 SLA 手册》中的 P1 响应条款。</h4>' +
            '<p>工作台在当前账号获授权的运维制度库中命中条款，支持直接展开核对脱敏后的原文摘录。</p>' +
          '</div>' +
        '</div>' +
        '<div class="demo-right">' +
          '<div class="dark-panel">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<h4>《示例 SLA 手册》· P1 响应条款</h4>' +
              '<span class="status-badge"><span class="status-dot status-dot--ok" aria-hidden="true"></span>库级权限复核通过</span>' +
            '</div>' +
            '<p>章节：第 3.2 节 · 优先级故障接手与状态更新要求</p>' +
            '<p style="color:var(--text-secondary)">摘要：影响核心交易或对账的 P1 工单须在 15 分钟内指派至值班工程师并将状态改为「处理中」。</p>' +
            '<div>' +
              '<button type="button" class="btn btn-outline-inverse btn-sm" id="demo-source-toggle" aria-expanded="' + (demoState.sourceOpen ? 'true' : 'false') + '" aria-controls="demo-source-drawer">' +
                (demoState.sourceOpen ? '返回步骤摘要' : '查看来源') +
              '</button>' +
            '</div>' +
            '<div class="source-drawer" id="demo-source-drawer"' + (demoState.sourceOpen ? '' : ' hidden') + '>' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<span class="mono" style="color:var(--text-accent)">原文摘录 · 脱敏合成证据</span>' +
                '<span class="mono" style="color:var(--text-quaternary)">WeKnora 片段 #SLA-3.2</span>' +
              '</div>' +
              '<p style="color:var(--text-secondary)">「3.2.1 凡定级为 P1 的未指派故障，值班调度核对影响面后，应于 15 分钟内完成指派并将工单状态切换为“处理中”，同时在备注栏标明依据 P1 响应要求跟进。」</p>' +
              '<p class="mono" style="color:var(--text-quaternary)">权限核验：当前账号对「示例运维制度库」具备只读查看权限。</p>' +
            '</div>' +
          '</div>' +
        '</div>';
      announce('第 3 步（核对知识依据）：已定位《示例 SLA 手册》P1 响应条款，可点击「查看来源」核对原文片段。');
    } else if (s === 4) {
      setTopStatus('status-dot--warn', '步骤 4 / 5 · 待本人确认');
      var warnHtml = demoState.gateBlocked
        ? '<div class="demo-gate-warning" role="alert"><span class="status-dot status-dot--warn" aria-hidden="true"></span><span>请先点击「确认演示操作」或「取消本次演示」。无本人确认时，「下一步」不能跳过这一步。</span></div>'
        : '';

      html =
        '<div class="demo-left">' +
          '<div class="dark-panel dark-panel--warn">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<span class="mono" style="color:var(--text-accent)">STEP 04 · 确认门禁</span>' +
              '<span class="status-badge"><span class="status-dot status-dot--warn" aria-hidden="true"></span>待本人确认</span>' +
            '</div>' +
            '<h4>参数已冻结，等待本人显式确认</h4>' +
            '<p>写入源系统前，平台会将目标记录与拟修改字段冻结在确认卡中，并绑定源端版本与幂等标识。在您点击确认前，系统不会发出写请求。</p>' +
            warnHtml +
            '<div class="branch-selector" role="radiogroup" aria-label="选择本次确认后的演示结果分支">' +
              '<div class="branch-selector-title">确认前可选结果路径（用于体验正常与异常状态）：</div>' +
              '<label class="branch-option">' +
                '<input type="radio" name="demo-outcome" value="normal"' + (demoState.outcome === 'normal' ? ' checked' : '') + '>' +
                '<span>正常提交（源端核验成功）</span>' +
              '</label>' +
              '<label class="branch-option">' +
                '<input type="radio" name="demo-outcome" value="pending"' + (demoState.outcome === 'pending' ? ' checked' : '') + '>' +
                '<span>查看待核验示例（请求已发出，源端结果未知）</span>' +
              '</label>' +
              '<label class="branch-option">' +
                '<input type="radio" name="demo-outcome" value="conflict"' + (demoState.outcome === 'conflict' ? ' checked' : '') + '>' +
                '<span>查看记录冲突示例（源端记录版本已变更）</span>' +
              '</label>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="demo-right">' +
          '<div class="dark-panel dark-panel--accent">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<h4>冻结提案 · 单条业务写入</h4>' +
              '<span class="status-badge"><span class="status-dot status-dot--warn" aria-hidden="true"></span>待本人确认</span>' +
            '</div>' +
            '<div class="dark-kv">' +
              '<div class="dark-kv-row"><span>目标记录</span><span class="mono num">工单 DEMO-1042</span></div>' +
              '<div class="dark-kv-row"><span>负责人</span><span>值班工程师</span></div>' +
              '<div class="dark-kv-row"><span>状态</span><span>处理中</span></div>' +
              '<div class="dark-kv-row"><span>备注</span><span>按 P1 响应要求跟进</span></div>' +
              '<div class="dark-kv-row"><span>源端版本绑定</span><span class="mono">v4 · 幂等保护已开启</span></div>' +
            '</div>' +
            '<p style="color:var(--text-secondary)">确认后才发出这次提交。</p>' +
            (demoState.decision === null
              ? '<div class="demo-btn-group" style="margin-top:4px">' +
                  '<button type="button" class="btn btn-inverse btn-sm" id="inline-confirm-btn">确认演示操作</button>' +
                  '<button type="button" class="btn btn-outline-inverse btn-sm" id="inline-cancel-btn">取消本次演示</button>' +
                '</div>'
              : '<div class="demo-btn-group" style="margin-top:4px">' +
                  '<button type="button" class="btn btn-inverse btn-sm" id="inline-view-result-btn">查看第 5 步结果</button>' +
                  '<button type="button" class="btn btn-outline-inverse btn-sm" id="inline-reset-btn">重新开始</button>' +
                '</div>') +
          '</div>' +
        '</div>';
      if (!demoState.gateBlocked) {
        announce('第 4 步（核对并确认提案）：状态为待本人确认。请核对工单 DEMO-1042 的修改内容后，点击「确认演示操作」或「取消本次演示」。');
      }
    } else if (s === 5) {
      if (demoState.decision === 'cancelled') {
        setTopStatus('', '已取消 · 未提交修改');
        html =
          '<div class="demo-left">' +
            '<div class="dark-panel">' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<span class="mono" style="color:var(--text-quaternary)">STEP 05 · 用户取消</span>' +
                '<span class="status-badge"><span class="status-dot" aria-hidden="true"></span>已取消</span>' +
              '</div>' +
              '<h4>已取消，本次演示没有提交修改。</h4>' +
              '<p>您已终止本次单条写操作提案，平台未向源系统发送任何写请求。点击「重新开始」可回到准备态重新体验。</p>' +
              '<div style="margin-top:6px">' +
                '<button type="button" class="btn btn-inverse btn-sm" id="inline-reset-btn">重新开始</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="demo-right">' +
            '<div class="dark-panel">' +
              '<h4>操作留痕摘要</h4>' +
              '<div class="dark-kv">' +
                '<div class="dark-kv-row"><span>目标记录</span><span class="mono num">工单 DEMO-1042</span></div>' +
                '<div class="dark-kv-row"><span>提交状态</span><span>未发出任何写请求</span></div>' +
                '<div class="dark-kv-row"><span>最终结果</span><span>用户主动取消</span></div>' +
              '</div>' +
              '<p>只有点击「重新开始」才会清空当前状态并回到准备态。</p>' +
            '</div>' +
          '</div>';
        announce('已取消，本次演示没有提交修改。请点击「重新开始」回到准备态。');
      } else if (demoState.outcome === 'pending') {
        var pendingFinal = demoState.receiptPhase === 'final';
        setTopStatus('status-dot--warn', pendingFinal ? '待核验 · 请核对源系统' : '请求已发出 · 等待源端回执');
        html =
          '<div class="demo-left">' +
            '<div class="dark-panel dark-panel--warn">' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<span class="mono" style="color:var(--text-accent)">STEP 05 · 待核验示例</span>' +
                '<span class="status-badge"><span class="status-dot status-dot--warn" aria-hidden="true"></span>' + (pendingFinal ? '待核验' : '请求已发出') + '</span>' +
              '</div>' +
              '<h4>' + (pendingFinal ? '提交请求已发出，尚未确认是否生效。请核对源系统记录。' : '已按本人确认发出提交请求，正在等待源系统核验响应…') + '</h4>' +
              '<p>当源系统在等待窗口内未返回最终确认回执时，平台不会静默自动重发写请求，也不会伪装为成功，而是保留幂等标识并提示人工核对源端记录。</p>' +
              '<div style="margin-top:6px">' +
                '<button type="button" class="btn btn-outline-inverse btn-sm" id="inline-reset-btn">重新开始</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="demo-right">' +
            '<div class="dark-panel">' +
              '<h4>请求与核验状态记录</h4>' +
              '<div class="receipt-stages">' +
                '<div class="receipt-stage-row"><span>阶段 1 · 提交请求</span><span class="status-badge"><span class="status-dot status-dot--blue" aria-hidden="true"></span>请求已发出</span></div>' +
                '<div class="receipt-stage-row"><span>阶段 2 · 源端核验</span><span class="status-badge"><span class="status-dot status-dot--warn" aria-hidden="true"></span>' + (pendingFinal ? '待核验' : '等待响应') + '</span></div>' +
              '</div>' +
              '<div class="dark-kv">' +
                '<div class="dark-kv-row"><span>原因描述</span><span>源端响应超时，未能读回最终写入状态</span></div>' +
                '<div class="dark-kv-row"><span>幂等保护</span><span>页面不自动重发 · 防止重复落单</span></div>' +
                '<div class="dark-kv-row"><span>建议动作</span><span>前往源系统核对工单 DEMO-1042 状态</span></div>' +
              '</div>' +
            '</div>' +
          '</div>';
        if (pendingFinal) {
          announce('第 5 步（待核验）：提交请求已发出，尚未确认是否生效。请核对源系统记录。页面无自动重发。');
        }
      } else if (demoState.outcome === 'conflict') {
        setTopStatus('status-dot--danger', '失败 · 记录版本冲突');
        html =
          '<div class="demo-left">' +
            '<div class="dark-panel dark-panel--danger">' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<span class="mono" style="color:var(--text-accent)">STEP 05 · 记录冲突示例</span>' +
                '<span class="status-badge"><span class="status-dot status-dot--danger" aria-hidden="true"></span>失败 · 记录版本冲突</span>' +
              '</div>' +
              '<h4>记录已发生变化，操作未完成。请读取最新记录后重新发起确认。</h4>' +
              '<p>提交时源系统检测到工单 DEMO-1042 的版本已从冻结时的 v4 变更为 v5。为避免覆盖他人修改，本次操作已安全中止。</p>' +
              '<div style="margin-top:6px">' +
                '<button type="button" class="btn btn-outline-inverse btn-sm" id="inline-reset-btn">重新开始</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="demo-right">' +
            '<div class="dark-panel">' +
              '<h4>版本校验明细</h4>' +
              '<div class="dark-kv">' +
                '<div class="dark-kv-row"><span>最终状态</span><span class="status-badge"><span class="status-dot status-dot--danger" aria-hidden="true"></span>失败 · 记录版本冲突</span></div>' +
                '<div class="dark-kv-row"><span>提案绑定版本</span><span class="mono">v4</span></div>' +
                '<div class="dark-kv-row"><span>源端当前版本</span><span class="mono">v5（已有新变更）</span></div>' +
                '<div class="dark-kv-row"><span>下一步</span><span>重新读取最新工单并重新发起确认</span></div>' +
              '</div>' +
            '</div>' +
          '</div>';
        announce('第 5 步（失败 · 记录版本冲突）：记录已发生变化，操作未完成。请读取最新记录后重新发起确认。');
      } else {
        // Normal success: distinct two-stage display (请求已发出 -> 已核验)
        var verified = demoState.receiptPhase === 'final';
        setTopStatus(
          verified ? 'status-dot--ok' : 'status-dot--blue',
          verified ? '已核验 · 回执 DEMO-R1042' : '请求已发出 · 正在核对源端记录'
        );
        html =
          '<div class="demo-left">' +
            '<div class="dark-panel ' + (verified ? 'dark-panel--ok' : 'dark-panel--accent') + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center">' +
                '<span class="mono" style="color:var(--text-accent)">STEP 05 · 查看结果</span>' +
                '<span class="status-badge"><span class="status-dot ' + (verified ? 'status-dot--ok' : 'status-dot--blue') + '" aria-hidden="true"></span>' + (verified ? '已核验' : '请求已发出') + '</span>' +
              '</div>' +
              '<h4>' + (verified ? '源系统已接受，并已核对记录。' : '提交请求已发出，正在读回源系统记录以核验结果…') + '</h4>' +
              '<p>成功路径清晰区分「请求已发出」与「源端读回已核验」两个阶段，并将回执沉淀至个人业务活动记录中。</p>' +
              '<div style="margin-top:6px">' +
                '<button type="button" class="btn btn-outline-inverse btn-sm" id="inline-reset-btn">重新开始</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="demo-right">' +
            '<div class="dark-panel">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
                '<h4 class="num">' + (verified ? '回执 DEMO-R1042 · 指派成功' : '正在核验源端回执…') + '</h4>' +
                '<span class="mono" style="color:var(--text-quaternary)">示例工单系统</span>' +
              '</div>' +
              '<div class="receipt-stages">' +
                '<div class="receipt-stage-row"><span>阶段 1 · 本人确认并提交</span><span class="status-badge"><span class="status-dot status-dot--blue" aria-hidden="true"></span>请求已发出</span></div>' +
                '<div class="receipt-stage-row"><span>阶段 2 · 源端读回核对</span><span class="status-badge"><span class="status-dot ' + (verified ? 'status-dot--ok' : 'status-dot--blue') + '" aria-hidden="true"></span>' + (verified ? '已核验' : '核对中') + '</span></div>' +
              '</div>' +
              '<div class="dark-kv">' +
                '<div class="dark-kv-row"><span>目标记录</span><span class="mono num">工单 DEMO-1042</span></div>' +
                '<div class="dark-kv-row"><span>负责人</span><span>值班工程师</span></div>' +
                '<div class="dark-kv-row"><span>状态</span><span>处理中</span></div>' +
                '<div class="dark-kv-row"><span>回执编号</span><span class="mono num">' + (verified ? 'DEMO-R1042' : '等待源端返回') + '</span></div>' +
              '</div>' +
            '</div>' +
          '</div>';
        if (verified) {
          announce('第 5 步（已核验）：源系统已接受，并已核对记录。回执 DEMO-R1042，指派成功，负责人值班工程师，状态处理中。');
        }
      }
    }

    demoStage.innerHTML = html;
    updateStepperUI();
    updateControlButtons();
    bindInlineDemoEvents();

    if (focusTarget === 'stage') {
      demoStage.focus();
    } else if (focusTarget === 'confirm') {
      var ic = document.getElementById('inline-confirm-btn');
      if (ic) ic.focus();
    } else if (focusTarget === 'start') {
      var st = document.getElementById('demo-start-btn');
      if (st) st.focus();
    } else if (focusTarget === 'reset') {
      var rs = document.getElementById('inline-reset-btn');
      if (rs) rs.focus();
    }
  }

  function bindInlineDemoEvents() {
    var startBtn = document.getElementById('demo-start-btn');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        goToStep(1);
      });
    }

    var sourceToggle = document.getElementById('demo-source-toggle');
    if (sourceToggle) {
      sourceToggle.addEventListener('click', function () {
        demoState.sourceOpen = !demoState.sourceOpen;
        renderDemoStage();
        var updatedBtn = document.getElementById('demo-source-toggle');
        if (updatedBtn) updatedBtn.focus();
      });
    }

    var radios = demoStage.querySelectorAll('input[name="demo-outcome"]');
    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        demoState.outcome = r.value;
      });
    });

    var inlineConfirm = document.getElementById('inline-confirm-btn');
    if (inlineConfirm) {
      inlineConfirm.addEventListener('click', handleConfirmDemo);
    }

    var inlineCancel = document.getElementById('inline-cancel-btn');
    if (inlineCancel) {
      inlineCancel.addEventListener('click', handleCancelDemo);
    }

    var inlineReset = document.getElementById('inline-reset-btn');
    if (inlineReset) {
      inlineReset.addEventListener('click', handleResetDemo);
    }

    var inlineViewResult = document.getElementById('inline-view-result-btn');
    if (inlineViewResult) {
      inlineViewResult.addEventListener('click', function () {
        goToStep(5);
      });
    }
  }

  function goToStep(targetStep) {
    if (demoState.decision === 'cancelled') return;
    // HARD GATE: Cannot jump to Step 5 without explicit decision
    if (targetStep >= 5 && demoState.decision === null) {
      demoState.step = 4;
      demoState.maxAccessible = Math.max(demoState.maxAccessible, 4);
      demoState.gateBlocked = true;
      announce('请先在当前步骤点击「确认演示操作」或「取消本次演示」，「下一步」不能跳过本人确认。');
      renderDemoStage('confirm');
      return;
    }

    clearDemoTimer();
    demoState.gateBlocked = false;
    demoState.step = Math.max(0, Math.min(5, targetStep));
    if (demoState.step > demoState.maxAccessible && demoState.step <= 4) {
      demoState.maxAccessible = demoState.step;
    }
    renderDemoStage();
  }

  function handleConfirmDemo() {
    if (demoState.step !== 4 || demoState.decision !== null) return;
    clearDemoTimer();
    demoState.decision = 'confirmed';
    demoState.gateBlocked = false;
    demoState.step = 5;
    demoState.maxAccessible = 5;

    if (demoState.outcome === 'conflict') {
      demoState.receiptPhase = 'final';
      renderDemoStage('reset');
      return;
    }

    if (prefersReducedMotion) {
      demoState.receiptPhase = 'final';
      renderDemoStage('reset');
      return;
    }

    // Two-stage transition: 请求已发出 -> 已核验 / 待核验
    demoState.receiptPhase = 'sent';
    renderDemoStage();
    demoState.receiptTimer = window.setTimeout(function () {
      demoState.receiptPhase = 'final';
      renderDemoStage('reset');
    }, 520);
  }

  function handleCancelDemo() {
    if (demoState.step !== 4 || demoState.decision !== null) return;
    clearDemoTimer();
    demoState.decision = 'cancelled';
    demoState.gateBlocked = false;
    demoState.step = 5;
    renderDemoStage('reset');
  }

  function handleResetDemo() {
    clearDemoTimer();
    demoState.step = 0;
    demoState.maxAccessible = 0;
    demoState.outcome = 'normal';
    demoState.decision = null;
    demoState.sourceOpen = false;
    demoState.gateBlocked = false;
    demoState.receiptPhase = 'sent';
    renderDemoStage('start');
  }

  if (demoPrevBtn) {
    demoPrevBtn.addEventListener('click', function () {
      if (demoState.decision === 'cancelled') return;
      if (demoState.step > 0) {
        goToStep(demoState.step - 1);
      }
    });
  }

  if (demoNextBtn) {
    demoNextBtn.addEventListener('click', function () {
      if (demoState.decision === 'cancelled') return;
      if (demoState.step === 4 && demoState.decision === null) {
        // STRICT CONFIRMATION GATE: Next MUST NOT bypass Step 4
        demoState.gateBlocked = true;
        announce('请先在当前步骤点击「确认演示操作」或「取消本次演示」，「下一步」不能跳过本人确认。');
        renderDemoStage('confirm');
        return;
      }
      if (demoState.step < 5) {
        goToStep(demoState.step + 1);
      }
    });
  }

  if (demoConfirmBtn) {
    demoConfirmBtn.addEventListener('click', handleConfirmDemo);
  }
  if (demoCancelBtn) {
    demoCancelBtn.addEventListener('click', handleCancelDemo);
  }
  if (demoResetBtn) {
    demoResetBtn.addEventListener('click', handleResetDemo);
  }

  demoStepBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      var s = Number(btn.getAttribute('data-demo-step'));
      goToStep(s);
    });
  });

  // Initial render binding for Step 0
  bindInlineDemoEvents();
  updateStepperUI();
  updateControlButtons();

  /* ------------------------------------------------------------------------
     7. Solutions Expandable Process + Optional S7 Approval Branch
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-sol-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-sol-toggle');
      var panel = document.getElementById(targetId);
      if (!panel) return;
      var open = !panel.classList.contains('is-open');
      panel.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '收起处理过程' : '查看处理过程';
    });
  });

  var s7Badge = document.getElementById('s7-status-badge');
  var s7Desc = document.getElementById('s7-status-desc');
  document.querySelectorAll('[data-s7-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var action = btn.getAttribute('data-s7-action');
      if (!s7Badge || !s7Desc) return;
      if (action === 'approve') {
        s7Badge.innerHTML =
          '<span class="status-dot status-dot--ok" aria-hidden="true"></span>审批已通过 · 已执行并核验';
        s7Desc.textContent =
          '指定采购主管已批准补货单 PO-DEMO-09。平台随后按冻结参数向源系统提交并完成核验，返回已确认单据号（如源端响应未知则保留「待核验」）。';
      } else if (action === 'reject') {
        s7Badge.innerHTML =
          '<span class="status-dot status-dot--danger" aria-hidden="true"></span>审批未通过';
        s7Desc.textContent =
          '指定审批人拒绝了本次采购申请。平台不向源系统提交任何修改，记录审批意见并关闭当前提案。';
      } else {
        s7Badge.innerHTML =
          '<span class="status-dot status-dot--warn" aria-hidden="true"></span>已本人确认，待指定审批人处理';
        s7Desc.textContent =
          '员工已核对数量与价格并完成本人确认。因命中组织采购策略，请求暂未向源系统提交，等待指定审批人决定批准或拒绝。';
      }
    });
  });

  /* ------------------------------------------------------------------------
     8. Architecture Technical Stack Toggle (Keyboard + Esc)
     ------------------------------------------------------------------------ */
  var techToggle = document.getElementById('tech-arch-toggle');
  var techPanel = document.getElementById('tech-arch-panel');
  var techClose = document.getElementById('tech-arch-close');

  function setTechOpen(open, restoreFocus) {
    if (!techToggle || !techPanel) return;
    techPanel.hidden = !open;
    techToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    techToggle.textContent = open ? '收起技术架构' : '查看技术架构';
    if (open) {
      techPanel.focus();
    } else if (restoreFocus) {
      techToggle.focus();
    }
  }

  if (techToggle) {
    techToggle.addEventListener('click', function () {
      setTechOpen(techPanel && techPanel.hidden, false);
    });
  }
  if (techClose) {
    techClose.addEventListener('click', function () {
      setTechOpen(false, true);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && techPanel && !techPanel.hidden && !drawerOpen) {
      setTechOpen(false, true);
    }
  });

  /* ------------------------------------------------------------------------
     9. Security Interactive State Line (身份 -> 权限 -> 提案 -> 结果)
     ------------------------------------------------------------------------ */
  var secData = {
    identity: {
      title: '01 · 身份识别与凭据隔离',
      desc: '员工通过本地账号或企业配置的 OIDC 登录工作台；连接外部业务系统时，优先使用各自绑定的个人 OAuth 或个人访问凭据，不在多用户之间混用静态高权限令牌。',
      checks: [
        'Gateway 服务端校验会话身份，前端透传的内部标识会被直接丢弃',
        '个人业务凭据与管理员共享连接分域管理，各自遵循最小权限边界',
        '支持私有部署在单企业网络内，不要求将业务凭据托管至外部公共服务'
      ],
      fragHead: 'IDENTITY CHECK · 示意',
      fragStatusDot: 'status-dot--ok',
      fragStatusText: '会话已鉴权',
      fragRows: [
        ['当前主体', '<strong>值班调度员（本地 / OIDC）</strong>'],
        ['源端凭据', '<span class="mono">个人 OAuth · 工单系统</span>'],
        ['隔离范围', '<span>独立线程工作区 #TH-204</span>']
      ]
    },
    permission: {
      title: '02 · 资源范围与能力准入校验',
      desc: '在智能体发现工具、检索知识库或执行只读 SQL 前，服务端按当前登录账号核验资源归属与角色权限；跨轮恢复或打开引用原文时同样执行权限复核。',
      checks: [
        '业务工具仅返回当前账号可见的已发布版本与字段范围',
        '知识库按库级角色授权，打开引用片段时再次复核可见权限',
        '数据分析冻结每次提问的授权库、表与隐藏列范围，并拦截非只读语句'
      ],
      fragHead: 'RESOURCE ACL · 示意',
      fragStatusDot: 'status-dot--blue',
      fragStatusText: '范围已冻结',
      fragRows: [
        ['业务工具', '<strong>ticket.list_open · ticket.assign_single</strong>'],
        ['知识范围', '<span>示例运维制度库（WeKnora 只读）</span>'],
        ['数据范围', '<span class="mono">SELECT ONLY · 隐藏 3 列</span>']
      ]
    },
    proposal: {
      title: '03 · 冻结提案与本人确认门禁',
      desc: '凡命中已发布的单条业务修改，平台暂停执行并生成不可篡改的冻结提案卡，由员工本人核对目标记录、变更字段与源端版本后显式确认；适用的组织流程追加指定人员审批。',
      checks: [
        '对话协作或自动模式均不豁免业务写入的本人确认与权限检查',
        '提案绑定源端版本号与幂等键，降低并发覆盖与重复提交风险',
        '用户可随时取消提案，取消后不向源系统发出任何写请求'
      ],
      fragHead: 'FROZEN PROPOSAL · 示意',
      fragStatusDot: 'status-dot--warn',
      fragStatusText: '待本人确认',
      fragRows: [
        ['目标记录', '<strong class="mono">工单 DEMO-1042（v4）</strong>'],
        ['拟变更值', '<span>负责人 → 值班工程师 · 处理中</span>'],
        ['门禁策略', '<span>本人确认 + 可选组织审批</span>']
      ]
    },
    result: {
      title: '04 · 源端核验与过程留痕',
      desc: '提交完成后，工作台分别呈现请求状态与源端核验结果；当源端结果未知时保留「待核验」而不自动重发，并在个人业务活动与运行步骤中保留可回看记录。',
      checks: [
        '清晰区分「请求已发出」「已核验」「待核验」与「记录版本冲突」状态',
        '个人业务活动记录操作主体、时间、确认结果与源端回执编号',
        '运行轨迹与外部 Trace 接入按企业部署策略与各模块范围启用'
      ],
      fragHead: 'AUDIT & RECEIPT · 示意',
      fragStatusDot: 'status-dot--ok',
      fragStatusText: '已核验',
      fragRows: [
        ['业务回执', '<strong class="mono">DEMO-R1042 · 指派成功</strong>'],
        ['审批/确认', '<span>值班调度员已本人确认</span>'],
        ['活动留痕', '<span class="mono">已写入个人业务活动记录</span>']
      ]
    }
  };

  var secBtns = document.querySelectorAll('[data-sec-node]');
  var secTitle = document.getElementById('sec-detail-title');
  var secDesc = document.getElementById('sec-detail-desc');
  var secChecks = document.getElementById('sec-detail-checks');
  var secFrag = document.getElementById('sec-detail-fragment');

  function applySecNode(key) {
    var item = secData[key];
    if (!item) return;

    secBtns.forEach(function (b) {
      var active = b.getAttribute('data-sec-node') === key;
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (secTitle) secTitle.textContent = item.title;
    if (secDesc) secDesc.textContent = item.desc;
    if (secChecks) {
      secChecks.innerHTML = item.checks
        .map(function (c) {
          return '<li>' + c + '</li>';
        })
        .join('');
    }
    if (secFrag) {
      var rowsHtml = item.fragRows
        .map(function (r) {
          return '<div class="frag-row"><span>' + r[0] + '</span>' + r[1] + '</div>';
        })
        .join('');
      secFrag.innerHTML =
        '<div class="frag-head">' +
          '<span class="mono">' + item.fragHead + '</span>' +
          '<span class="status-badge"><span class="status-dot ' + item.fragStatusDot + '" aria-hidden="true"></span>' + item.fragStatusText + '</span>' +
        '</div>' +
        rowsHtml;
    }
  }

  secBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applySecNode(btn.getAttribute('data-sec-node'));
    });
  });

  /* ------------------------------------------------------------------------
     10. Ecosystem Configuration Scope Disclosure
     ------------------------------------------------------------------------ */
  var scopeToggle = document.getElementById('scope-toggle');
  var scopePanel = document.getElementById('scope-panel');
  if (scopeToggle && scopePanel) {
    scopeToggle.addEventListener('click', function () {
      var open = scopePanel.hidden;
      scopePanel.hidden = !open;
      scopeToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      scopeToggle.textContent = open ? '收起配置范围' : '查看配置范围';
    });
  }
})();
