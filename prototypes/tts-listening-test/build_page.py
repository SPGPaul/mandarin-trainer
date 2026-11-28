"""Builds site/index.html: a blind listening test across all engines whose audio folder exists."""
import os, json, random
from clips import CLIPS

HERE = os.path.dirname(__file__)
AUDIO = os.path.join(HERE, "site", "audio")
engines = sorted(e for e in os.listdir(AUDIO) if os.path.isdir(os.path.join(AUDIO, e)))
files = {e: {os.path.splitext(f)[0]: f for f in os.listdir(os.path.join(AUDIO, e))} for e in engines}
engines.append("phone")  # the phone's built-in voice (speechSynthesis), live
rnd = random.Random(7); order = engines[:]; rnd.shuffle(order)
labels = {e: "Stimme " + chr(65 + i) for i, e in enumerate(order)}

data = {"clips": [dict(id=c[0], group=c[1], hz=c[2], py=c[3], de=c[4]) for c in CLIPS],
        "voices": [dict(label=labels[e], key=e, files=files.get(e, {})) for e in order]}

html = """<!doctype html>
<!-- THROWAWAY. Wayfinder ticket: "TTS listening test". Blind comparison; the label-to-engine mapping is only revealed in the copied result. -->
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Stimmen-Test</title>
<style>
:root{--bg:#f6f4ef;--card:#fff;--ink:#1d1d1f;--mute:#6b6b70;--line:#e2dfd8;--accent:#d23f31;--sel:#fdeee9}
@media (prefers-color-scheme:dark){:root{--bg:#141416;--card:#1f1f23;--ink:#f2f2f2;--mute:#a0a0a8;--line:#34343a;--accent:#ff6b5b;--sel:#3a2320}}
*{box-sizing:border-box}body{margin:0 auto;max-width:640px;padding:16px 16px 60px;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
h1{font-size:22px;margin:6px 0}h2{font-size:17px;margin:22px 0 8px}.mute{color:var(--mute);font-size:14px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;margin:10px 0}
.hz{font-size:26px}.row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
button{font:inherit;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;padding:8px 10px;cursor:pointer}
button.play.on{background:var(--accent);color:#fff;border-color:var(--accent)}
table{width:100%;border-collapse:collapse}td,th{padding:6px 4px;border-bottom:1px solid var(--line);text-align:left;font-size:14px}
.stars button{padding:4px 7px;border:none;background:none;font-size:20px;color:var(--line)}.stars button.on{color:#e0a100}
.cta{width:100%;background:var(--accent);color:#fff;border:none;padding:13px;font-weight:700;margin-top:10px}
input,textarea{font:inherit;width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
.tag{font-size:11px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.05em}
</style></head><body>
<h1>Stimmen-Test</h1>
<div class="mute">Hör dir jede Zeile mit allen Stimmen an (am besten mit Kopfhörern). Bewerte unten jede Stimme und wähle deinen Favoriten. Die Namen der Stimmen sind absichtlich versteckt. Am Ende „Ergebnis kopieren“ und an Paul schicken.</div>
<div class="card"><label class="mute">Dein Name</label><input id="who" placeholder="z. B. Paul"></div>
<div id="clips"></div>
<h2>Deine Bewertung</h2>
<div class="card"><table id="rate"></table>
<div class="mute" style="margin-top:8px">Natürlich = klingt wie ein Mensch · Töne = die vier Töne klar unterscheidbar (siehe „Ton“-Zeilen)</div></div>
<div class="card"><label class="mute">Favorit</label><div class="row" id="fav"></div>
<label class="mute" style="display:block;margin-top:10px">Anmerkungen (optional)</label><textarea id="notes" rows="3"></textarea></div>
<button class="cta" id="copy">Ergebnis kopieren</button>
<script>
const D = __DATA__;
const st = {nat:{}, tone:{}, fav:null};
const audio = new Audio();
function phone(t){ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(t); u.lang='zh-CN'; u.rate=.85;
  const v=speechSynthesis.getVoices().find(v=>/zh[-_]CN/i.test(v.lang)); if(v) u.voice=v; speechSynthesis.speak(u); }
function play(btn, v, c){ document.querySelectorAll('.play.on').forEach(b=>b.classList.remove('on')); btn.classList.add('on');
  if (v.key==='phone') return phone(c.hz);
  audio.src = 'audio/'+v.key+'/'+v.files[c.id]; audio.play(); audio.onended=()=>btn.classList.remove('on'); }
const box = document.getElementById('clips'); let lastGroup='';
D.clips.forEach(c=>{
  if (c.group!==lastGroup){ lastGroup=c.group; box.insertAdjacentHTML('beforeend', `<h2>${{Wort:'Wörter',Phrase:'Phrasen',Satz:'Sätze',Ton:'Töne (einzelne Silben)',Mehrdeutig:'Zeichen mit mehreren Lesungen',Erzwungen:'Lesung/Ton erzwungen (nur wo möglich)'}[c.group]}</h2>`); }
  const el=document.createElement('div'); el.className='card';
  el.innerHTML=`<span class="tag">${c.group}</span><div><span class="hz">${c.hz}</span> <span class="mute">${c.py} · ${c.de}</span></div><div class="row"></div>`;
  D.voices.forEach(v=>{ const b=document.createElement('button'); b.className='play'; b.textContent='▶ '+v.label.replace('Stimme ',''); if(v.key!=='phone' && !v.files[c.id]){ b.disabled=true; b.textContent='– '+v.label.replace('Stimme ',''); b.style.opacity=.35; }
    b.title=v.label; b.onclick=()=>play(b,v,c); el.querySelector('.row').appendChild(b); });
  box.appendChild(el);
});
function stars(kind, label){ const cur=st[kind][label]||0; return `<span class="stars">${[1,2,3,4,5].map(n=>`<button class="${n<=cur?'on':''}" onclick="st.${kind}['${label}']=${n};draw()">★</button>`).join('')}</span>`; }
function draw(){
  document.getElementById('rate').innerHTML = '<tr><th></th><th>Natürlich</th><th>Töne</th></tr>' +
    D.voices.map(v=>`<tr><td>${v.label}</td><td>${stars('nat',v.label)}</td><td>${stars('tone',v.label)}</td></tr>`).join('');
  document.getElementById('fav').innerHTML = D.voices.map(v=>`<button class="${st.fav===v.label?'play on':''}" onclick="st.fav='${v.label}';draw()">${v.label}</button>`).join('');
}
draw();
document.getElementById('copy').onclick = async ()=>{
  const res = {name:document.getElementById('who').value, favourite:st.fav, natural:st.nat, tones:st.tone, notes:document.getElementById('notes').value,
               mapping:Object.fromEntries(D.voices.map(v=>[v.label,v.key])), ua:navigator.userAgent};
  const t = JSON.stringify(res,null,1);
  try{ await navigator.clipboard.writeText(t);}catch{ const ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  document.getElementById('copy').textContent='Kopiert ✓ – jetzt an Paul schicken';
};
</script></body></html>"""
open(os.path.join(HERE, "site", "index.html"), "w", encoding="utf-8").write(html.replace("__DATA__", json.dumps(data, ensure_ascii=False)))
print("voices:", {labels[e]: e for e in order})
