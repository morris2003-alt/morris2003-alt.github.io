// Shared behaviour: theme toggle, scroll reveal, command palette, hero typewriter, project filter.
(function () {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- theme ----
  const themeBtn = document.getElementById('theme-toggle');
  const setIcon = () => {
    if (!themeBtn) return;
    const light = root.getAttribute('data-theme') === 'light';
    themeBtn.innerHTML = light ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
  };
  setIcon();
  themeBtn?.addEventListener('click', () => {
    const light = root.getAttribute('data-theme') === 'light';
    if (light) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', 'light');
    try { localStorage.setItem('theme', light ? 'dark' : 'light'); } catch (e) {}
    setIcon();
  });

  // ---- profile flip ----
  const flip = document.getElementById('flip');
  const toggleFlip = () => flip.classList.toggle('flipped');
  flip?.addEventListener('click', toggleFlip);
  flip?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); } });

  // ---- footer year ----
  const y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  // ---- reveal on scroll ----
  const els = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } });
    }, { threshold: 0.06 });
    els.forEach((el) => io.observe(el));
  }

  // ---- command palette ----
  const GH = 'https://github.com/morris2003-alt';
  const commands = [
    { label: 'cd ~/about', icon: 'fa-solid fa-user', href: 'index.html', hint: 'page' },
    { label: 'cd ~/projects', icon: 'fa-solid fa-cube', href: 'projects.html', hint: 'page' },
    { label: 'cd ~/experience', icon: 'fa-solid fa-briefcase', href: 'experience.html', hint: 'page' },
    { label: 'cd ~/playground', icon: 'fa-solid fa-play', href: 'playground.html', hint: 'page' },
    { label: 'cd ~/life', icon: 'fa-solid fa-basketball', href: 'life.html', hint: 'page' },
    { label: 'open topopt-2d', icon: 'fa-brands fa-github', href: GH + '/topopt-2d', hint: 'repo' },
    { label: 'open beam-fem-neural-network-surrogate', icon: 'fa-brands fa-github', href: GH + '/beam-fem-neural-network-surrogate', hint: 'repo' },
    { label: 'open parker-truss-design-load-testing', icon: 'fa-brands fa-github', href: GH + '/parker-truss-design-load-testing', hint: 'repo' },
    { label: 'open rc-landmark-capstone', icon: 'fa-brands fa-github', href: GH + '/finite-element-analysis-terrain-integration-RC-landmark', hint: 'repo' },
    { label: 'open github', icon: 'fa-brands fa-github', href: GH, hint: 'link' },
  ];
  const bg = document.getElementById('pal-bg');
  const input = document.getElementById('pal-input');
  const list = document.getElementById('pal-list');
  let filtered = commands.slice();
  let sel = 0;

  function render() {
    if (!list) return;
    if (!filtered.length) { list.innerHTML = '<div class="pal-empty">zsh: command not found</div>'; return; }
    list.innerHTML = filtered.map((c, i) =>
      `<div class="pal-item ${i === sel ? 'sel' : ''}" data-i="${i}"><i class="${c.icon}"></i><span>${c.label}</span><span class="hint">${c.hint}</span></div>`
    ).join('');
    list.querySelectorAll('.pal-item').forEach((el) => {
      el.addEventListener('click', () => run(filtered[+el.dataset.i]));
      el.addEventListener('mousemove', () => { if (sel !== +el.dataset.i) { sel = +el.dataset.i; render(); } });
    });
  }
  function run(c) { close(); if (c.href.startsWith('http')) window.open(c.href, '_blank', 'noopener'); else location.href = c.href; }
  function open() { if (!bg) return; bg.classList.add('open'); input.value = ''; filtered = commands.slice(); sel = 0; render(); input.focus(); }
  function close() { bg?.classList.remove('open'); }
  document.getElementById('pal-btn')?.addEventListener('click', open);
  bg?.addEventListener('click', (e) => { if (e.target === bg) close(); });
  input?.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    filtered = commands.filter((c) => c.label.toLowerCase().includes(q)); sel = 0; render();
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); bg?.classList.contains('open') ? close() : open(); return; }
    if (!bg?.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, filtered.length - 1); render(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); render(); }
    if (e.key === 'Enter' && filtered[sel]) run(filtered[sel]);
  });

  // ---- hero typewriter (index only) ----
  const body = document.getElementById('term-body');
  if (body) {
    const P = '<span class="pr-u">morris@nchu</span><span class="pr-s">:</span><span class="pr-p">~</span><span class="pr-s">$ </span>';
    const script = [
      { cmd: 'whoami', out: '<span class="hl">Wei-Siang (Morris) Wang</span>\nB.S. Civil Engineering, National Chung Hsing University (2026)' },
      { cmd: 'cat interests.txt', out: '"topology optimization" · "FEM / CAE" · "ML-assisted structural design"' },
      { cmd: 'python topopt.py --benchmark mbb', out: 'compliance c = <span class="num">216.81</span>  (published 216.81, diff +0.002%)  <span class="ok">✓ converged</span>' },
      { cmd: 'ls ./projects', out: 'topopt-2d/  beam-fem-nn-surrogate/  parker-truss/  rc-landmark-capstone/' },
    ];
    const final = () => script.map((s) => `${P}<span class="t-cmd">${s.cmd}</span>\n<span class="t-out">${s.out}</span>`).join('') + P + '<span class="cursor"></span>';
    if (reduced) { body.innerHTML = final(); }
    else {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      (async () => {
        let html = '';
        for (const s of script) {
          html += P; body.innerHTML = html + '<span class="cursor"></span>'; await sleep(320);
          let t = '';
          for (const ch of s.cmd) { t += ch; body.innerHTML = html + `<span class="t-cmd">${t}</span><span class="cursor"></span>`; await sleep(34 + (t.length % 5) * 9); }
          await sleep(240);
          html += `<span class="t-cmd">${s.cmd}</span>\n<span class="t-out">${s.out}</span>`;
          body.innerHTML = html + '<span class="cursor"></span>'; await sleep(380);
        }
        body.innerHTML = html + P + '<span class="cursor"></span>';
      })();
    }
  }

  // ---- project filter (projects page) ----
  const bar = document.getElementById('filter-bar');
  if (bar) {
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      bar.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      const f = b.dataset.f;
      document.querySelectorAll('.card[data-tags]').forEach((c) => {
        c.style.display = f === 'all' || c.dataset.tags.split(' ').includes(f) ? '' : 'none';
      });
    });
  }
})();
