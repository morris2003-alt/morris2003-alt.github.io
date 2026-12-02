"""Assemble the static pages from a shared shell. Run: python build.py <site_dir>"""
import sys, pathlib, time
VER = time.strftime("%Y%m%d%H%M")

OUT = pathlib.Path(sys.argv[1])
GH = "https://github.com/morris2003-alt"
RAW = "https://raw.githubusercontent.com/morris2003-alt"
SITE = "https://morris2003-alt.github.io"

NAV = [("index.html", "about"), ("projects.html", "projects"),
       ("experience.html", "experience"), ("playground.html", "playground"), ("life.html", "life")]


def shell(path, title, desc, body, scripts=()):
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
<link rel="stylesheet" href="assets/style.css?v={VER}" />
<script>document.documentElement.classList.add('js');try{{if(localStorage.getItem('theme')==='light')document.documentElement.setAttribute('data-theme','light')}}catch(e){{}}</script>
</head>
<body>
<header class="site-header"><div class="inner">
  <a href="index.html" class="brand"><span class="u">morris@nchu</span>:<span class="p">~</span>$</a>
  <nav class="site-nav">{nav}</nav>
  <div class="header-actions" style="display:flex;gap:.4rem">
    <a class="icon-btn gh-btn" href="{GH}" title="Back to my GitHub profile"><i class="fab fa-github"></i><span class="gh-txt">GitHub</span></a>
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
<script src="assets/main.js?v={VER}"></script>{"".join(f'<script src="assets/{x}?v={VER}"></script>' for x in scripts)}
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
      <a class="btn" href="playground.html"><i class="fas fa-play"></i><span>./playground</span></a>
      <a class="btn" href="#log"><i class="fas fa-arrow-down"></i><span>tail -f solver.log</span></a>
      <a class="btn" href="{GH}" target="_blank" rel="noopener"><i class="fab fa-github"></i><span>git remote -v</span></a>
    </div>
  </div>
  <div class="hero-side">
    <div class="flip" id="flip" title="Click to flip" role="button" tabindex="0" aria-label="Flip between profile photo and topology optimization animation">
      <div class="flip-inner">
        <div class="flip-face front"><img src="assets/img/profile.jpg" alt="Wei-Siang (Morris) Wang" /></div>
        <div class="flip-face back"><img src="{RAW}/topopt-2d/main/results/mbb_optimization.gif" alt="Topology optimization of an MBB beam, from my topopt-2d project" loading="lazy" /></div>
      </div>
    </div>
    <div class="avatar-caption">// click to flip → MBB beam from topopt-2d</div>
    <div class="tags">
      <span class="tag o">topology-optimization</span><span class="tag b">fem</span>
      <span class="tag g">cae</span><span class="tag p">ml-surrogates</span><span class="tag">🏀 hooper</span><span class="tag">🏃 21.1 km</span>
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
      <p>With a civil engineering foundation in structural mechanics, elasticity theory, and computational
        methods, I focus on computational solid mechanics, finite element methods (FEM), and topology optimization.
        I aim to transition from macro-level structural safety assessments to advanced mechanical and aerospace
        product simulations, integrating material behaviors and manufacturing constraints into predictive modeling.
        In the long term, I plan to become a senior CAE technology leader who uses numerical methods and
        data-driven mechanics to solve nonlinear problems and shorten product verification in advanced
        manufacturing.</p>
      <div class="social">
        <a href="{GH}" target="_blank" rel="noopener" title="GitHub"><i class="fab fa-github"></i></a>
        <a href="projects.html" title="Projects"><i class="fas fa-cube"></i></a>
        <a href="mailto:morriswang20030529@gmail.com" title="Email"><i class="fas fa-envelope"></i></a>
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
<div><span class="ln">6</span>  <span class="prop">careerGoal</span>: <span class="c-str">"CAE / structural simulation engineer"</span>,</div>
<div><span class="ln">7</span>  <span class="prop">openToWork</span>: <span class="c-kw">true</span>,</div>
<div><span class="ln">8</span>}};</div>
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
      <div class="log-head"><span class="step">[step 13]</span><span>2026-10-25</span></div>
      <div class="log-title">Stress-constrained topology optimization added to topopt-2d</div>
      <div class="log-desc">A single smooth measure of the peak stress, with its adjoint gradient checked against finite differences. On the L-bracket, corner stress drops 19–25% for a 2–3% stiffness cost. <a href="{GH}/topopt-2d" target="_blank" rel="noopener">repo →</a></div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 12]</span><span>2026-10-25</span></div>
      <div class="log-title">Beam surrogate rebuilt around superposition (Scheme C)</div>
      <div class="log-desc">The network only learns the response to a unit point load. With 20 FEM solves it is about 8× more accurate than the model trained on 350 load cases. <a href="{GH}/beam-fem-neural-network-surrogate" target="_blank" rel="noopener">repo →</a></div>
    </div>
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 11]</span><span>2026-10-24</span></div>
      <div class="log-title">Released topopt-2d: my own FEM solver + SIMP optimizer in Python</div>
      <div class="log-desc">Solver within 0.23% of textbook solutions; optimizer within 0.002% of a published benchmark.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 10]</span><span>2026-08</span></div>
      <div class="log-title">Back to tutoring</div>
      <div class="log-desc">Tutoring a high school student in physics, about 6 hours a week.</div>
    </div>
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 09]</span><span>2026-06</span></div>
      <div class="log-title">Graduated: B.S. in Civil Engineering, NCHU</div>
      <div class="log-desc">Final four-semester GPA 4.00/4.30. Then a summer as an IT support student assistant at the NCHU Computer and Information Networking Center.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 08]</span><span>2026-01</span></div>
      <div class="log-title">Finished the Taichung International Half Marathon</div>
      <div class="log-desc">21.1 km after 20 weeks of training.</div>
    </div>
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 07]</span><span>2025-11</span></div>
      <div class="log-title">Mr. Guang-Cai Zhu Memorial Scholarship (CICHE)</div>
      <div class="log-desc">National scholarship given each year to one nominated civil engineering student per university.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 06]</span><span>2025-09</span></div>
      <div class="log-title">Started the beam FEM + neural-network surrogate project</div>
      <div class="log-desc">Physics-constrained networks with zero support deflection and a shear jump cut the unseen-case error from 3.67% to 0.247%.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 05]</span><span>2025-06</span></div>
      <div class="log-title">Parker truss load test (NCHU Structures Laboratory)</div>
      <div class="log-desc">A 0.24 kg bamboo-chopstick truss failed at 139 N, 29% below the linear prediction: early buckling, loose hand-tied joints and loading eccentricity.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 04]</span><span>2025-04</span></div>
      <div class="log-title">Academic Excellence Award (Dean's List)</div>
      <div class="log-desc">3rd of 47 in Civil Engineering, Fall 2024.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 03]</span><span>2024-06</span></div>
      <div class="log-title">Capstone: FEA of a three-story RC building</div>
      <div class="log-desc">MIDAS Civil model, 9 isolated footings, and a lakeside terrain model rebuilt from UAV imagery and RTK control points.</div>
    </div>
    <div class="log-item ms">
      <div class="log-head"><span class="step">[step 02]</span><span>2023-02</span></div>
      <div class="log-title">Transferred into Civil Engineering</div>
      <div class="log-desc">Competitive transfer from the Department of Soil and Environmental Sciences.</div>
    </div>
    <div class="log-item">
      <div class="log-head"><span class="step">[step 01]</span><span>2021-09</span></div>
      <div class="log-title">Started at NCHU, Soil and Environmental Sciences</div>
      <div class="log-desc">Because of the 2016 Meinong earthquake, I first wanted to study how the ground behaves.</div>
    </div>
  </div>
