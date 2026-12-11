/* ==========================================================================
   THAKSHAK.SYS — Interactive Glowing PCB Canvas & Hardware UI Controls
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Live Glowing PCB Motherboard Trace Canvas
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("pcb-canvas");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const COLORS = ["#00E5FF", "#10F5A0", "#A855F7", "#FFB020"];
    let width = 0;
    let height = 0;
    let traces = [];
    let packets = [];
    const mouse = { x: -9999, y: -9999 };

    function buildCircuit() {
      const grid = 44;
      traces = [];
      packets = [];
      const count = Math.min(46, Math.max(20, Math.floor((width * height) / 38000)));

      for (let i = 0; i < count; i++) {
        const startX = Math.floor(Math.random() * Math.ceil(width / grid)) * grid;
        const startY = Math.floor(Math.random() * Math.ceil(height / grid)) * grid;
        const pts = [{ x: startX, y: startY }];
        let cx = startX;
        let cy = startY;
        const segs = 3 + Math.floor(Math.random() * 4);

        for (let s = 0; s < segs; s++) {
          const dir = Math.floor(Math.random() * 8);
          const steps = 1 + Math.floor(Math.random() * 4);
          const dx = [1, 1, 0, -1, -1, -1, 0, 1][dir] * grid * steps;
          const dy = [0, 1, 1, 1, 0, -1, -1, -1][dir] * grid * steps;
          cx = Math.max(0, Math.min(width, cx + dx));
          cy = Math.max(0, Math.min(height, cy + dy));
          pts.push({ x: cx, y: cy });
        }

        // Compute total path length for smooth packet interpolation
        let totalLen = 0;
        const lengths = [];
        for (let j = 1; j < pts.length; j++) {
          const l = Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y);
          lengths.push(l);
          totalLen += l;
        }

        if (totalLen > grid) {
          const color = COLORS[i % COLORS.length];
          traces.push({ pts, lengths, totalLen, color });
          packets.push({
            traceIdx: traces.length - 1,
            dist: Math.random() * totalLen,
            speed: 0.45 + Math.random() * 0.85,
          });
        }
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildCircuit();
    }

    function pointOnTrace(trace, dist) {
      let acc = 0;
      for (let i = 0; i < trace.lengths.length; i++) {
        const segLen = trace.lengths[i];
        if (acc + segLen >= dist || i === trace.lengths.length - 1) {
          const t = segLen > 0 ? Math.max(0, Math.min(1, (dist - acc) / segLen)) : 0;
          const p0 = trace.pts[i];
          const p1 = trace.pts[i + 1];
          return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
        }
        acc += segLen;
      }
      return trace.pts[0];
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      // Subtle copper PCB traces and solder vias
      for (const tr of traces) {
        let nearMouse = false;
        for (const p of tr.pts) {
          if (Math.hypot(p.x - mouse.x, p.y - mouse.y) < 165) {
            nearMouse = true;
            break;
          }
        }

        ctx.beginPath();
        ctx.moveTo(tr.pts[0].x, tr.pts[0].y);
        for (let i = 1; i < tr.pts.length; i++) {
          ctx.lineTo(tr.pts[i].x, tr.pts[i].y);
        }
        ctx.strokeStyle = nearMouse ? tr.color : "rgba(100, 116, 139, 0.22)";
        ctx.globalAlpha = nearMouse ? 0.34 : 0.7;
        ctx.lineWidth = nearMouse ? 1.5 : 1;
        ctx.stroke();

        // Solder pads at endpoints
        const start = tr.pts[0];
        const end = tr.pts[tr.pts.length - 1];
        ctx.fillStyle = nearMouse ? tr.color : "rgba(148, 163, 184, 0.26)";
        ctx.globalAlpha = nearMouse ? 0.7 : 0.6;
        for (const pad of [start, end]) {
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Glowing signal packets traveling along PCB buses
      ctx.globalAlpha = 1;
      for (const pk of packets) {
        const tr = traces[pk.traceIdx];
        if (!tr) continue;
        if (!prefersReducedMotion) {
          pk.dist = (pk.dist + pk.speed) % tr.totalLen;
        }
        const pos = pointOnTrace(tr, pk.dist);
        const glow = ctx.createRadialGradient(pos.x, pos.y, 0.5, pos.x, pos.y, 10);
        glow.addColorStop(0, tr.color);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        requestAnimationFrame(drawFrame);
      }
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });
    window.addEventListener("mouseleave", () => {
      mouse.x = -9999;
      mouse.y = -9999;
    });

    resize();
    drawFrame();
  }

  /* ------------------------------------------------------------------------
     2. Interactive Motherboard Hardware Node Inspector
     ------------------------------------------------------------------------ */
  const NODE_SPECS = {
    npu: {
      prefix: "[NPU]",
      msg: "Built Strands Agents PR Reviewer & On-Call Investigator + Amazon Bedrock RAG (30m -> <5m triage) and open-source ReasoningBank (65★).",
    },
    cloud: {
      prefix: "[CLUSTER]",
      msg: "Architected multi-region AWS Tier-1 PLM services and rearchitected Azure AKS solver orchestration from 45 to 12,000+ parallel runs ($6K -> <$1.2K).",
    },
    perf: {
      prefix: "[RAM]",
      msg: "Cut TagService latency 3.6x at 6,000 TPS, dropped Planning Pipelines load time from 60s to <3s, and reduced peak web-app memory by >50%.",
    },
    integrity: {
      prefix: "[BUS]",
      msg: "Cut Goldman Sachs financial reconciliation time by 90% (~3.5 hrs/day), built atomic Python archiving, and cut AWS Material Class turnaround from 3d to 30m.",
    },
  };

  const hwNodes = document.querySelectorAll(".hw-node");
  const readoutEl = document.getElementById("rig-readout");

  function activateNode(nodeKey) {
    const spec = NODE_SPECS[nodeKey];
    if (!spec || !readoutEl) return;
    hwNodes.forEach((n) => n.classList.toggle("is-active", n.dataset.node === nodeKey));
    const prefixEl = readoutEl.querySelector(".oled-prefix");
    const msgEl = readoutEl.querySelector(".oled-msg");
    if (prefixEl) prefixEl.textContent = spec.prefix;
    if (msgEl) msgEl.textContent = spec.msg;
  }

  hwNodes.forEach((node) => {
    const key = node.dataset.node;
    node.addEventListener("mouseenter", () => activateNode(key));
    node.addEventListener("click", () => activateNode(key));
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activateNode(key);
      }
    });
  });

  /* ------------------------------------------------------------------------
     3. Project Expansion Slot Filters
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const moduleCards = document.querySelectorAll(".module-card");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });

      moduleCards.forEach((card) => {
        const cats = (card.dataset.category || "").split(/\s+/);
        const match = target === "all" || cats.includes(target);
        card.classList.toggle("is-hidden", !match);
      });
    });
  });

  /* ------------------------------------------------------------------------
     4. One-Click Email Copy Buttons
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-email]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const email = btn.dataset.email;
      const label = btn.querySelector(".copy-label");
      const original = label ? label.textContent : btn.textContent;
      try {
        await navigator.clipboard.writeText(email);
        if (label) label.textContent = "Copied: " + email;
        setTimeout(() => {
          if (label) label.textContent = original;
        }, 2000);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  });

  /* ------------------------------------------------------------------------
     5. Scroll Reveal Observer
     ------------------------------------------------------------------------ */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }
})();
