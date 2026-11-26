"""Assemble the static pages from a shared shell. Run: python build.py <site_dir>"""
import sys, pathlib

OUT = pathlib.Path(sys.argv[1])
GH = "https://github.com/morris2003-alt"
RAW = "https://raw.githubusercontent.com/morris2003-alt"
SITE = "https://morris2003-alt.github.io"

NAV = [("index.html", "about"), ("projects.html", "projects"),
       ("experience.html", "experience"), ("life.html", "life")]


def shell(path, title, desc, body):
    nav = "".join(
        f'<a href="{h}"{" class=\"active\"" if h == path else ""}>{l}</a>' for h, l in NAV)
    canon = SITE + "/" + ("" if path == "index.html" else path)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{title}</title>
<meta name="description" content="{desc}" />
<link rel="canonical" href="{canon}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="{title}" />
<meta property="og:description" content="{desc}" />
<meta property="og:url" content="{canon}" />
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap" />
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
<link rel="stylesheet" href="assets/style.css" />
<script>document.documentElement.classList.add('js');try{{if(localStorage.getItem('theme')==='light')document.documentElement.setAttribute('data-theme','light')}}catch(e){{}}</script>
</head>
<body>
<header class="site-header"><div class="inner">
  <a href="index.html" class="brand"><span class="u">morris@nchu</span>:<span class="p">~</span>$</a>
  <nav class="site-nav">{nav}</nav>
  <div class="header-actions" style="display:flex;gap:.4rem">
    <button class="icon-btn" id="pal-btn" title="Command palette (Ctrl+K)"><i class="fas fa-terminal"></i><span class="kbd">Ctrl K</span></button>
    <button class="icon-btn" id="theme-toggle" title="Toggle theme"><i class="fas fa-sun"></i></button>
  </div>
</div></header>

<main class="container">
{body}
</main>

<footer class="statusbar"><div class="inner">
  <div class="grp"><span><i class="fas fa-code-branch"></i> main</span><span><span class="live"></span>open to opportunities</span></div>
  <div class="grp"><span>Taiwan · UTC+8</span><span>&copy; <span id="year">2026</span> Wei-Siang (Morris) Wang</span></div>
</div></footer>

<div class="pal-bg" id="pal-bg"><div class="pal" role="dialog" aria-label="Command palette">
  <input id="pal-input" type="text" placeholder="Type a command, e.g. cd ~/projects" autocomplete="off" />
  <div class="pal-list" id="pal-list"></div>
</div></div>
<script src="assets/main.js"></script>
</body>
</html>
"""


# ------------------------------------------------------------------ index
INDEX = f"""
<section class="hero">
  <div>
    <div class="terminal">
      <div class="term-bar"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
        <span class="term-title">morris@nchu: ~ — zsh</span></div>
      <div class="term-body" id="term-body" aria-label="Introduction">
<noscript>Wei-Siang (Morris) Wang — B.S. Civil Engineering, NCHU (2026)
Topology optimization · FEM / CAE · ML-assisted structural design</noscript></div>
    </div>
    <div class="hero-cta">
      <a class="btn btn-primary" href="projects.html"><i class="fas fa-cube"></i><span>ls ./projects</span></a>
      <a class="btn" href="#log"><i class="fas fa-arrow-down"></i><span>tail -f solver.log</span></a>
      <a class="btn" href="{GH}" target="_blank" rel="noopener"><i class="fab fa-github"></i><span>git remote -v</span></a>
    </div>
  </div>
  <div class="hero-side">
    <div class="avatar-frame">
      <img src="{RAW}/topopt-2d/main/results/mbb_optimization.gif" alt="Topology optimization of an MBB beam, from my topopt-2d project" loading="eager" />
    </div>
    <div class="avatar-caption">// MBB beam, SIMP topology optimization — topopt-2d</div>
    <div class="tags">
      <span class="tag o">topology-optimization</span><span class="tag b">fem</span>
      <span class="tag g">cae</span><span class="tag p">ml-surrogates</span><span class="tag">🏀 hooper</span>
    </div>
  </div>
</section>

