const $ = s => document.querySelector(s);
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playing = !reduced.matches;
let dark = false;

function make(tag, parent, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}

function showCitation(p) {
  const fields = {
    title: p.title, author: p.authors.join(" and "), journal: p.journal,
    year: p.year, volume: p.volume, number: p.issue, pages: p.pages || p.article, doi: p.doi
  };
  const body = Object.entries(fields).filter(([,v]) => v)
    .map(([k,v]) => "  " + k + " = {" + v + "}").join(",\n");
  $("pre").textContent = "@article{" + p.key + ",\n" + body + "\n}";
  $("dialog").showModal();
}

for (const p of publications) {
  const article = make("article", $("#list"));
  const link = "https://doi.org/" + p.doi;
  make("a",make("h3",article),p.title).href = link;
  const authors = make("p",article,"","authors");
  p.authors.forEach((name,i) => {
    if (i) authors.append(i === p.authors.length-1 ? " & " : ", ");
    make(name === "Jungoung Kim" ? "strong" : "span",authors,name);
  });
  const venue = make("p",article,"","journal");
  make("em",venue,p.journal);
  venue.append([p.volume,p.article || p.pages,p.year].filter(Boolean).map(v=>", "+v).join(""));
  const links = make("div",article,"","paper-links");
  const doi = make("a",links,"Journal","external");
  doi.href = link;

  make("button",links,"BibTeX").onclick = () => showCitation(p);
}

function controls() {
  $("#motion img").src = "assets/" + (playing ? "pause" : "play") + ".svg";
  $("#motion").setAttribute("aria-label", (playing ? "Pause animation" : "Play animation"));
  $("#theme img").src = "assets/" + (dark ? "sun" : "moon") + ".svg";
  $("#theme").setAttribute("aria-label",(dark ? "Light mode" : "Dark mode"));
  $("#copy").setAttribute("aria-label","Copy email");
  root.classList.toggle("dark",dark);
}
$("#theme").onclick = () => {dark = !dark;controls();};
$("#motion").onclick = () => {playing = !playing;controls();};
reduced.onchange = () => {playing = !reduced.matches;controls();};
controls();
async function copy(el, button) {
  try {
    await navigator.clipboard.writeText(el.textContent);
    if (button.id === "copy") {
      $("#copy img").src = "assets/check.svg";
      setTimeout(()=>$("#copy img").src = "assets/copy.svg",1800);
    } else {
      button.textContent = "Copied";
      setTimeout(()=>button.textContent="Copy citation",1800);
    }
  } catch {
    getSelection().selectAllChildren(el);
  }
}
$("#copy").onclick = () => copy($(".address a"),$("#copy"));
$("#copyBib").onclick = () => copy($("pre"),$("#copyBib"));
