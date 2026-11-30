/* 本地演示的输入、提案和回执全部来自本页的静态内容。 */
(() => {
  "use strict";
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  document.body.classList.add("js");
  const header = $("#site-header");
  const menu = $("[data-menu]");
  const menuButton = $(".menu-toggle");
  const narrow = matchMedia("(max-width: 720px)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "关闭主导航" : "打开主导航");
  }
  menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!header.contains(event.target)) setMenu(false);
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const target = document.getElementById(anchor.hash.slice(1));
    if (target) {
      setMenu(false);
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  });
  const navLinks = all("a", menu);
  const sections = all("main > section");
  const navGroups = {
    home: "home",
    challenges: "home",
    connectivity: "capabilities",
    capabilities: "capabilities",
    demo: "capabilities",
    solutions: "solutions",
    architecture: "architecture",
    security: "architecture",
    ecosystem: "architecture",
    cta: "architecture"
  };
  let queued = false;
  function updateNavigation() {
    queued = false;
    const active =
      sections
        .filter((section) => section.getBoundingClientRect().top < Math.min(innerHeight * 0.42, 290))
        .pop() || sections[0];
    header.classList.toggle("scrolled", scrollY > 8);
    header.classList.toggle("on-paper", active.id !== "home" && active.id !== "cta");
    navLinks.forEach((a) => {
      if (a.hash === "#" + navGroups[active.id]) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  function scheduleNavigation() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(updateNavigation);
    }
  }
  addEventListener("scroll", scheduleNavigation, { passive: true });
  addEventListener("resize", scheduleNavigation);
  updateNavigation();

  // 原生 details 在无脚本和窄屏上仍然可以阅读；宽屏增加方向键标签导航。
  function bindSelector(kind) {
    const group = $('[data-switch="' + kind + '"]');
    const buttons = all("[data-choice]", group);
    let selected = 0;
    const panels = kind === "cap" ? all("[data-cap]") : all("[data-route-note]");
    function select(index, focus = false) {
      selected = index;
      buttons.forEach((button, i) => {
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", String(i === index));
        button.setAttribute("aria-controls", panels[i].id);
        button.tabIndex = i === index ? 0 : -1;
      });
      panels.forEach((panel, i) => {
        const mobileDetails = kind === "cap" && narrow.matches;
        if (mobileDetails) {
          panel.removeAttribute("role");
          panel.removeAttribute("aria-labelledby");
          panel.removeAttribute("tabindex");
        } else {
          panel.setAttribute("role", "tabpanel");
          panel.tabIndex = 0;
          panel.setAttribute("aria-labelledby", buttons[i].id);
        }
        if (kind === "cap") panel.open = i === index;
        panel.hidden = !mobileDetails && i !== index;
      });
      if (kind === "route") {
        const container = $("#connectivity");
        container.dataset.route = String(index);
        all("[data-lanes]", container).forEach((node) => {
          node.classList.toggle("lit", node.dataset.lanes.split(" ").includes(String(index)));
        });
        const output = $("[data-route-output]", container);
        if (output) output.textContent = ["授权记录、图表与报告", "带出处的回答", "经确认的业务结果"][index];
      }
      if (focus) buttons[index].focus();
    }
    group.setAttribute("role", "tablist");
    buttons.forEach((b, i) => {
      b.addEventListener("click", () => select(i));
      b.addEventListener("keydown", (e) => {
        const keys = {
          ArrowRight: (i + 1) % buttons.length,
          ArrowDown: (i + 1) % buttons.length,
          ArrowLeft: (i + buttons.length - 1) % buttons.length,
          ArrowUp: (i + buttons.length - 1) % buttons.length,
          Home: 0,
          End: buttons.length - 1
        };
        if (e.key in keys) {
          e.preventDefault();
          select(keys[e.key], true);
        }
      });
    });
    if (kind === "cap")
      panels.forEach((p, i) => {
        $("summary", p).addEventListener("click", (e) => {
          if (narrow.matches && !p.open) {
            e.preventDefault();
            select(i);
          }
        });
      });
    narrow.addEventListener("change", () => {
      setMenu(false);
      select(selected);
    });
    select(0);
  }
  bindSelector("cap");
  bindSelector("route");

  const demo = $("#demo");
  const pages = all("[data-state]", demo);
  const stops = all("[data-step]", demo);
  const sequence = ["ready", "ask", "read", "cite", "review"];
  let state = "ready";
  let furthest = 0;
  let outcome = "success";
  function show(nextState, moveFocus = true) {
    state = nextState;
    const pos = sequence.indexOf(state);
    const terminal = !sequence.includes(state);
    const current = state === "cancel" ? 4 : terminal ? 5 : pos;
    const visible = pages.find((page) => page.dataset.state === state);
    pages.forEach((page) => {
      page.hidden = page !== visible;
    });
    stops.forEach((b, i) => {
      const n = i + 1;
      b.disabled = terminal || n > furthest || n > 4;
      b.classList.toggle("passed", n < current);
      if (current === n) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    demo.dataset.progress = String(current);
    const heading = $("[data-state-title]", visible);
    if (moveFocus) {
      $("[data-demo-status]", demo).textContent =
        (current ? "步骤 " + current + "，" : "") + heading.textContent;
      heading.focus({ preventScroll: true });
      const rect = heading.getBoundingClientRect();
      if (rect.top < header.offsetHeight || rect.top > innerHeight - 80)
        heading.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }
  function reset() {
    furthest = 0;
    outcome = "success";
    const initial = $('input[value="success"]', demo);
    initial.checked = true;
    all(".source", demo).forEach((el) => {
      el.open = false;
    });
    show("ready");
  }
  demo.addEventListener("click", (e) => {
    const step = e.target.closest("[data-step]");
    if (step && !step.disabled) {
      show(sequence[Number(step.dataset.step)]);
      return;
    }
    const button = e.target.closest("[data-act]");
    if (!button || button.closest("[data-state]")?.dataset.state !== state) return;
    const pos = sequence.indexOf(state);
    switch (button.dataset.act) {
      case "reset":
        reset();
        break;
      case "start":
        if (state === "ready") {
          furthest = 1;
          show("ask");
        }
        break;
      case "prev":
        if (pos > 0) show(sequence[pos - 1]);
        break;
      case "next":
        if (pos >= 1 && pos < 4) {
          furthest = Math.max(furthest, pos + 1);
          show(sequence[pos + 1]);
        }
        break;
      case "confirm":
        if (state === "review") {
          outcome = $('input[name="outcome"]:checked', demo).value;
          show("sent");
        }
        break;
      case "cancel":
        if (state === "review") show("cancel");
        break;
      case "receipt":
        if (state === "sent") show(outcome);
        break;
    }
  });
  show("ready", false);
  if ("IntersectionObserver" in window && !motion.matches) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("arrived");
          observer.unobserve(entry.target);
        }),
      { threshold: 0.12 }
    );
    all("[data-enter]").forEach((el) => observer.observe(el));
  }
  all(".workstage").forEach((stage) => {
    if (!motion.matches && "IntersectionObserver" in window) {
      const reveal = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          stage.classList.add("arrived");
          reveal.disconnect();
        }
      });
      reveal.observe(stage);
    }
  });
})();