<section class="block reveal" id="about">
  <h2 class="section-title"><span class="c-comment">//</span> About Me</h2>
  <div class="two-col">
    <div>
      <p>I'm <b>Wei-Siang (Morris) Wang</b>. I received my B.S. in
        <a href="https://www.ce.nchu.edu.tw/" target="_blank" rel="noopener">Civil Engineering</a> from
        <a href="https://www.nchu.edu.tw/" target="_blank" rel="noopener">National Chung Hsing University (NCHU)</a>
        in Taichung, Taiwan, in 2026.</p>
      <p>I was at home in Tainan when the 2016 Meinong earthquake hit, and that is why I first chose
        Soil and Environmental Sciences. During my first year I found out I cared more about the buildings
        than the ground, so I transferred to Civil Engineering.</p>
      <p>What I want to work on now is <b>structural optimization</b>: making a structure stiffer while
        using less material. That means topology optimization with stiffness, strength and stress
        constraints, nonlinear optimization under buckling and large deformation, and ML-assisted
        topology optimization that combines neural networks with FEM. I'm applying to M.S. programs in
        Mechanical Engineering for Fall 2027, and my goal is to work as a CAE / structural simulation
        engineer in advanced manufacturing or aerospace back in Taiwan.</p>
      <div class="social">
        <a href="{GH}" target="_blank" rel="noopener" title="GitHub"><i class="fab fa-github"></i></a>
        <a href="projects.html" title="Projects"><i class="fas fa-cube"></i></a>
        <a href="experience.html" title="Experience &amp; coursework"><i class="fas fa-file-alt"></i></a>
      </div>
      <p class="note">$ echo "Every number on this site links back to code you can run."</p>
    </div>
    <div class="codeblock" aria-label="Summary">
<div><span class="ln">1</span><span class="c-kw">const</span> morris = {{</div>
<div><span class="ln">2</span>  <span class="prop">education</span>: [<span class="c-str">"NCHU Civil Engineering (B.S., 2026)"</span>],</div>
<div><span class="ln">3</span>  <span class="prop">focus</span>: [<span class="c-str">"topology optimization"</span>, <span class="c-str">"FEM"</span>, <span class="c-str">"CAE"</span>],</div>
<div><span class="ln">4</span>  <span class="prop">tools</span>: [<span class="c-str">"Python"</span>, <span class="c-str">"MATLAB"</span>, <span class="c-str">"MIDAS Civil"</span>],</div>
<div><span class="ln">5</span>  <span class="prop">hobbies</span>: [<span class="c-str">"basketball 🏀"</span>, <span class="c-str">"half marathon 🏃"</span>],</div>
<div><span class="ln">6</span>  <span class="prop">nextStop</span>: <span class="c-str">"M.S. Mechanical Engineering, Fall 2027"</span>,</div>
<div><span class="ln">7</span>  <span class="prop">careerGoal</span>: <span class="c-str">"CAE / structural simulation engineer"</span>,</div>
<div><span class="ln">8</span>  <span class="prop">openToWork</span>: <span class="c-kw">true</span>,</div>
<div><span class="ln">9</span>}};</div>
    </div>
  </div>
</section>

<section class="block reveal">
  <h2 class="section-title"><span class="c-fn">print</span>(results)</h2>
  <div class="stats">
    <div class="stat"><div class="v">0.002%</div><div class="k">difference from the published Andreassen et al. (2011) topology benchmark</div></div>
    <div class="stat"><div class="v">19–25%</div><div class="k">lower peak stress with a stress constraint, for 2–3% less stiffness</div></div>
    <div class="stat"><div class="v">~8×</div><div class="k">more accurate beam surrogate from only 20 FEM solves (0.031% vs 0.247%)</div></div>
    <div class="stat"><div class="v">70.6%</div><div class="k">measured / predicted capacity of my bamboo truss, and why the other 29% went missing</div></div>
  </div>
</section>

<section class="block reveal" id="log">
  <h2 class="section-title"><span class="c-fn">tail</span> -f <span class="c-str">solver.log</span></h2>
  <div class="log">
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 06]</span><span>2026-10-25</span></div>
      <div class="log-title">Stress-constrained topology optimization added to topopt-2d</div>
      <div class="log-desc">p-norm stress aggregation, adjoint sensitivities checked by finite differences, MMA optimizer.
        On the L-bracket, peak stress at the re-entrant corner drops 19–25% for a 2–3% stiffness cost, on three meshes.
        <a href="{GH}/topopt-2d" target="_blank" rel="noopener">repo →</a></div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 05]</span><span>2026-10-25</span></div>
      <div class="log-title">Scheme C: superposition built into the beam surrogate</div>
      <div class="log-desc">The network only learns the deflection influence surface. With 20 FEM solves it beats Scheme B trained on 350 load cases.
        <a href="{GH}/beam-fem-neural-network-surrogate" target="_blank" rel="noopener">repo →</a></div>
    </div>
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 04]</span><span>2026-10-24</span></div>
      <div class="log-title">Released topopt-2d: my own FEM solver + SIMP optimizer in Python</div>
      <div class="log-desc">Verified against the Kirsch plate-with-hole and Timoshenko cantilever solutions, then matched the published MBB benchmark to 0.002%.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 03]</span><span>2026-10</span></div>
      <div class="log-title">Parker truss and RC landmark capstone documented on GitHub</div>
      <div class="log-desc">Load testing and failure analysis of a bamboo Parker truss; FEA and terrain integration of a three-story RC building (capstone).</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 02]</span><span>2026-09</span></div>
      <div class="log-title">Beam FEM + neural-network surrogate published</div>
      <div class="log-desc">MATLAB Euler–Bernoulli beam FEM with baseline and physics-structured (Scheme B) surrogates, built on what I learned in Machine Learning.</div>
    </div>
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 01]</span><span>2026-06</span></div>
      <div class="log-title">Graduated: B.S. in Civil Engineering, NCHU</div>
      <div class="log-desc">After transferring in from Soil and Environmental Sciences.</div>
    </div>
  </div>