</section>

<section class="block reveal">
  <h2 class="section-title"><span class="c-comment">//</span> Let's Connect</h2>
  <p>Working on topology optimization, CAE or structural simulation? I'd be glad to talk.</p>
  <a class="btn btn-primary" href="mailto:morriswang20030529@gmail.com"><i class="fas fa-envelope"></i><span>mail -s "hello" morris</span></a>
  <a class="btn" href="{GH}" target="_blank" rel="noopener"><i class="fab fa-github"></i><span>git clone morris2003-alt</span></a>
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
    [("lang", "Python · NumPy · SciPy · mmapy"), ("date", "Jun – Oct 2026")],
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
    [("lang", "MATLAB · Deep Learning Toolbox"), ("date", "Sep 2025 – Oct 2026")],
    "A custom MATLAB FEM model of a simply supported beam generates data for neural-network surrogates "
    "that predict deflection, moment and shear. Three surrogates, each one fixing the weakness of the last.",
    ["unseen-case error <b>3.67% → 0.247%</b>", "20 FEM solves", "deflection error <b>0.031%</b> vs 0.247%", "out-of-range loads <b>0.01%</b> vs 12%"],
    ["Baseline: one MLP predicts all three responses from (x, q, P, a).",
     "Scheme B: separate networks, exact support conditions, and a split shear network for the jump at the point load.",
     "Scheme C: linear superposition built into the model, so the network only learns the deflection influence surface; moment and shear follow from equilibrium.",
     "FEM checked against the closed-form solution and with a mesh-convergence study."],
    [("→ GitHub", B), ("→ Portfolio PDF", B + "/blob/main/docs/Computational_Beam_Project_Portfolio.pdf")],
) + project(
    "experiment", "assets/img/parker-truss.jpg", "3D model of the Parker truss",
    "Parker Truss Design, Load Testing and Failure Analysis",
    [("lab", "NCHU Structures Laboratory"), ("date", "Feb – Jun 2025")],
    "A statically determinate Parker truss bridge made of bamboo chopsticks: designed, analysed by hand, "
    "built, and loaded to failure.",
    ["self-weight <b>0.24 kg</b>", "predicted <b>20.10 kgf</b>", "measured <b>14.20 kgf (139 N)</b>", "ratio <b>70.6%</b>"],
    ["Determinacy checks, member-force analysis and virtual-work deflection calculations.",
     "It failed 29% below the linear prediction. Watching the failure pointed to three causes: early buckling of slender compression members, flexible hand-tied joints, and loading eccentricity.",
     "This gap between the linear model and the real bridge is a big part of why I now care about nonlinear and buckling-aware design."],
    [("→ GitHub", P_), ("→ Portfolio PDF", P_ + "/blob/main/Parker_Truss_Design_Load_Testing_Portfolio.pdf")],
) + project(
    "fem", "assets/img/rc-landmark.jpg", "MIDAS Civil displacement contour of the RC frame",
    "Finite Element Analysis &amp; Terrain Integration of a Three-Story RC Landmark",
    [("type", "capstone, Topic Study in Civil Engineering"), ("date", "Feb – Jun 2024"), ("tools", "MIDAS Civil · SketchUp · Metashape")],
    "A conceptual three-story reinforced-concrete building placed on the NCHU lakeside, from site survey "
    "to structural checks.",
    ["15 m × 15 m plan", "9 isolated footings", "allowable load <b>706.01 tf</b>"],
    ["UAV imagery and RTK control points for 3D site reconstruction in Metashape, integrated with the building in SketchUp.",
     "Structural analysis in MIDAS Civil: shear force, bending moment, displacement, and beam/column member checks.",
     "RC and foundation design: 50×50 cm columns, 50×60 cm beams, footings at 2.0 m depth."],
    [("→ GitHub", R), ("→ Portfolio PDF", R + "/blob/main/Finite_Element_Analysis_Terrain_Integration_RC_Landmark_Portfolio.pdf")],
) + '\n<div class="closing reveal">$ _</div>'

