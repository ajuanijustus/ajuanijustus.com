import React from "react";
import SecretPage, { Section, Tiles, Tile, Empty } from "../../components/secret/SecretPage";
import plants from "../../data/plants.json";
import "./secret-pages.css";

const label = (p) => (p.nickname ? `${p.name} (${p.nickname})` : p.name);
const range = ([a, b], unit = "") => (a === b ? `${a}${unit}` : `${a}–${b}${unit}`);

// one row per plant, a bar from the low end to the high end of its range on a shared scale
function RangeRows({ rows, max, ticks, format, className = "" }) {
  const pct = (v) => `${Math.min(v / max, 1) * 100}%`;
  return (
    <div className={`pl-rows ${className}`}>
      {rows.map((r) => (
        <div className="pl-row" key={r.key} title={r.title}>
          <span className="pl-row-name">{r.name}</span>
          <span className="pl-track">
            <i className="pl-bar" style={{ left: pct(r.from), width: `max(8px, calc(${pct(r.to)} - ${pct(r.from)}))` }} />
          </span>
          <span className="pl-row-value">{r.value}</span>
        </div>
      ))}
      <div className="pl-row pl-axis" aria-hidden="true">
        <span />
        <span className="pl-track">
          {ticks.map((t) => (
            <em key={t} style={{ left: pct(t) }}>
              {format(t)}
            </em>
          ))}
        </span>
        <span />
      </div>
    </div>
  );
}

// light target on a log scale, so 1,000 and 20,000 lux both fit
const LUX_MIN = 500;
const LUX_MAX = 30000;
const luxPos = (v) => (Math.log(v / LUX_MIN) / Math.log(LUX_MAX / LUX_MIN)) * 100;
const luxText = (v) => (v >= 1000 ? `${v / 1000}k` : v);

function LuxMeter({ lux: [lo, hi] }) {
  const left = luxPos(lo);
  const right = hi ? luxPos(hi) : 100;
  return (
    <div className="pl-lux" title={`${lo.toLocaleString("en-GB")}${hi ? `–${hi.toLocaleString("en-GB")}` : "+"} lux at midday`}>
      <span className="pl-lux-track">
        <i className={hi ? "" : "is-open"} style={{ left: `${left}%`, width: `${right - left}%` }} />
      </span>
      <span className="pl-lux-scale">
        <span>shade</span>
        <span>
          {luxText(lo)}
          {hi ? `–${luxText(hi)}` : "+"} lux
        </span>
        <span>sun</span>
      </span>
    </div>
  );
}

export default function Plants(props) {
  const all = plants.plants;
  const list = all.filter((p) => !p.lost);
  const lost = all.filter((p) => p.lost);
  const kinds = new Set(list.map((p) => p.species)).size;
  const gifts = list.filter((p) => /gift/.test(p.from)).length;
  const oldest = Math.min(...list.map((p) => p.year || Infinity));
  const thirstiest = [...list].sort((a, b) => a.waterDays[0] - b.waterDays[0])[0];

  const byDistance = [...list].sort((a, b) => a.distance[0] + a.distance[1] - (b.distance[0] + b.distance[1]));
  const byWater = [...list].sort((a, b) => a.waterDays[0] + a.waterDays[1] - (b.waterDays[0] + b.waterDays[1]));

  return (
    <SecretPage {...props} title="Plants" subtitle="the green roommates, where they sit, how often they drink, and what each one is currently complaining about.">
      {!list.length ? (
        <Empty>coming soon.</Empty>
      ) : (
        <>
          <Section>
            <Tiles>
              <Tile value={list.length} label="plants" foot={kinds < list.length ? `${kinds} kinds` : null} />
              {gifts > 0 && <Tile value={gifts} label={gifts === 1 ? "gift" : "gifts"} />}
              {oldest !== Infinity && <Tile value={oldest} label="longest with me" foot={[...new Set(list.filter((p) => p.year === oldest).map((p) => p.name.toLowerCase()))].join(", ")} />}
              {thirstiest && <Tile value={`${range(thirstiest.waterDays)}d`} label="thirstiest" foot={`the ${thirstiest.name.toLowerCase()}`} />}
              {lost.length > 0 && <Tile value={lost.length} label="lost" foot={lost.map((p) => p.name.toLowerCase()).join(", ")} />}
            </Tiles>
          </Section>

          <div className="sp-row">
            <Section title="Where they sit" desc="distance from the window. the sun-lovers live on the sill, the rest step back.">
              <RangeRows
                className="is-window"
                max={3}
                ticks={[0, 1, 2, 3]}
                format={(t) => (t === 0 ? "window" : `${t} m`)}
                rows={byDistance.map((p) => ({
                  key: label(p),
                  name: label(p),
                  from: p.distance[0],
                  to: p.distance[1],
                  value: p.distance[1] <= 0.2 ? "sill" : `${range(p.distance)} m`,
                  title: p.place,
                }))}
              />
            </Section>
            <Section title="How often they drink" desc="days between waterings in winter. always check the soil first.">
              <RangeRows
                max={35}
                ticks={[0, 7, 14, 21, 28, 35]}
                format={(t) => (t === 0 ? "0" : `${t / 7}w`)}
                rows={byWater.map((p) => ({
                  key: label(p),
                  name: label(p),
                  from: p.waterDays[0],
                  to: p.waterDays[1],
                  value: `${range(p.waterDays)}d`,
                  title: p.water,
                }))}
              />
            </Section>
          </div>

          <Section title="Everyone" desc="how each one is doing, and what i'm meant to do about it.">
            <div className="pl-grid">
              {list.map((p) => (
                <article className="pl-card" key={label(p)}>
                  <i className="pl-rule" />
                  <h3>
                    {p.name}
                    {p.nickname && <span className="pl-nick"> {p.nickname}</span>}
                  </h3>
                  <span className="pl-species">{p.species}</span>
                  <span className="pl-from">{p.from}</span>
                  <LuxMeter lux={p.lux} />
                  <dl className="pl-facts">
                    <div>
                      <dt>place</dt>
                      <dd>{p.place}</dd>
                    </div>
                    <div>
                      <dt>water</dt>
                      <dd>{p.water}</dd>
                    </div>
                    <div>
                      <dt>now</dt>
                      <dd>{p.status}</dd>
                    </div>
                  </dl>
                  {p.care && <p className="pl-care">{p.care}</p>}
                </article>
              ))}
            </div>
          </Section>

          {lost.length > 0 && (
            <Section title="Lost along the way">
              <ul className="pl-lost">
                {lost.map((p) => (
                  <li key={label(p)}>
                    <span>
                      {p.name} <em>{p.species}</em>
                    </span>
                    <span>{[p.from, p.status].filter(Boolean).join(". ")}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {plants.howToMeasure && <p className="pl-note">measuring light: {plants.howToMeasure}</p>}
        </>
      )}
    </SecretPage>
  );
}