</section>

<section class="block reveal">
  <h2 class="section-title"><span class="c-comment">//</span> Let's Connect</h2>
  <p>Working on topology optimization, CAE or structural simulation? I'd be glad to talk.</p>
  <a class="btn btn-primary" href="{GH}" target="_blank" rel="noopener"><i class="fab fa-github"></i><span>git clone morris2003-alt</span></a>
</section>
"""

# ------------------------------------------------------------------ projects
def project(tags, img, img_alt, title, meta, desc, kpis, bullets, links):
    thumb = (f'<div class="thumb"><img src="{img}" alt="{img_alt}" loading="lazy" /></div>' if img
             else f'<div class="thumb ph">{img_alt}</div>')
    k = "".join(f'<span class="kpi">{x}</span>' for x in kpis)
    b = "".join(f"<li>{x}</li>" for x in bullets)
    m = "".join(f'<span><span class="k">{a}:</span> {v}</span>' for a, v in meta)
    l = "".join(f'<a href="{h}" target="_blank" rel="noopener">{t}</a>' for t, h in links)
    return f"""
<div class="card reveal" data-tags="{tags}"><div class="project">
  {thumb}
  <div>
    <h3>{title}</h3>
    <div class="meta">{m}</div>
    <p style="margin:.2rem 0">{desc}</p>
    <div class="kpis">{k}</div>
    <ul>{b}</ul>
    <div class="links">{l}</div>
  </div>
</div></div>"""


T = f"{GH}/topopt-2d"
B = f"{GH}/beam-fem-neural-network-surrogate"
P_ = f"{GH}/parker-truss-design-load-testing"
R = f"{GH}/finite-element-analysis-terrain-integration-RC-landmark"

PROJECTS = f"""
<div class="page-head">
  <h1><span class="c-fn">ls</span> ./projects</h1>
  <p>Four structural projects, from a chopstick bridge to my own topology optimizer. Code and full reports are on GitHub.</p>
</div>
<div class="filter-bar" id="filter-bar">
  <button class="on" data-f="all">all</button><button data-f="optimization">optimization</button>
  <button data-f="ml">machine-learning</button><button data-f="fem">fem</button><button data-f="experiment">experiment</button>