# ------------------------------------------------------------------ experience
EXPERIENCE = """
<div class="page-head">
  <h1><span class="c-fn">cat</span> experience.json</h1>
  <p>Education, honors, work and skills.</p>
</div>

<h2 class="section-title reveal"><span class="c-comment">//</span> education</h2>
<div class="card reveal">
  <h3>B.S. in Civil Engineering, National Chung Hsing University (NCHU)</h3>
  <div class="meta"><span><span class="k">period:</span> Feb 2023 – Jun 2026</span><span><i class="fas fa-location-dot"></i> Taichung, Taiwan</span></div>
  <ul>
    <li>Cumulative GPA 3.53/4.30; final four-semester GPA 4.00/4.30; cumulative rank 20/84.</li>
    <li>Transferred via competitive qualification from the Dept. of Soil and Environmental Sciences to Civil Engineering in Feb 2023.</li>
  </ul>
</div>
<div class="card reveal">
  <h3>B.S. program, Soil and Environmental Sciences, NCHU (transferred out)</h3>
  <div class="meta"><span><span class="k">period:</span> Sep 2021 – Jan 2023</span><span><i class="fas fa-location-dot"></i> Taichung, Taiwan</span></div>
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
    <div class="skill-row"><span class="k">programming</span>MATLAB (structural simulation, numerical analysis, neural-network modeling); Python (NumPy, SciPy, Matplotlib; FEM and topology optimization solvers); Git/GitHub</div>
    <div class="skill-row"><span class="k">engineering software</span>MIDAS Civil (finite element, static analysis); AutoCAD; SketchUp</div>
    <div class="skill-row"><span class="k">methods</span>Structural-response analysis, finite element modeling, modal analysis, numerical data generation, experimental failure analysis</div>
    <div class="skill-row"><span class="k">languages</span>Native speaker of Chinese and Taiwanese; fluent in English</div>
  </div>
</div>

<h2 class="section-title reveal" style="margin-top:2rem"><span class="c-comment">//</span> honors</h2>
<div class="card reveal">
  <h3>Mr. Guang-Cai Zhu Memorial Scholarship</h3>
  <div class="meta"><span><span class="k">from:</span> Chinese Institute of Civil and Hydraulic Engineering (CICHE)</span><span><span class="k">date:</span> Nov 2025</span></div>
  <ul><li>National scholarship (NT$20,000) awarded each year to one nominated civil engineering student per university.</li></ul>
</div>
<div class="card reveal">
  <h3>Academic Excellence Award (Dean's List), NCHU</h3>
  <div class="meta"><span><span class="k">date:</span> Apr 2025</span></div>
  <ul><li>Ranked 3rd in a class of 47 Civil Engineering students in the Fall 2024 semester.</li></ul>
</div>
<div class="card reveal">
  <h3>Industry-Sponsored Academic Scholarships</h3>
  <div class="meta"><span><span class="k">date:</span> 2025</span></div>
  <ul><li>3 corporate scholarships (NT$10,000 each) from Earthpower Construction, Kong Chou Education Foundation and Hongfa Engineering Consulting.</li></ul>
</div>
<div class="card reveal">
  <h3>Honorable Mention, NCHU Programming Contest</h3>
  <div class="meta"><span><span class="k">date:</span> Dec 2021</span></div>
</div>

<h2 class="section-title reveal" style="margin-top:2rem"><span class="c-comment">//</span> work &amp; teaching</h2>
<div class="card reveal">
  <h3>Student Assistant, IT Support — Computer and Information Networking Center, NCHU</h3>
  <div class="meta"><span><span class="k">period:</span> Jun – Jul 2026</span><span><i class="fas fa-location-dot"></i> Taichung, Taiwan</span></div>
  <ul>
    <li>Diagnosed and resolved 40+ hardware, software and network issues across 160+ computer terminals and A/V systems in 4 university facilities, independently solving 70% of technical inquiries.</li>
    <li>Wrote a Microsoft 365 installation guide and built an Excel tracking system with 30+ maintenance logs, which made later diagnoses about 30% faster.</li>
  </ul>
</div>
<div class="card reveal">
  <h3>Physics and Chemistry Tutor (private freelancer)</h3>
  <div class="meta"><span><span class="k">period:</span> Sep 2022 – Jun 2024; Aug 2026 – present</span><span><i class="fas fa-location-dot"></i> Taichung, Taiwan</span></div>
  <ul>
    <li>Tutored two junior high school students for 2 academic years: Newton's laws, work, energy and basic chemistry.</li>
    <li>Raised a student's class rank from about 20th to the top 10 by analyzing recurring exam errors and designing targeted review plans.</li>
    <li>Currently tutoring a high school student in physics, about 6 hours per week.</li>
  </ul>
</div>

<div class="closing reveal">];</div>
"""

