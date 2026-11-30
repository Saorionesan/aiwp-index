(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ========================================================================
     1. Sticky Header Scroll State, Scroll-Spy & Accessible Mobile Drawer
     ======================================================================== */
  var header = document.getElementById('site-header');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-link]'));
  var drawerLinks = Array.prototype.slice.call(document.querySelectorAll('[data-drawer-link]'));
  var navToggle = document.getElementById('nav-toggle');
  var drawer = document.getElementById('mobile-drawer');
  var drawerScrim = document.getElementById('drawer-scrim');
  var drawerClose = document.getElementById('drawer-close');

  var spyTargets = [
    { id: 'home', href: '#home' },
    { id: 'challenges', href: '#home' },
    { id: 'connectivity', href: '#home' },
    { id: 'capabilities', href: '#capabilities' },
    { id: 'demo', href: '#capabilities' },
    { id: 'solutions', href: '#solutions' },
    { id: 'architecture', href: '#architecture' },
    { id: 'security', href: '#architecture' },
    { id: 'ecosystem', href: '#architecture' },
    { id: 'cta', href: '#architecture' }
  ];

  function updateHeaderAndSpy() {
    if (header) {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }
    var probeY = window.scrollY + 140;
    var activeHref = '#home';
    for (var i = 0; i < spyTargets.length; i++) {
      var sec = document.getElementById(spyTargets[i].id);
      if (sec && sec.offsetTop <= probeY) {
        activeHref = spyTargets[i].href;
      }
    }
    navLinks.forEach(function (link) {
      var isCurrent = link.getAttribute('href') === activeHref;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    drawerLinks.forEach(function (link) {
      var isCurrent = link.getAttribute('href') === activeHref;
      link.classList.toggle('is-active', isCurrent);
    });
  }

  var scrollTicking = false;
  window.addEventListener('scroll', function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      updateHeaderAndSpy();
      scrollTicking = false;
    });
  }, { passive: true });
  updateHeaderAndSpy();

  /* Mobile Drawer */
  var savedScrollY = 0;
  var drawerOpen = false;

  function openDrawer() {
    if (!drawer || !drawerScrim || !navToggle || drawerOpen) return;
    drawerOpen = true;
    savedScrollY = window.scrollY;
    document.body.style.overflow = 'hidden';
    navToggle.setAttribute('aria-expanded', 'true');
    drawer.hidden = false;
    drawerScrim.hidden = false;
    window.requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      drawerScrim.classList.add('is-open');
      if (drawerClose) drawerClose.focus();
    });
  }

  function closeDrawer(restoreFocus) {
    if (!drawer || !drawerScrim || !navToggle || !drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawerScrim.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (window.scrollY !== savedScrollY) {
      window.scrollTo(0, savedScrollY);
    }
    var delay = prefersReducedMotion.matches ? 10 : 220;
    window.setTimeout(function () {
      if (!drawerOpen) {
        drawer.hidden = true;
        drawerScrim.hidden = true;
      }
    }, delay);
    if (restoreFocus) navToggle.focus();
  }

  if (navToggle) navToggle.addEventListener('click', openDrawer);
  if (drawerClose) drawerClose.addEventListener('click', function () { closeDrawer(true); });
  if (drawerScrim) drawerScrim.addEventListener('click', function () { closeDrawer(true); });
  drawerLinks.forEach(function (link) {
    link.addEventListener('click', function () { closeDrawer(false); });
  });

  /* ========================================================================
     2. Scroll Reveal (Single-Play IntersectionObserver)
     ======================================================================== */
  var revealNodes = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if ('IntersectionObserver' in window && !prefersReducedMotion.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealNodes.forEach(function (el) { io.observe(el); });
  } else {
    revealNodes.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ========================================================================
     3. Connectivity Interactive 3-Mode Signal Path
     ======================================================================== */
  var connModes = {
    query: {
      nodes: ['business', 'data', 'models', 'out-report'],
      edges: ['tool-auth', 'read-sql', 'skill-model', 'out-report'],
      badges: ['tool-auth', 'read-sql', 'out-report'],
      protocol: '<strong>查记录路径：</strong>按员工账号授权发现已发布工具或只读表范围，汇总来自业务系统与结构化数据的事实记录。'
    },
    evidence: {
      nodes: ['knowledge', 'models', 'out-cite'],
      edges: ['kb-scope', 'skill-model', 'out-cite'],
      badges: ['kb-scope', 'out-cite'],
      protocol: '<strong>找依据路径：</strong>仅在当前账号可见的知识库范围检索条款，支持定向补查，并在打开原文引用时再次复核权限。'
    },
    write: {
      nodes: ['business', 'models', 'out-action'],
      edges: ['tool-auth', 'skill-model', 'out-action'],
      badges: ['tool-auth', 'out-action'],
      protocol: '<strong>确认修改路径：</strong>命中已发布的单条写入工具时，先冻结入参等待本人确认（及适用审批），执行后展示源端回执或待核验状态。'
    }
  };

  var connButtons = Array.prototype.slice.call(document.querySelectorAll('[data-conn-mode]'));
  var connProtocolEl = document.getElementById('conn-protocol-text');
  var connNodes = Array.prototype.slice.call(document.querySelectorAll('[data-conn-node]'));
  var connMobileNodes = Array.prototype.slice.call(document.querySelectorAll('[data-conn-mobile]'));
  var connEdges = Array.prototype.slice.call(document.querySelectorAll('[data-bus-edge]'));
  var connBadges = Array.prototype.slice.call(document.querySelectorAll('[data-bus-badge]'));

  function setConnectivityMode(modeKey) {
    var cfg = connModes[modeKey];
    if (!cfg) return;

    connButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-conn-mode') === modeKey));
    });
    if (connProtocolEl) connProtocolEl.innerHTML = cfg.protocol;

    connNodes.forEach(function (el) {
      var id = el.getAttribute('data-conn-node');
      var active = cfg.nodes.indexOf(id) !== -1;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dim', !active);
    });
    connMobileNodes.forEach(function (el) {
      var id = el.getAttribute('data-conn-mobile');
      var active = cfg.nodes.indexOf(id) !== -1;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dim', !active);
    });
    connEdges.forEach(function (el) {
      var id = el.getAttribute('data-bus-edge');
      var active = cfg.edges.indexOf(id) !== -1;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dim', !active);
    });
    connBadges.forEach(function (el) {
      var id = el.getAttribute('data-bus-badge');
      var active = cfg.badges.indexOf(id) !== -1;
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dim', !active);
    });
  }

  connButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setConnectivityMode(btn.getAttribute('data-conn-mode'));
    });
  });
  setConnectivityMode('query');

  /* ========================================================================
     4. Capabilities 5-Tab Workbench + Keyboard Shortcuts (1–5 & Arrows)
     ======================================================================== */
  var capTitles = [
    '工作台 · 流式对话、计划与成果',
    '业务系统 · 已发布工具目录与单条写入冻结提案',
    '知识中心 · 带引用回答与 WeKnora 证据抽屉',
    '数据分析 · 授权只读 SQL、图表与可导出报告',
    '智能组织 · 多岗位并行时间线与负责人验收'
  ];

  var capTabs = Array.prototype.slice.call(document.querySelectorAll('[data-cap-index]'));
  var capPanels = capTabs.map(function (tab) {
    return document.getElementById(tab.getAttribute('aria-controls'));
  });
  var capWindowTitle = document.getElementById('cap-window-title');
  var currentCapIdx = 0;

  function selectCapability(idx, shouldFocus) {
    if (idx < 0 || idx >= capTabs.length) return;
    currentCapIdx = idx;
    capTabs.forEach(function (tab, i) {
      var selected = i === idx;
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
      if (capPanels[i]) capPanels[i].hidden = !selected;
    });
    if (capWindowTitle) capWindowTitle.textContent = capTitles[idx];
    if (shouldFocus && capTabs[idx]) capTabs[idx].focus();
  }

  capTabs.forEach(function (tab, idx) {
    tab.addEventListener('click', function () { selectCapability(idx, false); });
    tab.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectCapability((idx + 1) % capTabs.length, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectCapability((idx - 1 + capTabs.length) % capTabs.length, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        selectCapability(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        selectCapability(capTabs.length - 1, true);
      }
    });
  });

  /* Global 1–5 keyboard shortcut when not typing in form controls */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key >= '1' && e.key <= '5') {
      var targetIdx = Number(e.key) - 1;
      if (targetIdx >= 0 && targetIdx < capTabs.length) {
        selectCapability(targetIdx, false);
      }
    }
  });

  /* ========================================================================
     5. Interactive Demo (#demo) — Section 12 Full State Machine
     ======================================================================== */
  var demoInspector = document.getElementById('demo-inspector');
  var demoLeft = document.getElementById('demo-left-pane');
  var demoRight = document.getElementById('demo-right-pane');
  var demoPrevBtn = document.getElementById('demo-prev-btn');
  var demoNextBtn = document.getElementById('demo-next-btn');
  var demoResetBtn = document.getElementById('demo-reset-btn');
  var demoStatusPill = document.getElementById('demo-status-pill');
  var demoStatusLabel = document.getElementById('demo-status-label');
  var demoLive = document.getElementById('demo-live-region');
  var demoStepBtns = Array.prototype.slice.call(document.querySelectorAll('[data-demo-step]'));

  var demoState = {
    step: 0,                  // 0..5
    slaExpanded: false,
    selectedOutcome: 'normal', // 'normal' | 'pending' | 'conflict'
    outcome: null,             // null | 'normal' | 'cancelled' | 'pending' | 'conflict'
    normalStage: 'verified',   // 'sending' | 'verified'
    gateBlocked: false,
    timerId: null
  };

  function clearDemoTimer() {
    if (demoState.timerId !== null) {
      window.clearTimeout(demoState.timerId);
      demoState.timerId = null;
    }
  }

  function announceDemo(text) {
    if (demoLive) demoLive.textContent = text;
  }

  function setStatusPill(variant, label) {
    if (!demoStatusPill || !demoStatusLabel) return;
    demoStatusPill.className = 'status-pill' + (variant ? ' status-pill--' + variant : '');
    demoStatusLabel.textContent = label;
  }

  function renderDemoLeft() {
    var html = '';
    if (demoState.step === 0) {
      html += '<div class="demo-log-card demo-log-card--active">' +
        '<div class="demo-log-card__head"><span class="demo-log-card__role">STEP 00 · 准备</span><span class="status-pill"><span class="status-pill__dot"></span>等待开始</span></div>' +
        '<p class="demo-log-card__text">查看一项工单任务。演示中的记录和人员均为示例。当前无源系统连接，不会触发任何真实操作。</p>' +
      '</div>';
      return html;
    }

    // Step 1 always visible once started
    var s1Done = demoState.step > 1;
    var s2Done = demoState.step > 2;
    var s3Done = demoState.step > 3;
    var s4Done = demoState.step === 5 && demoState.outcome !== null;

    html += '<div class="demo-log-card' + (demoState.step === 1 ? ' demo-log-card--active' : '') + '">' +
      '<div class="demo-log-card__head"><span class="demo-log-card__role">STEP 01 · 提出任务</span><span class="mono" style="font-size:10px;color:var(--color-text-faint);">员工提问</span></div>' +
      '<p class="demo-log-card__text">「查一下今天未处理的 P1 工单和 SLA。准备把示例工单 DEMO-1042 指派给值班工程师，提交前给我确认。」</p>' +
      '<div class="demo-todo-row">' +
        '<span class="demo-todo-item ' + (s2Done ? 'is-done' : (demoState.step >= 1 ? 'is-active' : '')) + '">查工单</span>' +
        '<span class="demo-todo-item ' + (s3Done ? 'is-done' : (demoState.step === 3 ? 'is-active' : '')) + '">找 SLA</span>' +
        '<span class="demo-todo-item ' + (s4Done && demoState.outcome === 'normal' ? 'is-done' : (demoState.step >= 4 ? 'is-active' : '')) + '">准备指派</span>' +
      '</div>' +
    '</div>';

    if (demoState.step >= 2) {
      html += '<div class="demo-log-card' + (demoState.step === 2 ? ' demo-log-card--active' : '') + '">' +
        '<div class="demo-log-card__head"><span class="demo-log-card__role">STEP 02 · 读取工单</span><span class="status-pill"><span class="status-pill__dot"></span>只读查询</span></div>' +
        '<p class="demo-log-card__text">通过已授权的工单查询工具，找到 2 条待处理记录（DEMO-1042、DEMO-1045）。读取完成，尚未提交修改。</p>' +
      '</div>';
    }

    if (demoState.step >= 3) {
      html += '<div class="demo-log-card' + (demoState.step === 3 ? ' demo-log-card--active' : '') + '">' +
        '<div class="demo-log-card__head"><span class="demo-log-card__role">STEP 03 · 核对知识依据</span><span class="status-pill status-pill--accent"><span class="status-pill__dot"></span>引用可核对</span></div>' +
        '<p class="demo-log-card__text">这类故障优先处理。依据《示例 SLA 手册》中的 P1 响应条款。</p>' +
      '</div>';
    }

    if (demoState.step >= 4) {
      var gateBadge = demoState.step === 4
        ? '<span class="status-pill status-pill--warning"><span class="status-pill__dot"></span>待本人确认</span>'
        : (demoState.outcome === 'cancelled'
            ? '<span class="status-pill"><span class="status-pill__dot"></span>已取消</span>'
            : '<span class="status-pill status-pill--success"><span class="status-pill__dot"></span>本人已确认</span>');
      html += '<div class="demo-log-card' + (demoState.step === 4 ? ' demo-log-card--active' : '') + '">' +
        '<div class="demo-log-card__head"><span class="demo-log-card__role">STEP 04 · 核对并确认提案</span>' + gateBadge + '</div>' +
        '<p class="demo-log-card__text">已冻结工单 DEMO-1042 指派参数（值班工程师 · 处理中）。确认后才发出这次提交。</p>' +
      '</div>';
    }

    if (demoState.step === 5) {
      var resText = '';
      if (demoState.outcome === 'normal') {
        resText = demoState.normalStage === 'sending'
          ? '请求已发出，正在核对源系统记录…'
          : '源系统已接受，并已核对记录。回执 DEMO-R1042 · 指派成功。';
      } else if (demoState.outcome === 'cancelled') {
        resText = '已取消，本次演示没有提交修改。';
      } else if (demoState.outcome === 'pending') {
        resText = '提交请求已发出，尚未确认是否生效。请核对源系统记录。';
      } else if (demoState.outcome === 'conflict') {
        resText = '记录已发生变化，操作未完成。请读取最新记录后重新发起确认。';
      }
      html += '<div class="demo-log-card demo-log-card--active">' +
        '<div class="demo-log-card__head"><span class="demo-log-card__role">STEP 05 · 查看结果</span><span class="mono" style="font-size:10px;color:var(--color-text-faint);">RESULT</span></div>' +
        '<p class="demo-log-card__text">' + resText + '</p>' +
      '</div>';
    }

    return html;
  }

  function renderDemoRight() {
    if (demoState.step === 0) {
      return '<div class="demo-detail-card">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 00 · READY</span><span class="badge-demo">演示数据</span></div>' +
        '<h3 style="font-size:18px;font-weight:560;">查找并指派一条待处理 P1 工单</h3>' +
        '<p style="font-size:14px;color:var(--color-text-secondary);">查看一项工单任务。演示中的记录和人员均为示例。确认步骤必须由访客显式点击，不会自动提交。</p>' +
        '<div class="mini-row"><span>源系统连接</span><span class="mono" style="font-size:11px;color:var(--color-text-tertiary);">离线静态回放</span></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:12px;">' +
          '<button id="demo-start-btn" class="btn btn--primary btn--lg" type="button">开始演示</button>' +
        '</div>' +
      '</div>';
    }

    if (demoState.step === 1) {
      return '<div class="demo-detail-card">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 01 · TASK PLAN</span><span class="status-pill status-pill--accent"><span class="status-pill__dot"></span>已生成待办</span></div>' +
        '<h3 style="font-size:16px;">已解析任务目标与三项待办</h3>' +
        '<div class="ticket-row"><div class="ticket-row__top"><span class="ticket-title">1. 查工单</span><span class="mono" style="font-size:11px;color:var(--color-text-faint);">只读工具</span></div><div class="ticket-meta">调用已授权工单工具，筛选今日未处理的 P1 记录</div></div>' +
        '<div class="ticket-row"><div class="ticket-row__top"><span class="ticket-title">2. 找 SLA</span><span class="mono" style="font-size:11px;color:var(--color-text-faint);">知识检索</span></div><div class="ticket-meta">检索《示例 SLA 手册》并核对 P1 响应条款原文</div></div>' +
        '<div class="ticket-row"><div class="ticket-row__top"><span class="ticket-title">3. 准备指派</span><span class="mono" style="font-size:11px;color:var(--color-warning);">本人确认门禁</span></div><div class="ticket-meta">生成 DEMO-1042 冻结提案，提交前交由本人确认</div></div>' +
      '</div>';
    }

    if (demoState.step === 2) {
      return '<div class="demo-detail-card">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 02 · AUTHORIZED READ</span><span class="status-pill"><span class="status-pill__dot"></span>只读查询</span></div>' +
        '<h3 style="font-size:16px;">通过已授权的工单查询工具，找到 2 条待处理记录。</h3>' +
        '<div class="ticket-row ticket-row--target">' +
          '<div class="ticket-row__top"><span class="ticket-id">DEMO-1042</span><span class="status-pill status-pill--warning"><span class="status-pill__dot"></span>P1 · 待指派</span></div>' +
          '<div class="ticket-title">华东支付回调超时告警（示例）</div>' +
          '<div class="ticket-meta">来源：示例工单系统 · 触发时间：09:36 · 当前负责人：未分配 · 版本 rev-03</div>' +
        '</div>' +
        '<div class="ticket-row">' +
          '<div class="ticket-row__top"><span class="ticket-id">DEMO-1045</span><span class="status-pill status-pill--warning"><span class="status-pill__dot"></span>P1 · 待指派</span></div>' +
          '<div class="ticket-title">对账报表导出队列积压（示例）</div>' +
          '<div class="ticket-meta">来源：示例工单系统 · 触发时间：09:40 · 当前负责人：未分配 · 版本 rev-01</div>' +
        '</div>' +
        '<div style="font-size:12px;color:var(--color-text-tertiary);">读取完成。尚未提交修改。</div>' +
      '</div>';
    }

    if (demoState.step === 3) {
      if (demoState.slaExpanded) {
        return '<div class="demo-detail-card">' +
          '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 03 · SOURCE EXCERPT</span><span class="status-pill status-pill--success"><span class="status-pill__dot"></span>原文权限已复核</span></div>' +
          '<h3 style="font-size:16px;">《示例 SLA 手册》 · 第 3.2 节 P1 响应条款</h3>' +
          '<div class="mini-quote" style="font-size:13px;">' +
            '「3.2.1 判定为 P1 级（核心业务中断或关键回调超时）的工单，值班调度员须在告警创建后 15 分钟内完成响应，将工单明确指派给当班值班工程师，并将工单状态置为“处理中”。<br><br>' +
            '3.2.2 指派操作须在备注中标明依据 P1 响应要求跟进，便于班次交接与事后复盘。」' +
          '</div>' +
          '<div class="mini-row"><span>文档版本：v2.1（合成脱敏示例）</span><span class="mono" style="font-size:11px;color:var(--color-text-faint);">KB-SLA-032</span></div>' +
          '<div><button id="demo-sla-toggle" class="btn btn--secondary btn--sm" type="button">返回步骤摘要</button></div>' +
        '</div>';
      }
      return '<div class="demo-detail-card">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 03 · POLICY EVIDENCE</span><span class="status-pill status-pill--accent"><span class="status-pill__dot"></span>已定位条款</span></div>' +
        '<h3 style="font-size:16px;">这类故障优先处理。依据《示例 SLA 手册》中的 P1 响应条款。</h3>' +
        '<div class="mini-quote" style="font-size:13px;">' +
          '来源：《示例 SLA 手册》第 3.2 节 — P1 故障须在 15 分钟内响应，由值班调度指派给值班工程师并更新状态为「处理中」。' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
          '<button id="demo-sla-toggle" class="btn btn--secondary btn--sm" type="button">查看来源</button>' +
          '<span style="font-size:12px;color:var(--color-text-tertiary);">仅显示脱敏后的合成证据</span>' +
        '</div>' +
      '</div>';
    }

    if (demoState.step === 4) {
      var blockedBanner = demoState.gateBlocked
        ? '<div class="demo-gate-warning" role="alert">请先核对冻结提案，再点击「确认演示操作」或「取消本次演示」。“下一步”和步骤跳转不能绕过本人确认。</div>'
        : '';

      return '<div class="demo-detail-card demo-detail-card--gate">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 04 · FROZEN PROPOSAL</span><span class="status-pill status-pill--warning"><span class="status-pill__dot"></span>待本人确认</span></div>' +
        blockedBanner +
        '<table class="proposal-table">' +
          '<tbody>' +
            '<tr><th>工单</th><td class="mono">工单 DEMO-1042</td></tr>' +
            '<tr><th>负责人</th><td>值班工程师</td></tr>' +
            '<tr><th>状态</th><td>处理中</td></tr>' +
            '<tr><th>备注</th><td>按 P1 响应要求跟进</td></tr>' +
          '</tbody>' +
        '</table>' +
        '<p style="font-size:12px;color:var(--color-text-secondary);">确认后才发出这次提交。</p>' +
        '<fieldset class="outcome-fieldset">' +
          '<legend>确认前可选本次演示的结果分支</legend>' +
          '<div class="outcome-options">' +
            '<label class="outcome-option"><input type="radio" name="demo-outcome-branch" value="normal"' + (demoState.selectedOutcome === 'normal' ? ' checked' : '') + '><span>正常提交（源端核验成功）</span></label>' +
            '<label class="outcome-option"><input type="radio" name="demo-outcome-branch" value="pending"' + (demoState.selectedOutcome === 'pending' ? ' checked' : '') + '><span>查看待核验示例（源端响应超时，无自动重发）</span></label>' +
            '<label class="outcome-option"><input type="radio" name="demo-outcome-branch" value="conflict"' + (demoState.selectedOutcome === 'conflict' ? ' checked' : '') + '><span>查看记录冲突示例（记录版本已变化）</span></label>' +
          '</div>' +
        '</fieldset>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;">' +
          '<button id="demo-confirm-btn" class="btn btn--primary" type="button">确认演示操作</button>' +
          '<button id="demo-cancel-btn" class="btn btn--danger" type="button">取消本次演示</button>' +
        '</div>' +
      '</div>';
    }

    /* Step 5: Outcomes */
    if (demoState.outcome === 'normal') {
      var isVerified = demoState.normalStage === 'verified';
      return '<div class="demo-detail-card ' + (isVerified ? 'demo-detail-card--success' : '') + '">' +
        '<div class="ws-stage__head">' +
          '<span class="ws-stage__tag">STEP 05 · SOURCE RECEIPT</span>' +
          (isVerified
            ? '<span class="status-pill status-pill--success"><span class="status-pill__dot"></span>已核验</span>'
            : '<span class="status-pill status-pill--accent"><span class="status-pill__dot"></span>请求已发出</span>') +
        '</div>' +
        '<div class="stage-timeline">' +
          '<div class="stage-timeline__item"><span>阶段 1 · 提交单条指派请求</span><span class="status-pill status-pill--accent"><span class="status-pill__dot"></span>请求已发出</span></div>' +
          '<div class="stage-timeline__item"><span>阶段 2 · 源端读回记录核对</span>' +
            (isVerified
              ? '<span class="status-pill status-pill--success"><span class="status-pill__dot"></span>已核验</span>'
              : '<span class="status-pill"><span class="status-pill__dot"></span>核验中…</span>') +
          '</div>' +
        '</div>' +
        (isVerified
          ? '<h3 style="font-size:16px;">源系统已接受，并已核对记录。</h3>' +
            '<table class="proposal-table">' +
              '<tbody>' +
                '<tr><th>回执编号</th><td class="mono">回执 DEMO-R1042 · 指派成功</td></tr>' +
                '<tr><th>负责人</th><td>值班工程师</td></tr>' +
                '<tr><th>状态</th><td>处理中</td></tr>' +
                '<tr><th>数据来源</th><td>示例工单系统（读回核验通过）</td></tr>' +
              '</tbody>' +
            '</table>'
          : '<p style="font-size:13px;color:var(--color-text-secondary);">已携带幂等键向示例源系统发出指派请求，正在读取源端记录以确认生效…</p>') +
        '<div><button class="btn btn--secondary btn--sm" type="button" data-demo-restart>重新开始</button></div>' +
      '</div>';
    }

    if (demoState.outcome === 'cancelled') {
      return '<div class="demo-detail-card">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 05 · CANCELLED</span><span class="status-pill"><span class="status-pill__dot"></span>已取消</span></div>' +
        '<h3 style="font-size:16px;">已取消，本次演示没有提交修改。</h3>' +
        '<p style="font-size:13px;color:var(--color-text-secondary);">工单 DEMO-1042 保持原待指派状态。点击下方「重新开始」可清空状态并回到准备态。</p>' +
        '<div><button class="btn btn--primary btn--sm" type="button" data-demo-restart>重新开始</button></div>' +
      '</div>';
    }

    if (demoState.outcome === 'pending') {
      return '<div class="demo-detail-card demo-detail-card--gate">' +
        '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 05 · PENDING VERIFICATION</span><span class="status-pill status-pill--warning"><span class="status-pill__dot"></span>待核验</span></div>' +
        '<h3 style="font-size:16px;">提交请求已发出，尚未确认是否生效。请核对源系统记录。</h3>' +
        '<table class="proposal-table">' +
          '<tbody>' +
            '<tr><th>当前状态</th><td>待核验</td></tr>' +
            '<tr><th>原因描述</th><td>源系统返回超时，无法确认写入是否已落库；平台已停止自动重发以避免重复操作。</td></tr>' +
            '<tr><th>下一步建议</th><td>请在源系统核对工单 DEMO-1042 的当前负责人，再决定是否重新发起。</td></tr>' +
          '</tbody>' +
        '</table>' +
        '<div><button class="btn btn--secondary btn--sm" type="button" data-demo-restart>重新开始</button></div>' +
      '</div>';
    }

    // Conflict
    return '<div class="demo-detail-card demo-detail-card--danger">' +
      '<div class="ws-stage__head"><span class="ws-stage__tag">STEP 05 · VERSION CONFLICT</span><span class="status-pill status-pill--danger"><span class="status-pill__dot"></span>失败 · 记录版本冲突</span></div>' +
      '<h3 style="font-size:16px;">记录已发生变化，操作未完成。请读取最新记录后重新发起确认。</h3>' +
      '<table class="proposal-table">' +
        '<tbody>' +
          '<tr><th>当前状态</th><td>失败 · 记录版本冲突</td></tr>' +
          '<tr><th>冲突说明</th><td>冻结提案基于 rev-03，提交时源系统已更新为 rev-04，平台已拒绝覆盖。</td></tr>' +
        '</tbody>' +
      '</table>' +
      '<div><button class="btn btn--secondary btn--sm" type="button" data-demo-restart>重新开始</button></div>' +
    '</div>';
  }

  function renderDemo(focusTargetSelector) {
    if (!demoLeft || !demoRight) return;

    demoLeft.innerHTML = renderDemoLeft();
    demoRight.innerHTML = renderDemoRight();

    var isCancelledTerminal = demoState.step === 5 && demoState.outcome === 'cancelled';

    // Update top stepper buttons
    demoStepBtns.forEach(function (btn) {
      var n = Number(btn.getAttribute('data-demo-step'));
      var isCurrent = demoState.step === n;
      var isDone = demoState.step > n && !isCancelledTerminal;
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-done', isDone);
      btn.setAttribute('aria-selected', String(isCurrent));
      btn.disabled = isCancelledTerminal;
    });

    // Update top status pill
    if (demoState.step === 0) setStatusPill('', '准备就绪');
    else if (demoState.step === 1) setStatusPill('accent', '任务已拆解');
    else if (demoState.step === 2) setStatusPill('', '只读查询完成');
    else if (demoState.step === 3) setStatusPill('accent', '制度依据已核对');
    else if (demoState.step === 4) setStatusPill('warning', '待本人确认');
    else if (demoState.outcome === 'normal') {
      setStatusPill(demoState.normalStage === 'verified' ? 'success' : 'accent', demoState.normalStage === 'verified' ? '已核验' : '请求已发出');
    } else if (demoState.outcome === 'cancelled') setStatusPill('', '已取消');
    else if (demoState.outcome === 'pending') setStatusPill('warning', '待核验');
    else if (demoState.outcome === 'conflict') setStatusPill('danger', '失败 · 记录版本冲突');

    // Update footer controls
    if (demoPrevBtn) {
      demoPrevBtn.disabled = demoState.step === 0 || isCancelledTerminal;
    }
    if (demoNextBtn) {
      demoNextBtn.disabled = demoState.step === 5 || isCancelledTerminal;
    }

    // Bind dynamic buttons inside right pane
    var startBtn = document.getElementById('demo-start-btn');
    if (startBtn) {
      startBtn.addEventListener('click', function () { goToDemoStep(1, true); });
    }

    var slaToggle = document.getElementById('demo-sla-toggle');
    if (slaToggle) {
      slaToggle.addEventListener('click', function () {
        demoState.slaExpanded = !demoState.slaExpanded;
        renderDemo('#demo-sla-toggle');
        announceDemo(demoState.slaExpanded ? '已展开《示例 SLA 手册》第 3.2 节原文摘录。' : '已返回第 3 步知识依据摘要。');
      });
    }

    var radios = Array.prototype.slice.call(demoRight.querySelectorAll('input[name="demo-outcome-branch"]'));
    radios.forEach(function (radio) {
      radio.addEventListener('change', function () {
        demoState.selectedOutcome = radio.value;
        demoState.gateBlocked = false;
      });
    });

    var confirmBtn = document.getElementById('demo-confirm-btn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', confirmDemoAction);
    }

    var cancelBtn = document.getElementById('demo-cancel-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', cancelDemoAction);
    }

    var restartBtns = Array.prototype.slice.call(demoRight.querySelectorAll('[data-demo-restart]'));
    restartBtns.forEach(function (btn) {
      btn.addEventListener('click', resetDemo);
    });

    if (focusTargetSelector) {
      var target = demoInspector ? demoInspector.querySelector(focusTargetSelector) : null;
      if (target) target.focus();
    }
  }

  function blockAtConfirmationGate() {
    demoState.step = 4;
    demoState.gateBlocked = true;
    renderDemo('#demo-confirm-btn');
    announceDemo('第 4 步需要显式确认：请先核对冻结提案，并点击「确认演示操作」或「取消本次演示」。');
  }

  function goToDemoStep(targetStep, shouldAnnounce) {
    clearDemoTimer();
    if (demoState.step === 5 && demoState.outcome === 'cancelled') {
      announceDemo('本次演示已取消，请点击「重新开始」重置。');
      return;
    }

    // Hard confirmation gate: cannot enter step 5 without explicit confirmation/cancel
    if (targetStep === 5 && demoState.outcome === null) {
      blockAtConfirmationGate();
      return;
    }

    if (targetStep < 0) targetStep = 0;
    if (targetStep > 5) targetStep = 5;

    // Going back to step <= 4 clears prior outcome so re-confirmation is always explicit
    if (targetStep <= 4 && demoState.step === 5) {
      demoState.outcome = null;
      demoState.gateBlocked = false;
    }

    demoState.step = targetStep;
    demoState.gateBlocked = false;
    if (targetStep !== 3) demoState.slaExpanded = false;

    renderDemo(targetStep === 4 ? '#demo-confirm-btn' : null);

    if (shouldAnnounce) {
      var msgs = {
        0: '已回到准备态。点击「开始演示」查看工单任务。',
        1: '第 1 步：提出任务。已拆解待办：查工单、找 SLA、准备指派。',
        2: '第 2 步：读取工单。只读查询找到 2 条待处理 P1 记录，尚未提交修改。',
        3: '第 3 步：核对知识依据。命中《示例 SLA 手册》P1 响应条款，可点击「查看来源」展开原文。',
        4: '第 4 步：待本人确认。请核对冻结提案字段后点击「确认演示操作」或「取消本次演示」。'
      };
      announceDemo(msgs[targetStep] || '');
    }
  }

  function confirmDemoAction() {
    clearDemoTimer();
    demoState.gateBlocked = false;
    demoState.outcome = demoState.selectedOutcome;
    demoState.step = 5;

    if (demoState.outcome === 'normal') {
      if (prefersReducedMotion.matches) {
        demoState.normalStage = 'verified';
        renderDemo('[data-demo-restart]');
        announceDemo('请求已发出并已核验：源系统已接受，回执 DEMO-R1042 指派成功。');
      } else {
        demoState.normalStage = 'sending';
        renderDemo(null);
        announceDemo('请求已发出，正在核对源系统记录。');
        demoState.timerId = window.setTimeout(function () {
          demoState.normalStage = 'verified';
          demoState.timerId = null;
          renderDemo('[data-demo-restart]');
          announceDemo('已核验：源系统已接受，并已核对记录。回执 DEMO-R1042 指派成功。');
        }, 420);
      }
      return;
    }

    renderDemo('[data-demo-restart]');
    if (demoState.outcome === 'pending') {
      announceDemo('结果状态为待核验：提交请求已发出，尚未确认是否生效，请核对源系统记录。');
    } else if (demoState.outcome === 'conflict') {
      announceDemo('结果状态为失败·记录版本冲突：记录已发生变化，请读取最新记录后重新发起确认。');
    }
  }

  function cancelDemoAction() {
    clearDemoTimer();
    demoState.gateBlocked = false;
    demoState.outcome = 'cancelled';
    demoState.step = 5;
    renderDemo('[data-demo-restart]');
    announceDemo('已取消，本次演示没有提交修改。点击「重新开始」可重置演示。');
  }

  function resetDemo() {
    clearDemoTimer();
    demoState.step = 0;
    demoState.slaExpanded = false;
    demoState.selectedOutcome = 'normal';
    demoState.outcome = null;
    demoState.normalStage = 'verified';
    demoState.gateBlocked = false;
    renderDemo('#demo-start-btn');
    announceDemo('演示已重置为准备态，所有状态已清空。');
  }

  if (demoPrevBtn) {
    demoPrevBtn.addEventListener('click', function () {
      goToDemoStep(demoState.step - 1, true);
    });
  }
  if (demoNextBtn) {
    demoNextBtn.addEventListener('click', function () {
      if (demoState.step === 4 && demoState.outcome === null) {
        blockAtConfirmationGate();
        return;
      }
      goToDemoStep(demoState.step + 1, true);
    });
  }
  if (demoResetBtn) {
    demoResetBtn.addEventListener('click', resetDemo);
  }
  demoStepBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = Number(btn.getAttribute('data-demo-step'));
      goToDemoStep(target, true);
    });
  });

  if (demoInspector) {
    demoInspector.addEventListener('keydown', function (e) {
      if (document.activeElement && document.activeElement.type === 'radio') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (demoState.step === 5 && demoState.outcome === 'cancelled') return;
        if (demoState.step === 4 && demoState.outcome === null) {
          blockAtConfirmationGate();
        } else if (demoState.step < 5) {
          goToDemoStep(demoState.step + 1, true);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (demoState.step === 5 && demoState.outcome === 'cancelled') return;
        if (demoState.step > 0) {
          goToDemoStep(demoState.step - 1, true);
        }
      }
    });
  }

  renderDemo(null);

  /* ========================================================================
     6. Solutions Expandable Processes & S7 Organizational Approval Branch
     ======================================================================== */
  var solBtns = Array.prototype.slice.call(document.querySelectorAll('.solution-process-btn'));
  solBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(willOpen));
      panel.hidden = !willOpen;
    });
  });

  var s7Modes = {
    pending: {
      pillClass: 'status-pill--warning',
      pillText: '待审批',
      title: '已本人确认，待指定审批人处理',
      body: '在指定审批人明确批准前，平台不会向采购源系统发起创建请求。批准后才进入幂等执行与源端核验；若审批拒绝，则保留记录且不提交修改。'
    },
    approved: {
      pillClass: 'status-pill--success',
      pillText: '审批通过 · 已核验',
      title: '指定审批人已批准，并已完成源端读回核验',
      body: '平台按原冻结参数（示例供应商 A · 数量 200 件 · 单价 ¥120）完成单次提交，返回单据回执 DEMO-PO-2091。若源端超时，则展示「待核验」而不自动重发。'
    },
    rejected: {
      pillClass: 'status-pill--danger',
      pillText: '审批未通过',
      title: '审批未通过，未向源系统提交修改',
      body: '指定审批人已退回该补货提案（示例原因：需补充本季度预算说明）。本次操作在提交前终止，原冻结提案与审批意见留存备查。'
    }
  };

  var s7Btns = Array.prototype.slice.call(document.querySelectorAll('[data-s7-mode]'));
  var s7Box = document.getElementById('s7-result-box');

  s7Btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-s7-mode');
      var data = s7Modes[mode];
      if (!data || !s7Box) return;
      s7Btns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      s7Box.innerHTML =
        '<div class="ws-stage__head" style="margin-bottom:0;">' +
          '<span class="ws-stage__tag">APPROVAL STATE</span>' +
          '<span class="status-pill ' + data.pillClass + '"><span class="status-pill__dot"></span>' + data.pillText + '</span>' +
        '</div>' +
        '<p style="font-size:13px;color:var(--color-text-primary);font-weight:500;">' + data.title + '</p>' +
        '<p style="font-size:12px;color:var(--color-text-secondary);">' + data.body + '</p>';
    });
  });

  /* ========================================================================
     7. Technical Architecture Toggle (Keyboard + Esc Close)
     ======================================================================== */
  var techToggle = document.getElementById('tech-arch-toggle');
  var techClose = document.getElementById('tech-arch-close');
  var techPanel = document.getElementById('tech-arch-panel');

  function setTechArchOpen(open, restoreFocus) {
    if (!techToggle || !techPanel) return;
    techToggle.setAttribute('aria-expanded', String(open));
    techPanel.hidden = !open;
    if (!open && restoreFocus) techToggle.focus();
  }

  if (techToggle) {
    techToggle.addEventListener('click', function () {
      setTechArchOpen(techPanel.hidden, false);
    });
  }
  if (techClose) {
    techClose.addEventListener('click', function () {
      setTechArchOpen(false, true);
    });
  }

  /* Global Escape handler for Mobile Drawer and Technical Architecture Panel */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (drawerOpen) {
      closeDrawer(true);
      return;
    }
    if (techPanel && !techPanel.hidden) {
      setTechArchOpen(false, true);
    }
  });

  /* ========================================================================
     8. Security Interactive 4-Step Governance Pipeline
     ======================================================================== */
  var secStepsData = [
    {
      kicker: 'ENFORCEMENT CHECKPOINT · IDENTITY',
      title: '本地账号、可配 OIDC 与个人访问令牌',
      desc: '所有对话、业务调用与文件访问必须经过 Gateway 身份校验。对接企业业务系统时支持按个人凭据或浏览器 OAuth 绑定，避免用单一共享超级账号越权访问业务记录。',
      note: '部署说明：宿主本地执行与容器式 Shared OpenSandbox 采用不同隔离级别；外部 Trace（如 Langfuse / LangSmith）按部署策略显式启用。',
      snippet: '{\n  <span class="audit-k">"record_id"</span>: <span class="audit-v">"DEMO-R1042"</span>,\n  <span class="audit-k">"checkpoint"</span>: <span class="audit-v">"identity_verified"</span>,\n  <span class="audit-k">"actor"</span>: <span class="audit-v">"dispatcher_demo (OIDC)"</span>,\n  <span class="audit-k">"credential_mode"</span>: <span class="audit-v">"personal_oauth"</span>,\n  <span class="audit-k">"result"</span>: <span class="audit-ok">"allowed"</span>\n}'
    },
    {
      kicker: 'ENFORCEMENT CHECKPOINT · AUTHORIZATION',
      title: '服务端强制校验工具、知识库与数据表范围',
      desc: '每次运行在服务端按当前账号收敛可发现的业务工具、已选知识库与只读数据库表范围。打开知识引用片段时会再次复核权限，对话协作模式不能绕过任何业务权限校验。',
      note: '数据查询限定在冻结范围与经校验的只读 SQL 内执行，工作文件按线程独立隔离。',
      snippet: '{\n  <span class="audit-k">"record_id"</span>: <span class="audit-v">"DEMO-R1042"</span>,\n  <span class="audit-k">"checkpoint"</span>: <span class="audit-v">"resource_scope_checked"</span>,\n  <span class="audit-k">"tools_admitted"</span>: <span class="audit-v">["ticket.query", "ticket.assign"]</span>,\n  <span class="audit-k">"kb_recheck"</span>: <span class="audit-ok">"passed"</span>,\n  <span class="audit-k">"sql_mode"</span>: <span class="audit-v">"read_only_validated"</span>\n}'
    },
    {
      kicker: 'ENFORCEMENT CHECKPOINT · FROZEN PROPOSAL',
      title: '单条写入冻结提案、本人确认与条件审批',
      desc: '命中已发布的单条写入工具后，平台先将目标记录、修改字段与基线版本冻结为提案卡。未经本人显式确认不会发起提交；若命中组织审批策略，则流转至指定审批人批准后才执行。',
      note: '仅支持单条受控写入；若源系统记录版本在确认期间变更，写入将被中止。',
      snippet: '{\n  <span class="audit-k">"record_id"</span>: <span class="audit-v">"DEMO-R1042"</span>,\n  <span class="audit-k">"checkpoint"</span>: <span class="audit-v">"proposal_confirmed"</span>,\n  <span class="audit-k">"target"</span>: <span class="audit-v">"DEMO-1042 (rev-03)"</span>,\n  <span class="audit-k">"confirmed_by"</span>: <span class="audit-v">"dispatcher_demo"</span>,\n  <span class="audit-k">"org_approval"</span>: <span class="audit-v">"not_required_for_personal_path"</span>\n}'
    },
    {
      kicker: 'ENFORCEMENT CHECKPOINT · VERIFICATION & AUDIT',
      title: '幂等提交、源端读回核验与活动留痕',
      desc: '确认执行时携带幂等键降低重复提交风险，完成后读回源系统记录并区分呈现「请求已发出」「已核验」或「待核验」。个人业务活动页保留步骤、确认、审批与结果记录供回看。',
      note: '若源系统响应超时进入「待核验」，平台停止自动重发并提示人工核对源端。',
      snippet: '{\n  <span class="audit-k">"record_id"</span>: <span class="audit-v">"DEMO-R1042"</span>,\n  <span class="audit-k">"checkpoint"</span>: <span class="audit-v">"source_reconciled"</span>,\n  <span class="audit-k">"idempotency_key"</span>: <span class="audit-v">"idem_demo_1042_v3"</span>,\n  <span class="audit-k">"reconcile_status"</span>: <span class="audit-ok">"verified"</span>,\n  <span class="audit-k">"receipt"</span>: <span class="audit-v">"DEMO-R1042 · 指派成功"</span>\n}'
    }
  ];

  var secBtns = Array.prototype.slice.call(document.querySelectorAll('[data-sec-step]'));
  var secDetailPanel = document.getElementById('sec-detail-panel');
  var secDetailCopy = document.getElementById('sec-detail-copy');
  var secAuditSnippet = document.getElementById('sec-audit-snippet');

  function selectSecurityStep(idx, shouldFocus) {
    var data = secStepsData[idx];
    if (!data) return;
    secBtns.forEach(function (btn, i) {
      var active = i === idx;
      btn.setAttribute('aria-selected', String(active));
      btn.setAttribute('tabindex', active ? '0' : '-1');
    });
    if (secDetailPanel) secDetailPanel.setAttribute('aria-labelledby', 'sec-tab-' + idx);
    if (secDetailCopy) {
      secDetailCopy.innerHTML =
        '<div class="ws-group__label">' + data.kicker + '</div>' +
        '<h3 style="font-size:16px;margin-bottom:8px;">' + data.title + '</h3>' +
        '<p style="font-size:13px;line-height:1.65;">' + data.desc + '</p>' +
        '<p style="margin-top:10px;font-size:12px;color:var(--color-text-tertiary);">' + data.note + '</p>';
    }
    if (secAuditSnippet) secAuditSnippet.innerHTML = data.snippet;
    if (shouldFocus && secBtns[idx]) secBtns[idx].focus();
  }

  secBtns.forEach(function (btn, idx) {
    btn.addEventListener('click', function () { selectSecurityStep(idx, false); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectSecurityStep((idx + 1) % secBtns.length, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectSecurityStep((idx - 1 + secBtns.length) % secBtns.length, true);
      }
    });
  });

  /* ========================================================================
     9. Ecosystem Expandable Scope Panel
     ======================================================================== */
  var ecoToggle = document.getElementById('eco-scope-toggle');
  var ecoPanel = document.getElementById('eco-scope-panel');

  if (ecoToggle && ecoPanel) {
    ecoToggle.addEventListener('click', function () {
      var willOpen = ecoToggle.getAttribute('aria-expanded') !== 'true';
      ecoToggle.setAttribute('aria-expanded', String(willOpen));
      ecoPanel.hidden = !willOpen;
    });
  }
})();