</div>
""" + project(
    "optimization fem", f"{RAW}/topopt-2d/main/results/fig_stress_constrained.png",
    "Stress-constrained L-bracket designs",
    "FEM-Based Topology Optimization in Python (topopt-2d)",
    [("lang", "Python · NumPy · SciPy · mmapy"), ("date", "Oct 2026")],
    "If I can only use a certain amount of material, where should it go to make the stiffest part? "
    "I wrote the 2D plane-stress FEM solver and the SIMP optimizer myself, checked them against exact "
    "solutions and a published benchmark, then used them to study engineering questions.",
    ["benchmark diff <b>0.002%</b>", "Kirsch hole error <b>0.22%</b>", "peak stress <b>−19–25%</b>", "stiffness cost <b>2–3%</b>"],
    ["Solver verified on the Kirsch plate-with-hole (stress ratio → 3.007) and a Timoshenko cantilever (−0.23%), including shear locking on coarse meshes.",
     "Reproduces Andreassen et al. (2011): compliance 216.81 and 233.71.",
     "Support study: fixed supports give an arch, sliding supports make the optimizer add a bottom tie; the second bridge is 2.2× more flexible.",
     "&ldquo;Stiffest&rdquo; isn't &ldquo;safe&rdquo;: peak stress at the sharp inside corner was ~2.4× the average, so I added a p-norm stress constraint with adjoint sensitivities and MMA."],
    [("→ GitHub", T), ("→ README results", T + "#what-this-project-shows")],
) + project(
    "ml fem", f"{RAW}/beam-fem-neural-network-surrogate/main/beam_project_schemeC_results/01_data_efficiency.png",
    "Data efficiency of Scheme C vs Scheme B",
    "Euler–Bernoulli Beam: FEM and Physics-Structured Neural-Network Surrogates",
    [("lang", "MATLAB · Deep Learning Toolbox"), ("date", "Sep–Oct 2026")],
    "A custom MATLAB FEM model of a simply supported beam generates data for neural-network surrogates "
    "that predict deflection, moment and shear. Three surrogates, each one fixing the weakness of the last.",
    ["20 FEM solves", "deflection error <b>0.031%</b> vs 0.247%", "out-of-range loads <b>0.01%</b> vs 12%"],
    ["Baseline: one MLP predicts all three responses from (x, q, P, a).",
     "Scheme B: separate networks, exact support conditions, and a split shear network for the jump at the point load.",
     "Scheme C: linear superposition built into the model, so the network only learns the deflection influence surface; moment and shear follow from equilibrium.",
     "FEM checked against the closed-form solution and with a mesh-convergence study."],
    [("→ GitHub", B), ("→ Portfolio PDF", B + "/blob/main/docs/Computational_Beam_Project_Portfolio.pdf")],
) + project(
    "experiment", "assets/img/parker-truss.jpg", "3D model of the Parker truss",
    "Parker Truss Design, Load Testing and Failure Analysis",
    [("type", "design · fabrication · testing")],
    "A statically determinate Parker truss bridge made of bamboo chopsticks: designed, analysed by hand, "
    "built, and loaded to failure.",
    ["self-weight <b>0.24 kg</b>", "predicted <b>20.10 kgf</b>", "measured <b>14.20 kgf</b>", "ratio <b>70.6%</b>"],
    ["Determinacy checks, member-force analysis and virtual-work deflection calculations.",
     "It failed 29% below the linear prediction. Watching the failure pointed to three causes: early buckling of slender compression members, flexible hand-tied joints, and loading eccentricity.",
     "This gap between the linear model and the real bridge is a big part of why I now care about nonlinear and buckling-aware design."],
    [("→ GitHub", P_), ("→ Portfolio PDF", P_ + "/blob/main/Parker_Truss_Design_Load_Testing_Portfolio.pdf")],
) + project(
    "fem", "assets/img/rc-landmark.jpg", "MIDAS Civil displacement contour of the RC frame",
    "Finite Element Analysis &amp; Terrain Integration of a Three-Story RC Landmark",
    [("type", "capstone"), ("tools", "MIDAS Civil · SketchUp · Metashape · UAV · RTK")],
    "A conceptual three-story reinforced-concrete building placed on the NCHU lakeside, from site survey "
    "to structural checks.",
    ["15 m × 15 m plan", "9 isolated footings", "f'c 280 kgf/cm²"],
    ["UAV imagery and RTK control points for 3D site reconstruction in Metashape, integrated with the building in SketchUp.",
     "Structural analysis in MIDAS Civil: shear force, bending moment, displacement, and beam/column member checks.",
     "RC and foundation design: 50×50 cm columns, 50×60 cm beams, footings at 2.0 m depth."],
    [("→ GitHub", R), ("→ Portfolio PDF", R + "/blob/main/Finite_Element_Analysis_Terrain_Integration_RC_Landmark_Portfolio.pdf")],
) + '\n<div class="closing reveal">$ _</div>'

# ------------------------------------------------------------------ experience
EXPERIENCE = """
<div class="page-head">
  <h1><span class="c-fn">cat</span> experience.json</h1>
  <p>Education, coursework, work and skills.</p>
</div>

<h2 class="section-title reveal"><span class="c-comment">//</span> education</h2>
<div class="card reveal">
  <h3>B.S. in Civil Engineering, National Chung Hsing University</h3>
  <div class="meta"><span><span class="k">graduated:</span> Jun 2026</span><span><i class="fas fa-location-dot"></i> Taichung, Taiwan</span></div>
  <ul>
    <li>Started in Soil and Environmental Sciences, then transferred into Civil Engineering.</li>
    <li>GPA 4.00 / 4.30 over the final four semesters.</li>
    <li>Took Dynamics in the Mechanical Engineering department as the only civil engineering student, and finished 3rd of 62 (A+).</li>
  </ul>
</div>