# ------------------------------------------------------------------ life
LIFE = """
<div class="page-head">
  <h1><span class="c-fn">cd</span> ~/life</h1>
  <p>What I do when I'm not meshing things.</p>
</div>
<div class="card reveal">
  <h3>🏀 Captain, Dept. of Soil and Environmental Sciences Basketball Team</h3>
  <div class="meta"><span><span class="k">period:</span> Sep 2022 – Jun 2023</span><span><span class="k">result:</span> 4th, 2023 Earth Cup Men's Basketball Tournament</span></div>
  <p>I designed the drills and called the plays.</p>
</div>
<div class="card reveal">
  <h3>🏀 Team Member, Dept. of Civil Engineering Basketball Team</h3>
  <div class="meta"><span><span class="k">period:</span> Sep 2023 – Jun 2025</span><span><span class="k">result:</span> 4th, 2024 NCHU Interdepartmental Cup</span></div>
  <p>After transferring I started over on the bench. I boxed out, played defense, and worked with the incoming
    freshmen on their fundamentals. One of them became a key starter. I learned I did not need the title of
    captain to help the team.</p>
</div>
<div class="card reveal">
  <h3>🏃 Taichung International Half Marathon</h3>
  <div class="meta"><span><span class="k">date:</span> Jan 2026</span><span><span class="k">distance:</span> 21.1 km</span></div>
  <p>Trained for 20 weeks and finished.</p>
</div>
<div class="card reveal">
  <h3>🌏 Why structures</h3>
  <p>Early on February 6, 2016, a magnitude 6.4 earthquake woke me up in Tainan. The same earthquake brought
    down the 17-story Weiguan Jinlong Building a few kilometers away. I have been asking why one building falls
    while the ones around it stand ever since.</p>
</div>
"""


