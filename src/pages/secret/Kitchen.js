import React, { useEffect, useState } from "react";
import SecretPage, { Section, Tabs, Empty, themeVars } from "../../components/secret/SecretPage";
import recipes from "../../data/recipes.json";
import "./secret-pages.css";

const inline = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
const cells = (line) => line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

// just enough markdown for a recipe: headings, lists, paragraphs, bold, and tables.
// a table with more than one amount column shows one at a time, picked with `col`
function renderMarkdown(text, col, setCol) {
  const out = [];
  let list = null;
  let table = null;
  const flush = () => {
    if (list) out.push(list.ordered ? <ol key={out.length}>{list.items}</ol> : <ul key={out.length}>{list.items}</ul>);
    list = null;
    if (table) {
      const [head, ...rows] = table;
      const pick = Math.min(col, head.length - 1);
      out.push(
        <div key={out.length}>
          {head.length > 2 && (
            <div className="kt-amounts">
              {head.slice(1).map((h, i) => (
                <button key={h} className={`kt-amount${pick === i + 1 ? " is-active" : ""}`} onClick={() => setCol(i + 1)}>
                  {h.toLowerCase()}
                </button>
              ))}
            </div>
          )}
          <dl className="kt-table">
            {rows.map((r, i) => (
              <div key={i}>
                <dt>{inline(r[0])}</dt>
                <dd>{inline(r[pick] || "")}</dd>
              </div>
            ))}
          </dl>
        </div>
      );
    }
    table = null;
  };
  text.split("\n").forEach((raw) => {
    const line = raw.trim();
    if (line.startsWith("|")) {
      if (list) flush();
      if (/^\|[\s|:-]+\|$/.test(line)) return;
      (table = table || []).push(cells(line));
      return;
    }
    if (table) flush();
    const bullet = line.match(/^[-*]\s+(.*)/);
    const numbered = line.match(/^\d+[.)]\s+(.*)/);
    if (bullet || numbered) {
      const ordered = !!numbered;
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push(<li key={list.items.length}>{inline((bullet || numbered)[1])}</li>);
      return;
    }
    flush();
    if (!line) return;
    const h = line.match(/^#{1,4}\s+(.*)/);
    out.push(h ? <h3 key={out.length}>{h[1]}</h3> : <p key={out.length}>{inline(line)}</p>);
  });
  flush();
  return out;
}

// counts for the card: ingredient lines (list items or table rows) and numbered steps
function counts(body) {
  const sections = body.split(/^#{1,4}\s+/m);
  const find = (re) => sections.find((s) => re.test(s.split("\n")[0])) || "";
  const ing = find(/ingredient/i)
    .split("\n")
    .filter((l) => /^\s*[-*]\s/.test(l) || (/^\s*\|/.test(l) && !/^\s*\|[\s|:-]+\|\s*$/.test(l))).length;
  const hasTable = /^\s*\|/m.test(find(/ingredient/i));
  const steps = find(/method|steps/i)
    .split("\n")
    .filter((l) => /^\s*\d+[.)]\s/.test(l)).length;
  return { ingredients: hasTable ? ing - 1 : ing, steps };
}

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toLowerCase() : null);

const photo = (r) => (r.photo ? `${process.env.PUBLIC_URL}/secret/kitchen/${r.photo}` : null);

export default function Kitchen(props) {
  const [open, setOpen] = useState(null);
  const [col, setCol] = useState(1);
  const [tag, setTag] = useState("all");
  const tags = ["all", ...new Set(recipes.flatMap((r) => r.tags))];
  const shown = tag === "all" ? recipes : recipes.filter((r) => r.tags.includes(tag));

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <SecretPage {...props} title="Kitchen" subtitle="the recipes i actually make, again and again.">
      {!recipes.length ? (
        <Empty>coming soon.</Empty>
      ) : (
        <Section>
          {tags.length > 2 && recipes.length > 1 && (
            <div className="kt-filter">
              <Tabs tabs={tags.map((t) => ({ id: t, label: t }))} active={tag} onChange={setTag} />
            </div>
          )}
          <div className="kt-grid">
            {shown.map((r) => (
              <button className="kt-card" key={r.slug} onClick={() => {
                  setCol(1);
                  setOpen(r);
                }}>
                <div className={`kt-photo${photo(r) ? "" : " is-type"}`}>
                  {photo(r) ? (
                    <img src={photo(r)} alt="" loading="lazy" />
                  ) : (
                    <>
                      <i className="kt-rule" />
                      <span className="kt-cover-title">{r.title}</span>
                      <span className="kt-cover-meta">
                        {[`${counts(r.body).ingredients} ingredients`, `${counts(r.body).steps} steps`, fmtDate(r.date)].filter(Boolean).join(" · ")}
                      </span>
                    </>
                  )}
                </div>
                <div className="kt-body">
                  {photo(r) && <h3>{r.title}</h3>}
                  <div className="kt-tags">
                    {r.time && <span>⏱ {r.time}</span>}
                    {r.serves && <span>serves {r.serves}</span>}
                    {r.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Section>
      )}
      {open && (
        <div className="kt-modal" onClick={() => setOpen(null)} style={themeVars(props.theme)}>
          <div className="kt-sheet" role="dialog" aria-modal="true" aria-label={open.title} onClick={(e) => e.stopPropagation()}>
            <button className="kt-close" onClick={() => setOpen(null)} aria-label="close">
              ×
            </button>
            <h2>{open.title}</h2>
            <div className="kt-tags">
              {open.time && <span>⏱ {open.time}</span>}
              {open.serves && <span>serves {open.serves}</span>}
              {open.date && <span>written {fmtDate(open.date)}</span>}
            </div>
            {renderMarkdown(open.body, col, setCol)}
          </div>
        </div>
      )}
    </SecretPage>
  );
}
