from __future__ import annotations

import html
import json


def _escape(value: object) -> str:
    return html.escape(str(value or ""))


def export_html(data: dict) -> str:
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    title = _escape(data.get("title"))
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>{title} · 学习网页</title>
  <style>
    :root{{--ink:#17243c;--muted:#657087;--paper:#fbf7ef;--card:#fffdf8;--accent:#ed6a4c;--line:#ded8cc}}
    *{{box-sizing:border-box}} body{{margin:0;background:var(--paper);color:var(--ink);font:16px/1.75 system-ui,-apple-system,"Segoe UI","PingFang SC",sans-serif}}
    header{{padding:64px max(24px,calc((100vw - 1040px)/2));background:#17243c;color:white}}
    header p{{max-width:780px;color:#d5dbea}} main{{max-width:1040px;margin:auto;padding:32px 24px 72px}}
    nav{{position:sticky;top:0;background:rgba(251,247,239,.95);padding:12px 0;border-bottom:1px solid var(--line);z-index:2}}
    nav button{{border:0;background:transparent;padding:10px 14px;color:var(--muted);cursor:pointer}} nav button.active{{color:var(--accent);font-weight:700}}
    section{{display:none;padding-top:26px}} section.active{{display:block}} .grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}}
    article,.card{{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px;box-shadow:0 8px 28px #17243c0d}}
    h1{{font-size:clamp(34px,6vw,64px);line-height:1.05;margin:0 0 18px}} h2{{font-size:28px}} h3{{margin-top:0}}
    .tag{{display:inline-block;background:#f5dfd7;color:#9b3c28;padding:4px 10px;border-radius:999px;margin:3px;font-size:13px}}
    .source{{color:var(--muted);font-size:13px}} details{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin:12px 0}}
    summary{{font-weight:700;cursor:pointer}} li{{margin:8px 0}} @media(max-width:600px){{header{{padding-top:42px}}nav{{overflow:auto;white-space:nowrap}}}}
  </style>
</head>
<body>
  <header><div id="hero"></div></header>
  <main>
    <nav id="nav"></nav>
    <div id="content"></div>
  </main>
  <script id="learning-data" type="application/json">{payload}</script>
  <script>
    const d=JSON.parse(document.getElementById('learning-data').textContent);
    const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}}[c]));
    document.getElementById('hero').innerHTML=`<p>${{esc(d.source.type)}} · ${{d.source.characters.toLocaleString()}} 字 · ${{esc(d.generationMode)}}</p><h1>${{esc(d.title)}}</h1><p>${{esc(d.overview.oneSentence)}}</p>`;
    const pages=[
      ['概览',`<h2>一页读懂</h2><article><h3>${{esc(d.overview.oneSentence)}}</h3><p>${{esc(d.overview.summary)}}</p><p class="source">${{esc(d.overview.readingGuide)}}</p></article><h2>主题</h2><div class="grid">${{d.themes.map(x=>`<article><h3>${{esc(x.title)}}</h3><p>${{esc(x.description)}}</p></article>`).join('')}}</div>`],
      ['章节',`<h2>章节导读</h2>${{d.chapters.map(x=>`<details><summary>${{esc(x.title)}} <span class="source">· ${{esc(x.sourceRef)}}</span></summary><p>${{esc(x.summary)}}</p><ul>${{x.takeaways.map(t=>`<li>${{esc(t)}}</li>`).join('')}}</ul></details>`).join('')}}`],
      ['概念',`<h2>核心概念</h2><div class="grid">${{d.concepts.map(x=>`<article><h3>${{esc(x.name)}}</h3><p>${{esc(x.explanation)}}</p><p class="source">出处：${{esc(x.sourceRef)}}</p>${{x.connections.map(t=>`<span class="tag">${{esc(t)}}</span>`).join('')}}</article>`).join('')}}</div>`],
      ['练习',`<h2>把理解变成输出</h2><div class="grid">${{d.exercises.map(x=>`<article><p class="source">${{esc(x.type)}} · ${{x.duration}} 分钟</p><h3>${{esc(x.title)}}</h3><p>${{esc(x.instruction)}}</p><strong>完成证据</strong><p>${{esc(x.evidence)}}</p></article>`).join('')}}</div>`],
      ['出处',`<h2>证据索引</h2>${{d.citations.map(x=>`<details><summary>${{esc(x.title)}} · ${{esc(x.locator)}}</summary><p>${{esc(x.excerpt)}}</p></details>`).join('')}}`]
    ];
    const nav=document.getElementById('nav'),content=document.getElementById('content');
    pages.forEach(([name,body],i)=>{{nav.insertAdjacentHTML('beforeend',`<button data-i="${{i}}">${{name}}</button>`);content.insertAdjacentHTML('beforeend',`<section data-i="${{i}}">${{body}}</section>`)}});
    function show(i){{document.querySelectorAll('button[data-i],section[data-i]').forEach(el=>el.classList.toggle('active',el.dataset.i==i))}}
    nav.addEventListener('click',e=>{{if(e.target.dataset.i)show(e.target.dataset.i)}});show(0);
  </script>
</body>
</html>"""