# ------------------------------------------------------------------ playground
PLAYGROUND = f"""
<div class="page-head">
  <h1>Topology optimization playground</h1>
  <p class="pg-what"><b>What is this?</b> You give the computer a block of material and tell it where the part is
    held and where it is pushed. It then removes the material that does little work, step by step. The shape
    that is left is the stiffest one it can make with the material you allow. Engineers use this method to
    design light brackets, bridges and aircraft parts.</p>
</div>

<div class="pg-wrap">

  <div class="pg-sec-h"><span class="pg-num">1</span> Pick an example. It starts by itself.</div>
  <div class="pg-cards">
    <button class="pg-card" data-preset="mbb"><b>Beam on two supports</b><span>Held at both bottom corners, pushed down in the middle.</span></button>
    <button class="pg-card" data-preset="cantilever"><b>Shelf bracket</b><span>Fixed to a wall on the left, a weight hangs on the right.</span></button>
    <button class="pg-card" data-preset="bridge"><b>Bridge</b><span>Held at both ends, loaded all along the top.</span></button>
  </div>

  <div class="pg-sec-h"><span class="pg-num">2</span> Watch the shape appear.</div>
  <div class="pg-status">
    <div class="pg-hint" id="pg-hint"></div>
    <div class="pg-ctl">
      <button class="btn btn-primary" id="pg-run">▶ Run</button>
      <button class="btn" id="pg-reset" title="Start again from the full block">↺ Start over</button>
    </div>
  </div>

  <div class="pg-custom" id="pg-custom" hidden>✎ Your own setup — not one of the examples above. Holds always sit on the bottom edge. Pick an example to go back.</div>
  <div class="pg-canvas-box"><canvas id="pg-canvas" aria-label="Design area"></canvas></div>

  <div class="pg-legend">
    <span class="lg-orange"><i class="lg-mat"></i>Material kept</span>
    <span class="lg-orange"><i class="lg-fade"></i>Being removed</span>
    <span><svg class="lg-svg" width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 L1 12 L15 12 Z" fill="var(--accent-2)"/></svg>Held, fixed</span>
    <span><svg class="lg-svg" width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 L1.5 11.5 L14.5 11.5 Z" fill="none" stroke="var(--accent-2)" stroke-width="1.6"/><circle cx="4.5" cy="15" r="2.3" fill="var(--accent-2)"/><circle cx="11.5" cy="15" r="2.3" fill="var(--accent-2)"/></svg>Held, can slide</span>
    <span><i class="lg-load"></i>Pushed here</span>
  </div>

  <div class="pg-cbar" id="pg-cbar" hidden>
    <div class="pg-cbar-h">
      <span><b>Stress</b> (von Mises, like an FEA result plot): <span class="c-dim">blue = little load, red = most load. “Line model” draws each member as a thin line, like a frame model.</span></span>
      <span class="pg-view"><button class="pg-btn on" data-view="lines">Line model</button><button class="pg-btn" data-view="stress">Stress colors</button><button class="pg-btn" data-view="shape">Plain shape</button></span>
    </div>
    <div class="pg-cbar-bar" id="pg-cbar-bar"></div>
    <div class="pg-cbar-ticks" id="pg-cbar-ticks"></div>
  </div>

  <div class="pg-tbl-wrap" id="pg-tbl-wrap">
    <div class="pg-tbl-h"><b>Loads and supports — type exact values</b>
      <label>span <input type="number" id="pg-span" value="12" min="1" max="200" step="0.5" /> m</label>
      <span class="c-dim" id="pg-grid-note"></span></div>
    <table class="pg-tbl" id="pg-tbl"></table>
    <div class="pg-tbl-foot">
      <button class="pg-btn" data-add="support">+ add hold</button>
      <button class="pg-btn" data-add="load">+ add push</button>
      <span class="c-dim" id="pg-gaps"></span>
    </div>
  </div>

  <div class="pg-stats">
    <span>step <b id="pg-it">0</b></span>
    <span>material used <b id="pg-v">–</b></span>
    <span>how much it bends <b id="pg-c">–</b> <small>(lower = stiffer)</small></span>
    <span id="pg-msg" class="pg-msg"></span>
  </div>

  <div class="pg-fa" id="pg-fa" hidden>
    <div class="pg-sec-h"><span class="pg-num">+</span> Internal forces: shear force and bending moment</div>
    <p class="pg-fa-note">The line model above is analysed again as a 2D frame: every line is a beam element (axial, shear and
      bending), its depth is measured from the optimized shape, and the forces and lengths are the ones in the “Loads and supports” table (kN, m). The diagrams are drawn along
      the members like a beam diagram in MIDAS Civil. Joints and sections come from the drawing, so treat the numbers as an
      illustration, not a design check.</p>
    <div class="pg-fa-bar">
      <span class="pg-view"><button class="pg-btn on" data-fa="M">Bending moment M</button><button class="pg-btn" data-fa="V">Shear force V</button><button class="pg-btn" data-fa="N">Axial force N</button></span>
    </div>
    <div class="pg-canvas-box"><canvas id="fa-canvas" aria-label="Internal force diagram"></canvas></div>
    <div class="pg-cbar-bar" id="fa-cbar"></div>
    <div class="pg-cbar-ticks" id="fa-ticks"></div>
    <div class="pg-fa-sum" id="fa-sum"></div>
  </div>

  <details class="pg-own" id="pg-own">
    <summary><span class="pg-num">3</span> Make your own (optional)</summary>
    <ol class="pg-howto">
      <li>Press <b>Clear all</b>.</li>
      <li>Choose a <b>Hold</b> tool and tap two points near the bottom edge (or drag along it). Holds always drop onto the bottom edge.</li>
      <li>Choose a <b>Push</b> arrow and tap where the force goes.</li>
      <li>Press <b>▶ Run</b>.</li>
      <li>For exact values, type the positions (m) and forces (kN) in the “Loads and supports” table under the drawing.</li>
    </ol>
    <div class="pg-toolrow">
      <div class="pg-group"><span class="pg-label">Hold</span>
        <button class="pg-btn on" data-tool="pin" title="This point cannot move">▲ fixed</button>
        <button class="pg-btn" data-tool="roller" title="This point can slide left and right, but not up or down">△ can slide</button>
      </div>
      <div class="pg-group"><span class="pg-label">Push</span>
        <button class="pg-btn pg-arrow" data-load="down" title="Push down">↓</button>
        <button class="pg-btn pg-arrow" data-load="up" title="Push up">↑</button>
        <button class="pg-btn pg-arrow" data-load="left" title="Push left">←</button>
        <button class="pg-btn pg-arrow" data-load="right" title="Push right">→</button>
      </div>
      <div class="pg-group">
        <button class="pg-btn" data-tool="erase" title="Tap a hold or a push to remove it">✕ Erase</button>
        <button class="pg-btn" data-preset="clear">🗑 Clear all</button>
      </div>
      <div class="pg-group"><span class="pg-label">Material allowed</span>
        <input type="range" id="pg-vol" min="0.2" max="0.6" step="0.05" value="0.3" aria-label="Material allowed" /><span id="pg-vol-v" class="pg-val">30%</span>
      </div>
    </div>
    <details class="pg-adv">
      <summary>Settings for engineers</summary>
      <div class="pg-group" style="margin-top:.6rem">
        <label class="pg-label" for="pg-mesh">mesh</label>
        <select id="pg-mesh" class="pg-sel"><option value="s">60 × 20 (fast)</option><option value="m">90 × 30</option><option value="l" selected>120 × 40 (detailed)</option></select>
        <label class="pg-label" for="pg-ft">filter</label>
        <select id="pg-ft" class="pg-sel"><option value="sensitivity">sensitivity</option><option value="density">density</option></select>
        <label class="pg-label" for="pg-rmin">filter radius</label>
        <input type="range" id="pg-rmin" min="1.5" max="4" step="0.1" value="1.8" /><span id="pg-rmin-v" class="pg-val">1.8</span>
      </div>
      <p class="note" style="margin:.5rem 0 0">A bigger filter radius gives thicker, simpler members. “How much it bends” is the compliance: force times displacement at the loads.</p>
    </details>
  </details>
</div>

<div class="grid-2" style="margin-top:2rem">
  <div class="card reveal">
    <h3>Something to try</h3>
    <ul>
      <li>Run <b>Beam on two supports</b>. A bottom bar appears: it stops the two corners from spreading apart.</li>
      <li>Now open <b>Make your own</b>, choose <b>▲ fixed</b> and tap the right corner. Run again: the bottom bar
        is gone, because the fixed corners already stop the spreading.</li>
      <li>Move <b>Material allowed</b> down to 20% and run again. The shape keeps the same idea but gets thinner.</li>
    </ul>
  </div>
  <div class="card reveal">
    <h3>What's running</h3>
    <ul>
      <li>A JavaScript port of my Python code in <a href="{GH}/topopt-2d" target="_blank" rel="noopener">topopt-2d</a>:
        the same four-node plane-stress element, SIMP penalty 3, sensitivity or density filter, and
        optimality-criteria update. Only the linear solver is different (a banded Cholesky factorization).</li>
      <li>Checked against the Python version on the half-MBB benchmark (60 × 20, 50% material):
        compliance <b>216.81</b> and <b>233.71</b>, in the same number of iterations (106 and 144).</li>
      <li>Everything runs in your browser; nothing is sent anywhere.</li>
    </ul>
  </div>
</div>
"""

PAGES = {
    "index.html": ("Wei-Siang (Morris) Wang — Structural Optimization & CAE",
                   "Wei-Siang (Morris) Wang — B.S. Civil Engineering, NCHU. Topology optimization, FEM and CAE.", INDEX),
    "projects.html": ("Projects — Morris Wang",
                      "Topology optimization, FEM neural-network surrogates, truss load testing and an RC capstone by Wei-Siang (Morris) Wang.", PROJECTS),
    "experience.html": ("Experience — Morris Wang",
                        "Education, coursework, work experience and skills of Wei-Siang (Morris) Wang.", EXPERIENCE),
    "playground.html": ("Topology Optimization Playground — Morris Wang",
                        "Tell the computer where a part is held and pushed, and watch it design the stiffest shape: an in-browser port of my topopt-2d optimizer.",
                        PLAYGROUND, ("topopt.js", "playground.js")),
    "life.html": ("Life — Morris Wang", "Basketball, running and tutoring.", LIFE),
}

for path, (title, desc, body, *scripts) in PAGES.items():
    (OUT / path).write_text(shell(path, title, desc, body, scripts[0] if scripts else ()), encoding="utf-8")
print("built", list(PAGES))
