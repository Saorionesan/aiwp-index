(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReducedMotion = () => reducedMotionQuery.matches;

  /* ========================================================================
     0. Bilingual Dictionary (Full ZH <-> EN Lossless i18n Engine)
     ======================================================================== */
  const EN_I18N = {
    skip: 'Skip to main content',
    'aria.brand': 'IntegerAI Enterprise AI Business Platform, back to top',
    'aria.mainNav': 'Primary navigation',
    'aria.mobileNav': 'Mobile navigation',
    'aria.closeDocs': 'Close documentation guide',
    'aria.docsTracks': 'Documentation tracks',
    'aria.heroApp': 'IntegerAI Platform Panorama UI preview',
    'aria.promoVideo': 'IntegerAI Enterprise AI Business Platform promotional video',
    'aria.promoPlay': 'Play IntegerAI promotional film',
    'aria.promoChapters': 'Promotional film chapter navigation',
    'aria.rmTabs': 'Platform roadmap evolution tracks',

    'brand.sub': 'Intelligent Work Platform',
    'demo.tag': 'UI Preview · Demo Data',
    'demo.tag.click': 'UI Preview · Demo Data (Click to Trigger)',
    'replay.all': 'Replay Panorama',
    'replay.step': 'Replay Demo',

    'nav.workspace': 'Workspace',
    'nav.newchat': 'New Chat',
    'nav.chats': 'Chats',
    'nav.models': 'Model Providers',
    'nav.datasources': 'Data Sources',
    'nav.knowledge': 'Knowledge Center',
    'nav.agents': 'Agent Hub',
    'nav.schedules': 'Scheduled Tasks',
    'nav.business': 'Business Activity',
    'nav.capabilities': 'Capabilities',
    'nav.sysadmin': 'System Admin',
    'nav.systems': 'System Connection Hub',
    'nav.depts': 'Departments / Groups',

    'mctx.hero': 'Location: Workspace · /workspace',
    'mctx.sys': 'System Admin / Connection Hub',
    'mctx.kb': 'Location: Knowledge Center · /workspace/knowledge',
    'mctx.ds': 'Location: Data Sources · /workspace/data-sources',
    'mctx.gov': 'Controlled Execution · Hard Gate',
    'mctx.org': 'Location: Org Space · /org',
    'mctx.mod': 'Location: Model Providers · /workspace/models',

    'hdr.home': 'Home',
    'hdr.products': 'Product',
    'hdr.roadmap': 'Roadmap',
    'hdr.docs': 'Docs',
    'hdr.cta': 'Watch Demo',
    'hdr.dd.eyebrow': 'IntegerAI Business Platform Modules',
    'hdr.dd.badge': '9 Core Views',
    'hdr.dd.0.t': 'Platform Panorama',
    'hdr.dd.0.d': 'One-screen view of systems, knowledge, data & governance',
    'hdr.dd.1.t': 'System Connection Hub',
    'hdr.dd.1.d': 'REST / OpenAPI / MCP tool publishing & access control',
    'hdr.dd.2.t': 'Enterprise Knowledge Center',
    'hdr.dd.2.d': 'KB access control, multi-round retrieval & citations',
    'hdr.dd.3.t': 'Controlled Data Analytics',
    'hdr.dd.3.d': 'Read-only SQL, business metrics & sandbox exports',
    'hdr.dd.4.t': 'Controlled Execution & Governance',
    'hdr.dd.4.d': 'Frozen proposals, confirmation/approval & verification',
    'hdr.dd.5.t': 'Intelligent Organization Space',
    'hdr.dd.5.d': 'Multi-role collaboration, stage gates & Skill evolution',
    'hdr.dd.6.t': 'Model Connections & Ecosystem',
    'hdr.dd.6.d': 'Private/shared models, Capabilities Hub & extensions',
    'hdr.dd.7.t': 'Architecture & Deployment',
    'hdr.dd.7.d': 'Enterprise private deployment & 6-layer stack',
    'hdr.dd.8.t': 'Business Scenarios',
    'hdr.dd.8.d': 'One governed platform powering multiple business lines',
    'mob.lang': 'Display Language',
    'mob.arch': 'View Private Architecture',

    'docs.title': 'Documentation Guide',
    'docs.subtitle': 'Structured guides for private deployment, system integration, Knowledge Center, analytics, /org & extensions',
    'docs.track.0': 'Quick Deployment Guide',
    'docs.track.1': 'Business System Integration',
    'docs.track.2': 'Knowledge Center & Permissions',
    'docs.track.3': 'Read-Only Data Analytics Guide',
    'docs.track.4': 'Intelligent Organization (/org)',
    'docs.track.5': 'Model Connections & Extensions',
    'docs.jump': 'Jump to Live Demo Chapter',
    'docs.close': 'Close',
    'docs.footer': 'Note: Live documentation portal URLs are bound to each enterprise deployment environment. This guide outlines core tracks and jumps directly to each interactive showcase.',

    'hero.pill': 'IntegerAI · Enterprise AI Business Platform (AIWP)',
    'hero.title': 'Connect Enterprise Systems, Knowledge &amp; Data into a Governed AI Business Platform.',
    'hero.lead': 'IntegerAI (AIWP) unifies business system connections, Enterprise Knowledge Center, controlled data analytics, hard-gate execution governance, and intelligent organization orchestration—empowering teams and digital roles to query, analyze, collaborate, and execute confirmed changes within strict permission boundaries.',
    'hero.cta1': 'Explore Live Demos',
    'hero.ctaFilm': 'Watch Film · 01:14',
    'hero.cta2': 'View Architecture',
    'film.title': 'Watch the 74s Film: Systems, Data & Knowledge Fused in One Workbench.',
    'film.lead': 'Captured from our live deployed workspace: mount business systems, databases, and policy KBs in one prompt, deliver interactive war-room dashboards, enforce human-approved writes, and orchestrate /org teams.',
    'film.badge': 'IntegerAI · Official Film',
    'film.meta': '01:14 · 1080P · Live Workspace Capture',
    'film.soundNote': 'Includes calm BGM & subtle UI audio',
    'film.playTitle': 'Play Product Film',
    'film.playSub': '01:14 · 3-Source Fusion End-to-End Walkthrough',
    'film.ch0': 'One-Line Launch',
    'film.ch1': '3-Source Fusion',
    'film.ch2': 'War-Room Delivery',
    'film.ch3': 'Approved Writes',
    'film.ch4': 'Schedules & /org',
    'hero.console': 'Platform Panorama Console',
    'hero.pillar.0': 'Systems · 4 Published',
    'hero.pillar.1': 'Knowledge · Citations',
    'hero.pillar.2': 'Read-Only Data · SQL/Charts',
    'hero.pillar.3': 'Execution Gate · Pending',
    'hero.node.0.t': 'System Connection Hub',
    'hero.node.0.d': 'Connect ProcureFlow / CRM / ERP and publish versioned read-only & single-record write tools.',
    'hero.node.0.m': '4 Tools Published · Scoped',
    'hero.node.1.tag': 'Knowledge Center',
    'hero.node.1.t': 'Enterprise Knowledge Center',
    'hero.node.1.d': 'Department-scoped policy & contract KBs with multi-round supplemental search and real-time citation checks.',
    'hero.node.1.m': '3 KBs Ready · Source Citations',
    'hero.node.2.t': 'Controlled Data Analytics',
    'hero.node.2.d': 'Enforce table allowlists, hide sensitive columns, apply metric specs, and validate read-only SQL into charts.',
    'hero.node.2.m': 'PostgreSQL · Masked Columns',
    'hero.node.3.tag': 'Hard Gate',
    'hero.node.3.t': 'Governed Execution & /org',
    'hero.node.3.d': 'Freeze write proposals, enforce confirmation or cross-person approval, execute idempotently, and verify receipts.',
    'hero.node.3.m': 'Freeze → Confirm → Verify',
    'hero.comp.ph': 'How can I help you today?',
    'hero.comp.attach': 'Attach',
    'hero.comp.skills': 'Skills',
    'hero.comp.auto': 'Auto Mode ▾',
    'hero.comp.kb': 'Knowledge Base',
    'hero.comp.db': 'Select Database',
    'hero.comp.model': 'DeepSeek Flash · On ▾',

    'pain.title': 'Enterprise AI adoption needs a unified governed platform—not another chat box.',
    'pain.lead': 'Isolated chat assistants cannot safely reach core business APIs or enforce cross-role collaboration boundaries. IntegerAI converges system connections, policy retrieval, read-only analytics, and write governance into one controllable platform.',
    'pain.c1.b': 'Pain 01 · System Access',
    'pain.c1.tag': 'Connection Governance',
    'pain.c1.t': 'Fragmented business systems are unsafe to expose directly to AI',
    'pain.c1.p': 'Procurement, ERP, CRM, and ticketing APIs span distinct protocols and auth schemes. Handing raw keys to models lacks control and hides the real acting employee.',
    'pain.c1.s': 'Unify REST / OpenAPI / HTTP MCP / Custom Connectors with versioned tool publishing, per-user grants, and separated service-account vs. user OAuth credentials.',
    'pain.c2.b': 'Pain 02 · Knowledge & Data',
    'pain.c2.tag': 'Traceable Analytics',
    'pain.c2.t': 'Policy documents and operational databases are siloed and hard to verify',
    'pain.c2.p': 'Policies live in document stores while transactions live in SQL databases. Plain Q&A drifts from official metric definitions, lacks citations, and risks unauthorized table reads.',
    'pain.c2.s': 'Combine Knowledge Center original citations with controlled read-only SQL in one execution context—enforcing visible tables, hidden sensitive columns, and verifiable provenance.',
    'pain.c3.b': 'Pain 03 · Execution & Teamwork',
    'pain.c3.tag': 'Hard-Gate Orchestration',
    'pain.c3.t': 'Stuck at passive advice, unable to trust writes or multi-role workflows',
    'pain.c3.p': 'Teams worry about hallucinations, duplicate writes, or missing approval trails; cross-department projects rely on manual copy-paste and never institutionalize learnings.',
    'pain.c3.s': 'Built-in hard gate (Freeze Proposal → User Confirm → Org Approval → Source Verification), plus a dedicated <code class="inline-code">/org</code> space for multi-role orchestration and Skill evolution.',

    'sys.title': 'Publish existing enterprise APIs as governed, composable business tools.',
    'sys.lead': 'Supports manual REST, selective OpenAPI import, remote HTTP MCP, and managed Custom Connectors—with strict separation of enablement, authorization, and confirmation.',
    'sys.s0': 'Connection Setup',
    'sys.s1': 'Selective OpenAPI Import',
    'sys.s2': 'Publish Tool & Guardrails',
    'sys.s3': 'User Tool Grants Ready',
    'sys.curLabel': 'Active System',
    'sys.curName': 'ProcureFlow Procurement',
    'sys.sn.overview': 'Overview',
    'sys.sn.conn': 'Connections',
    'sys.sn.tool': 'Capabilities / Tools',
    'sys.sn.auth': 'User Tool Grants',
    'sys.sn.runs': 'Execution Logs',
    'sys.sn.settings': 'Settings',
    'sys.p0.t': 'Connection Management · Protocol & Auth Boundaries',
    'sys.p0.d': 'Onboard 4 classes of enterprise source connections while cleanly separating platform service accounts from user personal OAuth bindings.',
    'sys.p0.tag': 'TLS 1.3 · Probe 200 OK',
    'sys.p0.c1.t': 'Manual REST / OpenAPI',
    'sys.p0.c1.tag': 'Enabled',
    'sys.p0.c1.d': 'Direct connection to <code class="inline-code">https://procure-api.internal/v2</code> with host allowlists, timeouts, and TLS certificate validation.',
    'sys.p0.c2.t': 'Remote HTTP MCP',
    'sys.p0.c2.tag': 'Available',
    'sys.p0.c2.d': 'Discover remote business tools over streamable HTTP MCP with automatic schema validation and tenant auth headers.',
    'sys.p0.c3.t': 'Managed Custom Connector',
    'sys.p0.c3.tag': 'Extension Contract',
    'sys.p0.c3.d': 'Dedicated adapters for proprietary ERP or custom signing protocols—keeping source-specific logic isolated from core.',
    'sys.p0.c4.t': 'User-Authorized Connection (OAuth)',
    'sys.p0.c4.tag': 'Per-User Auth',
    'sys.p0.c4.d': 'Separate platform service accounts from employee personal OAuth tokens so write requests carry the real operator identity.',
    'sys.p0.kv1.k': 'Source Endpoint (Demo)',
    'sys.p0.kv2.k': 'Credential Mode',
    'sys.p0.kv2.v': 'User OAuth + Read-Only Service Account',
    'sys.p0.kv3.k': 'Health Probe Status',
    'sys.p0.kv3.v': 'Healthy · 34ms Latency',
    'sys.p1.t': 'Selective OpenAPI Import · Expose Only Necessary Endpoints',
    'sys.p1.d': 'Select only vetted read and single-record write operations from <code class="inline-code">procureflow-openapi-v2.4.json</code> while blocking bulk delete endpoints.',
    'sys.p1.tag': '3 / 42 Endpoints Selected',
    'sys.p1.th1': 'Import',
    'sys.p1.th2': 'Method & Path',
    'sys.p1.th3': 'Operation',
    'sys.p1.th4': 'Access Type',
    'sys.p1.checked': 'Selected',
    'sys.p1.ro': 'Read-Only Query',
    'sys.p1.r1.op': 'Get purchase order details',
    'sys.p1.r2.op': 'Read supplier risk snapshot',
    'sys.p1.r3.c': 'Selected · Key',
    'sys.p1.r3.op': 'Submit single budget adjustment',
    'sys.p1.r3.t': 'Single-Record Write',
    'sys.p1.r4.c': 'Excluded',
    'sys.p1.r4.op': 'Batch delete purchase orders',
    'sys.p1.r4.t': 'Blocked (Disallowed)',
    'sys.p2.t': 'Publish Business Tool & Write Guardrails · <span class="mono">v1.2</span>',
    'sys.p2.d': 'Wrap the chosen operation into a versioned business tool with risk tier, proposal TTL, idempotency key, and post-write verification.',
    'sys.p2.tag': 'v1.2 Published',
    'sys.p2.g1.k': 'Write Risk Tier',
    'sys.p2.g1.v': 'single_record (Controlled Single Write)',
    'sys.p2.g2.k': 'Frozen Proposal TTL',
    'sys.p2.g2.v': '15 Minutes · Auto-Expires',
    'sys.p2.g3.k': 'Confirmation & Approval Policy',
    'sys.p2.g3.v': 'Operator Confirm + Cross-Person Approval > ¥100K',
    'sys.p2.g4.k': 'Idempotency & Verification',
    'sys.p2.g4.v': 'Idempotency-Key + Post-Write GET Reconcile',
    'sys.p2.notice': 'Even when chat is set to Auto Mode, confirmation and approval guardrails on published write tools remain strictly server-enforced and cannot be bypassed.',
    'sys.p3.t': 'User Tool Grants & Workspace Readiness',
    'sys.p3.d': 'Grant published tools by department, business group, or user; once personal credentials are bound, the workspace discovers the tool immediately.',
    'sys.p3.tag': '14 Members Authorized',
    'sys.p3.th1': 'Grantee',
    'sys.p3.th2': 'Published Tool',
    'sys.p3.th3': 'Credential Binding',
    'sys.p3.th4': 'Status',
    'sys.p3.r1.u': '<strong>Procurement Group 1</strong> (lin.zhiwei + 7)',
    'sys.p3.r1.c': 'User OAuth Bound',
    'sys.p3.r1.s': 'Workspace Ready',
    'sys.p3.r2.u': '<strong>Finance Review Team</strong> (zhou.mingyuan + 5)',
    'sys.p3.r2.c': 'Read-Only Service Acct',
    'sys.p3.r2.s': 'Read-Only Ready',
    'sys.p3.r3.u': '<strong>External / Unassigned Dept</strong>',
    'sys.p3.r3.c': 'No Credentials',
    'sys.p3.r3.s': 'Denied by Server',
    'sys.p3.kv1.k': 'Enablement',
    'sys.p3.kv1.v': 'System Admin Configures Connection',
    'sys.p3.kv2.k': 'Authorization',
    'sys.p3.kv2.v': 'Scoped by Dept / User Grant',
    'sys.p3.kv3.k': 'Confirmation',
    'sys.p3.kv3.v': 'Explicit Per-Action Operator Sign-off',

    'kb.title': 'Govern enterprise policy knowledge bases so every answer traces to source text.',
    'kb.lead': 'Manage knowledge bases, document indexing, and member-level access permissions natively in IntegerAI Knowledge Center—with multi-round supplemental retrieval, real-time citation access checks, and optional extensible retrieval engines.',
    'kb.s0': 'KBs & Member Permissions',
    'kb.s1': 'Task-Scoped Selection',
    'kb.s2': 'Multi-Round Retrieval',
    'kb.s3': 'Source Citation & Check',
    'kb.engineTag': 'Knowledge Center · Extensible Retrieval',
    'kb.tab.0': 'Knowledge Bases',
    'kb.tab.1': 'Retrieval Debug',
    'kb.tab.2': 'Service Status',
    'kb.onlineTag': 'Index Online · 3 Authorized KBs',
    'kb.p1.t': 'Department Policy KBs',
    'kb.p1.b': 'KB-Level Auth',
    'kb.i1.t': 'Procurement & Supplier Compliance KB',
    'kb.i1.m': '48 Docs · Indexed',
    'kb.i1.tag': 'Procurement Read',
    'kb.i2.t': 'Finance Budget & Expense Handbook',
    'kb.i2.m': '31 Docs · Indexed',
    'kb.i2.tag': 'Company Read-Only',
    'kb.i3.t': 'Legal Standard Contracts & Exceptions',
    'kb.i3.m': '64 Docs · Indexed',
    'kb.i3.tag': 'Dept Granted',
    'kb.p2.t': 'Scope & Multi-Round Retrieval Trace',
    'kb.scope.t': 'Retrieval Scope Selector',
    'kb.scope.all': 'All Permitted KBs',
    'kb.scope.selected': 'Selected KB',
    'kb.scope.file': 'Specific Files',
    'kb.round.t': 'Multi-Round Supplemental Search (R1 → R2)',
    'kb.round.tag': 'Auto Exception Lookup',
    'kb.round.r1': '<strong>Round 1 Primary Clause:</strong> Procurement Budget Policy v3.2 §4.1 — Single adjustments exceeding ¥100,000 require joint department &amp; finance approval.',
    'kb.round.r2': '<strong>Round 2 Targeted Supplement:</strong> Detected "urgent supply" context and retrieved Exception Rules §2.3 — Strategic frame suppliers qualify for expedited dual-sign approval while retaining source audit trails.',
    'kb.p3.t': 'Original Evidence Drawer',
    'kb.p3.b': 'Live Auth Check',
    'kb.ev.doc': 'Procurement Budget Policy',
    'kb.ev.quote': 'Chapter 4 · Budget Gate: When any single procurement record adjustment is <mark>¥100,000 or above</mark>, the execution layer must freeze the proposal and require <mark>non-initiator cross-person approval</mark> before writing back to the source system.',
    'kb.ev.verify': 'Real-time permission check passed before opening source (lin.zhiwei · Procurement 1)',

    'ds.title': 'Run natural-language read-only analytics within approved tables and metric specs.',
    'ds.lead': 'Connect PostgreSQL, MySQL, Oracle, and uploaded SQLite snapshots; enforce visible table allowlists, hidden sensitive columns, and versioned metric specs to deliver validated SQL, charts, and files from an isolated sandbox.',
    'ds.s0': 'Read-Only Sources & Probe',
    'ds.s1': 'Tables, Hidden Cols & Specs',
    'ds.s2': 'Validated Read-Only SQL',
    'ds.s3': 'Sandbox Charts & Exports',
    'ds.topbarTag': 'Encrypted TLS · Read-Only Verified',
    'ds.f.mine': 'Mine',
    'ds.f.shared': 'Shared',
    'ds.f.all': 'All',
    'ds.secPill': '✓ TLS verify-full · Read-only session verified<br>Write SQL &amp; unapproved tables blocked',
    'ds.p0.t': 'Read-Only Data Sources & Security Probe',
    'ds.p0.d': 'Onboard PostgreSQL, MySQL, Oracle, or uploaded SQLite snapshots with automated TLS certificate verification and read-only privilege checks.',
    'ds.p0.tag': 'Probe Passed',
    'ds.p0.kv1.k': 'Database Engine',
    'ds.p0.kv1.v': 'PostgreSQL 16 (Read-Only Replica)',
    'ds.p0.kv2.k': 'Transport Security',
    'ds.p0.kv3.k': 'Privilege Detection',
    'ds.p0.kv3.v': 'Read-Only Confirmed (SELECT ONLY)',
    'ds.p0.c1.t': 'SQL Safety Guardrails',
    'ds.p0.c1.tag': 'AST Validation',
    'ds.p0.c1.d': 'Server-side SQL AST parser automatically blocks INSERT / UPDATE / DELETE / DROP and cross-schema probing.',
    'ds.p0.c2.t': 'Shared & Private Isolation',
    'ds.p0.c2.tag': 'Dept Scope',
    'ds.p0.c2.d': 'Admins publish department-shared read-only sources while users can upload private SQLite snapshots for ad-hoc analysis.',
    'ds.p1.t': 'Agent Analytics Config · Table Scope, Hidden Columns & Metric Specs',
    'ds.p1.d': 'Bind visible table allowlists, masked columns, and versioned Markdown metric definitions so models never guess definitions or read sensitive PII.',
    'ds.p1.tag': 'Spec Version v2.1',
    'ds.p1.c1.t': 'Visible Table & Hidden Columns (purchase_orders)',
    'ds.p1.c1.d': 'Hidden sensitive columns are stripped from model schema context and blocked from SQL projection.',
    'ds.p1.c2.t': 'Versioned Business Metric Spec (Markdown)',
    'ds.p1.c2.d': '<strong>Metric · Budget Variance Rate</strong><br>• Include only <code class="inline-code">status IN (\'APPROVED\',\'SETTLED\')</code><br>• Exclude internal transfers (<code class="inline-code">is_internal = false</code>)<br>• Normalize amounts to ¥10K RMB (tax-inclusive)',
    'ds.p2.t': 'Natural Language to Validated Read-Only SQL',
    'ds.p2.d': 'Prompt: "Compare Q3 actual procurement spend vs. budget by region, ranked by variance." Official metric specs applied and AST-validated.',
    'ds.p2.tag': 'Read-Only SQL Validated · 4 Rows',
    'ds.p2.th1': 'Region',
    'ds.p2.th2': 'Q3 Budget (¥10K)',
    'ds.p2.th3': 'Q3 Actual (¥10K)',
    'ds.p2.th4': 'Variance',
    'ds.reg.east': 'East China',
    'ds.reg.south': 'South China',
    'ds.reg.north': 'North China',
    'ds.reg.sw': 'Southwest',
    'ds.reg.eastShort': 'East',
    'ds.reg.southShort': 'South',
    'ds.reg.northShort': 'North',
    'ds.reg.swShort': 'Southwest',
    'ds.p3.t': 'Sandbox Charts & Multi-Format Export Pack',
    'ds.p3.d': 'Generate charts inside an isolated sandbox and export interactive HTML reports, multi-sheet Excel workbooks, and masked CSV files (also schedulable for recurring delivery).',
    'ds.p3.tag': '3 Artifacts Generated',
    'ds.p3.chartTitle': 'Q3 Procurement Budget vs. Actual by Region (¥10K · Demo)',
    'ds.p3.legend': '■ Budget &nbsp; <span style="color:var(--violet-deep);">■ Actual</span>',
    'ds.p3.e1': 'Interactive report · Includes SQL trace',
    'ds.p3.e2': 'Multi-sheet variance summary workbook',
    'ds.p3.e3': 'Masked raw query dataset',

    'gov.title': 'Every business write freezes a proposal first, enforces confirmation/approval, then verifies receipts.',
    'gov.lead': 'Source systems retain ownership of core records and business rules. IntegerAI enforces one unified four-stage gate across every published write: Freeze Proposal → Operator Confirm → Policy Approval → Idempotent Execute & Verify.',
    'gov.modeA': 'Mode A: Chat Confirm Write (/workspace/chats)',
    'gov.modeB': 'Mode B: Org Cross-Person Approval (/workspace/business-activity)',
    'gov.replayBtn': 'Reset Demo',
    'gov.st1': '1. Proposal',
    'gov.st2': '2. Confirm',
    'gov.st4': '4. Execute & Verify',
    'gov.srcLabel': 'Source: ',
    'gov.srcVal': 'ProcureFlow Procurement',
    'gov.toolLabel': 'Tool: ',
    'gov.expTag': 'Valid until 14:45',
    'gov.th.field': 'Field',
    'gov.th.curr': 'Current Value',
    'gov.th.next': 'Submitted Value (Frozen)',
    'gov.oldNote': 'Q3 Standard Procurement',
    'gov.etagCheck': 'v7-8a91c (Optimistic Lock)',
    'gov.roNotice': 'Fields are read-only once frozen. To modify values, cancel and generate a new proposal in chat.',
    'gov.outLabel': 'Simulated source outcome branch (select branch, then click the gate action button below):',
    'gov.out.verified': 'Verified (Two-Phase Check)',
    'gov.out.timeout': 'Source Timeout · Pending Check',
    'gov.out.conflict': 'Source Version Conflict (409)',
    'gov.auditTitle': 'Audit & Receipt Trace',

    'org.title': 'Scale from individual chat to multi-role collaboration, stage gates, and Skill evolution.',
    'org.lead': 'The dedicated <code class="inline-code">/org</code> Intelligent Organization Space runs digital roles and collaboration teams (stage-gated or delegated) with Token budget guardrails, live interjection, human acceptance, and Skill diff retrospection.',
    'org.s0': 'Multi-Role Dispatch',
    'org.s1': 'Stage Gate & Rework',
    'org.s2': 'Unified Delivery',
    'org.s3': 'Review & Skill Diff',
    'org.teamTag': 'Team: Cross-Dept Cost Taskforce (Stage-Gated)',
    'org.nav.sub': 'Org Space /org',
    'org.nav.tasks': 'Task Console',
    'org.nav.teams': 'Collab Teams',
    'org.nav.roles': 'Digital Roles',
    'org.nav.evolve': 'Review & Evolve',
    'org.nav.scopeLabel': 'Department / Group',
    'org.nav.scopeAll': 'All Visible Groups',
    'org.nav.back': '← Back to Workspace',
    'org.tab.detail': 'Detail',
    'org.tab.board': 'Board',
    'org.focusRead': 'Focus Mode',
    'org.budgetLabel': 'Budget',
    'org.themeChip': 'Light | Dark',
    'org.newTask': '+ New Task',
    'org.crumb1': '✓ Stage 1 · Data & Policy Research',
    'org.crumb2': '● Stage 2 · Cross-Role Alignment',
    'org.crumb3': '! Stage 3 · Accept & Evolve',
    'org.role1': '● Procurement Analyst',
    'org.role2': '● Compliance Reviewer',
    'org.role3': '● Finance Modeler',
    'org.p0.t': 'Parallel Role Dispatch · 3 Isolated Role Threads',
    'org.p0.d': 'Task "Q3 East Region Cost Optimization & Supply Assessment" dispatches across 3 published digital roles with isolated contexts.',
    'org.p0.tag': 'Running in Parallel',
    'org.p0.c1.t': 'Procurement Analyst · <span class="mono">procure_findings.md</span>',
    'org.p0.c1.tag': 'Read-Only SQL',
    'org.p0.c1.d': 'Compiled Top 5 overspent SKUs in East China and identified 2 expedited-supply premium drivers.',
    'org.p0.c2.t': 'Compliance Reviewer · <span class="mono">policy_check.md</span>',
    'org.p0.c2.tag': 'Knowledge Cited',
    'org.p0.c2.d': 'Checked Budget Policy §4.1 and framework agreements; flagged items requiring cross-person approval.',
    'org.p0.c3.t': 'Finance Modeler · <span class="mono">cost_simulation.md</span>',
    'org.p0.c3.tag': 'Sandbox Modeling',
    'org.p0.c3.d': 'Modeled cash-flow and payment-term impact of switching alternate suppliers using tax-inclusive RMB metrics.',
    'org.p1.t': 'Human Stage Gate & Controlled Single-Role Rework',
    'org.p1.d': 'Before compiling the final brief, owners can send targeted single-step rework to one role to align definitions or approve progression.',
    'org.p1.c1.t': 'Stage 2 Checkpoint · Cross-Role Metric Alignment',
    'org.p1.c1.tag': '1 Metric Mismatch Detected',
    'org.reworkBtn': 'Send Single-Role Rework',
    'org.passBtn': 'Approve & Advance Stage',
    'org.p2.t': 'Unified Deliverable & Human Acceptance',
    'org.p2.d': '3 role <code class="inline-code">.md</code> briefs converge into one executive recommendation ready for one-click human acceptance and department archiving.',
    'org.p2.tag': 'Accepted & Archived',
    'org.p2.c1.t': 'Final Deliverable · <span class="mono">Q3_East_Cost_Optimization_Brief.md</span>',
    'org.p2.c1.tag': 'Accepted Artifact',
    'org.p2.c1.d': 'Synthesized <code class="inline-code">procure_findings.md</code>, <code class="inline-code">policy_check.md</code>, and <code class="inline-code">cost_simulation.md</code> with full SQL lineage, Knowledge Center policy links, and draft single-record proposals.',
    'org.p2.kv1.k': 'Linked Role Briefs',
    'org.p2.kv1.v': '3 Role .md Artifacts',
    'org.p2.kv2.k': 'Token Usage',
    'org.p2.kv2.v': '2.4M / 10M (Bounded)',
    'org.p2.kv3.k': 'Acceptance Status',
    'org.p2.kv3.v': 'Owner Accepted & Archived',
    'org.p3.t': 'Retrospection & Skill Evolution Diff',
    'org.p3.d': 'Distills the stage rework lesson into a candidate Skill patch diff—published to the org library only after human review.',
    'org.p3.diffMeta': '+3 lines · Candidate Patch',
    'org.p3.dl0': '  ## 2. Cross-Department Alignment Rules',
    'org.p3.dl1': '+ - Reconcile procurement order-date vs. finance posting-date before generating executive briefs.',
    'org.p3.dl2': '+ - Attach Knowledge Center Budget Policy §4.1 citations for any single adjustment ≥ ¥100,000.',
    'org.p3.dl3': '+ - Preserve raw read-only SQL and pending draft proposals; never bypass confirmation gates.',
    'org.railTitle': 'Decisions & Activity Rail',
    'org.interjectTag': 'Live Interject',
    'org.interjectText': '"Finance Modeler: add 60-day payment term sensitivity for East China framework suppliers"',

    'eco.title': 'Model connections governance, Capabilities Hub & extensible plugin core.',
    'eco.lead': 'Zero vendor lock-in. Govern private and shared model connections with server-side auth probing, capability provenance tags, and instant revocation—paired with Capabilities Hub and Python Extension contracts.',
    'mod.s0': 'Connections & Scope',
    'mod.s1': 'Verify & Auth Probe',
    'mod.s2': 'Discover & Provenance',
    'mod.s3': 'Credential Governance',
    'mod.p0.t': 'Model Connections & Scope Isolation',
    'mod.p0.d': 'Separate organization Shared / System connections from employee Private credentials; click filter pills below to filter live.',
    'mod.p0.newBtn': '+ New Connection',
    'mod.f.all': 'All Connections',
    'mod.f.mine': 'My Connections',
    'mod.f.shared': 'Shared Models',
    'mod.th.provider': 'Provider',
    'mod.th.name': 'Connection Name',
    'mod.th.scope': 'Visibility Scope',
    'mod.th.status': 'Status',
    'mod.th.cred': 'Credentials',
    'mod.p.bailian': 'Alibaba Bailian',
    'mod.p.zhipu': 'Zhipu GLM',
    'mod.p.volc': 'Volcano Ark',
    'mod.p.oaiCompat': 'OpenAI-Compatible Gateway',
    'mod.p.oaiCompatShort': 'OpenAI-Compatible',
    'mod.r1.name': 'DeepSeek Enterprise Primary',
    'mod.r2.name': 'Bailian East-China Prod',
    'mod.r3.name': 'GLM-4.5 Policy Analysis',
    'mod.r4.name': 'lin.zhiwei · Personal Long-Context',
    'mod.r5.name': 'Internal Self-Hosted vLLM Gateway',
    'mod.scope.shared': 'Shared',
    'mod.scope.system': 'System Config',
    'mod.scope.private': 'Private',
    'mod.st.ready': 'Connected · Active',
    'mod.st.personal': 'Connected · Personal',
    'mod.st.pending': 'Pending Verify',
    'mod.cred.set': 'Credential Configured',
    'mod.p0.note': 'Also configurable for OpenAI, MiniMax, Volcano Ark, and any OpenAI-compatible gateway. Listed names illustrate compatible integration paths only and do not imply vendor endorsement.',
    'mod.p1.t': 'Verify Connection & Auth Probe · DeepSeek Enterprise Primary',
    'mod.p1.d': 'Gateway executes TLS handshake, endpoint reachability, and Bearer auth verification server-side without exposing plaintext keys to browsers.',
    'mod.p1.probeBtn': 'Verify Connection',
    'mod.p1.cardTitle': 'Connection Verification Report (deepseek-prod-gw)',
    'mod.p1.k1': 'Service URL',
    'mod.p1.k2': 'Protocol',
    'mod.p1.k3': 'Network / Target',
    'mod.p1.k4': 'Auth / Permissions',
    'mod.p1.k5': 'Last Verified',
    'mod.p2.t': 'Discover Models & Optional Capability Verification',
    'mod.p2.d': 'Discover available models with explicit provenance badges; select rows to batch-enable or run on-demand capability probes.',
    'mod.p2.verifyBtn': 'Verify Capabilities',
    'mod.p2.enableBtn': 'Batch Enable',
    'mod.p2.m0.meta': '128K Context · Tool Calling / JSON Output',
    'mod.p2.m1.meta': '128K Context · Deep Reasoning / Structured Output',
    'mod.p2.m2.meta': '128K Context · Vision / Tool Calling',
    'mod.p2.m3.meta': '128K Context · Fast Routing / Tool Calling',
    'mod.prov.probed': 'Capability Probed',
    'mod.prov.catalog': 'Official Catalog',
    'mod.prov.vendor': 'Vendor Claimed',
    'mod.en.yes': 'Enabled',
    'mod.en.no': 'Disabled',
    'mod.p2.feeNote': 'Cost & provenance transparency: capability chips distinguish "Vendor Claimed", "Official Catalog", and "Capability Probed". Active capability probing incurs minimal probe token usage and runs only on demand.',
    'mod.p3.t': 'Credential Governance & Emergency Revocation · DeepSeek Primary',
    'mod.p3.d': 'Separate zero-downtime key rotation, credential clearing, graceful disable, and immediate emergency revocation. Click actions below to preview effects safely.',
    'mod.g1.t': 'Rotate Key',
    'mod.g1.tag': 'Zero-Downtime',
    'mod.g1.d': 'Store and verify a replacement key atomically—zero chat disruption while invalidating the previous key immediately.',
    'mod.g1.btn': 'Preview Rotate Key',
    'mod.g2.t': 'Clear Credential',
    'mod.g2.tag': 'Wipe Secret',
    'mod.g2.d': 'Erase the stored secret from encrypted storage while keeping endpoint metadata and catalog definitions intact.',
    'mod.g2.btn': 'Preview Clear Secret',
    'mod.g3.t': 'Disable Connection',
    'mod.g3.tag': 'Block New Runs',
    'mod.g3.d': 'Prevent new chats and tasks from selecting this connection while allowing in-flight streams to finish gracefully.',
    'mod.g3.btn': 'Preview Disable',
    'mod.g4.t': 'Emergency Revoke',
    'mod.g4.tag': 'Instant Cutoff',
    'mod.g4.d': 'For suspected key leaks or quota spikes: immediately block all subsequent model calls and record a high-priority security audit.',
    'mod.g4.btn': 'Preview Emergency Revoke',
    'mod.gov.restore': 'Restore Active State',

    'eco.c1.t': 'Model Provider Governance',
    'eco.c1.d': 'Isolate enterprise shared credentials from private user keys with automatic model discovery, capability provenance labels, and one-click emergency revocation.',
    'eco.c1.disc': 'Note: Model provider names above represent compatible connection examples only and do not imply official partnership or endorsement.',
    'eco.c2.t': 'Capabilities Hub & Extension System',
    'eco.c2.d': 'Manage built-in tools, remote MCP servers, and custom Skills in one catalog—shipping business customizations via extension contracts to keep core clean and upgradable.',
    'eco.c2.l1': '<strong>Built-in Tools &amp; MCP:</strong> Sandboxed file tools, Knowledge Center search, read-only SQL, and standard remote HTTP MCP servers.',
    'eco.c2.l2': '<strong>Custom Skills Library:</strong> Structured SOPs, automated skill quality reviews, and org-level Skills evolved from <code class="inline-code">/org</code> retrospections.',
    'eco.c2.l3': '<strong>Python Extension Contract:</strong> Standardized middleware, router, service, and adapter hooks—with optional Feishu, DingTalk, or Slack IM channel integrations.',

    'arch.title': 'Clean layered architecture built for enterprise private deployment.',
    'arch.lead': 'AIWP (Autonomous AI Work Platform) supports enterprise private hosting with multi-user resource isolation. Core business data and approval rules remain in your source systems while the platform unifies connection, orchestration, and governance.',
    'arch.p1': '● Enterprise Private Deployment',
    'arch.p2': '● Multi-User & Dept Resource Isolation',
    'arch.p3': '● Source Systems Own Data & Rules',
    'arch.p4': '● Server-Enforced AuthZ & Audit',
    'arch.svg.return': 'Receipt Verify · Audit Trail · Skill Evolution',
    'arch.svg.l1.t': 'Multi-Surface Entry',
    'arch.svg.l1.a': '/workspace User Console',
    'arch.svg.l1.b': '/org Organization Space',
    'arch.svg.l1.c': 'Schedules / IM Channels',
    'arch.svg.l2.t': 'Gateway & Runtime',
    'arch.svg.l2.b': 'LangGraph Agent Runtime',
    'arch.svg.l2.c': 'AuthZ & Budget Gate',
    'arch.svg.l3.t': 'AIWP Business Hub',
    'arch.svg.l3.a': 'Systems / Capabilities',
    'arch.svg.l3.b': 'Freeze / Approval Gate',
    'arch.svg.l3.c': 'aiwp-harness Extensions',
    'arch.svg.l4.t': 'Knowledge & RO Data',
    'arch.svg.l4.a': 'Knowledge / Ext. Engines',
    'arch.svg.l4.c': 'Shared OpenSandbox',
    'arch.svg.l5.t': 'Source Systems',
    'arch.svg.l5.a': 'Procure / ERP / CRM',
    'arch.svg.l5.b': 'Tickets / Internal API',
    'arch.svg.l5.c': 'Owns Data & Rules',
    'arch.xc.label': 'Cross-Cutting Governance',
    'arch.xc.p1': 'Identity & Dept Isolation',
    'arch.xc.p2': 'Proposal Freeze & Idempotency',
    'arch.xc.p3': 'Token Budget Guardrails',
    'arch.xc.p4': 'End-to-End Audit Trails',
    'arch.det.title': '6-Layer Technical Architecture & Component Breakdown',
    'arch.det.sub': 'Press Esc or click Collapse to close this breakdown panel.',
    'arch.det.close': 'Collapse',
    'arch.l1.t': 'L1 · Interface & Entry Layer',
    'arch.l1.d': 'Delivers <code class="inline-code">/workspace</code>, <code class="inline-code">/org</code>, Business Activity, Data Sources, and System Admin interfaces behind one unified reverse proxy.',
    'arch.l2.t': 'L2 · Gateway & Agent Runtime',
    'arch.l2.d': 'Nginx proxies <code class="inline-code">/api/*</code> and uncompressed SSE streams; FastAPI Gateway embeds the LangGraph-compatible runtime for server-side auth and capability admission.',
    'arch.l3.t': 'L3 · Platform Extensions & Orchestration',
    'arch.l3.d': 'Hosts System Connection Hub, controlled-write state machine, multi-role orchestration, and Skill review via standard plugin contracts without hard-coding business logic.',
    'arch.l4.t': 'L4 · Source System, Knowledge & Data Adapters',
    'arch.l4.d': 'Adapts REST / OpenAPI / HTTP MCP / Custom Connectors, Enterprise Knowledge Center (with extensible retrieval engines), and read-only SQL databases.',
    'arch.l5.t': 'L5 · Models, Sandbox & Infrastructure',
    'arch.l5.d': 'Routes governed multi-provider models, runs Shared OpenSandbox for isolated analytics and file exports, backed by PostgreSQL and Redis.',
    'arch.l6.t': 'L6 · Cross-Cutting Security & Governance',
    'arch.l6.d': 'Guards every business entry point with account/department isolation, frozen proposal snapshots, confirmation/approval policies, idempotency, and audit logging.',

    'scen.title': 'One governed AI business platform, powering every enterprise business line.',
    'scen.lead': 'Stop building isolated single-purpose bots. Compose the same core business-platform modules to deploy query, analytics, multi-role collaboration, and confirmed single-record writes across departments.',
    'scen.m.sys': 'System Hub',
    'scen.m.kb': 'Knowledge Center',
    'scen.m.gov': 'Controlled Exec',
    'scen.m.ds': 'Read-Only Data',
    'scen.m.org': 'Org Space /org',
    'scen.m.sbx': 'Sandbox Exports',
    'scen.m.sched': 'Scheduled Reports',
    'scen.chainToggle': 'View platform call chain',
    'scen.s1.t': 'Procurement & Supplier Risk Control',
    'scen.s1.p': '"Check PO-2026-9001 supplier delivery risk against budget policies and prepare a single budget adjustment proposal."',
    'scen.s1.del': '<strong>Deliverables:</strong> Risk brief, cited policy clauses, and a verified source-system adjustment receipt.',
    'scen.s1.chain': '1. Read ProcureFlow order &amp; supplier risk APIs → 2. Knowledge Center multi-round policy lookup → 3. Freeze <code class="inline-code">single_record</code> proposal → 4. Operator confirm + cross-person approval → 5. Idempotent write &amp; GET verification.',
    'scen.s2.t': 'Customer Renewal & Collections Risk',
    'scen.s2.p': '"Flag key accounts renewing within 60 days with overdue invoices, cite contract clauses, and draft a CRM follow-up."',
    'scen.s2.del': '<strong>Deliverables:</strong> Renewal risk table, contract excerpts, and a confirmed single-record CRM update.',
    'scen.s2.chain': '1. Read-only SQL across renewals &amp; receivables (contact PII masked) → 2. Retrieve contract exception clauses → 3. Draft risk watchlist &amp; follow-up proposal → 4. Account owner confirms write-back to CRM.',
    'scen.s3.t': 'Cross-Department Quarterly Cost Review',
    'scen.s3.p': '"Have Procurement, Compliance, and Finance roles analyze East China Q3 spend in parallel and align definitions at Stage 2."',
    'scen.s3.del': '<strong>Deliverables:</strong> 3 role <code class="inline-code">.md</code> briefs, unified executive recommendation, and an evolved org Skill.',
    'scen.s3.chain': '1. <code class="inline-code">/org</code> dispatches 3 digital roles under stage-gated template → 2. Human Stage 2 gate aligns date definitions → 3. Owner accepts unified brief → 4. Retrospection proposes Skill diff for review.',
    'scen.s4.t': 'Read-Only Operational Analytics & Scheduled Reports',
    'scen.s4.p': '"Every Monday, compute regional budget variance and margin trends using Finance specs and export HTML charts + Excel."',
    'scen.s4.del': '<strong>Deliverables:</strong> Traceable read-only SQL, interactive HTML report, multi-sheet Excel, and masked CSV.',
    'scen.s4.chain': '1. Load versioned Markdown metric specs &amp; visible tables → 2. AST-validate and run read-only SQL → 3. Generate charts &amp; export pack in Shared OpenSandbox → 4. Attach optional non-interactive schedule.',
    'scen.s5.t': 'High-Priority Support & SLA Escalation',
    'scen.s5.p': '"Investigate recent change history and troubleshooting runbooks for a Sev-1 ticket, then draft a single escalation update."',
    'scen.s5.del': '<strong>Deliverables:</strong> Root-cause evidence trail, cited SLA runbook, and an on-call confirmed ticket escalation.',
    'scen.s5.chain': '1. Read ticket context and linked change records → 2. Knowledge Center retrieves runbook &amp; SLA credit policy → 3. Freeze single escalation proposal → 4. On-call confirms idempotent write-back &amp; receipt check.',

    'rm.eyebrow': 'FUTURE ROADMAP',
    'rm.title': 'From Business Platform to an Open Agent Runtime.',
    'rm.lead': 'Adopt published Agents in existing apps with zero rewrites, add programmable run control on demand, and evolve an autonomous <code class="rm-code">aiwp-harness</code> kernel.',
    'rm.m1': 'Publish Once, Reuse Everywhere',
    'rm.m2': 'Config-Only Onboarding',
    'rm.m3': 'Mergeable or Splittable',
    'rm.m4': 'Autonomous Kernel, Zero Loss',
    'rm.t0.k': 'STAGE 01',
    'rm.t0.t': 'Open Agent Services',
    'rm.t1.k': 'STAGE 02',
    'rm.t1.t': 'Managed Agents Runtime',
    'rm.t2.k': 'PARALLEL',
    'rm.t2.t': 'aiwp-harness Kernel',
    'rm.p0.bar': 'ONE PUBLISH · 4 SURFACES',
    'rm.p0.hint': 'Click a surface to preview',
    'rm.p0.coreTitle': 'Publish Once · Immutable',
    'rm.p0.coreDesc': 'Bind models, KBs, data & tools into a versioned service with instant rollback.',
    'rm.s0.t': 'Action Button · Invoke API',
    'rm.s0.d': 'Structured JSON & async webhooks',
    'rm.s1.t': 'In-Page Sidebar · Embed SDK',
    'rm.s1.d': 'Ticket SSO, backfill & inline gate',
    'rm.s2.t': 'Multi-Turn · Chat / Web App',
    'rm.s2.d': 'Scoped links & streaming citations',
    'rm.s3.t': 'Proactive · Events & Schedules',
    'rm.s3.d': 'Deduped multi-channel delivery',
    'rm.p0.k': 'AGENT SERVICEIZATION',
    'rm.p0.h': 'Publish once. Embed AI across every business app.',
    'rm.p0.p': 'Agents define capability, versions lock config, and services govern access right inside existing apps.',
    'rm.p0.f1.t': 'One-Click Publishing',
    'rm.p0.f1.d': 'Immutable versioned assets publish straight to APIs and embed snippets without org setup.',
    'rm.p0.f2.t': 'App-Level Rate & Token Caps',
    'rm.p0.f2.d': 'Enforce per-AppClient concurrency, RPM limits, and daily/monthly token circuit breakers.',
    'rm.p0.f3.t': 'Shared Control-Plane Atomic APIs',
    'rm.p0.f3.d': 'Expose knowledge retrieval, semantic BI charts, and governed MCP tools under one auth layer.',
    'rm.p0.benchLabel': 'REUSABILITY BENCHMARK',
    'rm.p0.benchText': 'Onboard the second enterprise system purely via config, grants, and standard APIs—zero core edits.',
    'rm.p1.bar': 'MANAGED RUNTIME · RESUMABLE',
    'rm.p1.hint': 'Inspect interrupt & resume',
    'rm.l0.t': 'Start Managed Run',
    'rm.l1.t': 'Missing Doc Interrupt',
    'rm.l2.t': 'Upload & Resume Run',
    'rm.l3.t': 'Reconnect & Deliver',
    'rm.p1.sdkLabel': 'DEVELOPER INTERFACES',
    'rm.p1.k': 'MANAGED AGENTS',
    'rm.p1.h': 'Hosted runtime with on-demand developer control.',
    'rm.p1.p': 'Unlock four managed objects whenever apps need long-running tracking, human pauses, or recovery.',
    'rm.o1.t': 'Agent · Version & Service',
    'rm.o1.d': 'Manage versions via API within approved schema and resource bounds.',
    'rm.o2.t': 'Session',
    'rm.o2.d': 'Isolate app and actor contexts with full lifecycle visibility.',
    'rm.o3.t': 'Run & Event Stream',
    'rm.o3.d': 'Reconnect streams, cancel runs, handle human input, and resume.',
    'rm.o4.t': 'Artifact & Sandbox',
    'rm.o4.d': 'Deliver scoped reports and pick approved isolated sandboxes.',
    'rm.p1.pledgeLabel': 'LONG-TERM COMPATIBILITY',
    'rm.p1.pledgeText': 'Invoke, Chat, and Embed APIs stay permanently supported—simple apps never need forced upgrades.',
    'rm.p2.bar': 'SPLITTABLE TOPOLOGY',
    'rm.topo.merged': 'Single-Node Merged',
    'rm.topo.split': 'Split Horizontal Scale',
    'rm.topo.l1': 'L1 · DUAL ENTRY (MERGEABLE OR SPLITTABLE)',
    'rm.topo.wb.t': 'Employee Workbench',
    'rm.topo.wb.d': 'Browser Session · Admin · /org',
    'rm.topo.og.t': 'Open Gateway',
    'rm.topo.og.d': 'AppClient · Embed · Invoke / Chat',
    'rm.topo.l2': 'L2 · SHARED CONTROL PLANE (ZERO FRAGMENTATION)',
    'rm.topo.core.t': 'Unified Control Plane · Shared PostgreSQL Store',
    'rm.topo.core.tag': 'Maintain Once · Live Everywhere',
    'rm.topo.c1': 'Unified AuthZ',
    'rm.topo.c2': 'Model Hub',
    'rm.topo.c3': 'Semantic & Data',
    'rm.topo.c4': 'Native KB',
    'rm.topo.c5': 'Connectors & Audit',
    'rm.topo.l3': 'L3 · AUTONOMOUS KERNEL (ZERO COUPLING)',
    'rm.topo.kern.t': 'aiwp-harness Autonomous Kernel',
    'rm.topo.kern.tag': 'Decoupled · Seamless Upgrade',
    'rm.topo.kern.d': 'Drives assembly, execution loops, sandboxes, and resume—upgrading cleanly with zero caller impact.',
    'rm.p2.k': 'AUTONOMOUS KERNEL',
    'rm.p2.h': 'Autonomous kernel preserving 5 enterprise contracts.',
    'rm.p2.p': 'Proven on open_gateway first, then rolled across the platform after full eval regression.',
    'rm.c1.t': 'Model Factory & 429 Cooling',
    'rm.c1.d': 'Shared/private credential isolation with runtime rate-limit cooling.',
    'rm.c2.t': 'Dynamic Tools & Live AuthZ',
    'rm.c2.d': 'On-demand tool discovery with pre-call permission and quota checks.',
    'rm.c3.t': 'Transient Evidence Injection',
    'rm.c3.d': 'Inject knowledge only on model calls and strip on persist.',
    'rm.c4.t': 'Unified Interrupt & Event Stream',
    'rm.c4.d': 'One protocol for write gates, sidebar cards, and long-task resume.',
    'rm.c5.t': 'Pluggable Sandboxes & Storage',
    'rm.c5.d': 'Layered adapters for sandbox pools and enterprise storage.',
    'rm.sh.k': 'SHARED ENGINES',
    'rm.sh.t': 'Four Shared Foundations, Continuously Evolving',
    'rm.sh1.t': 'Native Knowledge Core',
    'rm.sh1.d': 'Native parsing, hybrid search, rerank & citations with standalone API.',
    'rm.sh2.t': 'Semantic BI Analytics',
    'rm.sh2.d': 'Deliver renderable metrics, chart data, and definitions to cockpits.',
    'rm.sh3.t': 'Dual-Mode Intersection AuthZ',
    'rm.sh3.d': 'Live app × actor permission intersection, backfill first, write gate enforced.',
    'rm.sh4.t': 'Automation & Eval Flywheel',
    'rm.sh4.d': 'Threshold alerts across IM/Webhook plus versioned accuracy & cost evals.',
    'rm.foot.t': 'Clear boundaries. Compounding private-cloud value.',
    'rm.foot.d': 'Delivered progressively with real pilots—zero rework for existing integrations.',
    'rm.foot.btn1': 'Launch Demo',
    'rm.foot.btn2': 'Read Docs',

    'ftr.desc': 'Autonomous AI Work Platform (AIWP) — Enterprise AI Business Platform unifying system connections, Knowledge Center, controlled read-only data, execution governance, model connections, and /org orchestration.',
    'ftr.l1': 'System Connection Hub',
    'ftr.l2': 'Enterprise Knowledge Center',
    'ftr.l3': 'Controlled Data Analytics',
    'ftr.l4': 'Execution & Governance',
    'ftr.l5': 'Org Space /org',
    'ftr.l6': 'Model Connections & Ecosystem',
    'ftr.l7': 'Technical Architecture',
    'ftr.l8': 'Business Scenarios',
    'ftr.roadmap': 'Platform Roadmap',
    'ftr.l9': 'Back to Top ↑',
    'ftr.copy1': '© 2026 IntegerAI (AIWP) · Enterprise AI Business Platform',
    'ftr.copy2': 'Interactive UI previews use sanitized demo data; see Documentation for full user and deployment guides.'
  };

  let currentLang = 'zh';
  try {
    const saved = window.localStorage.getItem('aiwp_rel_v2_lang');
    if (saved === 'en' || saved === 'zh') currentLang = saved;
  } catch {
    /* Safe fallback under file:// or restricted storage */
  }

  // Automatically snapshot initial Chinese text/HTML/attributes on load for 100% lossless ZH <-> EN switching
  const zhSnapshots = {
    text: new Map(),
    html: new Map(),
    aria: new Map(),
    mobileCtx: new Map()
  };

  $$('[data-i18n]').forEach((el) => {
    zhSnapshots.text.set(el, el.textContent);
  });
  $$('[data-i18n-html]').forEach((el) => {
    zhSnapshots.html.set(el, el.innerHTML);
  });
  $$('[data-i18n-aria]').forEach((el) => {
    zhSnapshots.aria.set(el, el.getAttribute('aria-label') || '');
  });
  $$('[data-i18n-mobile-ctx]').forEach((el) => {
    zhSnapshots.mobileCtx.set(el, el.getAttribute('data-mobile-context') || '');
  });

  const langListeners = [];
  const t = (zh, en) => (currentLang === 'en' ? en : zh);

  function applyStaticI18n() {
    const isEn = currentLang === 'en';
    document.documentElement.lang = isEn ? 'en' : 'zh-CN';
    document.body.dataset.lang = currentLang;
    document.title = isEn
      ? 'IntegerAI (AIWP) · Enterprise AI Business Platform'
      : 'IntegerAI（AIWP）· 企业级 AI 业务平台';

    zhSnapshots.text.forEach((zhVal, el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = isEn && EN_I18N[key] !== undefined ? EN_I18N[key] : zhVal;
    });
    zhSnapshots.html.forEach((zhVal, el) => {
      const key = el.getAttribute('data-i18n-html');
      el.innerHTML = isEn && EN_I18N[key] !== undefined ? EN_I18N[key] : zhVal;
    });
    zhSnapshots.aria.forEach((zhVal, el) => {
      const key = el.getAttribute('data-i18n-aria');
      el.setAttribute('aria-label', isEn && EN_I18N[key] !== undefined ? EN_I18N[key] : zhVal);
    });
    zhSnapshots.mobileCtx.forEach((zhVal, el) => {
      const key = el.getAttribute('data-i18n-mobile-ctx');
      el.setAttribute('data-mobile-context', isEn && EN_I18N[key] !== undefined ? EN_I18N[key] : zhVal);
    });

    $$('[data-lang-opt]').forEach((opt) => {
      opt.classList.toggle('is-active', opt.getAttribute('data-lang-opt') === currentLang);
    });
  }

  function setLanguage(lang) {
    currentLang = lang === 'en' ? 'en' : 'zh';
    try {
      window.localStorage.setItem('aiwp_rel_v2_lang', currentLang);
    } catch {
      /* Ignore storage quota/privacy restrictions */
    }
    applyStaticI18n();
    langListeners.forEach((fn) => fn(currentLang));
  }

  $('#lang-toggle')?.addEventListener('click', () => {
    setLanguage(currentLang === 'zh' ? 'en' : 'zh');
  });
  $('#mobile-lang-toggle')?.addEventListener('click', () => {
    setLanguage(currentLang === 'zh' ? 'en' : 'zh');
  });

  /* ========================================================================
     1. Adaptive Compact Header, Products Dropdown, Docs Modal & Mobile Drawer
     ======================================================================== */
  const header = $('#site-header');
  const menuToggle = $('#menu-toggle');
  const mobileDrawer = $('#mobile-drawer');
  const mobileBackdrop = $('#mobile-drawer-backdrop');
  const navHomeLink = $('#nav-home-link');
  const navRoadmapLink = $('#nav-roadmap-link');
  const productsDropdown = $('#nav-products-dropdown');
  const productsBtn = $('#nav-products-btn');
  const productsMenu = $('#nav-products-menu');
  const productsMenuItems = $$('.nav-dd-item', productsMenu || document);
  const mobileNavLinks = $$('.mobile-nav-link[href]');

  const trackedSections = [
    { id: 'home', target: '#home' },
    { id: 'pain-points', target: '#home' },
    { id: 'hub-systems', target: '#hub-systems' },
    { id: 'hub-knowledge', target: '#hub-knowledge' },
    { id: 'hub-data', target: '#hub-data' },
    { id: 'hub-governance', target: '#hub-governance' },
    { id: 'hub-org', target: '#hub-org' },
    { id: 'ecosystem', target: '#ecosystem' },
    { id: 'architecture', target: '#architecture' },
    { id: 'scenarios', target: '#scenarios' },
    { id: 'roadmap', target: '#roadmap' }
  ]
    .map((item) => ({ ...item, el: document.getElementById(item.id) }))
    .filter((item) => item.el);

  let drawerOpen = false;
  let dropdownOpen = false;
  let dropdownCloseTimer = null;

  function setHeaderSurface() {
    const shouldBeSolid = window.scrollY > 44 || drawerOpen;
    header?.classList.toggle('is-solid', shouldBeSolid);
  }

  function setProductsDropdown(open, restoreFocus = false) {
    if (!productsDropdown || !productsBtn || !productsMenu) return;
    if (dropdownCloseTimer) {
      window.clearTimeout(dropdownCloseTimer);
      dropdownCloseTimer = null;
    }
    dropdownOpen = open;
    productsDropdown.classList.toggle('is-open', open);
    productsBtn.setAttribute('aria-expanded', String(open));
    productsMenu.hidden = !open;
    if (!open && restoreFocus) {
      productsBtn.focus();
    }
  }

  if (productsDropdown && productsBtn && productsMenu) {
    const isDesktopHover = () => window.matchMedia('(hover: hover) and (min-width: 1100px)').matches;
    let openedViaHoverAt = 0;

    productsDropdown.addEventListener('mouseenter', () => {
      if (!isDesktopHover()) return;
      if (dropdownCloseTimer) {
        window.clearTimeout(dropdownCloseTimer);
        dropdownCloseTimer = null;
      }
      if (!dropdownOpen) openedViaHoverAt = Date.now();
      setProductsDropdown(true, false);
    });

    productsDropdown.addEventListener('mouseleave', () => {
      if (!isDesktopHover()) return;
      dropdownCloseTimer = window.setTimeout(() => {
        openedViaHoverAt = 0;
        setProductsDropdown(false, false);
      }, 150);
    });

    productsBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (dropdownOpen && openedViaHoverAt && Date.now() - openedViaHoverAt < 450) {
        openedViaHoverAt = 0;
        return;
      }
      openedViaHoverAt = 0;
      setProductsDropdown(!dropdownOpen, false);
    });

    productsBtn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setProductsDropdown(true, false);
        productsMenuItems[0]?.focus();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setProductsDropdown(!dropdownOpen, false);
        if (dropdownOpen) productsMenuItems[0]?.focus();
      }
    });

    productsMenu.addEventListener('keydown', (event) => {
      const idx = productsMenuItems.indexOf(document.activeElement);
      if (idx === -1) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        productsMenuItems[(idx + 1) % productsMenuItems.length]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        productsMenuItems[(idx - 1 + productsMenuItems.length) % productsMenuItems.length]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        productsMenuItems[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        productsMenuItems[productsMenuItems.length - 1]?.focus();
      }
    });

    productsMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        setProductsDropdown(false, false);
      }
    });

    document.addEventListener('click', (event) => {
      if (dropdownOpen && !productsDropdown.contains(event.target)) {
        setProductsDropdown(false, false);
      }
    });

    productsDropdown.addEventListener('focusout', (event) => {
      if (dropdownOpen && !productsDropdown.contains(event.relatedTarget)) {
        setProductsDropdown(false, false);
      }
    });
  }

  function updateMenuToggleAria() {
    if (!menuToggle) return;
    menuToggle.setAttribute(
      'aria-label',
      drawerOpen ? t('关闭导航菜单', 'Close navigation menu') : t('打开导航菜单', 'Open navigation menu')
    );
  }

  function setMobileDrawer(open, restoreFocus = false) {
    drawerOpen = open;
    mobileDrawer.hidden = !open;
    mobileBackdrop.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    updateMenuToggleAria();
    const iconUse = menuToggle.querySelector('use');
    if (iconUse) {
      iconUse.setAttribute('href', open ? '#i-x' : '#i-menu');
    }
    setHeaderSurface();
    if (!open && restoreFocus) {
      menuToggle.focus();
    }
  }

  menuToggle?.addEventListener('click', () => setMobileDrawer(!drawerOpen));
  mobileBackdrop?.addEventListener('click', () => setMobileDrawer(false, true));

  mobileDrawer?.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    setMobileDrawer(false, false);
  });

  window.matchMedia('(min-width: 1100px)').addEventListener('change', (event) => {
    if (event.matches && drawerOpen) {
      setMobileDrawer(false, false);
    }
  });

  function updateScrollSpy() {
    setHeaderSurface();
    let currentTarget = '#home';
    const triggerY = window.innerHeight * 0.34;
    for (const item of trackedSections) {
      const rect = item.el.getBoundingClientRect();
      if (rect.top <= triggerY) {
        currentTarget = item.target;
      }
    }
    if (document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 16) {
      currentTarget = '#roadmap';
    }

    const onHome = currentTarget === '#home';
    const onRoadmap = currentTarget === '#roadmap';
    if (navHomeLink) {
      if (onHome) navHomeLink.setAttribute('aria-current', 'location');
      else navHomeLink.removeAttribute('aria-current');
    }
    if (navRoadmapLink) {
      if (onRoadmap) navRoadmapLink.setAttribute('aria-current', 'location');
      else navRoadmapLink.removeAttribute('aria-current');
    }
    productsBtn?.classList.toggle('is-section-active', !onHome && !onRoadmap);

    productsMenuItems.forEach((item) => {
      item.classList.toggle('is-current', item.getAttribute('data-dd-target') === currentTarget);
    });

    mobileNavLinks.forEach((link) => {
      if (link.getAttribute('href') === currentTarget) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  let scrollRaf = 0;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        updateScrollSpy();
      });
    },
    { passive: true }
  );
  updateScrollSpy();
  langListeners.push(updateMenuToggleAria);

  /* ========================================================================
     Docs Guide Modal (Accessible 20px-Radius Dialog)
     ======================================================================== */
  const DOCS_TRACKS = [
    {
      badge: 'DEPLOY · V4',
      route: '/architecture',
      href: '#architecture',
      zh: {
        title: '快速部署指南',
        summary: '面向企业私有化环境的标准部署清单：覆盖 Nginx 统一入口、FastAPI Gateway、Next.js Standalone 前端、PostgreSQL、Redis 与 Shared OpenSandbox 配置。',
        chapters: [
          ['01 · 拓扑与端口边界', '默认 loopback 绑定，Nginx 统一反代 /api/* 与 SSE 流式输出，不压缩流式响应。'],
          ['02 · 环境变量与 config.yaml', '配置 AIWP_ 运行时路径、数据库凭据与可选功能开关，分离运维配置与用户运行时配置。'],
          ['03 · 生产启动与健康检查', '通过 /health 探针与独立主机日志文件核验 Gateway 与前端就绪状态。']
        ]
      },
      en: {
        title: 'Quick Deployment Guide',
        summary: 'Standard checklist for enterprise private deployments covering Nginx unified ingress, FastAPI Gateway, standalone Next.js frontend, PostgreSQL, Redis, and Shared OpenSandbox.',
        chapters: [
          ['01 · Service Topology & Port Boundaries', 'Loopback-bound ingress by default; Nginx proxies /api/* and uncompressed SSE streams cleanly.'],
          ['02 · Environment & config.yaml', 'Configure AIWP_ runtime paths, database credentials, and feature flags while separating operator config from runtime settings.'],
          ['03 · Startup & Health Probes', 'Validate Gateway and frontend readiness through /health probes and dedicated host log streams.']
        ]
      }
    },
    {
      badge: 'SYSTEMS · API',
      route: '/workspace/admin/business-systems',
      href: '#hub-systems',
      zh: {
        title: '业务系统接入规范',
        summary: '详解如何将企业既有 ProcureFlow、CRM、ERP 与工单系统封装为版本化业务工具，并落实启用、授权、确认三权分离。',
        chapters: [
          ['01 · 协议与凭据模式', '手工 REST、选择性 OpenAPI 导入、远程 HTTP MCP 与 Custom Connector；区分服务账号与用户个人 OAuth。'],
          ['02 · 写入护栏与风险分级', '定义 single_record 写策略、15 分钟提案冻结有效期、Idempotency-Key 与写后 GET 核验规则。'],
          ['03 · 部门与成员授权', '按部门、业务组或个人授予已发布工具版本，服务端强制拦截未授权调用。']
        ]
      },
      en: {
        title: 'Business System Integration',
        summary: 'Step-by-step guide for onboarding ProcureFlow, CRM, ERP, and ticketing systems as versioned business tools with strict separation of enablement, authorization, and confirmation.',
        chapters: [
          ['01 · Protocols & Credential Modes', 'Manual REST, selective OpenAPI import, remote HTTP MCP, and Custom Connectors separating service accounts from user OAuth.'],
          ['02 · Write Guardrails & Risk Tiers', 'Configure single_record risk tiers, 15-minute proposal TTL, Idempotency-Key, and post-write GET reconciliation.'],
          ['03 · Department & Member Grants', 'Grant published tool versions by department, group, or individual with server-enforced access checks.']
        ]
      }
    },
    {
      badge: 'KNOWLEDGE · ACL',
      route: '/workspace/knowledge',
      href: '#hub-knowledge',
      zh: {
        title: '知识中心与权限手册',
        summary: '指导管理员在企业知识中心维护部门知识库、文档切片索引与库级成员权限，保障每条回答均可回溯至授权原文。',
        chapters: [
          ['01 · 知识库建库与成员权限', '按部门与业务组分配只读与维护权限，未授权保密知识库在检索前即被服务端过滤。'],
          ['02 · 范围限定与多轮补查', '支持按全部允许库、指定库或指定文件检索，主条款命中后可自动定向补查例外细则。'],
          ['03 · 原文抽屉实时鉴权', '员工点击引用查看原文片段前实时复核账号权限，亦支持按需配置扩展外部检索引擎。']
        ]
      },
      en: {
        title: 'Knowledge Center & Permissions',
        summary: 'Guide for managing department knowledge bases, document indexing, and member-level access permissions in IntegerAI Knowledge Center with verifiable citations.',
        chapters: [
          ['01 · KB Management & Access Control', 'Assign read and maintainer roles per department/group; unauthorized KBs are excluded server-side before retrieval.'],
          ['02 · Scoped Search & Multi-Round Lookup', 'Restrict retrieval to all permitted KBs, selected KBs, or specific files with automatic follow-up lookup for exception rules.'],
          ['03 · Real-Time Citation Checks', 'Verify operator permissions live before opening source excerpts; supports extensible retrieval engines when configured.']
        ]
      }
    },
    {
      badge: 'DATA · READ-ONLY',
      route: '/workspace/data-sources',
      href: '#hub-data',
      zh: {
        title: '数据源只读分析指南',
        summary: '覆盖 PostgreSQL、MySQL、Oracle 与本地 SQLite 快照的只读接入、安全探测、敏感列隐藏、业务口径编写与沙箱图表交付。',
        chapters: [
          ['01 · TLS 与只读账号探测', '连接前校验 sslmode=verify-full 与 SELECT-only 权限，通过 SQL AST 拦截一切写操作。'],
          ['02 · 可见表白名单与敏感列屏蔽', '仅暴露必要分析表，隐藏银行账号、手机号等敏感字段使其不进入模型上下文。'],
          ['03 · 业务口径与固定出报', '编写版本化 Markdown 指标口径，在 Shared OpenSandbox 生成 HTML / XLSX / CSV 并支持定时任务。']
        ]
      },
      en: {
        title: 'Read-Only Data Analytics Guide',
        summary: 'Covers read-only onboarding for PostgreSQL, MySQL, Oracle, and SQLite snapshots, TLS & privilege probing, column masking, metric specs, and sandbox delivery.',
        chapters: [
          ['01 · TLS & Read-Only Probing', 'Validate sslmode=verify-full and SELECT-only credentials while enforcing server-side SQL AST read-only guards.'],
          ['02 · Table Allowlists & Column Masking', 'Expose only approved tables and strip sensitive fields like bank accounts or phone numbers from model schemas.'],
          ['03 · Metric Specs & Scheduled Exports', 'Attach versioned Markdown metric specs to generate HTML / XLSX / CSV deliverables in Shared OpenSandbox.']
        ]
      }
    },
    {
      badge: 'ORG · MULTI-ROLE',
      route: '/org',
      href: '#hub-org',
      zh: {
        title: '智能组织编排文档',
        summary: '介绍如何在独立 /org 智能组织空间配置数字岗位、阶段把关型/统筹委派型团队、Token 预算护栏与 Skill 进化流程。',
        chapters: [
          ['01 · 数字岗位与独立线程', '为采购、合规、财务等岗位绑定专属工具与知识范围，实现上下文隔离的并行调研。'],
          ['02 · 阶段门禁与在线插话', '在关键节点支持单步打回指定岗位返工、注入最新补充要求，以及负责人一键验收归档。'],
          ['03 · 复盘沉淀组织级 Skill', '基于返工经验生成候选 SKILL.md Diff，经人工审核发布至能力中心复用。']
        ]
      },
      en: {
        title: 'Intelligent Organization (/org)',
        summary: 'Learn how to configure digital roles, stage-gated or delegated collaboration teams, Token budget guardrails, and Skill evolution in the dedicated /org space.',
        chapters: [
          ['01 · Digital Roles & Isolated Threads', 'Bind role-specific tools and knowledge scopes for Procurement, Compliance, and Finance in parallel isolated threads.'],
          ['02 · Stage Gates & Live Interjection', 'Trigger targeted single-role rework, inject live guidance into the next round, and accept unified deliverables.'],
          ['03 · Retrospection & Skill Diffs', 'Turn rework lessons into candidate SKILL.md patches reviewed and published by admins to Capabilities Hub.']
        ]
      }
    },
    {
      badge: 'MODELS · EXT',
      route: '/workspace/models',
      href: '#ecosystem',
      zh: {
        title: '模型连接与扩展契约',
        summary: '涵盖多供应商模型连接纳管、鉴权探测、能力来源标注、紧急撤销治理，以及基于 Python Extension 的企业定制扩展规范。',
        chapters: [
          ['01 · 私有与共享模型连接', '统一管理 DeepSeek、百炼、智谱、Kimi 与 OpenAI 兼容网关，支持密钥轮换、停用与紧急撤销。'],
          ['02 · 模型发现与能力来源', '明确标注「厂商声明」「官方模型目录」与「能力实测」，按需触发探测以控制 Token 成本。'],
          ['03 · Python Extension 扩展点', '优先以插件形态贡献中间件、网关路由、适配器与消息通道，保障核心底座平滑升级。']
        ]
      },
      en: {
        title: 'Model Connections & Extensions',
        summary: 'Covers multi-provider model connection governance, server-side probing, capability provenance labels, emergency revocation, and Python Extension contracts.',
        chapters: [
          ['01 · Private & Shared Model Connections', 'Manage DeepSeek, Bailian, Zhipu, Kimi, and OpenAI-compatible gateways with key rotation, disable, and emergency revoke.'],
          ['02 · Discovery & Capability Provenance', 'Distinguish Vendor Claimed, Official Catalog, and Capability Probed labels with opt-in probing to control token cost.'],
          ['03 · Python Extension Contracts', 'Deliver custom middleware, FastAPI routers, source adapters, and IM channels as operator-trusted extensions.']
        ]
      }
    }
  ];

  const docsBackdrop = $('#docs-modal-backdrop');
  const docsModal = $('#docs-modal');
  const docsCloseBtn = $('#docs-modal-close');
  const docsDetailCloseBtn = $('#docs-detail-close-btn');
  const docsTrackBtns = $$('[data-doc-track]');
  const docsBadge = $('#docs-detail-badge');
  const docsRoute = $('#docs-detail-route');
  const docsTitle = $('#docs-detail-title');
  const docsSummary = $('#docs-detail-summary');
  const docsChapters = $('#docs-detail-chapters');
  const docsJump = $('#docs-detail-jump');
  let docsOpen = false;
  let activeDocTrack = 0;
  let docsTriggerEl = null;

  function renderDocTrack(idx) {
    activeDocTrack = ((idx % DOCS_TRACKS.length) + DOCS_TRACKS.length) % DOCS_TRACKS.length;
    const track = DOCS_TRACKS[activeDocTrack];
    const copy = track[currentLang];
    docsTrackBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === activeDocTrack));
      btn.tabIndex = i === activeDocTrack ? 0 : -1;
    });
    if (docsBadge) docsBadge.textContent = track.badge;
    if (docsRoute) docsRoute.textContent = track.route;
    if (docsTitle) docsTitle.textContent = copy.title;
    if (docsSummary) docsSummary.textContent = copy.summary;
    if (docsJump) docsJump.setAttribute('href', track.href);
    if (docsChapters) {
      docsChapters.innerHTML = copy.chapters
        .map(([h, d]) => `<div class="docs-chapter-item"><strong>${h}</strong><span>${d}</span></div>`)
        .join('');
    }
  }

  function openDocsModal(trigger) {
    if (!docsBackdrop || !docsModal) return;
    docsTriggerEl = trigger || document.activeElement;
    if (dropdownOpen) setProductsDropdown(false, false);
    if (drawerOpen) setMobileDrawer(false, false);
    docsOpen = true;
    docsBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    renderDocTrack(activeDocTrack);
    docsCloseBtn?.focus();
  }

  function closeDocsModal(restoreFocus = true) {
    if (!docsOpen || !docsBackdrop) return;
    docsOpen = false;
    docsBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (restoreFocus && docsTriggerEl && typeof docsTriggerEl.focus === 'function') {
      docsTriggerEl.focus();
    }
  }

  $('#nav-docs-btn')?.addEventListener('click', (e) => openDocsModal(e.currentTarget));
  $('#mobile-docs-btn')?.addEventListener('click', (e) => openDocsModal(e.currentTarget));
  docsCloseBtn?.addEventListener('click', () => closeDocsModal(true));
  docsDetailCloseBtn?.addEventListener('click', () => closeDocsModal(true));
  docsJump?.addEventListener('click', () => closeDocsModal(false));

  docsBackdrop?.addEventListener('click', (event) => {
    if (event.target === docsBackdrop) closeDocsModal(true);
  });

  docsModal?.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusables = $$(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      docsModal
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  docsTrackBtns.forEach((btn, i) => btn.addEventListener('click', () => renderDocTrack(i)));
  renderDocTrack(0);
  langListeners.push(() => renderDocTrack(activeDocTrack));

  /* ========================================================================
     Keyboard Helper for Tablists (ArrowLeft / ArrowRight / Home / End)
     ======================================================================== */
  function attachTablistKeys(container, items, onActivate) {
    if (!container || !items.length) return;
    container.addEventListener('keydown', (event) => {
      const currentIdx = items.indexOf(document.activeElement);
      if (currentIdx === -1) return;
      let nextIdx = -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIdx = (currentIdx + 1) % items.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIdx = (currentIdx - 1 + items.length) % items.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = items.length - 1;
      if (nextIdx !== -1) {
        event.preventDefault();
        items[nextIdx].focus();
        onActivate(nextIdx, true);
      }
    });
  }

  attachTablistKeys($('.docs-track-list'), docsTrackBtns, (idx) => renderDocTrack(idx));

  /* ========================================================================
     Generic Showcase Controller Registry (Supports Viewport Single Play + Replay)
     ======================================================================== */
  const controllers = {};

  function registerShowcase(key, totalSteps, renderFn) {
    const state = {
      key,
      current: 0,
      total: totalSteps,
      timer: null,
      hasPlayedOnce: false,
      userInteracted: false,
      inView: false
    };

    function clearTimer() {
      if (state.timer) {
        window.clearTimeout(state.timer);
        state.timer = null;
      }
    }

    function goTo(stepIndex, fromUser = false) {
      if (fromUser) {
        state.userInteracted = true;
        clearTimer();
      }
      state.current = ((stepIndex % state.total) + state.total) % state.total;
      renderFn(state.current);
    }

    function refresh() {
      renderFn(state.current);
    }

    function scheduleNext(isManualReplay) {
      clearTimer();
      if (isReducedMotion()) {
        renderFn(state.total - 1);
        state.current = state.total - 1;
        return;
      }
      if (!isManualReplay && (!state.inView || state.userInteracted)) return;
      if (state.current >= state.total - 1) {
        state.hasPlayedOnce = true;
        return;
      }
      state.timer = window.setTimeout(() => {
        if (!isManualReplay && (!state.inView || state.userInteracted)) return;
        state.current += 1;
        renderFn(state.current);
        scheduleNext(isManualReplay);
      }, 2400);
    }

    function startAutoPlayOnce() {
      if (isReducedMotion() || state.hasPlayedOnce || state.userInteracted || state.timer) return;
      state.hasPlayedOnce = true;
      scheduleNext(false);
    }

    function replay() {
      clearTimer();
      state.userInteracted = false;
      state.current = 0;
      renderFn(0);
      if (isReducedMotion()) {
        state.current = state.total - 1;
        renderFn(state.current);
        return;
      }
      scheduleNext(true);
    }

    function pause() {
      state.inView = false;
      clearTimer();
    }

    controllers[key] = { state, goTo, refresh, replay, startAutoPlayOnce, pause };
    renderFn(0);
    return controllers[key];
  }

  /* ========================================================================
     2. Hero Platform Panorama Controller
     ======================================================================== */
  const HERO_DATA = {
    zh: [
      {
        route: '资产接入 → 系统连接中心',
        title: '系统连接中心：启用、授权与确认三权分离',
        desc: '通过手工 REST、选择性 OpenAPI 导入、远程 HTTP MCP 与受管 Custom Connector 纳管现有接口；员工仅可调用被授权的已发布工具版本。',
        facts: [
          ['接入协议', 'REST / OpenAPI / MCP'],
          ['凭据模式', '服务账号 / 用户 OAuth'],
          ['治理约束', 'Schema 校验 + 风险分级'],
          ['归属路由', '/admin/business-systems']
        ],
        composer: '核对华东区 Q3 超预算采购单，对照采购制度生成单条审批变更提案…',
        kbActive: false,
        dbActive: false
      },
      {
        route: '制度溯源 → 企业知识中心',
        title: '企业知识中心：库级权限管理与分轮补查',
        desc: '按部门维护制度与合同知识库，支持按任务指定知识库或文件范围；主条款命中后可自动针对例外条款发起定向补查，打开引用时实时复核权限。',
        facts: [
          ['检索引擎', '原生知识中心（可扩展引擎）'],
          ['范围控制', '全部允许 / 指定库 / 文件'],
          ['补查机制', 'Round 1 主条款 → Round 2 例外'],
          ['归属路由', '/workspace/knowledge']
        ],
        composer: '检索《采购预算变更管理办法》第 4.1 条及紧急保供例外细则，附原文出处…',
        kbActive: true,
        dbActive: false
      },
      {
        route: '口径分析 → 受控只读数据源',
        title: '受控数据源：可见表白名单、隐藏敏感列与沙箱交付',
        desc: '纳管 PostgreSQL、MySQL、Oracle 与上传 SQLite；隐藏敏感列不暴露给模型，经 AST 校验只读 SQL 后在沙箱输出图表、HTML 与 Excel 文件。',
        facts: [
          ['引擎覆盖', 'PG / MySQL / Oracle / SQLite'],
          ['安全检测', 'TLS verify-full · 只读校验'],
          ['口径绑定', '版本化业务说明 Markdown'],
          ['归属路由', '/workspace/data-sources']
        ],
        composer: '按财务既定口径统计华东区 Q3 采购预算偏差，输出对比图表与 Excel 汇总…',
        kbActive: false,
        dbActive: true
      },
      {
        route: '安全闭环 → 受控执行与组织协作',
        title: '受控执行与组织编排：提案冻结、确认审批与源端核验',
        desc: '任何已发布写操作在执行前先冻结提案，强制本人确认或跨人审批，通过幂等键防止重复写入并回查源端回执；复杂任务可升级至 /org 多岗位协同。',
        facts: [
          ['写门禁', '提案冻结 → 确认 → 审批 → 核验'],
          ['防重机制', 'Idempotency-Key + do_not_retry'],
          ['组织协作', '/org 数字岗位 + 阶段把关'],
          ['归属路由', '/workspace/chats & /org']
        ],
        composer: '已冻结 PO-2026-9001 预算调整提案，等待操作人确认并核验源端回执…',
        kbActive: true,
        dbActive: true
      }
    ],
    en: [
      {
        route: 'Onboard → System Connection Hub',
        title: 'System Connection Hub: Separation of Enablement, Grant & Confirm',
        desc: 'Manage existing APIs via manual REST, selective OpenAPI import, remote HTTP MCP, and managed Custom Connectors; employees invoke only authorized tool versions.',
        facts: [
          ['Protocols', 'REST / OpenAPI / MCP'],
          ['Credentials', 'Service Acct / User OAuth'],
          ['Guardrails', 'Schema Check + Risk Tiers'],
          ['Route', '/admin/business-systems']
        ],
        composer: 'Check over-budget East China Q3 POs against policy and draft a single budget adjustment proposal…',
        kbActive: false,
        dbActive: false
      },
      {
        route: 'Citations → Knowledge Center',
        title: 'Enterprise Knowledge Center: KB-Level ACL & Multi-Round Search',
        desc: 'Maintain department policy and contract KBs with task-level KB or file scoping; automatically run targeted Round-2 lookups for exceptions and check permissions before opening citations.',
        facts: [
          ['Engine', 'Native Knowledge Hub (Extensible)'],
          ['Scope Control', 'All Permitted / KB / Files'],
          ['Supplement', 'Round 1 Clause → Round 2 Exception'],
          ['Route', '/workspace/knowledge']
        ],
        composer: 'Retrieve Procurement Budget Policy §4.1 and urgent-supply exception rules with source citations…',
        kbActive: true,
        dbActive: false
      },
      {
        route: 'Analytics → Read-Only Data Sources',
        title: 'Controlled Data Sources: Table Allowlists, Masking & Sandbox Exports',
        desc: 'Connect PostgreSQL, MySQL, Oracle, and SQLite snapshots; hide sensitive columns from model context, AST-validate read-only SQL, and deliver charts, HTML, and Excel from sandbox.',
        facts: [
          ['Engines', 'PG / MySQL / Oracle / SQLite'],
          ['Security', 'TLS verify-full · Read-Only'],
          ['Metrics', 'Versioned Markdown Specs'],
          ['Route', '/workspace/data-sources']
        ],
        composer: 'Compute East China Q3 procurement variance using Finance specs and export charts + Excel summary…',
        kbActive: false,
        dbActive: true
      },
      {
        route: 'Governed Loop → Execution & /org',
        title: 'Controlled Execution & /org: Frozen Proposals, Approval & Verification',
        desc: 'Freeze every write proposal before execution, enforce confirmation or cross-person approval, send with Idempotency-Key and post-write verification, or escalate complex work to /org.',
        facts: [
          ['Write Gate', 'Freeze → Confirm → Approve → Verify'],
          ['Dedup Guard', 'Idempotency-Key + do_not_retry'],
          ['Org Space', '/org Digital Roles + Stage Gates'],
          ['Route', '/workspace/chats & /org']
        ],
        composer: 'Frozen budget adjustment proposal for PO-2026-9001 awaiting operator confirmation & verification…',
        kbActive: true,
        dbActive: true
      }
    ]
  };

  const heroPillarBtns = $$('[data-hero-pillar]');
  const heroNodes = $$('[data-hero-node]');
  const heroConns = $$('[data-hero-conn]');
  const heroNavItems = $$('[data-hero-nav]');
  const heroInspTitle = $('#hero-insp-title');
  const heroInspDesc = $('#hero-insp-desc');
  const heroInspFacts = $('#hero-insp-facts');
  const heroRouteTag = $('#hero-active-route');
  const heroComposerText = $('#hero-composer-text');
  const heroChipKb = $('#hero-chip-kb');
  const heroChipDb = $('#hero-chip-db');

  const heroCtrl = registerShowcase('hero', 4, (idx) => {
    const item = HERO_DATA[currentLang][idx];
    heroPillarBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === idx));
      btn.tabIndex = i === idx ? 0 : -1;
    });
    heroNodes.forEach((node, i) => {
      node.classList.toggle('is-active-node', i === idx);
      node.classList.toggle('is-done', i < idx);
    });
    heroConns.forEach((conn, i) => {
      conn.classList.toggle('is-lit', i < idx);
    });
    heroNavItems.forEach((nav) => {
      const target = Number(nav.getAttribute('data-hero-nav'));
      nav.classList.toggle('is-active', target === idx);
    });
    if (heroRouteTag) heroRouteTag.textContent = item.route;
    if (heroInspTitle) heroInspTitle.textContent = item.title;
    if (heroInspDesc) heroInspDesc.textContent = item.desc;
    if (heroComposerText) heroComposerText.textContent = item.composer;
    if (heroChipKb) heroChipKb.classList.toggle('composer-chip--active', item.kbActive);
    if (heroChipDb) heroChipDb.classList.toggle('composer-chip--active', item.dbActive);
    if (heroInspFacts) {
      heroInspFacts.innerHTML = item.facts
        .map(([k, v]) => `<div class="pano-fact"><span>${k}</span><strong>${v}</strong></div>`)
        .join('');
    }
  });

  heroPillarBtns.forEach((btn, i) => btn.addEventListener('click', () => heroCtrl.goTo(i, true)));
  heroNodes.forEach((node, i) => node.addEventListener('click', () => heroCtrl.goTo(i, true)));
  attachTablistKeys($('.hero-pillar-tabs'), heroPillarBtns, (idx, manual) => heroCtrl.goTo(idx, manual));
  $('#hero-replay')?.addEventListener('click', () => heroCtrl.replay());
  langListeners.push(() => heroCtrl.refresh());

  /* ========================================================================
     3. Chapter 01: Business System Connection Hub (/workspace/admin/business-systems)
     ======================================================================== */
  const SYS_STATUS_LABELS = {
    zh: [
      '连接管理 · 健康探测正常',
      'API / Operation · 已勾选 3 / 42 端点',
      '业务能力 / Tool · v1.2 已发布',
      '用户 Tool 授权 · 14 位成员可用'
    ],
    en: [
      'Connections · Health Probe OK',
      'API / Operations · 3 / 42 Selected',
      'Business Tool · v1.2 Published',
      'User Grants · 14 Members Ready'
    ]
  };

  const sysStepBtns = $$('[data-stepper="systems"] .step-pill');
  const sysSubnavItems = $$('[data-sys-subnav]');
  const sysTopbarStatus = $('#sys-topbar-status');

  const sysCtrl = registerShowcase('systems', 4, (idx) => {
    sysStepBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === idx));
      btn.tabIndex = i === idx ? 0 : -1;
    });
    for (let i = 0; i < 4; i += 1) {
      const panel = $(`[data-panel="systems-${i}"]`);
      if (panel) panel.hidden = i !== idx;
    }
    sysSubnavItems.forEach((item) => {
      const target = Number(item.getAttribute('data-sys-subnav'));
      item.classList.toggle('is-active-node', target === idx);
    });
    if (sysTopbarStatus) sysTopbarStatus.textContent = SYS_STATUS_LABELS[currentLang][idx];
  });

  sysStepBtns.forEach((btn, i) => btn.addEventListener('click', () => sysCtrl.goTo(i, true)));
  sysSubnavItems.forEach((item) => {
    item.style.cursor = 'pointer';
    item.addEventListener('click', () => sysCtrl.goTo(Number(item.getAttribute('data-sys-subnav')), true));
  });
  attachTablistKeys($('[data-stepper="systems"]'), sysStepBtns, (idx, manual) => sysCtrl.goTo(idx, manual));
  $('[data-replay="systems"]')?.addEventListener('click', () => sysCtrl.replay());
  langListeners.push(() => sysCtrl.refresh());

  /* ========================================================================
     4. Chapter 02: Knowledge Center (/workspace/knowledge)
     ======================================================================== */
  const KB_ROUND_LABELS = {
    zh: [
      'Step 01 · 成员库与权限视图',
      'Step 02 · 已锁定任务检索范围',
      'Step 03 · 已触发第 2 轮例外补查',
      'Step 04 · 原文抽屉权限复核通过'
    ],
    en: [
      'Step 01 · Member KBs & ACL View',
      'Step 02 · Task Scope Locked',
      'Step 03 · Round-2 Exception Lookup',
      'Step 04 · Citation ACL Verified'
    ]
  };

  const KB_SCOPES = {
    zh: {
      all: {
        label: '当前：全部允许知识库',
        desc: '在账号有权的 3 个部门知识库中联合检索，未授权保密库由服务端自动剔除。'
      },
      selected: {
        label: '当前：指定知识库',
        desc: '已锁定「采购与供应商合规制度库」，避免跨部门草稿文档干扰检索命中。'
      },
      file: {
        label: '当前：指定文件',
        desc: '仅检索《采购预算变更管理办法 v3.2.pdf》与《例外豁免细则.pdf》，精准定位条款。'
      }
    },
    en: {
      all: {
        label: 'Scope: All Permitted KBs',
        desc: 'Searches across all 3 authorized department KBs while excluding restricted KBs server-side.'
      },
      selected: {
        label: 'Scope: Selected KB',
        desc: 'Locked to "Procurement & Supplier Compliance KB" to avoid noise from unrelated department drafts.'
      },
      file: {
        label: 'Scope: Specific Files',
        desc: 'Targets only Procurement_Budget_Policy_v3.2.pdf and Exception_Rules.pdf for pinpoint clause citations.'
      }
    }
  };

  let activeKbScope = 'selected';
  const kbStepBtns = $$('[data-stepper="knowledge"] .step-pill');
  const kbFocusNodes = $$('[data-kb-focus]');
  const kbTabs = $$('[data-kb-tab]');
  const kbRoundStatus = $('#kb-round-status');
  const kbScopeBtns = $$('[data-kb-scope]');
  const kbScopeLabel = $('#kb-scope-label');
  const kbScopeDesc = $('#kb-scope-desc');

  function renderKbScope() {
    const cfg = KB_SCOPES[currentLang][activeKbScope];
    if (!cfg) return;
    kbScopeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-kb-scope') === activeKbScope)));
    if (kbScopeLabel) kbScopeLabel.textContent = cfg.label;
    if (kbScopeDesc) kbScopeDesc.textContent = cfg.desc;
  }

  const kbCtrl = registerShowcase('knowledge', 4, (idx) => {
    kbStepBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === idx));
      btn.tabIndex = i === idx ? 0 : -1;
    });
    kbFocusNodes.forEach((node) => {
      const target = Number(node.getAttribute('data-kb-focus'));
      node.classList.toggle('is-active-node', target === idx);
      node.classList.toggle('is-done', target < idx);
    });
    kbTabs.forEach((tab, i) => {
      tab.classList.toggle('is-active', idx === 0 ? i === 0 : i === 1);
    });
    if (kbRoundStatus) kbRoundStatus.textContent = KB_ROUND_LABELS[currentLang][idx];
  });

  kbStepBtns.forEach((btn, i) => btn.addEventListener('click', () => kbCtrl.goTo(i, true)));
  attachTablistKeys($('[data-stepper="knowledge"]'), kbStepBtns, (idx, manual) => kbCtrl.goTo(idx, manual));
  $('[data-replay="knowledge"]')?.addEventListener('click', () => kbCtrl.replay());

  kbScopeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeKbScope = btn.getAttribute('data-kb-scope') || 'selected';
      renderKbScope();
      kbCtrl.goTo(1, true);
    });
  });

  renderKbScope();
  langListeners.push(() => {
    kbCtrl.refresh();
    renderKbScope();
  });

  /* ========================================================================
     5. Chapter 03: Controlled Data Sources & Read-only Analytics
     ======================================================================== */
  const dataStepBtns = $$('[data-stepper="data"] .step-pill');
  const dataCtrl = registerShowcase('data', 4, (idx) => {
    dataStepBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === idx));
      btn.tabIndex = i === idx ? 0 : -1;
    });
    for (let i = 0; i < 4; i += 1) {
      const panel = $(`[data-panel="data-${i}"]`);
      if (panel) panel.hidden = i !== idx;
    }
  });

  dataStepBtns.forEach((btn, i) => btn.addEventListener('click', () => dataCtrl.goTo(i, true)));
  attachTablistKeys($('[data-stepper="data"]'), dataStepBtns, (idx, manual) => dataCtrl.goTo(idx, manual));
  $('[data-replay="data"]')?.addEventListener('click', () => dataCtrl.replay());

  /* ========================================================================
     6. Chapter 04: Controlled Execution & Governance Theater (HARD GATE)
        NEVER auto-executes! Requires explicit user click. Fully bilingual.
     ======================================================================== */
  const govState = {
    mode: 'personal', // 'personal' | 'approval'
    outcome: 'verified', // 'verified' | 'timeout' | 'conflict'
    phase: 'awaiting', // 'awaiting' | 'executing' | 'done' | 'rejected'
    timer: null
  };

  const govEls = {
    routePill: $('#gov-route-pill'),
    headerBadge: $('#gov-header-badge'),
    navChat: $('#gov-nav-chat'),
    navActivity: $('#gov-nav-activity'),
    modeBtns: $$('[data-gov-mode]'),
    outcomeBtns: $$('[data-gov-outcome]'),
    stageProposal: $('#gov-stage-proposal'),
    stageConfirm: $('#gov-stage-confirm'),
    stageApprove: $('#gov-stage-approve'),
    approveLabel: $('#gov-approve-label'),
    stageExec: $('#gov-stage-exec'),
    line1: $('#gov-line-1'),
    line2: $('#gov-line-2'),
    line3: $('#gov-line-3'),
    propTitle: $('#gov-prop-title'),
    propActor: $('#gov-prop-actor'),
    diffAmount: $('#gov-diff-amount'),
    diffNote: $('#gov-diff-note'),
    confirmBtn: $('#gov-confirm-btn'),
    rejectBtn: $('#gov-reject-btn'),
    resetBtn: $('#gov-reset-btn'),
    statusBanner: $('#gov-status-banner'),
    statusTitle: $('#gov-status-title'),
    statusDetail: $('#gov-status-detail'),
    auditBadge: $('#gov-audit-badge'),
    auditTimeline: $('#gov-audit-timeline'),
    receiptBox: $('#gov-receipt-box'),
    bottomCopy: $('#gov-bottom-copy'),
    bottomPill: $('#gov-bottom-pill')
  };

  function clearGovTimer() {
    if (govState.timer) {
      window.clearTimeout(govState.timer);
      govState.timer = null;
    }
  }

  function resetNodeClasses(el) {
    if (!el) return;
    el.classList.remove('is-done', 'is-active-node', 'is-warn', 'is-danger', 'is-skipped');
  }

  function renderAuditEntries(entries) {
    if (!govEls.auditTimeline) return;
    govEls.auditTimeline.innerHTML = entries
      .map(
        (e) =>
          `<div class="audit-entry ${e.tone || ''}">` +
          `<div class="audit-entry-top"><strong>${e.title}</strong><span>${e.time}</span></div>` +
          `<p>${e.body}</p></div>`
      )
      .join('');
  }

  function setBannerTone(tone, title, detail) {
    govEls.statusBanner.classList.remove('is-success', 'is-warn', 'is-danger');
    if (tone) govEls.statusBanner.classList.add(tone);
    govEls.statusTitle.textContent = title;
    govEls.statusDetail.textContent = detail;
  }

  function setHeaderBadge(className, text) {
    govEls.headerBadge.className = `ui-tag ${className}`;
    govEls.headerBadge.textContent = text;
  }

  function renderGovernance() {
    const isApproval = govState.mode === 'approval';
    const isEn = currentLang === 'en';
    const isAwaiting = govState.phase === 'awaiting';

    govEls.modeBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-gov-mode') === govState.mode));
    });
    govEls.outcomeBtns.forEach((btn) => {
      btn.disabled = !isAwaiting;
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-gov-outcome') === govState.outcome));
    });

    govEls.navChat?.classList.toggle('is-active', !isApproval);
    govEls.navActivity?.classList.toggle('is-active', isApproval);
    govEls.routePill.textContent = isApproval ? '/workspace/business-activity' : '/workspace/chats';

    govEls.approveLabel.textContent = isApproval
      ? t('3. 审批（待跨人审批）', '3. Approval (Cross-Person)')
      : t('3. 审批（本策略免跨人）', '3. Approval (Skipped)');

    govEls.propTitle.textContent = isApproval
      ? t('待我审批 · 超 10 万单条预算调整（PO-2026-9001）', 'Pending My Approval · Single Budget Adjustment > ¥100K (PO-2026-9001)')
      : t('冻结写入提案 · 更新采购单预算额度（PO-2026-9001）', 'Frozen Write Proposal · Update PO Budget Limit (PO-2026-9001)');

    govEls.propActor.textContent = isApproval
      ? t('发起人：lin.zhiwei（已确认） · 待审批：zhou.mingyuan', 'Initiator: lin.zhiwei (Confirmed) · Approver: zhou.mingyuan')
      : t('发起人：lin.zhiwei（本人确认）', 'Initiator: lin.zhiwei (Self Confirm)');

    govEls.diffAmount.textContent = isApproval
      ? t('¥138,000.00（触发跨人审批）', '¥138,000.00 (Triggers Cross-Person Approval)')
      : '¥94,500.00';

    govEls.diffNote.textContent = isApproval
      ? t('华东区紧急保供增补（超过 ¥100,000 须财务跨人审批）', 'East China urgent supply uplift (> ¥100K requires Finance approval)')
      : t('华东区紧急保供增补（附 §4.1 口径）', 'East China urgent supply uplift (Policy §4.1 cited)');

    govEls.confirmBtn.textContent = isApproval ? t('批准', 'Approve') : t('确认提交', 'Confirm & Submit');
    govEls.rejectBtn.textContent = isApproval ? t('拒绝', 'Reject') : t('取消', 'Cancel');
    govEls.confirmBtn.disabled = !isAwaiting;
    govEls.rejectBtn.disabled = !isAwaiting;

    govEls.bottomCopy.textContent = isApproval
      ? t('审批上下文：支持在审批弹窗内查看原始对话来源与只读字段快照。', 'Approval context: reviewers can inspect the originating chat and read-only field snapshot.')
      : t('提示：如金额或原因有误，请点击「取消」并在对话中重新发起提案。', 'Tip: if amount or reason needs changes, click "Cancel" and generate a fresh proposal in chat.');
    govEls.bottomPill.textContent = isApproval
      ? t('待我审批队列', 'Pending Approval Queue')
      : t('对话上下文已绑定', 'Chat Context Bound');

    [govEls.stageProposal, govEls.stageConfirm, govEls.stageApprove, govEls.stageExec].forEach(resetNodeClasses);
    govEls.stageProposal.classList.add('is-done');
    govEls.line1.classList.add('is-lit');

    if (govState.phase === 'awaiting') {
      setHeaderBadge(
        'ui-tag--warn',
        isApproval
          ? t('硬门禁暂停 · 等待跨人审批', 'Hard Gate Paused · Awaiting Approval')
          : t('硬门禁暂停 · 等待本人确认', 'Hard Gate Paused · Awaiting Confirmation')
      );
      if (isApproval) {
        govEls.stageConfirm.classList.add('is-done');
        govEls.line2.classList.add('is-lit');
        govEls.stageApprove.classList.add('is-active-node');
        govEls.line3.classList.remove('is-lit');
      } else {
        govEls.stageConfirm.classList.add('is-active-node');
        govEls.line2.classList.remove('is-lit');
        govEls.stageApprove.classList.add('is-skipped');
        govEls.line3.classList.remove('is-lit');
      }

      setBannerTone(
        '',
        isApproval
          ? t('等待审批 · 发起人已完成本人确认，等待跨人审批人决策', 'Awaiting Approval · Initiator confirmed; waiting for cross-person approver')
          : t('等待确认 · 提案已冻结，尚未向源系统发送任何写请求', 'Awaiting Confirmation · Proposal frozen; zero write requests sent to source'),
        isApproval
          ? t(
              '此调整金额超过 10 万元阈值，已进入 /workspace/business-activity 待我审批队列。请点击「批准」执行核验，或点击「拒绝」驳回。',
              'This adjustment exceeds the ¥100K policy threshold and is queued in /workspace/business-activity. Click "Approve" to run two-phase verification, or "Reject" to terminate.'
            )
          : t(
              '本演示严格遵循硬门禁机制，不会自动执行。请点击「确认提交」体验两阶段幂等核验，或点击「取消」终止提案。',
              'This demo enforces a strict hard gate and never auto-executes. Click "Confirm & Submit" to run idempotent two-phase verification, or "Cancel" to abort.'
            )
      );

      govEls.auditBadge.textContent = isApproval ? 'PENDING_APPROVAL' : 'PENDING_CONFIRM';
      govEls.auditBadge.className = 'ui-tag ui-tag--warn mono';

      renderAuditEntries(
        isApproval
          ? [
              {
                title: t('提案已冻结（快照上锁）', 'Proposal Frozen (Snapshot Locked)'),
                time: '14:30:04',
                body: t('已校验源端 etag=v7-8a91c，金额 ¥138,000.00 命中跨人审批策略。', 'Validated source etag=v7-8a91c; ¥138,000.00 matched cross-person approval policy.')
              },
              {
                title: t('发起人本人已确认', 'Initiator Self-Confirmed'),
                time: '14:30:19',
                body: t('lin.zhiwei 已显式确认冻结字段，自动路由至财务审核组。', 'lin.zhiwei explicitly confirmed frozen fields; routed to Finance Review.'),
                tone: 'is-success'
              },
              {
                title: t('等待跨人审批（非发起人）', 'Awaiting Non-Initiator Approval'),
                time: '14:30:20',
                body: t('服务端禁止发起人自审，阻塞执行直到授权审批人点击批准。', 'Server prohibits self-approval and blocks execution until an authorized approver clicks Approve.')
              }
            ]
          : [
              {
                title: t('提案已冻结（快照上锁）', 'Proposal Frozen (Snapshot Locked)'),
                time: '14:30:04',
                body: t('已校验操作人权限与源端 etag=v7-8a91c，冻结提交字段等待确认。', 'Verified operator permissions & source etag=v7-8a91c; payload frozen awaiting confirmation.')
              },
              {
                title: t('等待本人确认', 'Awaiting Operator Confirmation'),
                time: '14:30:05',
                body: t('会话自动模式不豁免写入门禁，服务端阻塞执行直到显式确认。', 'Chat Auto Mode never waives write gates; server blocks execution until explicit click.')
              }
            ]
      );

      govEls.receiptBox.innerHTML = isEn
        ? '<div>receipt_id: — (pending verification)</div><div>do_not_retry: false</div><div>source_verified: pending</div>'
        : '<div>receipt_id: —（待核验）</div><div>do_not_retry: false</div><div>source_verified: pending</div>';
      return;
    }

    if (govState.phase === 'executing') {
      govEls.stageConfirm.classList.add('is-done');
      govEls.line2.classList.add('is-lit');
      govEls.stageApprove.classList.add(isApproval ? 'is-done' : 'is-skipped');
      govEls.line3.classList.add('is-lit');
      govEls.stageExec.classList.add('is-active-node');

      setHeaderBadge('ui-tag--violet', t('阶段 1/2 · 请求已发出，正在核验', 'Phase 1/2 · Executing & Verifying'));
      setBannerTone(
        '',
        t('请求已发出（Executing）· 正在等待源端响应并执行只读回查核验…', 'Executing · Request dispatched; awaiting source response & read-back check…'),
        t('已锁定本次冻结提案与幂等键 prp_9001_f8a2，执行期间禁止重复提交。', 'Proposal locked with Idempotency-Key prp_9001_f8a2; duplicate submission blocked.')
      );
      govEls.auditBadge.textContent = 'EXECUTING';
      govEls.auditBadge.className = 'ui-tag ui-tag--violet mono';
      renderAuditEntries([
        {
          title: isApproval ? t('跨人审批已批准', 'Cross-Person Approval Granted') : t('本人确认已提交', 'Operator Confirmation Signed'),
          time: '14:31:02',
          body: t('已校验提案未过期，开始执行受控写入。', 'Verified proposal TTL valid; dispatching controlled write.'),
          tone: 'is-success'
        },
        {
          title: t('请求已发出（携带幂等键）', 'Write Dispatched (Idempotency-Key)'),
          time: '14:31:03',
          body: t('POST /orders/PO-2026-9001/budget-adjust 等待源系统确认…', 'POST /orders/PO-2026-9001/budget-adjust awaiting source acknowledgment…')
        }
      ]);
      return;
    }

    if (govState.phase === 'done') {
      govEls.stageConfirm.classList.add('is-done');
      govEls.line2.classList.add('is-lit');
      govEls.stageApprove.classList.add(isApproval ? 'is-done' : 'is-skipped');
      govEls.line3.classList.add('is-lit');

      if (govState.outcome === 'verified') {
        govEls.stageExec.classList.add('is-done');
        setHeaderBadge('ui-tag--success', t('已核验 · 回执 PO-2026-9001', 'Verified · Receipt PO-2026-9001'));
        setBannerTone(
          'is-success',
          t('已核验（Verified）· 源端回执 PO-2026-9001 已确认落库', 'Verified · Source receipt PO-2026-9001 confirmed persisted'),
          t(
            '两阶段执行完成：写入请求已携带 Idempotency-Key 发送，服务端已通过只读回查确认源端最新值与冻结提案完全一致，并标记 do_not_retry=true 防止重复提交。',
            'Two-phase execution succeeded: dispatched with Idempotency-Key, reconciled via post-write read-only GET matching frozen fields, and locked with do_not_retry=true.'
          )
        );
        govEls.auditBadge.textContent = 'VERIFIED';
        govEls.auditBadge.className = 'ui-tag ui-tag--success mono';
        renderAuditEntries([
          {
            title: isApproval ? t('跨人审批已批准（zhou.mingyuan）', 'Approved by zhou.mingyuan') : t('本人确认已签名（lin.zhiwei）', 'Confirmed by lin.zhiwei'),
            time: '14:31:02',
            body: t('门禁放行，携带幂等键 prp_9001_f8a2 调用 ProcureFlow 写入接口。', 'Gate released; invoked ProcureFlow write API with idempotency key prp_9001_f8a2.'),
            tone: 'is-success'
          },
          {
            title: t('阶段 1：请求已发出（Executing）', 'Phase 1: Dispatched (Executing)'),
            time: '14:31:03',
            body: t('源系统返回 200 OK，受理单号 PO-2026-9001，已锁定防重发标记。', 'Source returned 200 OK with record PO-2026-9001; retry-prevention lock set.')
          },
          {
            title: t('阶段 2：源端回查核验通过（Verified）', 'Phase 2: Source Reconciled (Verified)'),
            time: '14:31:04',
            body: t('GET /orders/PO-2026-9001 核对最新预算字段与提案快照一致，审计归档完成。', 'GET /orders/PO-2026-9001 matched frozen snapshot fields; audit log finalized.'),
            tone: 'is-success'
          }
        ]);
        govEls.receiptBox.innerHTML =
          '<div>receipt_id: <strong>PO-2026-9001</strong></div><div>do_not_retry: <strong>true</strong></div><div>source_verified: <strong>verified</strong></div>';
      } else if (govState.outcome === 'timeout') {
        govEls.stageExec.classList.add('is-warn');
        setHeaderBadge('ui-tag--warn', t('待核验 · 禁止自动重发', 'Pending Check · Auto-Retry Blocked'));
        setBannerTone(
          'is-warn',
          t('源端超时 · 待核验（Pending Reconciliation）', 'Source Timeout · Pending Reconciliation'),
          t(
            '请求已发出但结果未知，系统禁止自动重发，请先核对源端记录。已持久化 do_not_retry=true 与幂等键，避免产生重复采购变更。',
            'Request was dispatched but response timed out. Auto-retry is strictly blocked (do_not_retry=true) to prevent duplicate business mutations—please reconcile on the source system first.'
          )
        );
        govEls.auditBadge.textContent = 'PENDING_RECONCILE';
        govEls.auditBadge.className = 'ui-tag ui-tag--warn mono';
        renderAuditEntries([
          {
            title: isApproval ? t('跨人审批已批准（zhou.mingyuan）', 'Approved by zhou.mingyuan') : t('本人确认已签名（lin.zhiwei）', 'Confirmed by lin.zhiwei'),
            time: '14:31:02',
            body: t('门禁放行，已向源系统发出写请求（idem: prp_9001_f8a2）。', 'Gate released; write request dispatched (idem: prp_9001_f8a2).'),
            tone: 'is-success'
          },
          {
            title: t('源端响应超时（Read Timeout）', 'Source Read Timeout'),
            time: '14:31:12',
            body: t('请求已发出但结果未知，系统禁止自动重发，请先核对源端记录。', 'Outcome unknown; system persisted do_not_retry=true and requires source reconciliation.'),
            tone: 'is-warn'
          }
        ]);
        govEls.receiptBox.innerHTML =
          '<div>receipt_id: pending_check</div><div>do_not_retry: <strong>true</strong></div><div>source_verified: <strong>unknown_timeout</strong></div>';
      } else {
        govEls.stageExec.classList.add('is-danger');
        setHeaderBadge('ui-tag--danger', t('写入已拒绝 · 源端版本冲突', 'Rejected · Source Version Conflict'));
        setBannerTone(
          'is-danger',
          t('源端版本冲突（409 Conflict）· 写入已被安全拒绝', 'Source Version Conflict (409) · Write Safely Rejected'),
          t(
            '记录已被他人修改（源端最新 etag=v8-2d04b ≠ 冻结快照 v7-8a91c），写入被拒绝，请读取最新记录重新发起提案。',
            'Record was modified concurrently (source etag=v8-2d04b ≠ frozen v7-8a91c). Write rejected safely—reload the latest record to draft a new proposal.'
          )
        );
        govEls.auditBadge.textContent = 'CONFLICT_REJECTED';
        govEls.auditBadge.className = 'ui-tag ui-tag--danger mono';
        renderAuditEntries([
          {
            title: isApproval ? t('跨人审批已批准（zhou.mingyuan）', 'Approved by zhou.mingyuan') : t('本人确认已签名（lin.zhiwei）', 'Confirmed by lin.zhiwei'),
            time: '14:31:02',
            body: t('门禁放行，携带乐观锁 etag=v7-8a91c 请求源系统。', 'Gate released; sent optimistic lock etag=v7-8a91c to source API.')
          },
          {
            title: t('源端返回 409 版本冲突', 'Source Returned 409 Conflict'),
            time: '14:31:03',
            body: t('记录已被他人修改，写入被拒绝，请读取最新记录重新发起提案。', 'Concurrent edit detected; write aborted with zero stale overwrite.'),
            tone: 'is-danger'
          }
        ]);
        govEls.receiptBox.innerHTML =
          '<div>receipt_id: rejected_etag_mismatch</div><div>do_not_retry: <strong>true</strong></div><div>source_verified: <strong>conflict_409</strong></div>';
      }
      return;
    }

    // phase === 'rejected'
    if (isApproval) {
      govEls.stageConfirm.classList.add('is-done');
      govEls.line2.classList.add('is-lit');
      govEls.stageApprove.classList.add('is-danger');
      govEls.line3.classList.remove('is-lit');
    } else {
      govEls.stageConfirm.classList.add('is-danger');
      govEls.line2.classList.remove('is-lit');
      govEls.stageApprove.classList.add('is-skipped');
      govEls.line3.classList.remove('is-lit');
    }

    setHeaderBadge(
      'ui-tag--danger',
      isApproval ? t('已驳回 · 终态锁定', 'Rejected · Terminal Lock') : t('已取消 · 终态锁定', 'Cancelled · Terminal Lock')
    );
    setBannerTone(
      'is-danger',
      isApproval
        ? t('审批已拒绝（Rejected）· 未向源系统发送任何写请求', 'Approval Rejected · Zero write requests sent to source')
        : t('提案已取消（Cancelled）· 未向源系统发送任何写请求', 'Proposal Cancelled · Zero write requests sent to source'),
      t(
        '当前提案已进入不可恢复终态，操作按钮已锁定。如需重新体验流程，请点击右上角「重新演示」。',
        'This proposal has entered an irreversible terminal state and action controls are locked. Click "Reset Demo" above to start fresh.'
      )
    );
    govEls.auditBadge.textContent = isApproval ? 'REJECTED' : 'CANCELLED';
    govEls.auditBadge.className = 'ui-tag ui-tag--danger mono';
    renderAuditEntries([
      {
        title: t('提案已冻结', 'Proposal Frozen'),
        time: '14:30:04',
        body: t('已完成只读快照冻结。', 'Read-only field snapshot locked.')
      },
      {
        title: isApproval ? t('审批人已拒绝该提案', 'Approver Rejected Proposal') : t('操作人已主动取消该提案', 'Operator Cancelled Proposal'),
        time: '14:30:48',
        body: t('提案标记为终态关闭，未产生任何源系统副作用。', 'Marked terminal; zero side effects produced in the source system.'),
        tone: 'is-danger'
      }
    ]);
    govEls.receiptBox.innerHTML = isEn
      ? '<div>receipt_id: none (source not called)</div><div>do_not_retry: true</div><div>source_verified: aborted_by_human</div>'
      : '<div>receipt_id: none（未调用源端）</div><div>do_not_retry: true</div><div>source_verified: aborted_by_human</div>';
  }

  function resetGovernance() {
    clearGovTimer();
    govState.phase = 'awaiting';
    renderGovernance();
  }

  function handleGovernanceConfirm() {
    if (govState.phase !== 'awaiting') return;
    govState.phase = 'executing';
    renderGovernance();
    if (isReducedMotion()) {
      govState.phase = 'done';
      renderGovernance();
    } else {
      govState.timer = window.setTimeout(() => {
        govState.phase = 'done';
        renderGovernance();
      }, 900);
    }
  }

  function handleGovernanceReject() {
    if (govState.phase !== 'awaiting') return;
    clearGovTimer();
    govState.phase = 'rejected';
    renderGovernance();
  }

  govEls.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      govState.mode = btn.getAttribute('data-gov-mode');
      resetGovernance();
    });
  });

  govEls.outcomeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (govState.phase !== 'awaiting') return;
      govState.outcome = btn.getAttribute('data-gov-outcome');
      govEls.outcomeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    });
  });

  govEls.confirmBtn?.addEventListener('click', handleGovernanceConfirm);
  govEls.rejectBtn?.addEventListener('click', handleGovernanceReject);
  govEls.resetBtn?.addEventListener('click', resetGovernance);
  resetGovernance();
  langListeners.push(renderGovernance);

  /* ========================================================================
     7. Chapter 05: Intelligent Organization Space (/org) — Fully Bilingual
     ======================================================================== */
  const ORG_META = [
    {
      route: '/org/tasks/q3-cost-review',
      nav: 'task',
      tokenText: '1.9M / 10M',
      tokenPct: '19%',
      railBadge: { zh: '3 岗位并发中', en: '3 Roles Running' },
      crumbs: ['is-done', 'is-active-node', '']
    },
    {
      route: '/org/tasks/q3-cost-review/gate-2',
      nav: 'task',
      tokenText: '2.1M / 10M',
      tokenPct: '21%',
      railBadge: { zh: '待决策门禁', en: 'Gate Pending' },
      crumbs: ['is-done', 'is-active-node', '']
    },
    {
      route: '/org/tasks/q3-cost-review/deliverable',
      nav: 'task',
      tokenText: '2.4M / 10M',
      tokenPct: '24%',
      railBadge: { zh: '已验收归档', en: 'Accepted' },
      crumbs: ['is-done', 'is-done', 'is-active-node']
    },
    {
      route: '/org/evolution/skill-diff',
      nav: 'evolve',
      tokenText: '2.5M / 10M',
      tokenPct: '25%',
      railBadge: { zh: '复盘与进化', en: 'Skill Evolution' },
      crumbs: ['is-done', 'is-done', 'is-done']
    }
  ];

  const orgState = {
    gateReworked: false,
    skillPublished: false,
    interjectCount: 0,
    interjectFlash: false,
    auditEvents: [
      {
        zh: ['Stage 1 调研完成', '09:18', '3 份角色回执已提交至共享交付目录，等待 Stage 2 交叉校验。'],
        en: ['Stage 1 Research Complete', '09:18', '3 role briefs submitted to the shared workspace awaiting Stage 2 alignment.'],
        tone: 'is-success'
      },
      {
        zh: ['任务已启动（预算上限 10M）', '09:12', '已分派采购分析岗、合规审阅岗、财务测算岗并行启动调研。'],
        en: ['Task Started (10M Budget Cap)', '09:12', 'Dispatched Procurement, Compliance, and Finance roles in parallel.'],
        tone: ''
      }
    ]
  };

  const orgStepBtns = $$('[data-stepper="org"] .step-pill');
  const orgNavItems = $$('[data-org-nav]');
  const orgRoutePill = $('#org-route-pill');
  const orgTokenFill = $('#org-token-fill');
  const orgTokenText = $('#org-token-text');
  const orgRailBadge = $('#org-rail-badge');
  const orgAuditList = $('#org-audit-list');
  const orgCrumbs = [$('#org-crumb-1'), $('#org-crumb-2'), $('#org-crumb-3')];
  const orgReworkBtn = $('#org-rework-btn');
  const orgPassBtn = $('#org-pass-btn');
  const orgGateBadge = $('#org-gate-badge');
  const orgGateCopy = $('#org-gate-copy');
  const orgPublishBtn = $('#org-publish-skill-btn');
  const orgSkillStatus = $('#org-skill-status');
  const orgSkillNote = $('#org-skill-note');
  const orgInterjectBtn = $('#org-interject-btn');

  function renderOrgInteractiveState() {
    if (orgAuditList) {
      orgAuditList.innerHTML = orgState.auditEvents
        .slice(0, 4)
        .map((ev) => {
          const [title, time, body] = ev[currentLang];
          return `<div class="audit-entry ${ev.tone || ''}"><div class="audit-entry-top"><strong>${title}</strong><span>${time}</span></div><p>${body}</p></div>`;
        })
        .join('');
    }

    if (orgGateBadge && orgGateCopy) {
      if (orgState.gateReworked) {
        orgGateBadge.className = 'ui-tag ui-tag--violet';
        orgGateBadge.textContent = t('已单步打回采购岗', 'Rework Sent to Procurement');
        orgGateCopy.textContent = t(
          '已仅向「采购分析岗」下发受控返工指令，要求按财务「入账日期」重算华东区 Q3 支出；合规与财务既有成果保持冻结不重跑。',
          'Dispatched targeted rework solely to Procurement Analyst to recalculate Q3 East China spend by Finance posting date; Compliance & Finance outputs remain preserved.'
        );
      } else {
        orgGateBadge.className = 'ui-tag ui-tag--warn';
        orgGateBadge.textContent = t('待决策门禁', 'Decision Gate Pending');
        orgGateCopy.textContent = t(
          '采购分析岗按「下单日期」统计 Q3 支出，财务测算岗按「入账日期」统计，建议先统一口径再汇总最终建议书。',
          'Procurement grouped Q3 spend by order date while Finance used posting date. Align definitions before compiling the final brief.'
        );
      }
    }

    if (orgPublishBtn && orgSkillStatus && orgSkillNote) {
      if (orgState.skillPublished) {
        orgPublishBtn.disabled = true;
        orgPublishBtn.textContent = t('已发布至组织能力库（v1.3）', 'Published to Org Library (v1.3)');
        orgSkillStatus.className = 'ui-tag ui-tag--success';
        orgSkillStatus.textContent = t('审核通过 · v1.3 已发布', 'Approved · v1.3 Published');
        orgSkillNote.textContent = t(
          '本次核验规则已沉淀为团队共享 Skill，新任务将自动加载。',
          'Validation rules have been saved as a shared org Skill and will auto-load on future tasks.'
        );
      } else {
        orgPublishBtn.disabled = false;
        orgPublishBtn.textContent = t('人工审核并发布 Skill', 'Review & Publish Skill');
        orgSkillStatus.className = 'ui-tag ui-tag--violet';
        orgSkillStatus.textContent = t('待人工审核发布', 'Pending Human Review');
        orgSkillNote.textContent = t(
          '发布后，后续同岗位任务将自动复用该核验规范。',
          'Once published, future runs for these roles automatically inherit this checklist.'
        );
      }
    }

    if (orgInterjectBtn) {
      orgInterjectBtn.textContent = orgState.interjectFlash
        ? t('已注入下轮上下文 ✓', 'Injected into Next Round ✓')
        : t('注入下轮上下文', 'Inject Next Round');
    }
  }

  function pushOrgAudit(zhTuple, enTuple, tone = '') {
    orgState.auditEvents.unshift({ zh: zhTuple, en: enTuple, tone });
    renderOrgInteractiveState();
  }

  const orgCtrl = registerShowcase('org', 4, (idx) => {
    const meta = ORG_META[idx];
    orgStepBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === idx));
      btn.tabIndex = i === idx ? 0 : -1;
    });
    for (let i = 0; i < 4; i += 1) {
      const panel = $(`[data-panel="org-${i}"]`);
      if (panel) panel.hidden = i !== idx;
    }
    orgNavItems.forEach((item) => {
      item.classList.toggle('is-active', item.getAttribute('data-org-nav') === meta.nav);
    });
    if (orgRoutePill) orgRoutePill.textContent = meta.route;
    if (orgTokenText) orgTokenText.textContent = meta.tokenText;
    if (orgTokenFill) orgTokenFill.style.width = meta.tokenPct;
    if (orgRailBadge) orgRailBadge.textContent = meta.railBadge[currentLang];
    orgCrumbs.forEach((el, i) => {
      if (!el) return;
      el.classList.remove('is-done', 'is-active-node');
      if (meta.crumbs[i]) el.classList.add(meta.crumbs[i]);
    });
  });

  orgStepBtns.forEach((btn, i) => btn.addEventListener('click', () => orgCtrl.goTo(i, true)));
  attachTablistKeys($('[data-stepper="org"]'), orgStepBtns, (idx, manual) => orgCtrl.goTo(idx, manual));
  $('[data-replay="org"]')?.addEventListener('click', () => orgCtrl.replay());

  orgReworkBtn?.addEventListener('click', () => {
    orgCtrl.goTo(1, true);
    orgState.gateReworked = true;
    pushOrgAudit(
      ['单步打回补充口径', '09:24', '已向采购分析岗发送定向返工指令，复用已核验上下文。'],
      ['Single-Role Rework Sent', '09:24', 'Routed targeted rework to Procurement Analyst while reusing verified context.'],
      'is-warn'
    );
  });

  orgPassBtn?.addEventListener('click', () => {
    pushOrgAudit(
      ['Stage 2 人工放行通过', '09:28', '口径已对齐，自动流转至统一交付与成果验收。'],
      ['Stage 2 Approved by Owner', '09:28', 'Definitions aligned; advancing to unified delivery & acceptance.'],
      'is-success'
    );
    orgCtrl.goTo(2, true);
  });

  orgPublishBtn?.addEventListener('click', () => {
    orgCtrl.goTo(3, true);
    orgState.skillPublished = true;
    pushOrgAudit(
      ['组织级 Skill 已发布', '09:36', 'procurement-cost-review v1.3 审核通过并进入能力中心。'],
      ['Org Skill Published', '09:36', 'procurement-cost-review v1.3 approved and added to Capabilities Hub.'],
      'is-success'
    );
  });

  let interjectTimer = null;
  orgInterjectBtn?.addEventListener('click', () => {
    orgState.interjectCount += 1;
    const n = orgState.interjectCount;
    orgState.interjectFlash = true;
    pushOrgAudit(
      [`在线插话已注入 (#${n})`, '09:29', '已向财务测算岗下一轮上下文追加「补充华东区框架供应商 60 天账期敏感性对比」。'],
      [`Live Interjection Queued (#${n})`, '09:29', 'Appended 60-day payment-term sensitivity requirement to Finance Modeler context.'],
      ''
    );
    if (interjectTimer) window.clearTimeout(interjectTimer);
    interjectTimer = window.setTimeout(() => {
      orgState.interjectFlash = false;
      renderOrgInteractiveState();
    }, 1800);
  });

  renderOrgInteractiveState();
  langListeners.push(() => {
    orgCtrl.refresh();
    renderOrgInteractiveState();
  });

  /* ========================================================================
     8. Chapter 06: Model Connections Interactive Window (/workspace/models)
     ======================================================================== */
  const MODELS_TOPBAR_STATUS = {
    zh: [
      '连接总览 · 5 个连接已纳管',
      '连接验证 · TLS 1.3 鉴权探测',
      '发现模型 · 能力来源标注',
      '凭据治理 · 停用与紧急撤销'
    ],
    en: [
      'Overview · 5 Connections Managed',
      'Verify · TLS 1.3 Auth Probe',
      'Discover · Capability Provenance',
      'Governance · Rotate & Revoke'
    ]
  };

  const modelsState = {
    filter: 'all', // 'all' | 'mine' | 'shared'
    newNoticeShown: false,
    probeState: 'initial', // 'initial' | 'probing' | 'fresh'
    probeCount: 0,
    probeTimer: null,
    discoverBanner: null, // null | { type: 'enabled' | 'probed' | 'none', count: number }
    govAction: 'default' // 'default' | 'rotate' | 'clear' | 'disable' | 'revoke'
  };

  const modelsStepBtns = $$('[data-stepper="models"] .step-pill');
  const modelsTopbarStatus = $('#models-topbar-status');
  const modelsFilterBtns = $$('[data-models-filter]');
  const modelsConnRows = $$('#models-conn-table tbody tr');
  const modelsFilterCount = $('#models-filter-count');
  const modelsNewBtn = $('#models-new-btn');
  const modelsNewNotice = $('#models-new-notice');

  const modelsProbeBtn = $('#models-probe-btn');
  const modelsProbeBtnLabel = $('#models-probe-btn-label');
  const modelsProbeBadge = $('#models-probe-badge');
  const modelsProbeNet = $('#models-probe-net');
  const modelsProbeAuth = $('#models-probe-auth');
  const modelsProbeTime = $('#models-probe-time');
  const modelsProbeFeedback = $('#models-probe-feedback');
  const modelsProbeFbTitle = $('#models-probe-fb-title');
  const modelsProbeFbDetail = $('#models-probe-fb-detail');

  const modelsCheckboxes = $$('[data-model-chk]');
  const modelsDiscoverRows = $$('[data-discover-row]');
  const modelsBatchEnableBtn = $('#models-batch-enable-btn');
  const modelsVerifyCapBtn = $('#models-verify-cap-btn');
  const modelsDiscoverFeedback = $('#models-discover-feedback');

  const modelsGovStatus = $('#models-gov-status');
  const modelsGovCards = $$('[data-gov-card]');
  const modelsGovBtns = $$('[data-model-gov]');
  const modelsGovRestore = $('#models-gov-restore');
  const modelsGovFeedback = $('#models-gov-feedback');
  const modelsGovFbTitle = $('#models-gov-fb-title');
  const modelsGovFbDetail = $('#models-gov-fb-detail');

  function renderModelsFilter() {
    let visible = 0;
    modelsFilterBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-models-filter') === modelsState.filter));
    });
    modelsConnRows.forEach((row) => {
      const scope = row.getAttribute('data-conn-scope');
      const show = modelsState.filter === 'all' || scope === modelsState.filter;
      row.hidden = !show;
      if (show) visible += 1;
    });
    if (modelsFilterCount) {
      modelsFilterCount.textContent = t(
        `显示 ${visible} / ${modelsConnRows.length} 条连接`,
        `Showing ${visible} / ${modelsConnRows.length} connections`
      );
    }
    if (modelsNewNotice) {
      modelsNewNotice.hidden = !modelsState.newNoticeShown;
      if (modelsState.newNoticeShown) {
        modelsNewNotice.innerHTML = t(
          '<strong>新建连接向导（演示预览）</strong><span>支持 DeepSeek、阿里云百炼、智谱 GLM、Kimi、OpenAI、MiniMax、火山方舟及任意 OpenAI 兼容网关；管理员可配置组织共享连接，员工可独立添加个人私有连接。</span>',
          '<strong>New Connection Wizard (Demo Preview)</strong><span>Supports DeepSeek, Alibaba Bailian, Zhipu GLM, Kimi, OpenAI, MiniMax, Volcano Ark, and any OpenAI-compatible gateway. Admins create Shared connections; employees manage Private credentials.</span>'
        );
      }
    }
  }

  function renderModelsProbe() {
    if (!modelsProbeBadge || !modelsProbeNet || !modelsProbeAuth || !modelsProbeTime || !modelsProbeFeedback) return;
    modelsProbeFeedback.classList.remove('is-success', 'is-warn', 'is-danger');

    if (modelsState.probeState === 'probing') {
      if (modelsProbeBtn) modelsProbeBtn.disabled = true;
      if (modelsProbeBtnLabel) modelsProbeBtnLabel.textContent = t('探测中…', 'Probing…');
      modelsProbeBadge.className = 'ui-tag ui-tag--violet';
      modelsProbeBadge.textContent = t('正在执行探测…', 'Running Probe…');
      modelsProbeNet.textContent = t('正在建立 TLS 1.3 握手…', 'Establishing TLS 1.3 handshake…');
      modelsProbeAuth.textContent = t('正在校验 Bearer Token 与模型列表权限…', 'Verifying Bearer token & /models read scope…');
      modelsProbeFbTitle.textContent = t('探测执行中 · 服务端正在直连目标网关', 'Probing · Gateway validating endpoint reachability');
      modelsProbeFbDetail.textContent = t('检查链路：DNS 解析 → TLS 1.3 证书校验 → HTTP 鉴权请求。', 'Pipeline: DNS → TLS 1.3 cert validation → authenticated /models probe.');
      return;
    }

    if (modelsProbeBtn) modelsProbeBtn.disabled = false;
    if (modelsProbeBtnLabel) modelsProbeBtnLabel.textContent = t('验证连接', 'Verify Connection');
    modelsProbeBadge.className = 'ui-tag ui-tag--success';
    modelsProbeBadge.textContent = 'TLS 1.3 · 200 OK';
    modelsProbeFeedback.classList.add('is-success');

    if (modelsState.probeState === 'fresh') {
      const latency = 36 + (modelsState.probeCount % 5);
      modelsProbeNet.textContent = t(`TLS 1.3 · HTTP 200 OK · 延迟 ${latency}ms`, `TLS 1.3 · HTTP 200 OK · ${latency}ms latency`);
      modelsProbeAuth.textContent = t('通过 · Bearer 鉴权有效（发现 4 个可用模型）', 'Passed · Bearer Auth Valid (4 models reachable)');
      modelsProbeTime.textContent = t(
        `刚刚（2026-12-01 14:32:0${modelsState.probeCount % 9}）· 第 ${modelsState.probeCount} 次实时探测通过`,
        `Just now (2026-12-01 14:32:0${modelsState.probeCount % 9}) · Live probe #${modelsState.probeCount} passed`
      );
      modelsProbeFbTitle.textContent = t(
        `实时验证通过（#${modelsState.probeCount}）· TLS 1.3 200 OK`,
        `Live Verification Passed (#${modelsState.probeCount}) · TLS 1.3 200 OK`
      );
      modelsProbeFbDetail.textContent = t(
        `服务端直连探测成功（耗时 ${latency}ms），认证与 /models 权限校验通过，密钥全程未离开加密存储。`,
        `Server-side probe succeeded in ${latency}ms with valid Bearer auth on /models; secrets never leave encrypted storage.`
      );
    } else {
      modelsProbeNet.textContent = t('TLS 1.3 · HTTP 200 OK · 延迟 42ms', 'TLS 1.3 · HTTP 200 OK · 42ms latency');
      modelsProbeAuth.textContent = t('通过 · Bearer 鉴权有效（/models 可读）', 'Passed · Bearer Auth Valid (/models readable)');
      modelsProbeTime.textContent = t('2026-12-01 14:28:16 · 服务端直连探测', '2026-12-01 14:28:16 · Server-Side Probe');
      modelsProbeFbTitle.textContent = t('探测通过 · 网关连通且鉴权有效', 'Probe Healthy · Endpoint Reachable & Auth Valid');
      modelsProbeFbDetail.textContent = t(
        '点击右上角「验证连接」可实时重放 TLS 1.3 握手与鉴权探测链路。',
        'Click "Verify Connection" above to trigger a live TLS 1.3 handshake and auth probe preview.'
      );
    }
  }

  function renderModelsDiscoverTags() {
    $$('[data-model-prov]').forEach((badge) => {
      const type = badge.getAttribute('data-prov-type');
      if (type === 'probed') {
        badge.className = 'ui-tag ui-tag--success';
        badge.textContent = t('能力实测', 'Capability Probed');
      } else if (type === 'catalog') {
        badge.className = 'ui-tag ui-tag--violet';
        badge.textContent = t('官方模型目录', 'Official Catalog');
      } else {
        badge.className = 'ui-tag ui-tag--neutral';
        badge.textContent = t('厂商声明', 'Vendor Claimed');
      }
    });
    $$('[data-model-enabled]').forEach((badge) => {
      const enabled = badge.getAttribute('data-enabled') === 'true';
      badge.className = enabled ? 'ui-tag ui-tag--violet' : 'ui-tag ui-tag--neutral';
      badge.textContent = enabled ? t('已启用', 'Enabled') : t('待启用', 'Disabled');
    });

    if (modelsDiscoverFeedback) {
      if (!modelsState.discoverBanner) {
        modelsDiscoverFeedback.hidden = true;
      } else {
        modelsDiscoverFeedback.hidden = false;
        modelsDiscoverFeedback.classList.remove('is-success', 'is-warn');
        const { type, count } = modelsState.discoverBanner;
        if (type === 'none') {
          modelsDiscoverFeedback.classList.add('is-warn');
          modelsDiscoverFeedback.innerHTML = t(
            '<strong>请先勾选至少一个模型</strong><span>勾选上方模型复选框后，即可执行批量启用或能力实测。</span>',
            '<strong>Select at least one model first</strong><span>Check one or more discovered models above before running Batch Enable or Capability Verification.</span>'
          );
        } else if (type === 'enabled') {
          modelsDiscoverFeedback.classList.add('is-success');
          modelsDiscoverFeedback.innerHTML = t(
            `<strong>已批量启用 ${count} 个模型</strong><span>所选模型已在工作台模型选择器就绪，保留各自能力来源标签。</span>`,
            `<strong>Batch-enabled ${count} model(s)</strong><span>Selected models are now available in the workspace model picker with capability provenance preserved.</span>`
          );
        } else if (type === 'probed') {
          modelsDiscoverFeedback.classList.add('is-success');
          modelsDiscoverFeedback.innerHTML = t(
            `<strong>已完成 ${count} 个模型的可选能力实测</strong><span>Tool Calling 与结构化输出实测通过，能力来源已升级标注为「能力实测」（消耗微量探测 Token）。</span>`,
            `<strong>Completed capability verification for ${count} model(s)</strong><span>Tool calling and structured output verified; provenance badges upgraded to "Capability Probed" (minimal probe tokens used).</span>`
          );
        }
      }
    }
  }

  function renderModelsGovernance() {
    const act = modelsState.govAction;
    modelsGovCards.forEach((card) => {
      const key = card.getAttribute('data-gov-card');
      const isFocused = act === 'default' ? key === 'rotate' : key === act;
      card.classList.toggle('is-active-node', isFocused);
    });

    if (!modelsGovStatus || !modelsGovFeedback || !modelsGovFbTitle || !modelsGovFbDetail) return;
    modelsGovFeedback.classList.remove('is-success', 'is-warn', 'is-danger');

    if (act === 'rotate') {
      modelsGovStatus.className = 'ui-tag ui-tag--success';
      modelsGovStatus.textContent = t('已轮换密钥 · 平滑生效', 'Key Rotated · Active');
      modelsGovFeedback.classList.add('is-success');
      modelsGovFbTitle.textContent = t('替换 Key 预览：新密钥验证通过并原子切换', 'Rotate Key Preview: Replacement key verified & atomically swapped');
      modelsGovFbDetail.textContent = t(
        '旧密钥已即时吊销，正在进行的对话保持零中断；审计记录已写入密钥指纹变更事件。',
        'Previous key invalidated immediately with zero interruption to active streams; secret fingerprint change logged.'
      );
    } else if (act === 'clear') {
      modelsGovStatus.className = 'ui-tag ui-tag--neutral';
      modelsGovStatus.textContent = t('凭证已清除 · 待重新配置', 'Credential Cleared · Unconfigured');
      modelsGovFeedback.classList.add('is-warn');
      modelsGovFbTitle.textContent = t('清除凭证预览：加密密钥已抹除，连接配置保留', 'Clear Credential Preview: Secret erased; metadata preserved');
      modelsGovFbDetail.textContent = t(
        '已从密钥存储中彻底清除旧凭证，但保留服务地址与已发现模型列表，重新填入 Key 即可恢复使用。',
        'Encrypted secret wiped while retaining endpoint URL and model catalog—re-enter an API key to restore.'
      );
    } else if (act === 'disable') {
      modelsGovStatus.className = 'ui-tag ui-tag--warn';
      modelsGovStatus.textContent = t('已停用 · 阻止新运行 / 当前继续', 'Disabled · New Runs Blocked');
      modelsGovFeedback.classList.add('is-warn');
      modelsGovFbTitle.textContent = t('停用连接预览：已阻止新运行，在途任务平稳收尾', 'Disable Preview: New runs blocked; in-flight runs continue');
      modelsGovFbDetail.textContent = t(
        '新对话与定时任务不再允许选用此连接；已在执行中的流式响应不会被强行掐断，避免半截交付。',
        'New chats and scheduled runs cannot select this connection, while active streams complete cleanly without abrupt termination.'
      );
    } else if (act === 'revoke') {
      modelsGovStatus.className = 'ui-tag ui-tag--danger';
      modelsGovStatus.textContent = t('已紧急撤销 · 立即拒绝后续调用', 'Emergency Revoked · Calls Blocked');
      modelsGovFeedback.classList.add('is-danger');
      modelsGovFbTitle.textContent = t('紧急撤销预览：已即时熔断所有后续模型调用', 'Emergency Revoke Preview: All subsequent calls blocked immediately');
      modelsGovFbDetail.textContent = t(
        '所有后续模型推理请求已被服务端即时拦截并吊销凭据引用，同步生成高优先级安全审计事件供管理员溯源。',
        'Server immediately rejects all subsequent calls and invalidates credential handles, emitting a high-priority security audit event.'
      );
    } else {
      modelsGovStatus.className = 'ui-tag ui-tag--success';
      modelsGovStatus.textContent = t('当前：凭据有效 · 允许新运行', 'Status: Credential Active · Ready');
      modelsGovFbTitle.textContent = t('凭据状态正常 · 已启用加密托管与审计日志', 'Credentials Healthy · Encrypted Storage & Audit Enabled');
      modelsGovFbDetail.textContent = t(
        '点击上方任一治理操作按钮，可预览停用与紧急撤销在运行时与审计面的精准差异。',
        'Click any governance action above to safely preview runtime isolation and audit behavior.'
      );
    }
  }

  const modelsCtrl = registerShowcase('models', 4, (idx) => {
    modelsStepBtns.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === idx));
      btn.tabIndex = i === idx ? 0 : -1;
    });
    for (let i = 0; i < 4; i += 1) {
      const panel = $(`[data-panel="models-${i}"]`);
      if (panel) panel.hidden = i !== idx;
    }
    if (modelsTopbarStatus) modelsTopbarStatus.textContent = MODELS_TOPBAR_STATUS[currentLang][idx];
  });

  modelsStepBtns.forEach((btn, i) => btn.addEventListener('click', () => modelsCtrl.goTo(i, true)));
  attachTablistKeys($('[data-stepper="models"]'), modelsStepBtns, (idx, manual) => modelsCtrl.goTo(idx, manual));
  $('[data-replay="models"]')?.addEventListener('click', () => modelsCtrl.replay());

  modelsFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modelsCtrl.goTo(0, true);
      modelsState.filter = btn.getAttribute('data-models-filter') || 'all';
      renderModelsFilter();
    });
  });

  modelsNewBtn?.addEventListener('click', () => {
    modelsCtrl.goTo(0, true);
    modelsState.newNoticeShown = !modelsState.newNoticeShown;
    renderModelsFilter();
  });

  modelsProbeBtn?.addEventListener('click', () => {
    modelsCtrl.goTo(1, true);
    if (modelsState.probeTimer) window.clearTimeout(modelsState.probeTimer);
    if (isReducedMotion()) {
      modelsState.probeCount += 1;
      modelsState.probeState = 'fresh';
      renderModelsProbe();
      return;
    }
    modelsState.probeState = 'probing';
    renderModelsProbe();
    modelsState.probeTimer = window.setTimeout(() => {
      modelsState.probeCount += 1;
      modelsState.probeState = 'fresh';
      renderModelsProbe();
    }, 650);
  });

  modelsDiscoverRows.forEach((row) => {
    row.addEventListener('click', () => {
      modelsCtrl.goTo(2, true);
      modelsDiscoverRows.forEach((r) => r.classList.toggle('is-active-node', r === row));
    });
  });

  modelsBatchEnableBtn?.addEventListener('click', () => {
    modelsCtrl.goTo(2, true);
    const checkedIndices = modelsCheckboxes
      .filter((chk) => chk.checked)
      .map((chk) => chk.getAttribute('data-model-chk'));
    if (!checkedIndices.length) {
      modelsState.discoverBanner = { type: 'none', count: 0 };
      renderModelsDiscoverTags();
      return;
    }
    checkedIndices.forEach((idx) => {
      const badge = $(`[data-model-enabled="${idx}"]`);
      if (badge) badge.setAttribute('data-enabled', 'true');
    });
    modelsState.discoverBanner = { type: 'enabled', count: checkedIndices.length };
    renderModelsDiscoverTags();
  });

  modelsVerifyCapBtn?.addEventListener('click', () => {
    modelsCtrl.goTo(2, true);
    const checkedIndices = modelsCheckboxes
      .filter((chk) => chk.checked)
      .map((chk) => chk.getAttribute('data-model-chk'));
    if (!checkedIndices.length) {
      modelsState.discoverBanner = { type: 'none', count: 0 };
      renderModelsDiscoverTags();
      return;
    }
    checkedIndices.forEach((idx) => {
      const prov = $(`[data-model-prov="${idx}"]`);
      if (prov) prov.setAttribute('data-prov-type', 'probed');
    });
    modelsState.discoverBanner = { type: 'probed', count: checkedIndices.length };
    renderModelsDiscoverTags();
  });

  modelsGovBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modelsCtrl.goTo(3, true);
      modelsState.govAction = btn.getAttribute('data-model-gov') || 'default';
      renderModelsGovernance();
    });
  });

  modelsGovRestore?.addEventListener('click', () => {
    modelsCtrl.goTo(3, true);
    modelsState.govAction = 'default';
    renderModelsGovernance();
  });

  renderModelsFilter();
  renderModelsProbe();
  renderModelsDiscoverTags();
  renderModelsGovernance();
  langListeners.push(() => {
    modelsCtrl.refresh();
    renderModelsFilter();
    renderModelsProbe();
    renderModelsDiscoverTags();
    renderModelsGovernance();
  });

  /* ========================================================================
     9. Chapter 07: Toggleable 6-Layer Technical Architecture Detail Panel
     ======================================================================== */
  const archToggleBtn = $('#arch-toggle-btn');
  const archCloseBtn = $('#arch-close-btn');
  const archLayersPanel = $('#arch-layers-panel');

  function updateArchToggleLabel() {
    if (!archToggleBtn || !archLayersPanel) return;
    const isOpen = !archLayersPanel.hidden;
    const labelSpan = archToggleBtn.querySelector('span');
    if (labelSpan) {
      labelSpan.textContent = isOpen
        ? t('收起 6 层技术架构与组件明细', 'Collapse 6-Layer Architecture & Components')
        : t('展开 6 层技术架构与组件明细', 'Expand 6-Layer Architecture & Components');
    }
  }

  function setArchLayers(open, restoreFocus = false) {
    if (!archToggleBtn || !archLayersPanel) return;
    archLayersPanel.hidden = !open;
    archToggleBtn.setAttribute('aria-expanded', String(open));
    updateArchToggleLabel();
    if (!open && restoreFocus) {
      archToggleBtn.focus();
    }
  }

  archToggleBtn?.addEventListener('click', () => {
    setArchLayers(archLayersPanel.hidden);
  });
  archCloseBtn?.addEventListener('click', () => setArchLayers(false, true));
  updateArchToggleLabel();
  langListeners.push(updateArchToggleLabel);

  /* Global Escape Handler (Docs Modal -> Products Dropdown -> Mobile Drawer -> Arch Detail Panel) */
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (docsOpen) {
      closeDocsModal(true);
      return;
    }
    if (dropdownOpen) {
      setProductsDropdown(false, true);
      return;
    }
    if (drawerOpen) {
      setMobileDrawer(false, true);
      return;
    }
    if (archLayersPanel && !archLayersPanel.hidden && archLayersPanel.contains(document.activeElement)) {
      setArchLayers(false, true);
    }
  });

  /* ========================================================================
     10. Viewport-Triggered Gentle Single Auto-Playback (MOTION.md Compliance)
         Visible height >= 25% of min(sectionHeight, viewportHeight).
         NEVER touches Chapter 04 (#hub-governance). Disabled under reduced motion.
     ======================================================================== */
  if ('IntersectionObserver' in window) {
    const thresholds = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.35, 0.5];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const key = entry.target.getAttribute('data-autoplay-section');
          const ctrl = controllers[key];
          if (!ctrl) continue;

          const rect = entry.boundingClientRect;
          const visiblePx = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
          const basis = Math.min(rect.height || 1, window.innerHeight || 1);
          const ratio = visiblePx / basis;

          if (entry.isIntersecting && ratio >= 0.25) {
            ctrl.state.inView = true;
            ctrl.startAutoPlayOnce();
          } else if (!entry.isIntersecting || ratio < 0.08) {
            ctrl.pause();
          }
        }
      },
      { threshold: thresholds }
    );

    $$('[data-autoplay-section]').forEach((el) => observer.observe(el));
  }

  /* ========================================================================
     10.5. Promo Film Theater Controller (Lazy-Load Fallback + Chapter Sync)
     ======================================================================== */
  const promoStage = $('#promo-video-stage');
  const promoVideo = $('#promo-video-player');
  const promoCover = $('#promo-video-cover');
  const heroWatchFilmBtn = $('#hero-watch-film-btn');
  const promoChapterBtns = $$('[data-video-seek]');

  if (promoVideo && promoStage) {
    // Progressive lazy-load fallback for browsers without native HTMLMediaElement.prototype.loading
    const supportsLazyMedia = Object.hasOwn(HTMLMediaElement.prototype, 'loading');
    let mediaHydrated = supportsLazyMedia;

    const hydratePromoVideo = () => {
      if (mediaHydrated) return;
      mediaHydrated = true;
      if (promoVideo.dataset.poster) {
        promoVideo.poster = promoVideo.dataset.poster;
        delete promoVideo.dataset.poster;
      }
      promoVideo.preload = 'metadata';
      promoVideo.load();
    };

    if (!supportsLazyMedia && 'IntersectionObserver' in window) {
      if (promoVideo.hasAttribute('poster')) {
        promoVideo.dataset.poster = promoVideo.getAttribute('poster');
        promoVideo.removeAttribute('poster');
      }
      const mediaObserver = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            hydratePromoVideo();
            observer.unobserve(entry.target);
          }
        },
        { rootMargin: '240px 0px' }
      );
      mediaObserver.observe(promoVideo);
    }

    const startPromoPlayback = (seekToSeconds = null) => {
      hydratePromoVideo();
      const applySeekAndPlay = () => {
        if (typeof seekToSeconds === 'number') {
          try {
            promoVideo.currentTime = seekToSeconds;
          } catch {
            /* Seek will retry once metadata loads */
          }
        }
        const playPromise = promoVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      };

      if (typeof seekToSeconds === 'number' && promoVideo.readyState < 1) {
        promoVideo.addEventListener('loadedmetadata', applySeekAndPlay, { once: true });
        promoVideo.preload = 'auto';
        promoVideo.load();
      } else {
        applySeekAndPlay();
      }
    };

    promoCover?.addEventListener('click', () => startPromoPlayback());

    heroWatchFilmBtn?.addEventListener('click', (event) => {
      const target = $('#promo-film');
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      startPromoPlayback();
    });

    const chapterMarks = promoChapterBtns.map((btn) => ({
      btn,
      time: Number(btn.getAttribute('data-video-seek')) || 0
    }));

    const syncActiveChapter = (currentTime) => {
      let activeIdx = 0;
      for (let i = 0; i < chapterMarks.length; i += 1) {
        if (currentTime >= chapterMarks[i].time - 0.25) activeIdx = i;
      }
      chapterMarks.forEach((item, idx) => {
        item.btn.classList.toggle('is-active', idx === activeIdx);
      });
    };

    promoChapterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const sec = Number(btn.getAttribute('data-video-seek')) || 0;
        syncActiveChapter(sec);
        startPromoPlayback(sec);
      });
    });

    promoVideo.addEventListener('play', () => {
      promoStage.classList.add('is-playing');
    });
    promoVideo.addEventListener('ended', () => {
      promoStage.classList.remove('is-playing');
      syncActiveChapter(0);
    });
    promoVideo.addEventListener('timeupdate', () => {
      syncActiveChapter(promoVideo.currentTime);
    });
  }

  /* ========================================================================
     11. Chapter 09: Future Roadmap Interactive Blueprint Controller
         Accessible Tabs (hidden="until-found" + beforematch) + Fan-Out +
         Managed Lifecycle + Splittable Topology
     ======================================================================== */
  const rmTabs = $$('[data-rm-tab]');
  const rmPanels = $$('[data-rm-panel]');
  const rmSurfaceBtns = $$('[data-rm-surface]');
  const rmConduits = $$('[data-rm-conduit]');
  const rmLifeBtns = $$('[data-rm-life]');
  const rmTopoBtns = $$('[data-rm-topo]');
  const rmTopoCanvas = $('#rm-topo-canvas');

  const RM_SURFACES = {
    zh: [
      {
        title: 'Invoke API · 结构化交付',
        badge: 'READ-ONLY DEFAULT',
        desc: '支持 sync / async、Schema 自动纠错与 HMAC 签名回调，默认只读。',
        code:
          'POST /open/v1/services/ticket-triage/invoke\n' +
          '{ "mode": "sync", "timeout_ms": 8000, "ticket_id": "INC-2048" }\n' +
          '→ { "risk": "SLA_BREACH_2H", "draft_reply": "...", "webhook_hmac": "sha256=..." }'
      },
      {
        title: 'Embed SDK · 免登与草稿回填',
        badge: 'EMBED TICKET SSO',
        desc: '短期 Embed Ticket 免登，支持上下文同步、表单草稿回填与内联写确认。',
        code:
          'IntegerEmbed.mount("#ai-sidebar", { ticket: "etk_live_9f3c", ticketId: "INC-2048" });\n' +
          'on("client.action.fill_form", (draft) => form.patch(draft));\n' +
          'on("business.write.confirm_card", (p) => renderInlineGate(p));'
      },
      {
        title: 'Chat API / 独立页 · 流式溯源',
        badge: 'SESSION ISOLATED',
        desc: '授权链接直达或流式对接，切换工单与账号自动隔离上下文。',
        code:
          'POST /open/v1/services/ticket-triage/chat/stream\n' +
          '{ "actor": "alice@corp.io", "context_key": "INC-2048", "query": "为何有超时风险？" }\n' +
          '→ SSE citations: [《SLA 规范 §3.2》, 变更记录 #8841]'
      },
      {
        title: '事件与定时 · 主动去重触达',
        badge: 'DEDUPED DELIVERY',
        desc: '复用同一版本按阈值或定时触发，经飞书/钉钉/邮件/Webhook 去重投递。',
        code:
          'trigger: { rule: "sla_remaining < 2h", dedupe_key: "INC-2048:2h" }\n' +
          'service: "ticket-triage@v1.4"\n' +
          'deliver: ["feishu://oncall-group", "webhook://ops-audit"]'
      }
    ],
    en: [
      {
        title: 'Invoke API · Structured Delivery',
        badge: 'READ-ONLY DEFAULT',
        desc: 'Sync/async modes, JSON Schema auto-repair, and HMAC-signed webhooks—read-only by default.',
        code:
          'POST /open/v1/services/ticket-triage/invoke\n' +
          '{ "mode": "sync", "timeout_ms": 8000, "ticket_id": "INC-2048" }\n' +
          '→ { "risk": "SLA_BREACH_2H", "draft_reply": "...", "webhook_hmac": "sha256=..." }'
      },
      {
        title: 'Embed SDK · Ticket SSO & Backfill',
        badge: 'EMBED TICKET SSO',
        desc: 'Short-lived Embed Ticket SSO with page context sync, draft backfill, and inline write gates.',
        code:
          'IntegerEmbed.mount("#ai-sidebar", { ticket: "etk_live_9f3c", ticketId: "INC-2048" });\n' +
          'on("client.action.fill_form", (draft) => form.patch(draft));\n' +
          'on("business.write.confirm_card", (p) => renderInlineGate(p));'
      },
      {
        title: 'Chat API / Web App · Streaming',
        badge: 'SESSION ISOLATED',
        desc: 'Authorized standalone assistant or SSE API; switching records or actors isolates context.',
        code:
          'POST /open/v1/services/ticket-triage/chat/stream\n' +
          '{ "actor": "alice@corp.io", "context_key": "INC-2048", "query": "Why SLA risk?" }\n' +
          '→ SSE citations: [SLA Runbook §3.2, Change Log #8841]'
      },
      {
        title: 'Events & Schedules · Proactive',
        badge: 'DEDUPED DELIVERY',
        desc: 'Reuse the same release for threshold or cron alerts via Feishu, DingTalk, Email, or Webhook.',
        code:
          'trigger: { rule: "sla_remaining < 2h", dedupe_key: "INC-2048:2h" }\n' +
          'service: "ticket-triage@v1.4"\n' +
          'deliver: ["feishu://oncall-group", "webhook://ops-audit"]'
      }
    ]
  };

  const RM_LIFECYCLE = {
    zh: [
      {
        title: '跨页合同审查 · 创建托管会话',
        badge: 'POST /open/v1/sessions',
        desc: '平台托管沙箱与检查点，隔离应用与员工上下文，返回稳定 session_id / run_id。',
        code:
          'event: run.started\n' +
          'data: { "session_id": "ses_94a1", "run_id": "run_81f0", "env": "sandbox.isolated" }\n' +
          'event: progress\n' +
          'data: { "step": "clause_scan", "risks": 4, "missing": ["annex_b.pdf"] }'
      },
      {
        title: '保护性中断 · 挂起并落盘检查点',
        badge: 'STATUS: INTERRUPTED',
        desc: '识别缺件或人工节点时安全挂起落盘，不占算力，随时等待响应。',
        code:
          'event: run.interrupted\n' +
          'data: { "run_id": "run_81f0", "reason": "awaiting_attachment",\n' +
          '        "checkpoint_id": "chk_0042", "required": ["annex_b.pdf"] }'
      },
      {
        title: '补件恢复 · 原地接续同次运行',
        badge: 'POST /runs/{id}/resume',
        desc: '上传附件后从 chk_0042 接续执行，已完成条款零重跑。',
        code:
          'POST /open/v1/runs/run_81f0/resume\n' +
          '{ "checkpoint_id": "chk_0042", "attachments": ["art_annex_b.pdf"] }\n' +
          '→ event: run.resumed { "status": "running", "reused_steps": 6 }'
      },
      {
        title: '断线续接 · 按权限交付成果',
        badge: 'ARTIFACT VERIFIED',
        desc: '按事件序号无损续接流，按权限交集领取最终报告与审计记录。',
        code:
          'GET /open/v1/runs/run_81f0/events?after_seq=18\n' +
          '→ event: artifact.ready { "id": "art_risk_report.xlsx", "scope": "verified" }\n' +
          '→ event: run.completed  { "status": "succeeded", "duration_ms": 14820 }'
      }
    ],
    en: [
      {
        title: 'Contract Review · Managed Session',
        badge: 'POST /open/v1/sessions',
        desc: 'Hosted sandbox & checkpoints with app/actor isolation and stable session_id / run_id.',
        code:
          'event: run.started\n' +
          'data: { "session_id": "ses_94a1", "run_id": "run_81f0", "env": "sandbox.isolated" }\n' +
          'event: progress\n' +
          'data: { "step": "clause_scan", "risks": 4, "missing": ["annex_b.pdf"] }'
      },
      {
        title: 'Protected Interrupt · Persist Checkpoint',
        badge: 'STATUS: INTERRUPTED',
        desc: 'Pause cleanly on missing docs or human gates without idling compute.',
        code:
          'event: run.interrupted\n' +
          'data: { "run_id": "run_81f0", "reason": "awaiting_attachment",\n' +
          '        "checkpoint_id": "chk_0042", "required": ["annex_b.pdf"] }'
      },
      {
        title: 'Cross-Page Resume · Same Run',
        badge: 'POST /runs/{id}/resume',
        desc: 'Continue directly from chk_0042 after upload with zero repeated work.',
        code:
          'POST /open/v1/runs/run_81f0/resume\n' +
          '{ "checkpoint_id": "chk_0042", "attachments": ["art_annex_b.pdf"] }\n' +
          '→ event: run.resumed { "status": "running", "reused_steps": 6 }'
      },
      {
        title: 'Reconnect & Deliver Artifacts',
        badge: 'ARTIFACT VERIFIED',
        desc: 'Resume streams by sequence cursor and deliver reports under verified permissions.',
        code:
          'GET /open/v1/runs/run_81f0/events?after_seq=18\n' +
          '→ event: artifact.ready { "id": "art_risk_report.xlsx", "scope": "verified" }\n' +
          '→ event: run.completed  { "status": "succeeded", "duration_ms": 14820 }'
      }
    ]
  };

  const RM_TOPO_COPY = {
    zh: {
      merged: {
        bridge: 'Nginx 统一路由',
        caption:
          '<strong>单机一体交付：</strong>工作台与 <code class="rm-code">open_gateway</code> 经 Nginx 合并部署，零额外运维门槛。'
      },
      split: {
        bridge: '独立进程 / 容器集群',
        caption:
          '<strong>独立弹性拆分：</strong><code class="rm-code">open_gateway</code> 与 <code class="rm-code">aiwp-harness</code> 独立扩缩容，故障域隔离、资产零分裂。'
      }
    },
    en: {
      merged: {
        bridge: 'Unified Nginx Route',
        caption:
          '<strong>Single-Node Merged:</strong> Workbench and <code class="rm-code">open_gateway</code> ship behind one Nginx—zero extra ops.'
      },
      split: {
        bridge: 'Independent Containers',
        caption:
          '<strong>Split Scale:</strong> Scale <code class="rm-code">open_gateway</code> and <code class="rm-code">aiwp-harness</code> independently while sharing one control plane.'
      }
    }
  };

  if (rmTabs.length && rmPanels.length) {
    let activeRmTab = 0;
    let activeSurface = 0;
    let activeLife = 0;
    let activeTopo = 'merged';

    const selectRmTab = (idx, focusTab = false) => {
      const next = ((idx % rmTabs.length) + rmTabs.length) % rmTabs.length;
      activeRmTab = next;
      rmTabs.forEach((tab, i) => {
        const isSel = i === next;
        tab.setAttribute('aria-selected', String(isSel));
        tab.tabIndex = isSel ? 0 : -1;
        tab.toggleAttribute('focusgroupstart', isSel);
      });
      rmPanels.forEach((panel, i) => {
        if (i === next) {
          panel.removeAttribute('hidden');
        } else {
          panel.hidden = 'until-found';
        }
      });
      if (focusTab) {
        rmTabs[next].focus();
      }
      rmTabs[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };

    rmTabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectRmTab(i, false));
      tab.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          selectRmTab(i + 1, true);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          selectRmTab(i - 1, true);
        } else if (event.key === 'Home') {
          event.preventDefault();
          selectRmTab(0, true);
        } else if (event.key === 'End') {
          event.preventDefault();
          selectRmTab(rmTabs.length - 1, true);
        }
      });
    });

    // Keep tabs synced when native browser Find-in-Page reveals a hidden="until-found" panel
    rmPanels.forEach((panel, i) => {
      panel.addEventListener('beforematch', () => {
        selectRmTab(i, false);
      });
    });

    const renderRmSurface = () => {
      const item = RM_SURFACES[currentLang][activeSurface];
      if (!item) return;
      rmSurfaceBtns.forEach((btn, i) => {
        const active = i === activeSurface;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      rmConduits.forEach((path, i) => {
        path.classList.toggle('is-lit', i === activeSurface);
      });
      const titleEl = $('#rm-surf-title');
      const badgeEl = $('#rm-surf-badge');
      const descEl = $('#rm-surf-desc');
      const codeEl = $('#rm-surf-code');
      if (titleEl) titleEl.textContent = item.title;
      if (badgeEl) badgeEl.textContent = item.badge;
      if (descEl) descEl.textContent = item.desc;
      if (codeEl) codeEl.textContent = item.code;
    };

    rmSurfaceBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        activeSurface = i;
        renderRmSurface();
      });
    });

    const renderRmLife = () => {
      const item = RM_LIFECYCLE[currentLang][activeLife];
      if (!item) return;
      rmLifeBtns.forEach((btn, i) => {
        const active = i === activeLife;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      const titleEl = $('#rm-life-title');
      const badgeEl = $('#rm-life-badge');
      const descEl = $('#rm-life-desc');
      const codeEl = $('#rm-life-code');
      if (titleEl) titleEl.textContent = item.title;
      if (badgeEl) badgeEl.textContent = item.badge;
      if (descEl) descEl.textContent = item.desc;
      if (codeEl) codeEl.textContent = item.code;
    };

    rmLifeBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        activeLife = i;
        renderRmLife();
      });
    });

    const renderRmTopo = () => {
      const info = RM_TOPO_COPY[currentLang][activeTopo];
      if (!info) return;
      if (rmTopoCanvas) rmTopoCanvas.setAttribute('data-topo-mode', activeTopo);
      rmTopoBtns.forEach((btn) => {
        const active = btn.getAttribute('data-rm-topo') === activeTopo;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      const bridgeEl = $('#rm-topo-bridge-label');
      const capEl = $('#rm-topo-caption');
      if (bridgeEl) bridgeEl.textContent = info.bridge;
      if (capEl) capEl.innerHTML = info.caption;
    };

    rmTopoBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTopo = btn.getAttribute('data-rm-topo') === 'split' ? 'split' : 'merged';
        renderRmTopo();
      });
    });

    renderRmSurface();
    renderRmLife();
    renderRmTopo();
    langListeners.push(() => {
      renderRmSurface();
      renderRmLife();
      renderRmTopo();
    });
  }

  /* Apply initial persisted language (zh or en) cleanly after all modules register */
  applyStaticI18n();
  langListeners.forEach((fn) => fn(currentLang));
})();