<div class="grid-2">
  <div class="card reveal">
    <h3>Relevant coursework</h3>
    <table class="course-table">
      <tr><td>Theory of Elasticity<span class="lvl">grad</span></td><td>A</td></tr>
      <tr><td>Probability Approach to Structural Engineering<span class="lvl">grad</span></td><td>A+</td></tr>
      <tr><td>Dynamics</td><td>A+</td></tr>
      <tr><td>Mechanics of Materials</td><td>A-</td></tr>
      <tr><td>Engineering Statistics I</td><td>A-</td></tr>
      <tr><td>Machine Learning</td><td>A</td></tr>
      <tr><td>Artificial Intelligence</td><td>A+</td></tr>
      <tr><td>Introduction to Computer Science (I)</td><td>A+</td></tr>
    </table>
  </div>
  <div class="card reveal">
    <h3>Skills</h3>
    <div class="skill-row"><span class="k">programming</span>Python (NumPy, SciPy, Matplotlib), MATLAB, Git</div>
    <div class="skill-row"><span class="k">simulation</span>FEM (own 2D solvers in Python and MATLAB), MIDAS Civil</div>
    <div class="skill-row"><span class="k">optimization</span>SIMP topology optimization, MMA, adjoint sensitivity analysis</div>
    <div class="skill-row"><span class="k">machine learning</span>MLP surrogates for FEM, MATLAB Deep Learning Toolbox</div>
    <div class="skill-row"><span class="k">survey &amp; modeling</span>UAV photogrammetry, RTK, Metashape, SketchUp</div>
    <div class="skill-row"><span class="k">languages</span>Mandarin (native), English</div>
  </div>
</div>

<h2 class="section-title reveal" style="margin-top:2rem"><span class="c-comment">//</span> work</h2>
<div class="card reveal">
  <h3>Student Assistant, IT Support — Computer &amp; Information Networking Center, NCHU</h3>
  <div class="meta"><span><span class="k">type:</span> part-time</span><span><i class="fas fa-location-dot"></i> Taichung, Taiwan</span></div>
  <ul><li>Provided IT support for the university's computer and network services.</li></ul>
</div>
<div class="card reveal">
  <h3>Physics &amp; Chemistry Tutor</h3>
  <div class="meta"><span><span class="k">type:</span> part-time</span></div>
  <ul><li>Tutored students in physics and chemistry.</li></ul>
</div>

<div class="closing reveal">];</div>
"""

# ------------------------------------------------------------------ life
LIFE = """
<div class="page-head">
  <h1><span class="c-fn">cd</span> ~/life</h1>
  <p>What I do when I'm not meshing things.</p>
</div>
<div class="grid-2">
  <div class="card reveal">
    <h3>🏀 Basketball</h3>
    <div class="meta"><span><span class="k">role:</span> former team captain</span></div>
    <p>I captained my team before I transferred departments. In Civil Engineering I started over as a bench
      player, and helped the freshmen on the team.</p>
  </div>
  <div class="card reveal">
    <h3>🏃 Running &amp; training</h3>
    <div class="meta"><span><span class="k">events:</span> half marathon</span></div>
    <p>I run half marathons and do weight training.</p>
  </div>
  <div class="card reveal">
    <h3>📚 Tutoring</h3>
    <p>I've worked as a physics and chemistry tutor.</p>
  </div>
  <div class="card reveal">
    <h3>🌏 Why structures</h3>
    <p>The 2016 Meinong earthquake in Tainan is the reason I went into engineering at all. I'd like to spend
      my career making structures that are lighter, stiffer and safer.</p>
  </div>
</div>
"""

PAGES = {
    "index.html": ("Wei-Siang (Morris) Wang — Structural Optimization & CAE",
                   "Wei-Siang (Morris) Wang — B.S. Civil Engineering, NCHU. Topology optimization, FEM and CAE; applying to M.S. Mechanical Engineering, Fall 2027.", INDEX),
    "projects.html": ("Projects — Morris Wang",
                      "Topology optimization, FEM neural-network surrogates, truss load testing and an RC capstone by Wei-Siang (Morris) Wang.", PROJECTS),
    "experience.html": ("Experience — Morris Wang",
                        "Education, coursework, work experience and skills of Wei-Siang (Morris) Wang.", EXPERIENCE),
    "life.html": ("Life — Morris Wang", "Basketball, running and tutoring.", LIFE),
}

for path, (title, desc, body) in PAGES.items():
    (OUT / path).write_text(shell(path, title, desc, body), encoding="utf-8")
print("built", list(PAGES))
