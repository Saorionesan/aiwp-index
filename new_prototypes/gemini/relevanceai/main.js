/* ==========================================================================
   IntegerAI (AIWP) Official Website Prototype — Vanilla JS Interactions
   Zero dependencies · Accessible · Strict Section 12 Confirmation Gate
   ========================================================================== */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ========================================================================
     1. Header Scroll Surface, Scroll-Spy & Accessible Mobile Drawer
     ======================================================================== */
  const header = $('#site-header');
  const mobileMenuBtn = $('#mobile-menu-btn');
  const mobileDrawer = $('#mobile-drawer');
  const navSectionIds = ['home', 'capabilities', 'solutions', 'architecture'];
  const navSections = navSectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  const navLinks = $$('.primary-nav a, .mobile-drawer-nav a');

  function setDrawerOpen(open, restoreFocus = false) {
    if (!mobileDrawer || !mobileMenuBtn) return;
    mobileDrawer.hidden = !open;
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileMenuBtn.setAttribute('aria-label', open ? '收起导航菜单' : '展开导航菜单');
    const useEl = mobileMenuBtn.querySelector('use');
    if (useEl) useEl.setAttribute('href', open ? '#ic-x' : '#ic-menu');
    if (!open && restoreFocus) {
      mobileMenuBtn.focus();
    }
  }

  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      setDrawerOpen(mobileDrawer.hidden);
    });

    mobileDrawer.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (link) {
        setDrawerOpen(false, false);
      }
    });

    document.addEventListener('click', (event) => {
      if (
        !mobileDrawer.hidden &&
        !mobileDrawer.contains(event.target) &&
        !mobileMenuBtn.contains(event.target)
      ) {
        setDrawerOpen(false, false);
      }
    });

    window.matchMedia('(min-width: 1100px)').addEventListener('change', (e) => {
      if (e.matches && !mobileDrawer.hidden) setDrawerOpen(false, false);
    });
  }

  let scrollTick = 0;
  function updateHeaderAndSpy() {
    scrollTick = 0;
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 40);
    }

    let currentId = navSectionIds[0];
    const threshold = Math.max(140, window.innerHeight * 0.34);
    for (const sec of navSections) {
      if (sec.getBoundingClientRect().top <= threshold) {
        currentId = sec.id;
      }
    }

    for (const link of navLinks) {
      if (link.getAttribute('href') === '#' + currentId) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTick) scrollTick = requestAnimationFrame(updateHeaderAndSpy);
    },
    { passive: true }
  );
  updateHeaderAndSpy();

  /* ========================================================================
     2. Hero 3-Stage Once-Only Gentle Entrance
     ======================================================================== */
  const heroStages = $$('[data-hero-stage]');
  if (heroStages.length && !reducedMotion.matches) {
    heroStages.forEach((el) => el.classList.add('is-entering'));
    requestAnimationFrame(() => {
      heroStages.forEach((el, idx) => {
        setTimeout(() => {
          el.classList.remove('is-entering');
        }, 70 + idx * 130);
      });
    });
  }

  /* ========================================================================
     3. Connectivity Interactive Agent Factory Flow (#connectivity)
     ======================================================================== */
  const connModes = {
    read: {
      nodes: ['src-business', 'src-data', 'src-models', 'out-report'],
      edges: ['in-business', 'in-data', 'in-models', 'out-report'],
      tags: ['tag-tool-auth', 'tag-readonly', 'tag-out-report'],
      badge: '工具授权 · 只读查询',
      text:
        '<strong>当前路径 · 查记录：</strong>员工提出查询后，IntegerAI 通过「工具授权」调用业务系统只读接口，并在「只读查询」约束下访问获授权数据库，将查证结果汇成可复核摘要或图表报告。'
    },
    policy: {
      nodes: ['src-knowledge', 'src-models', 'out-citation'],
      edges: ['in-knowledge', 'in-models', 'out-citation'],
      tags: ['tag-kb-scope', 'tag-out-cite'],
      badge: '库级可见 · 出处核验',
      text:
        '<strong>当前路径 · 找依据：</strong>在员工获授权的「库级可见」知识范围内检索制度文档，必要时针对缺项定向补查，返回带原文片段的「引用」并在展开时再次复核权限。'
    },
    write: {
      nodes: ['src-business', 'src-models', 'out-result'],
      edges: ['in-business', 'in-models', 'out-result'],
      tags: ['tag-tool-auth', 'tag-confirm-exec'],
      badge: '工具授权 · 确认后执行',
      text:
        '<strong>当前路径 · 确认修改：</strong>命中已发布的单条业务写入能力时，先冻结修改字段并经「确认后执行」（适用组织策略时追加审批），再调用源系统并返回核验回执或待核验状态。'
    }
  };

  const connGroup = $('#conn-mode-group');
  const connExplainText = $('#conn-explain-text');
  const connExplainBadge = $('#conn-explain-badge');

  function applyConnMode(modeKey) {
    const cfg = connModes[modeKey] || connModes.read;

    if (connGroup) {
      for (const btn of $$('button[data-conn-mode]', connGroup)) {
        btn.setAttribute('aria-pressed', String(btn.dataset.connMode === modeKey));
      }
    }

    for (const node of $$('[data-conn-node]')) {
      const active = cfg.nodes.includes(node.dataset.connNode);
      node.classList.toggle('is-active', active);
      node.classList.toggle('is-dimmed', !active);
    }

    for (const edge of $$('[data-conn-edge]')) {
      edge.classList.toggle('is-active', cfg.edges.includes(edge.dataset.connEdge));
    }

    for (const tag of $$('[data-conn-tag]')) {
      tag.classList.toggle('is-active', cfg.tags.includes(tag.dataset.connTag));
    }

    if (connExplainText) connExplainText.innerHTML = cfg.text;
    if (connExplainBadge) connExplainBadge.textContent = cfg.badge;
  }

  if (connGroup) {
    connGroup.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-conn-mode]');
      if (!btn) return;
      applyConnMode(btn.dataset.connMode);
    });
    applyConnMode('read');
  }

  /* ========================================================================
     4. Capabilities 5-Tab .fp2-app Studio (#capabilities)
     ======================================================================== */
  const capTablist = $('.cap-tabs');
  const capTabs = capTablist ? $$('[role="tab"]', capTablist) : [];
  const capWindowTitle = $('#cap-window-title');
  const capRailItems = $$('[data-cap-rail]');

  function activateCapTab(targetTab, focusTab = false) {
    const panelId = targetTab.getAttribute('aria-controls');
    const railKey = panelId ? panelId.replace('panel-', '') : 'workspace';

    for (const tab of capTabs) {
      const isSelected = tab === targetTab;
      tab.setAttribute('aria-selected', String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      const pId = tab.getAttribute('aria-controls');
      const panel = pId ? document.getElementById(pId) : null;
      if (panel) panel.hidden = !isSelected;
    }

    for (const item of capRailItems) {
      item.classList.toggle('is-active', item.dataset.capRail === railKey);
    }

    if (capWindowTitle) {
      capWindowTitle.textContent = 'IntegerAI Agent Studio · ' + targetTab.textContent.trim();
    }

    if (focusTab) targetTab.focus();
  }

  if (capTablist && capTabs.length) {
    capTablist.addEventListener('click', (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) activateCapTab(tab, false);
    });

    capTablist.addEventListener('keydown', (event) => {
      const current = document.activeElement;
      const idx = capTabs.indexOf(current);
      if (idx === -1) return;

      let nextIdx = -1;
      if (event.key === 'ArrowRight') nextIdx = (idx + 1) % capTabs.length;
      else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + capTabs.length) % capTabs.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = capTabs.length - 1;

      if (nextIdx !== -1) {
        event.preventDefault();
        activateCapTab(capTabs[nextIdx], true);
      }
    });
  }

  /* ========================================================================
     5. Interactive Task Execution Demo (#demo) — Section 12 State Machine
     ======================================================================== */
  const demoTraceCol = $('#demo-trace-col');
  const demoInspectorCol = $('#demo-inspector-col');
  const demoStateBadge = $('#demo-state-badge');
  const demoProgressText = $('#demo-progress-text');
  const demoLiveRegion = $('#demo-live-region');
  const demoPrevBtn = $('#demo-prev-btn');
  const demoNextBtn = $('#demo-next-btn');
  const demoResetBtn = $('#demo-reset-btn');
  const stepperPills = $$('.stepper-pill[data-demo-step]');

  const demoState = {
    step: 0, // 0..5
    maxReached: 0,
    sourceExpanded: false,
    selectedBranch: 'normal', // 'normal' | 'pending' | 'conflict'
    outcome: null, // null | 'normal' | 'cancelled' | 'pending' | 'conflict'
    normalSubStage: 'sent', // 'sent' | 'verified'
    gateBlocked: false,
    verifyTimer: null
  };

  function announceDemo(msg) {
    if (!demoLiveRegion) return;
    demoLiveRegion.textContent = '';
    requestAnimationFrame(() => {
      demoLiveRegion.textContent = msg;
    });
  }

  function clearVerifyTimer() {
    if (demoState.verifyTimer) {
      clearTimeout(demoState.verifyTimer);
      demoState.verifyTimer = null;
    }
  }

  function triggerGateBlock() {
    demoState.gateBlocked = true;
    renderDemo();
    announceDemo('当前处于本人确认门禁，无法跳过。请先核对提案，并点击「确认演示操作」或「取消本次演示」。');
    const confirmBtn = $('#demo-confirm-btn');
    if (confirmBtn) confirmBtn.focus();
  }

  function goToStep(nextStep) {
    // Hard gate: cannot enter Step 5 unless outcome has been explicitly set via decision on Step 4
    if (nextStep === 5 && !demoState.outcome) {
      triggerGateBlock();
      return;
    }
    // If cancelled, only Reset returns to ready state
    if (demoState.outcome === 'cancelled' && nextStep !== 5) {
      return;
    }
    // Leaving Step 5 back to Step 4 or earlier clears prior confirmation so Step 4 gate always holds
    if (demoState.step === 5 && nextStep < 5) {
      demoState.outcome = null;
      demoState.normalSubStage = 'sent';
      demoState.maxReached = Math.min(demoState.maxReached, 4);
    }

    clearVerifyTimer();
    demoState.step = nextStep;
    demoState.gateBlocked = false;
    if (nextStep > demoState.maxReached) {
      demoState.maxReached = nextStep;
    }
    renderDemo();

    const stepAnnouncements = {
      0: '已回到准备态。点击「开始演示」查看工单任务。',
      1: '第 1 步，提出任务：已生成待办「查工单」「找 SLA」「准备指派」。',
      2: '第 2 步，读取工单：只读查询完成，找到 2 条待处理 P1 工单，尚未提交修改。',
      3: '第 3 步，核对知识依据：已匹配《示例 SLA 手册》P1 响应条款，可点击查看来源。',
      4: '第 4 步，核对并确认提案：状态为待本人确认，请核对工单 DEMO-1042 冻结字段后选择确认或取消。'
    };
    if (stepAnnouncements[nextStep]) {
      announceDemo(stepAnnouncements[nextStep]);
    }
  }

  function confirmDemoAction() {
    clearVerifyTimer();
    demoState.gateBlocked = false;
    demoState.outcome = demoState.selectedBranch;
    demoState.step = 5;
    demoState.maxReached = 5;

    if (demoState.outcome === 'normal') {
      if (reducedMotion.matches) {
        demoState.normalSubStage = 'verified';
        renderDemo();
        announceDemo('源系统已接受，并已核对记录。回执 DEMO-R1042，指派成功。');
      } else {
        demoState.normalSubStage = 'sent';
        renderDemo();
        announceDemo('请求已发出，正在核对源系统记录。');
        demoState.verifyTimer = setTimeout(() => {
          if (demoState.step === 5 && demoState.outcome === 'normal') {
            demoState.normalSubStage = 'verified';
            renderDemo();
            announceDemo('源系统已接受，并已核对记录。回执 DEMO-R1042，指派成功。');
          }
        }, 720);
      }
    } else if (demoState.outcome === 'pending') {
      renderDemo();
      announceDemo('提交请求已发出，尚未确认是否生效。请核对源系统记录。状态为待核验，不会自动重发。');
    } else if (demoState.outcome === 'conflict') {
      renderDemo();
      announceDemo('记录已发生变化，操作未完成。请读取最新记录后重新发起确认。状态为失败，记录版本冲突。');
    }
  }

  function cancelDemoAction() {
    clearVerifyTimer();
    demoState.gateBlocked = false;
    demoState.outcome = 'cancelled';
    demoState.step = 5;
    demoState.maxReached = 5;
    renderDemo();
    announceDemo('已取消，本次演示没有提交修改。点击重新开始可回到准备态。');
  }

  function resetDemo() {
    clearVerifyTimer();
    demoState.step = 0;
    demoState.maxReached = 0;
    demoState.sourceExpanded = false;
    demoState.selectedBranch = 'normal';
    demoState.outcome = null;
    demoState.normalSubStage = 'sent';
    demoState.gateBlocked = false;
    renderDemo();
    announceDemo('演示已重置，回到准备态。');
  }

  function updateStepperAndControls() {
    const isCancelledTerminal = demoState.step === 5 && demoState.outcome === 'cancelled';

    for (const pill of stepperPills) {
      const s = Number(pill.dataset.demoStep);
      const isCurrent = demoState.step === s;
      const isDone = demoState.step > s && !(isCancelledTerminal && s === 5);
      const isLocked =
        (s === 5 && !demoState.outcome) ||
        (s > demoState.maxReached + 1) ||
        (s > 4 && !demoState.outcome) ||
        (isCancelledTerminal && s !== 5);

      pill.classList.toggle('is-current', isCurrent);
      pill.classList.toggle('is-done', isDone);
      pill.classList.toggle('is-locked', isLocked);
      pill.setAttribute('aria-current', isCurrent ? 'step' : 'false');
      pill.disabled = isLocked && !(demoState.step === 4 && s === 5);
    }

    if (demoPrevBtn) {
      demoPrevBtn.disabled = demoState.step <= 0 || isCancelledTerminal;
    }

    if (demoNextBtn) {
      if (demoState.step === 0) {
        demoNextBtn.disabled = false;
        demoNextBtn.textContent = '下一步';
      } else if (demoState.step === 4) {
        // Kept enabled intentionally so clicking it explicitly demonstrates & announces the hard confirmation gate
        demoNextBtn.disabled = false;
        demoNextBtn.textContent = '下一步（需先确认）';
      } else if (demoState.step === 5) {
        demoNextBtn.disabled = true;
        demoNextBtn.textContent = '下一步';
      } else {
        demoNextBtn.disabled = false;
        demoNextBtn.textContent = '下一步';
      }
    }

    const progressLabels = {
      0: '步骤 0 / 5 · 准备态',
      1: '步骤 1 / 5 · 提出任务',
      2: '步骤 2 / 5 · 读取工单',
      3: '步骤 3 / 5 · 核对知识依据',
      4: '步骤 4 / 5 · 核对并确认提案',
      5: '步骤 5 / 5 · 查看结果'
    };
    if (demoProgressText) {
      demoProgressText.textContent = progressLabels[demoState.step] || '';
    }

    if (demoStateBadge) {
      demoStateBadge.className = 'badge badge--pill';
      if (demoState.step === 0) {
        demoStateBadge.classList.add('badge--mist');
        demoStateBadge.textContent = '准备态';
      } else if (demoState.step === 1) {
        demoStateBadge.classList.add('badge--mist');
        demoStateBadge.textContent = '已提出任务';
      } else if (demoState.step === 2) {
        demoStateBadge.classList.add('badge--lilac');
        demoStateBadge.textContent = '只读查询完成';
      } else if (demoState.step === 3) {
        demoStateBadge.classList.add('badge--lilac');
        demoStateBadge.textContent = '制度依据已核对';
      } else if (demoState.step === 4) {
        demoStateBadge.classList.add('badge--warn');
        demoStateBadge.textContent = '待本人确认';
      } else if (demoState.step === 5) {
        if (demoState.outcome === 'normal') {
          if (demoState.normalSubStage === 'sent') {
            demoStateBadge.classList.add('badge--mist');
            demoStateBadge.textContent = '请求已发出';
          } else {
            demoStateBadge.classList.add('badge--success');
            demoStateBadge.textContent = '已核验';
          }
        } else if (demoState.outcome === 'cancelled') {
          demoStateBadge.classList.add('badge--neutral');
          demoStateBadge.textContent = '已取消';
        } else if (demoState.outcome === 'pending') {
          demoStateBadge.classList.add('badge--warn');
          demoStateBadge.textContent = '待核验';
        } else if (demoState.outcome === 'conflict') {
          demoStateBadge.classList.add('badge--danger');
          demoStateBadge.textContent = '失败 · 记录版本冲突';
        }
      }
    }
  }

  function renderDemo() {
    if (!demoTraceCol || !demoInspectorCol) return;

    demoInspectorCol.classList.toggle('is-gate', demoState.step === 4);
    demoInspectorCol.classList.remove('is-gate-shake');

    if (demoState.step === 0) {
      demoTraceCol.innerHTML = `
        <div class="demo-ready-card">
          <div class="demo-inspector-head">
            <h4>任务准备</h4>
            <span class="badge badge--demo">演示数据</span>
          </div>
          <p>查看一项工单任务。演示中的记录和人员均为示例。</p>
          <div>
            <button type="button" id="demo-start-btn" class="btn btn--primary">
              <svg class="icon" aria-hidden="true"><use href="#ic-play"/></svg>
              开始演示
            </button>
          </div>
        </div>
      `;
      demoInspectorCol.innerHTML = `
        <div class="demo-inspector-head">
          <h4>演示路径概览</h4>
          <span class="badge badge--neutral">准备态 · 无源系统连接</span>
        </div>
        <div class="plan-list">
          <div class="plan-item"><span>01 提出任务</span><span style="color:var(--color-muted)">生成三步待办计划</span></div>
          <div class="plan-item"><span>02 读取工单</span><span style="color:var(--color-muted)">授权只读查询 2 条记录</span></div>
          <div class="plan-item"><span>03 核对知识依据</span><span style="color:var(--color-muted)">查看《示例 SLA 手册》原文</span></div>
          <div class="plan-item"><span>04 核对并确认提案</span><span style="color:var(--color-warn);font-weight:600">本人确认门禁（不可跳过）</span></div>
          <div class="plan-item"><span>05 查看结果</span><span style="color:var(--color-muted)">核验回执 / 取消 / 待核验 / 冲突</span></div>
        </div>
      `;
    } else if (demoState.step === 1) {
      demoTraceCol.innerHTML = `
        <div class="chat-bubble chat-bubble--user">
          <div style="font-size:11.5px;opacity:0.78;margin-bottom:4px">员工提问</div>
          「查一下今天未处理的 P1 工单和 SLA。准备把示例工单 DEMO-1042 指派给值班工程师，提交前给我确认。」
        </div>
        <div class="chat-bubble chat-bubble--agent">
          已理解任务目标。将先按授权执行只读查询并核对 SLA 条款；涉及工单指派写入时，会冻结提案并暂停等待您本人确认。
        </div>
      `;
      demoInspectorCol.innerHTML = `
        <div class="demo-inspector-head">
          <h4>任务待办清单</h4>
          <span class="badge badge--mist">步骤 1 · 已拆分计划</span>
        </div>
        <div class="plan-list">
          <div class="plan-item is-active"><span><strong>1. 查工单</strong> · 调用已授权工单查询工具</span><span class="badge badge--mist">下一步执行</span></div>
          <div class="plan-item"><span><strong>2. 找 SLA</strong> · 检索 P1 级故障响应规范</span><span class="badge badge--neutral">待执行</span></div>
          <div class="plan-item"><span><strong>3. 准备指派</strong> · 冻结提案并等待本人确认</span><span class="badge badge--neutral">确认门禁</span></div>
        </div>
      `;
    } else if (demoState.step === 2) {
      demoTraceCol.innerHTML = `
        <div class="chat-bubble chat-bubble--user">
          「查一下今天未处理的 P1 工单和 SLA。准备把示例工单 DEMO-1042 指派给值班工程师，提交前给我确认。」
        </div>
        <div class="chat-bubble chat-bubble--agent">
          通过已授权的工单查询工具，找到 2 条待处理记录。
        </div>
      `;
      demoInspectorCol.innerHTML = `
        <div class="demo-inspector-head">
          <h4>待处理 P1 工单列表</h4>
          <span class="badge badge--mist">只读查询</span>
        </div>
        <div class="record-table">
          <div class="record-card is-selected">
            <div class="record-card-top">
              <strong class="mono">DEMO-1042 · P1 高优先级</strong>
              <span class="badge badge--warn">待指派</span>
            </div>
            <div style="font-size:13.5px">核心结算队列响应超时（拟操作目标记录）</div>
            <div class="record-card-meta">来源：示例工单系统（已授权只读工具）· 版本 v12</div>
          </div>
          <div class="record-card">
            <div class="record-card-top">
              <strong class="mono">DEMO-1045 · P1 高优先级</strong>
              <span class="badge badge--neutral">待指派</span>
            </div>
            <div style="font-size:13.5px">网关回调重试积压</div>
            <div class="record-card-meta">来源：示例工单系统（已授权只读工具）· 版本 v4</div>
          </div>
        </div>
        <p style="font-size:13px;color:var(--color-muted)">状态：读取完成，尚未提交任何修改。</p>
      `;
    } else if (demoState.step === 3) {
      demoTraceCol.innerHTML = `
        <div class="chat-bubble chat-bubble--agent">
          通过已授权的工单查询工具，找到 2 条待处理记录（DEMO-1042、DEMO-1045）。
        </div>
        <div class="chat-bubble chat-bubble--agent">
          这类故障优先处理。依据《示例 SLA 手册》中的 P1 响应条款。
        </div>
      `;
      demoInspectorCol.innerHTML = `
        <div class="demo-inspector-head">
          <h4>知识依据与原文引用</h4>
          <span class="badge badge--lilac">已核对引用</span>
        </div>
        <div class="record-card is-selected">
          <div class="record-card-top">
            <strong>《示例 SLA 手册》</strong>
            <span class="badge badge--mist">第 2.1 节 · P1 响应条款</span>
          </div>
          <p style="font-size:13.5px;color:var(--color-muted);line-height:1.65">
            摘要：P1 级高优先级故障须在 15 分钟内完成首次响应，并指派当班值班工程师跟进处理。
          </p>
        </div>
        <div>
          <button type="button" id="demo-source-toggle" class="btn btn--secondary btn--sm" aria-expanded="${String(demoState.sourceExpanded)}">
            ${demoState.sourceExpanded ? '收起原文 · 返回摘要' : '查看来源'}
          </button>
        </div>
        ${
          demoState.sourceExpanded
            ? `<div class="evidence-quote">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                  <strong>脱敏原文片段 · 第 2.1 节</strong>
                  <span class="badge badge--success">已复核库级可见权限</span>
                </div>
                「凡被定级为 P1 的核心链路告警工单，售后调度人员应在接报后 15 分钟内完成响应核查，将负责人指定为当班值班工程师，并将工单状态置为『处理中』，备注填写 P1 响应跟进说明。」
              </div>`
            : ''
        }
      `;
    } else if (demoState.step === 4) {
      demoTraceCol.innerHTML = `
        <div class="chat-bubble chat-bubble--agent">
          已完成工单只读查询并核对《示例 SLA 手册》P1 响应条款。
        </div>
        <div class="chat-bubble chat-bubble--agent" style="border-color:var(--violet-deep)">
          已将拟修改的工单字段冻结在右侧确认卡中。<strong>在您点击确认前，平台不会向源系统发出提交请求。</strong>
        </div>
      `;
      demoInspectorCol.innerHTML = `
        <div class="demo-inspector-head">
          <h4>冻结提案 · 请核对修改字段</h4>
          <span class="badge badge--warn badge--pill">
            <span class="status-dot" aria-hidden="true"></span>
            待本人确认
          </span>
        </div>
        <dl class="kv-list" style="margin-top:0">
          <div class="kv-row"><dt>目标记录</dt><dd class="mono">工单 DEMO-1042</dd></div>
          <div class="kv-row"><dt>负责人</dt><dd>值班工程师</dd></div>
          <div class="kv-row"><dt>状态</dt><dd>处理中</dd></div>
          <div class="kv-row"><dt>备注</dt><dd>按 P1 响应要求跟进</dd></div>
        </dl>
        <div class="hero-gate-note">确认后才发出这次提交。</div>

        <fieldset class="branch-picker">
          <legend class="branch-picker-label">可切换验证的源端响应分支（确认前选择）：</legend>
          <div class="branch-options">
            <label class="branch-opt">
              <input type="radio" name="demo-branch" value="normal" ${demoState.selectedBranch === 'normal' ? 'checked' : ''}>
              <span>正常提交（源端核验成功）</span>
            </label>
            <label class="branch-opt">
              <input type="radio" name="demo-branch" value="pending" ${demoState.selectedBranch === 'pending' ? 'checked' : ''}>
              <span>查看待核验示例</span>
            </label>
            <label class="branch-opt">
              <input type="radio" name="demo-branch" value="conflict" ${demoState.selectedBranch === 'conflict' ? 'checked' : ''}>
              <span>查看记录冲突示例</span>
            </label>
          </div>
        </fieldset>

        ${
          demoState.gateBlocked
            ? `<div class="gate-warning" role="alert">确认门禁已拦截：无法通过「下一步」跳过本步骤，请先点击「确认演示操作」或「取消本次演示」。</div>`
            : ''
        }

        <div class="gate-actions">
          <button type="button" id="demo-confirm-btn" class="btn btn--primary">确认演示操作</button>
          <button type="button" id="demo-cancel-btn" class="btn btn--danger-outline">取消本次演示</button>
        </div>
      `;

      if (demoState.gateBlocked && !reducedMotion.matches) {
        void demoInspectorCol.offsetWidth;
        demoInspectorCol.classList.add('is-gate-shake');
      }
    } else if (demoState.step === 5) {
      if (demoState.outcome === 'normal') {
        const isVerified = demoState.normalSubStage === 'verified';
        demoTraceCol.innerHTML = `
          <div class="chat-bubble chat-bubble--agent">
            已收到您的本人确认，正在按幂等保护提交单条工单指派请求。
          </div>
          <div class="chat-bubble chat-bubble--agent">
            ${
              isVerified
                ? '源系统已接受，并已核对记录。右侧已呈现完整回执信息。'
                : '请求已发出，正在等待源系统返回并读回核对记录…'
            }
          </div>
        `;
        demoInspectorCol.innerHTML = `
          <div class="demo-inspector-head">
            <h4>源端执行与核验结果</h4>
            <span class="badge ${isVerified ? 'badge--success' : 'badge--mist'} badge--pill">
              ${isVerified ? '已核验' : '请求已发出'}
            </span>
          </div>

          <div class="two-stage-tracker" aria-label="两阶段提交与核验状态">
            <div class="stage-pill-box is-done">
              <strong>1. 请求已发出</strong>
              <small>已发送单条指派请求</small>
            </div>
            <span class="stage-arrow" aria-hidden="true"><svg class="icon"><use href="#ic-arrow-right"/></svg></span>
            <div class="stage-pill-box ${isVerified ? 'is-done' : 'is-active'}">
              <strong>2. ${isVerified ? '已核验' : '核对源端中'}</strong>
              <small>${isVerified ? '源端已接受并读回确认' : '等待源系统读回结果'}</small>
            </div>
          </div>

          ${
            isVerified
              ? `<div class="receipt-banner">
                  <strong>源系统已接受，并已核对记录。</strong>
                  <span class="mono">回执 DEMO-R1042 · 指派成功</span>
                </div>
                <dl class="kv-list" style="margin-top:0">
                  <div class="kv-row"><dt>工单编号</dt><dd class="mono">DEMO-1042</dd></div>
                  <div class="kv-row"><dt>负责人</dt><dd>值班工程师</dd></div>
                  <div class="kv-row"><dt>状态</dt><dd>处理中</dd></div>
                  <div class="kv-row"><dt>来源记录</dt><dd>示例工单系统（演示数据）</dd></div>
                </dl>`
              : `<p style="font-size:14px;color:var(--color-muted)">正在向源系统核对工单 <span class="mono">DEMO-1042</span> 的最新状态…</p>`
          }
          <div>
            <button type="button" class="btn btn--secondary btn--sm" data-demo-reset-inline>
              <svg class="icon" aria-hidden="true"><use href="#ic-replay"/></svg>
              重新开始
            </button>
          </div>
        `;
      } else if (demoState.outcome === 'cancelled') {
        demoTraceCol.innerHTML = `
          <div class="chat-bubble chat-bubble--agent">
            您已选择取消本次演示操作。平台已终止本次写入提案，未向源系统发起任何修改请求。
          </div>
        `;
        demoInspectorCol.innerHTML = `
          <div class="demo-inspector-head">
            <h4>操作已取消</h4>
            <span class="badge badge--neutral badge--pill">已取消 · 未提交</span>
          </div>
          <div class="record-card">
            <strong style="font-size:15px">已取消，本次演示没有提交修改。</strong>
            <p style="font-size:13.5px;color:var(--color-muted);line-height:1.65">
              工单 <span class="mono">DEMO-1042</span> 保持原有待指派状态。点击下方「重新开始」可清空状态并回到准备态。
            </p>
          </div>
          <div>
            <button type="button" class="btn btn--primary btn--sm" data-demo-reset-inline>
              <svg class="icon" aria-hidden="true"><use href="#ic-replay"/></svg>
              重新开始
            </button>
          </div>
        `;
      } else if (demoState.outcome === 'pending') {
        demoTraceCol.innerHTML = `
          <div class="chat-bubble chat-bubble--agent">
            已收到您的本人确认并向源系统发出提交请求，但源端未在时限内返回明确确认结果。
          </div>
        `;
        demoInspectorCol.innerHTML = `
          <div class="demo-inspector-head">
            <h4>源端状态未知</h4>
            <span class="badge badge--warn badge--pill">
              <span class="status-dot" aria-hidden="true"></span>
              待核验
            </span>
          </div>
          <div class="gate-warning">
            提交请求已发出，尚未确认是否生效。请核对源系统记录。
          </div>
          <dl class="kv-list" style="margin-top:0">
            <div class="kv-row"><dt>结果状态</dt><dd style="color:var(--color-warn)">待核验</dd></div>
            <div class="kv-row"><dt>原因说明</dt><dd>源系统响应超时，未获得读回确认</dd></div>
            <div class="kv-row"><dt>重试策略</dt><dd>不自动重发，避免造成重复提交</dd></div>
          </dl>
          <div>
            <button type="button" class="btn btn--secondary btn--sm" data-demo-reset-inline>
              <svg class="icon" aria-hidden="true"><use href="#ic-replay"/></svg>
              重新开始
            </button>
          </div>
        `;
      } else if (demoState.outcome === 'conflict') {
        demoTraceCol.innerHTML = `
          <div class="chat-bubble chat-bubble--agent">
            提交时检测到源系统记录版本已变化，平台已中止写入以防覆盖他人更新。
          </div>
        `;
        demoInspectorCol.innerHTML = `
          <div class="demo-inspector-head">
            <h4>提交被源端拒绝</h4>
            <span class="badge badge--danger badge--pill">失败 · 记录版本冲突</span>
          </div>
          <div style="padding:12px 14px;border-radius:10px;background:var(--color-danger-bg);border:1px solid var(--color-danger-border);color:var(--color-danger);font-size:13.5px;font-weight:600">
            记录已发生变化，操作未完成。请读取最新记录后重新发起确认。
          </div>
          <dl class="kv-list" style="margin-top:0">
            <div class="kv-row"><dt>目标记录</dt><dd class="mono">工单 DEMO-1042</dd></div>
            <div class="kv-row"><dt>冲突详情</dt><dd>冻结版本 v12 与源端当前版本 v13 不一致</dd></div>
            <div class="kv-row"><dt>建议操作</dt><dd>重新读取最新工单后再确认提交</dd></div>
          </dl>
          <div>
            <button type="button" class="btn btn--secondary btn--sm" data-demo-reset-inline>
              <svg class="icon" aria-hidden="true"><use href="#ic-replay"/></svg>
              重新开始
            </button>
          </div>
        `;
      }
    }

    updateStepperAndControls();
  }

  // Delegated events inside Demo Stage
  const demoStage = $('#demo-stage');
  if (demoStage) {
    demoStage.addEventListener('click', (event) => {
      if (event.target.closest('#demo-start-btn')) {
        goToStep(1);
      } else if (event.target.closest('#demo-source-toggle')) {
        demoState.sourceExpanded = !demoState.sourceExpanded;
        renderDemo();
        announceDemo(
          demoState.sourceExpanded
            ? '已展开《示例 SLA 手册》第 2.1 节脱敏原文片段。'
            : '已收起原文，返回条款摘要。'
        );
      } else if (event.target.closest('#demo-confirm-btn')) {
        confirmDemoAction();
      } else if (event.target.closest('#demo-cancel-btn')) {
        cancelDemoAction();
      } else if (event.target.closest('[data-demo-reset-inline]')) {
        resetDemo();
      }
    });

    demoStage.addEventListener('change', (event) => {
      const radio = event.target.closest('input[name="demo-branch"]');
      if (radio) {
        demoState.selectedBranch = radio.value;
      }
    });
  }

  for (const pill of stepperPills) {
    pill.addEventListener('click', () => {
      const targetStep = Number(pill.dataset.demoStep);
      if (targetStep === 5 && !demoState.outcome) {
        if (demoState.step === 4) {
          triggerGateBlock();
        }
        return;
      }
      if (targetStep <= demoState.maxReached || targetStep === demoState.step + 1) {
        goToStep(targetStep);
      }
    });
  }

  if (demoPrevBtn) {
    demoPrevBtn.addEventListener('click', () => {
      if (demoState.step > 0 && !(demoState.step === 5 && demoState.outcome === 'cancelled')) {
        goToStep(demoState.step - 1);
      }
    });
  }

  if (demoNextBtn) {
    demoNextBtn.addEventListener('click', () => {
      if (demoState.step === 4) {
        // Hard confirmation gate: NEVER bypass Step 4 via Next
        triggerGateBlock();
        return;
      }
      if (demoState.step < 4) {
        goToStep(demoState.step + 1);
      }
    });
  }

  if (demoResetBtn) {
    demoResetBtn.addEventListener('click', resetDemo);
  }

  renderDemo();

  /* ========================================================================
     6. Solutions Expandable Process + S7 Optional Org Approval Branch
     ======================================================================== */
  for (const toggleBtn of $$('.solution-toggle')) {
    toggleBtn.addEventListener('click', () => {
      const panelId = toggleBtn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      toggleBtn.setAttribute('aria-expanded', String(willOpen));
      const labelSpan = toggleBtn.querySelector('span');
      if (labelSpan) labelSpan.textContent = willOpen ? '收起处理过程' : '查看处理过程';
    });
  }

  const s7Group = $('#s7-state-group');
  const s7Badge = $('#s7-status-badge');
  const s7Detail = $('#s7-state-detail');
  const s7States = {
    pending: {
      badgeClass: 'badge badge--warn badge--pill',
      badgeText: '待审批',
      html:
        '<strong>已本人确认，待指定审批人处理。</strong><br>提案参数已锁定，等待指定审批人在审批视图中做出批准或拒绝决定；批准前不会向采购源系统发起写入。'
    },
    approved: {
      badgeClass: 'badge badge--success badge--pill',
      badgeText: '审批通过 · 已核验',
      html:
        '<strong>指定审批人已批准，平台已执行并核验源端单据。</strong><br>示例补货单回执 <span class="mono">DEMO-PO-2091</span> 已生成；单条记录受幂等保护，避免重复下单。'
    },
    rejected: {
      badgeClass: 'badge badge--danger badge--pill',
      badgeText: '审批未通过',
      html:
        '<strong>审批未通过，未向源系统提交修改。</strong><br>该采购补货提案已归档终止，员工可在业务活动中查看审批意见后重新调整并发起。'
    }
  };

  if (s7Group && s7Badge && s7Detail) {
    s7Group.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-s7-state]');
      if (!btn) return;
      const stateKey = btn.dataset.s7State;
      const cfg = s7States[stateKey];
      if (!cfg) return;

      for (const b of $$('button[data-s7-state]', s7Group)) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      s7Badge.className = cfg.badgeClass;
      s7Badge.textContent = cfg.badgeText;
      s7Detail.innerHTML = cfg.html;
    });
  }

  /* ========================================================================
     7. Architecture Technical Drawer (#architecture) — Toggle + Esc
     ======================================================================== */
  const techToggleBtn = $('#tech-arch-toggle');
  const techCloseBtn = $('#tech-arch-close');
  const techPanel = $('#tech-architecture-panel');

  function setTechArchOpen(open, restoreFocus = false) {
    if (!techToggleBtn || !techPanel) return;
    techPanel.hidden = !open;
    techToggleBtn.setAttribute('aria-expanded', String(open));
    const labelSpan = techToggleBtn.querySelector('span');
    if (labelSpan) labelSpan.textContent = open ? '收起技术架构' : '查看技术架构';

    if (open) {
      techPanel.focus({ preventScroll: true });
    } else if (restoreFocus) {
      techToggleBtn.focus();
    }
  }

  if (techToggleBtn && techPanel) {
    techToggleBtn.addEventListener('click', () => {
      setTechArchOpen(techPanel.hidden, false);
    });
  }
  if (techCloseBtn) {
    techCloseBtn.addEventListener('click', () => {
      setTechArchOpen(false, true);
    });
  }

  /* Global Escape key handler for Mobile Drawer & Tech Architecture Panel */
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (mobileDrawer && !mobileDrawer.hidden) {
      setDrawerOpen(false, true);
      return;
    }
    if (techPanel && !techPanel.hidden) {
      setTechArchOpen(false, true);
    }
  });

  /* ========================================================================
     8. Security & Governance Interactive Flow (Single Active Violet Halo)
     ======================================================================== */
  const govNodesBar = $('#gov-nodes-bar');
  const govStageBadge = $('#gov-stage-badge');
  const govTitle = $('#gov-title');
  const govDesc = $('#gov-desc');
  const govRules = $('#gov-rules');
  const govPreviewTitle = $('#gov-preview-title');
  const govPreviewKv = $('#gov-preview-kv');

  const govSteps = {
    identity: {
      badge: '环节 01 · 身份识别',
      title: '账号登录与凭据绑定',
      desc:
        '支持本地账号登录、可配置 OIDC 及个人访问令牌。连接外部业务系统时，可采用个人凭据或浏览器 OAuth 绑定，避免以共享超级账号代查数据。',
      rules: [
        '每个任务运行由 Gateway 校验登录态并绑定执行主体',
        '聊天协作模式切换不会豁免任何业务身份或权限校验',
        '工作文件按线程工作区隔离，不跨无关会话混用'
      ],
      previewTitle: '示例上下文摘要',
      kv: [
        ['登录方式', '企业账号 / 可配 OIDC'],
        ['业务凭据', '员工个人 OAuth 授权态'],
        ['工作区边界', 'thread-demo-1042']
      ]
    },
    permission: {
      badge: '环节 02 · 权限准入',
      title: '服务端强制校验资源与范围',
      desc:
        '业务工具、知识库、数据库表范围与文件访问均由服务端按所属账号逐项校验。数据分析仅允许在冻结的授权表范围内运行经校验的只读 SQL。',
      rules: [
        '业务工具发现与调用仅暴露当前账号获准使用的已发布能力',
        '打开知识库原文引用片段时再次复核账号库级可见权限',
        '数据库分析在提问时冻结授权范围，限制为只读查询'
      ],
      previewTitle: '权限准入检查记录',
      kv: [
        ['业务工具', '工单查询（只读）/ 指派（受控）'],
        ['知识库范围', '《示例 SLA 手册》库级可见'],
        ['数据权限', '只读 SQL · 3 张授权表']
      ]
    },
    proposal: {
      badge: '环节 03 · 冻结提案与确认',
      title: '写入前冻结字段并由人把关',
      desc:
        '命中已发布的单条写入能力时，平台先生成包含完整参数与版本号的冻结提案卡片。普通对话须经本人显式确认；高影响组织场景按策略追加指定审批人。',
      rules: [
        '冻结提案展示记录标识、修改字段与当前版本，防止隐式变更',
        '单条写入受幂等保护，且须经本人点击确认后才继续流转',
        '适用组织审批策略时，本人确认后交由指定审批人批准或拒绝'
      ],
      previewTitle: '冻结提案载荷示意',
      kv: [
        ['操作类型', '单条记录指派（受控写入）'],
        ['目标与版本', 'DEMO-1042 · v12'],
        ['确认状态', '待本人确认 / 按策略审批']
      ]
    },
    result: {
      badge: '环节 04 · 核验与审计留痕',
      title: '源端核验、异常透明与过程回看',
      desc:
        '执行完成后区分呈现「请求已发出」「已核验」「待核验」与「失败 · 记录版本冲突」。员工与管理员可在工作台步骤与业务活动视图回看全过程。',
      rules: [
        '源端超时或响应不明确时保留「待核验」状态，绝不伪造成功或静默重发',
        '业务活动记录每次确认、审批结果与源端回执编号',
        '外部追踪（如 Langfuse / LangSmith）按实际部署开关启用'
      ],
      previewTitle: '业务活动审计条目示意',
      kv: [
        ['源端回执', 'DEMO-R1042 · 指派成功'],
        ['核验状态', '已核验（读回一致）'],
        ['留痕位置', '业务活动记录 & 运行轨迹']
      ]
    }
  };

  function applyGovStep(stepKey) {
    const cfg = govSteps[stepKey] || govSteps.identity;

    if (govNodesBar) {
      for (const btn of $$('button[data-gov-step]', govNodesBar)) {
        btn.setAttribute('aria-pressed', String(btn.dataset.govStep === stepKey));
      }
    }

    if (govStageBadge) govStageBadge.textContent = cfg.badge;
    if (govTitle) govTitle.textContent = cfg.title;
    if (govDesc) govDesc.textContent = cfg.desc;
    if (govRules) {
      govRules.innerHTML = cfg.rules.map((r) => `<li>${r}</li>`).join('');
    }
    if (govPreviewTitle) govPreviewTitle.textContent = cfg.previewTitle;
    if (govPreviewKv) {
      govPreviewKv.innerHTML = cfg.kv
        .map(([k, v]) => `<div class="kv-row"><dt>${k}</dt><dd>${v}</dd></div>`)
        .join('');
    }
  }

  if (govNodesBar) {
    govNodesBar.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-gov-step]');
      if (!btn) return;
      applyGovStep(btn.dataset.govStep);
    });
  }
})();
