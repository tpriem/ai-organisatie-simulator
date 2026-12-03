import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  WidthType,
  ShadingType,
  BorderStyle,
  ImageRun,
} from "docx";
import { renderHtmlToPdf } from "./generateReportPdf.js";
import { radarSvg, RADAR_KLEUREN } from "../../src/radar.js";

// Weergave van het volwassenheidsrapport in Word en PDF. De inhoud komt uit één gegevensmodel
// (src/rapportVolwassenheid.js); hier zit alleen de opmaak.

const HEADER_FILL = "241B4B";
const LIGHT_FILL = "F1F0F9";
const TABEL_BREEDTE = 9000;
const MAX_NIVEAU = 5;

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---- PDF ---------------------------------------------------------------------------------------

/** Het profiel: per onderdeel een balk met het niveau en een streep op het doel. */
function profielHtml(b) {
  const kolommen = b.kolommen;
  const kop = `<tr><th>${esc(kolommen[0])}</th><th class="balkkolom"></th>${kolommen.slice(1).map((k) => `<th>${esc(k)}</th>`).join("")}</tr>`;
  let groep = null;
  const rijen = b.rijen
    .map((r) => {
      const groepRij = r.groep !== groep ? `<tr class="groep"><td colspan="${kolommen.length + 1}">${esc(r.groep)}</td></tr>` : "";
      groep = r.groep;
      const vul = r.niveau === null ? 0 : Math.max(r.niveau, 0.12) * (100 / MAX_NIVEAU);
      const balk = `<div class="balk"><div class="vul${r.niveau === null ? " leeg" : ""}" style="width:${vul}%"></div><div class="doel" style="left:${(r.doel * 100) / MAX_NIVEAU}%"></div></div>`;
      return `${groepRij}<tr><td class="naam">${esc(r.naam)}</td><td class="balkkolom">${balk}</td><td>${esc(r.niveauTekst)}</td><td>${esc(r.doelTekst)}</td><td>${esc(r.gatTekst)}</td>${
        r.onderbouwing ? `<td>${esc(r.onderbouwing)}</td>` : ""
      }</tr>`;
    })
    .join("");
  return `<table class="profiel"><thead>${kop}</thead><tbody>${rijen}</tbody></table>`;
}

// ---- De blokken van het verhalende rapport (src/rapportVerhaal.js) ------------------------------

const balk = (score, norm, positieId, mediaan) =>
  `<div class="sbalk"><div class="vul p-${positieId ?? "geen"}" style="width:${Math.max(0, Math.min(100, score ?? 0))}%"></div><div class="normstreep" style="left:${norm}%"></div>${
    Number.isFinite(mediaan) ? `<div class="groepstip" style="left:${mediaan}%"></div>` : ""
  }</div>`;

function onderdelenHtml(b) {
  return `<div class="onderdelen">${b.groepen
    .map(
      (g) =>
        `<div class="kolom"><p class="kolomkop">${esc(g.naam)}</p>${g.onderdelen
          .map((o) => `<div class="tegel"><strong>${esc(o.naam)}</strong><span>${esc(o.beschrijving)}</span><em>${o.themas.map(esc).join(" · ")}</em></div>`)
          .join("")}</div>`
    )
    .join("")}</div>`;
}

function tredenHtml(b) {
  return `<div class="treden">${b.treden
    .map(
      (t) =>
        `<div class="trede${t.punten === b.norm ? " isnorm" : ""}" style="margin-top:${(5 - t.niveau) * 9}px"><span class="punten">${t.punten}</span><strong>${t.niveau} · ${esc(t.naam)}</strong><span>${esc(t.beschrijving)}</span>${
          t.punten === b.norm ? '<b class="normlabel">de norm</b>' : ""
        }</div>`
    )
    .join("")}</div>`;
}

function scorebalkenHtml(b) {
  const metGroep = b.rijen.some((r) => Number.isFinite(r.mediaan));
  let groep = null;
  const rijen = b.rijen
    .map((r) => {
      const kopje = r.groep !== groep ? `<tr class="groep"><td colspan="4">${esc(r.groep)}</td></tr>` : "";
      groep = r.groep;
      return `${kopje}<tr><td class="naam">${esc(r.naam)}</td><td class="balkcel">${balk(r.score, r.norm, r.positieId, r.mediaan)}</td><td class="getal">${r.score ?? "–"}</td><td class="pos p-${r.positieId ?? "geen"}">${esc(r.positie)}</td></tr>`;
    })
    .join("");
  return `<table class="scores"><tbody>${rijen}</tbody></table><p class="scorelegenda"><i class="l-score"></i>uw score<i class="l-norm"></i>de norm${metGroep ? '<i class="l-groep"></i>middelste organisatie van de groep' : ""}</p>`;
}

function eensheidHtml(b) {
  const nummer = new Map(b.rollen.map((r, i) => [r, i + 1]));
  const rijen = b.rijen
    .map(
      (r) =>
        `<tr><td class="naam">${esc(r.naam)}<span>${esc(r.onderdeel)}</span></td><td class="balkcel"><div class="spreiding"><div class="bereik" style="left:${r.laagste}%;width:${Math.max(r.hoogste - r.laagste, 1)}%"></div>${r.perRol
          .map((p) => `<b style="left:${p.score}%">${nummer.get(p.rol) ?? ""}</b>`)
          .join("")}</div></td><td class="pos o-${r.oordeel}">${esc(r.oordeelTekst)}</td></tr>`
    )
    .join("");
  return `<table class="eensheid"><tbody>${rijen}</tbody></table><p class="scorelegenda">${b.rollen.map((r, i) => `<b class="rolnr">${i + 1}</b>${esc(r)}`).join("")}<span class="schaal">van 0 (links) tot 100 (rechts)</span></p>`;
}

function routeHtml(b) {
  return `<div class="route">${b.stappen
    .map(
      (s) =>
        `<div class="halte p-${s.positieId ?? "geen"}"><div class="bol">${String(s.nr).padStart(2, "0")}</div><div class="wat"><strong>${esc(s.label.replace(/^\d+\s/, ""))}</strong><span>${esc(s.titel)}</span>${
          s.themas.length > 0 ? `<em>${s.themas.map(esc).join(" · ")}</em>` : ""
        }</div><div class="stand">${s.score === null ? "" : balk(s.score, s.norm, s.positieId)}<span class="getal">${s.score ?? ""}</span><span class="pos p-${s.positieId ?? "geen"}">${esc(s.positie)}</span></div></div>`
    )
    .join("")}</div>`;
}

function themakaartHtml(b) {
  const treden = b.stellingen
    .map(
      (s) =>
        `<li class="s-${s.stand}"><span class="nr">${s.niveau}</span><i></i><span class="tekst">${esc(s.tekst)}${
          s.stemmen ? `<span class="stem${s.verdeeld ? " verdeeld" : ""}">${esc(s.stemmen)}</span>` : `<span class="stem">${esc(s.standTekst)}</span>`
        }</span></li>`
    )
    .join("");
  const actie = b.actie
    ? `<div class="actie"><span class="winst">+${b.actie.winst}</span><p class="actiekop">${esc(b.actie.kop)}</p><p>${esc(b.actie.tekst)}</p>${b.actie.concreet ? `<p class="concreet">${esc(b.actie.concreet)}</p>` : ""}</div>`
    : `<div class="actie klaar"><p class="actiekop">Alle treden staan</p><p>Houd dit vast en toets af en toe of het nog klopt.</p></div>`;
  return `<div class="thema"><div class="themakop"><div><strong>${esc(b.naam)}</strong>${b.stap ? `<span class="stapchip">${esc(b.stap)}</span>` : ""}</div><div class="themascore"><span class="getal">${b.score ?? "–"}</span><span class="pos p-${b.positieId ?? "geen"}">${esc(b.positie)}</span></div></div><p class="beschr">${esc(b.beschrijving)}</p>${balk(b.score, b.norm, b.positieId)}${
    b.overleg ? `<p class="overleg">${esc(b.overleg)}</p>` : ""
  }<ol class="ladder">${treden}</ol>${actie}</div>`;
}

function boekkaderHtml(b) {
  return `<div class="boek"><p class="boeklabel">${esc(b.stap)}</p><p class="boektitel">${esc(b.titel)}</p><p class="kernzin">${esc(b.kernzin)}</p><p>${esc(b.tekst)}</p><p class="verwijzing">${esc(b.verwijzing)}</p></div>`;
}

function actiesHtml(b) {
  return `<div class="acties">${b.items
    .map(
      (i) =>
        `<div class="actiekaart"><div class="bol">${i.nr}</div><div class="wat"><p class="kopregel"><strong>${esc(i.titel)}</strong><span>${esc(i.onderdeel)}${i.stap ? ` · ${esc(i.stap)}` : ""}</span></p><p>${esc(i.tekst)}</p>${
          i.concreet ? `<p class="concreet">${esc(i.concreet)}</p>` : ""
        }</div><span class="winst">+${i.winst}</span></div>`
    )
    .join("")}</div>`;
}

/** Het radardiagram, met de legenda eronder. */
function radarHtml(b) {
  const heeft = (sleutel) => b.assen.every((a) => Number.isFinite(a[sleutel]));
  // Dezelfde volgorde als radarLegenda in src/radar.js.
  const klassen = ["eigen", ...(heeft("norm") ? ["norm"] : []), ...(heeft("mediaan") ? ["vergelijk"] : []), ...(heeft("q1") && heeft("q3") ? ["band"] : []), ...(heeft("vorige") ? ["vorige"] : [])];
  const legenda = b.legenda.map((tekst, i) => `<span><i class="${klassen[i] ?? "eigen"}"></i>${esc(tekst)}</span>`).join("");
  return `<figure class="radar">${radarSvg(b, { kleuren: RADAR_KLEUREN.papier })}<figcaption>${legenda}</figcaption></figure>`;
}

export function bouwVolwassenheidHtml(model) {
  const blokken = model.blokken
    .map((b) => {
      if (b.soort === "kop") {
        const pagina = b.nieuwePagina ? ' class="nieuwe-pagina"' : "";
        return b.niveau === 1 ? `<h2${pagina}>${esc(b.tekst)}</h2>` : `<h3>${esc(b.tekst)}</h3>`;
      }
      if (b.soort === "alinea") {
        const klasse = b.stijl && b.stijl !== "normaal" ? ` class="${b.stijl}"` : b.label ? ' class="gelabeld"' : "";
        return b.label ? `<p${klasse}><strong>${esc(b.label)}</strong><br />${esc(b.tekst)}</p>` : `<p${klasse}>${esc(b.tekst)}</p>`;
      }
      if (b.soort === "lijst") return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
      if (b.soort === "genummerd") return `<ol>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>`;
      if (b.soort === "kader") return `<div class="kader"><p class="kadertitel">${esc(b.titel)}</p><ol>${b.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol></div>`;
      if (b.soort === "profiel") return profielHtml(b);
      if (b.soort === "radar") return radarHtml(b);
      if (b.soort === "onderdelen") return onderdelenHtml(b);
      if (b.soort === "treden") return tredenHtml(b);
      if (b.soort === "scorebalken") return scorebalkenHtml(b);
      if (b.soort === "eensheid") return eensheidHtml(b);
      if (b.soort === "route") return routeHtml(b);
      if (b.soort === "themakaart") return themakaartHtml(b);
      if (b.soort === "boekkader") return boekkaderHtml(b);
      if (b.soort === "acties") return actiesHtml(b);
      if (b.soort === "tabel") {
        return `<table><thead><tr>${b.kolommen.map((k) => `<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${b.rijen
          .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`;
      }
      return "";
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #241b4b; font-size: 11px; margin: 0; padding: 32px 40px; }
  h1 { font-size: 22px; text-align: center; margin: 0 0 4px; }
  .subtitle { text-align: center; color: #4d4a70; font-size: 14px; margin: 0 0 4px; }
  .meta { text-align: center; color: #6b6a8f; font-size: 10px; margin: 0 0 2px; }
  .disclaimer { font-style: italic; color: #6b6a8f; font-size: 9px; margin: 12px 0 18px; }
  h2 { font-size: 15px; border-bottom: 2px solid #7b4feb; padding-bottom: 4px; margin: 24px 0 10px; page-break-after: avoid; }
  h2.nieuwe-pagina { break-before: page; margin-top: 0; }
  h3 { font-size: 12.5px; color: #7b4feb; margin: 18px 0 6px; page-break-after: avoid; }
  p { line-height: 1.5; margin: 0 0 8px; }
  p.noot { font-style: italic; color: #6b6a8f; font-size: 10px; }
  p.waarschuwing { color: #b45309; }
  p.lead { font-size: 13px; line-height: 1.5; color: #241b4b; font-weight: bold; margin-bottom: 12px; }
  p.gelabeld { margin-bottom: 6px; break-inside: avoid; }
  p.gelabeld strong { display: inline-block; margin-bottom: 1px; }
  ul, ol { margin: 0 0 10px; padding-left: 20px; }
  li { line-height: 1.5; margin-bottom: 4px; }
  .kader { background: #f1f0f9; border-left: 5px solid #7b4feb; border-radius: 0 10px 10px 0; padding: 12px 16px 6px; margin: 0 0 14px; break-inside: avoid; }
  .kadertitel { font-weight: bold; color: #241b4b; font-size: 12px; margin: 0 0 6px; }
  .kader ol { margin-bottom: 6px; }
  .kader li { margin-bottom: 5px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10px; }
  th, td { border: 1px solid #d2d0e6; padding: 5px 8px; text-align: left; vertical-align: top; }
  th { background: #241b4b; color: white; }
  tr:nth-child(even) td { background: #f7f6fc; }
  tr { page-break-inside: avoid; }
  table.profiel { break-inside: avoid; }
  table.profiel td { background: #ffffff; vertical-align: middle; white-space: nowrap; }
  table.profiel td.naam { white-space: normal; font-weight: bold; color: #241b4b; }
  table.profiel .balkkolom { width: 34%; }
  table.profiel tr.groep td { background: #f1f0f9; color: #7b4feb; font-weight: bold; font-size: 9px; text-transform: uppercase; letter-spacing: 0.04em; padding: 3px 8px; }
  .balk { position: relative; height: 12px; background: #e9e7f5; border-radius: 6px; }
  .balk .vul { height: 12px; border-radius: 6px; background: #7b4feb; }
  .balk .vul.leeg { background: transparent; }
  .balk .doel { position: absolute; top: -3px; width: 2px; height: 18px; margin-left: -1px; background: #241b4b; }
  figure.radar { margin: 4px auto 12px; width: 78%; break-inside: avoid; }
  figure.radar figcaption { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 18px; font-size: 10px; color: #4d4a70; margin-top: 2px; }
  figure.radar figcaption span { display: inline-flex; align-items: center; gap: 6px; }
  figure.radar figcaption i { display: inline-block; width: 18px; height: 0; border-top: 2.5px solid #7b4feb; }
  figure.radar figcaption i.vergelijk { border-top: 2px dashed #0e7fa3; }
  figure.radar figcaption i.band { height: 9px; border-top: none; background: rgba(14, 127, 163, 0.18); }
  figure.radar figcaption i.vorige { border-top: 1.5px dotted #8a88a8; }
  figure.radar figcaption i.norm { border-top: 1.6px dashed #6b6a8f; }

  /* Het verhalende rapport. Kleuren voor de stand tegenover de norm. */
  .p-boven { --stand: #15926a; } .p-net { --stand: #c98a06; } .p-onder { --stand: #d5652a; } .p-ver { --stand: #c23b3b; } .p-geen { --stand: #9d9bbd; }
  .pos { color: var(--stand, #6b6a8f); font-weight: bold; font-size: 9.5px; white-space: nowrap; }
  .getal { font-weight: bold; font-size: 13px; color: #241b4b; }
  .sbalk { position: relative; height: 10px; background: #e9e7f5; border-radius: 5px; }
  .sbalk .vul { height: 10px; border-radius: 5px; background: var(--stand, #7b4feb); }
  .sbalk .normstreep { position: absolute; top: -4px; width: 2px; height: 18px; margin-left: -1px; background: #241b4b; }
  .sbalk .groepstip { position: absolute; top: 1px; width: 8px; height: 8px; margin-left: -4px; background: #0e7fa3; transform: rotate(45deg); }
  .scorelegenda { font-size: 9px; color: #6b6a8f; margin: 0 0 12px; }
  .scorelegenda i { display: inline-block; vertical-align: middle; margin: 0 5px 0 12px; }
  .scorelegenda i:first-child { margin-left: 0; }
  .scorelegenda .l-score { width: 16px; height: 7px; border-radius: 4px; background: #7b4feb; }
  .scorelegenda .l-norm { width: 2px; height: 12px; background: #241b4b; }
  .scorelegenda .l-groep { width: 7px; height: 7px; background: #0e7fa3; transform: rotate(45deg); }
  .scorelegenda .rolnr, .spreiding b { display: inline-block; width: 14px; height: 14px; line-height: 14px; border-radius: 7px; background: #241b4b; color: #fff; font-size: 8.5px; text-align: center; font-weight: bold; }
  .scorelegenda .rolnr { margin: 0 4px 0 10px; }
  .scorelegenda .rolnr:first-child { margin-left: 0; }
  .scorelegenda .schaal { margin-left: 14px; font-style: italic; }

  .onderdelen { display: flex; gap: 14px; margin: 4px 0 12px; }
  .onderdelen .kolom { flex: 1; }
  .kolomkop { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #7b4feb; font-weight: bold; margin: 0 0 5px; }
  .tegel { border: 1px solid #d2d0e6; border-left: 4px solid #7b4feb; border-radius: 0 8px 8px 0; padding: 6px 10px; margin-bottom: 6px; break-inside: avoid; }
  .tegel strong { display: block; font-size: 11.5px; color: #241b4b; }
  .tegel span { display: block; font-size: 9.5px; line-height: 1.4; color: #4d4a70; }
  .tegel em { display: block; font-size: 9px; color: #7b4feb; font-style: normal; margin-top: 2px; }

  .treden { display: flex; gap: 6px; align-items: flex-end; margin: 6px 0 14px; break-inside: avoid; }
  .trede { flex: 1; position: relative; border: 1px solid #d2d0e6; border-top: 4px solid #b9a8f2; border-radius: 8px; padding: 6px 8px 8px; background: #f7f6fc; }
  .trede.isnorm { border-top-color: #241b4b; background: #efeafc; }
  .trede .punten { float: right; font-weight: bold; color: #7b4feb; font-size: 12px; }
  .trede strong { display: block; font-size: 10.5px; color: #241b4b; margin-bottom: 2px; }
  .trede span { font-size: 9px; line-height: 1.35; color: #4d4a70; }
  .trede .normlabel { display: block; margin-top: 4px; font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #241b4b; }

  table.scores, table.eensheid { margin-bottom: 4px; break-inside: avoid; }
  table.scores td, table.eensheid td { border: none; border-bottom: 1px solid #ebe9f5; background: #fff !important; padding: 6px 6px; vertical-align: middle; font-size: 10.5px; }
  table.scores td.naam, table.eensheid td.naam { font-weight: bold; color: #241b4b; width: 30%; }
  table.eensheid td.naam span { display: block; font-weight: normal; font-size: 9px; color: #6b6a8f; }
  table.scores td.balkcel, table.eensheid td.balkcel { width: 42%; }
  table.scores td.getal { text-align: right; width: 8%; }
  table.scores tr.groep td { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #7b4feb; font-weight: bold; padding: 8px 6px 2px; border-bottom: none; }
  .spreiding { position: relative; height: 14px; background: #f1f0f9; border-radius: 7px; margin: 0 8px; }
  .spreiding .bereik { position: absolute; top: 4px; height: 6px; border-radius: 3px; background: #b9a8f2; }
  .spreiding b { position: absolute; top: 0; margin-left: -7px; }
  .o-eens { --stand: #15926a; } .o-licht { --stand: #c98a06; } .o-overleg { --stand: #c23b3b; }

  .route { margin: 6px 0 12px; }
  .halte { display: flex; align-items: center; gap: 10px; padding: 5px 0; position: relative; break-inside: avoid; }
  .halte:not(:last-child)::after { content: ""; position: absolute; left: 13px; top: 31px; bottom: -5px; width: 2px; background: #d2d0e6; }
  .bol { flex: none; width: 28px; height: 28px; line-height: 28px; border-radius: 14px; background: var(--stand, #7b4feb); color: #fff; font-weight: bold; font-size: 11px; text-align: center; position: relative; z-index: 1; }
  .halte .wat { flex: 1; min-width: 0; }
  .halte .wat strong { font-size: 11.5px; color: #241b4b; }
  .halte .wat span { font-size: 10px; color: #4d4a70; margin-left: 6px; }
  .halte .wat em { display: block; font-size: 9px; color: #7b4feb; font-style: normal; }
  .halte .stand { flex: none; width: 46%; display: flex; align-items: center; gap: 8px; }
  .halte .stand .sbalk { flex: 1; }
  .halte .stand .getal { width: 22px; text-align: right; }
  .halte .stand .pos { width: 96px; }

  .thema { border: 1px solid #d2d0e6; border-radius: 10px; padding: 10px 14px 12px; margin: 0 0 12px; break-inside: avoid; }
  .themakop { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
  .themakop strong { font-size: 12.5px; color: #241b4b; }
  .stapchip { display: inline-block; margin-left: 8px; padding: 1px 7px; border-radius: 9px; background: #efeafc; color: #5b3fc4; font-size: 8.5px; font-weight: bold; vertical-align: 1px; }
  .themascore { text-align: right; white-space: nowrap; }
  .themascore .getal { font-size: 18px; margin-right: 6px; }
  .thema .beschr { font-size: 9.5px; color: #6b6a8f; margin: 1px 0 7px; }
  .thema .overleg { font-size: 9.5px; color: #c23b3b; font-weight: bold; margin: 6px 0 0; }
  ol.ladder { list-style: none; padding: 0; margin: 9px 0 8px; }
  ol.ladder li { display: flex; align-items: flex-start; gap: 7px; margin: 0 0 4px; line-height: 1.4; font-size: 10px; }
  ol.ladder .nr { flex: none; width: 12px; color: #9d9bbd; font-weight: bold; text-align: right; }
  ol.ladder i { flex: none; width: 11px; height: 11px; border-radius: 6px; margin-top: 1.5px; border: 2px solid #c23b3b; }
  ol.ladder .s-ja i { background: #15926a; border-color: #15926a; }
  ol.ladder .s-deels i { border-color: #c98a06; background: linear-gradient(90deg, #c98a06 50%, #fff 50%); }
  ol.ladder .s-nvt i, ol.ladder .s-open i { border-color: #cfcde2; border-style: dashed; }
  ol.ladder .s-open .tekst, ol.ladder .s-nvt .tekst { color: #9d9bbd; }
  ol.ladder .stem { margin-left: 6px; font-size: 9px; color: #6b6a8f; white-space: nowrap; }
  ol.ladder .stem.verdeeld { color: #c23b3b; font-weight: bold; }
  .actie { position: relative; background: #f1f0f9; border-radius: 8px; padding: 8px 56px 8px 12px; }
  .actie p { margin: 0 0 2px; font-size: 10.5px; line-height: 1.45; }
  .actie .actiekop { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #7b4feb; font-weight: bold; }
  .actie .concreet, .actiekaart .concreet { color: #4d4a70; font-size: 10px; }
  .actie.klaar { background: #e8f6f0; }
  .actie.klaar .actiekop { color: #15926a; }
  .winst { position: absolute; right: 10px; top: 8px; background: #7b4feb; color: #fff; font-weight: bold; font-size: 11px; border-radius: 10px; padding: 2px 8px; }

  .boek { border-left: 5px solid #241b4b; background: #f7f6fc; border-radius: 0 10px 10px 0; padding: 10px 16px 8px; margin: 0 0 14px; break-inside: avoid; }
  .boek p { margin: 0 0 4px; font-size: 10.5px; }
  .boek .boeklabel { font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: #7b4feb; font-weight: bold; }
  .boek .boektitel { font-weight: bold; font-size: 12px; color: #241b4b; }
  .boek .kernzin { font-size: 13px; line-height: 1.4; font-style: italic; color: #241b4b; margin: 4px 0 6px; }
  .boek .verwijzing { font-size: 9.5px; color: #6b6a8f; }

  .acties { margin: 4px 0 12px; }
  .actiekaart { position: relative; display: flex; gap: 12px; align-items: flex-start; border: 1px solid #d2d0e6; border-radius: 10px; padding: 10px 60px 10px 12px; margin-bottom: 8px; break-inside: avoid; }
  .actiekaart .bol { background: #241b4b; }
  .actiekaart p { margin: 0 0 3px; font-size: 10.5px; line-height: 1.45; }
  .actiekaart .kopregel strong { font-size: 12px; color: #241b4b; }
  .actiekaart .kopregel span { margin-left: 8px; font-size: 9px; color: #7b4feb; }
</style>
</head>
<body>
  <h1>${esc(model.titel)}</h1>
  <p class="subtitle">${esc(model.ondertitel)}</p>
  ${model.meta.map((m) => `<p class="meta">${esc(m)}</p>`).join("\n  ")}
  <p class="disclaimer">${esc(model.disclaimer)}</p>
  ${blokken}
</body>
</html>`;
}

export async function generateVolwassenheidPdf(model) {
  return renderHtmlToPdf(bouwVolwassenheidHtml(model));
}

// ---- Word --------------------------------------------------------------------------------------

const GEWICHT = { Waarom: 3, Betekenis: 3, "Eerstvolgende stap": 4, Thema: 2, As: 2, Onderdeel: 2, Naam: 2, Stelling: 7, Onderwerp: 2, Onderwerpen: 3, "Score per rol": 3, Titel: 2, Balk: 2, Feit: 2, Antwoord: 2 };
const RAND = { style: BorderStyle.SINGLE, size: 2, color: "D2D0E6" };
const RANDEN = { top: RAND, bottom: RAND, left: RAND, right: RAND, insideHorizontal: RAND, insideVertical: RAND };

function cel(tekst, breedte, { kop = false, schaduw = false, vet = false, kleur, kolommen = 1 } = {}) {
  return new TableCell({
    width: { size: breedte, type: WidthType.DXA },
    columnSpan: kolommen > 1 ? kolommen : undefined,
    shading: kop ? { type: ShadingType.CLEAR, fill: HEADER_FILL } : schaduw ? { type: ShadingType.CLEAR, fill: LIGHT_FILL } : { type: ShadingType.CLEAR, fill: "FFFFFF" },
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text: String(tekst), bold: kop || vet, color: kop ? "FFFFFF" : kleur, size: 18 })] })],
  });
}

function verdeel(gewichten) {
  const som = gewichten.reduce((s, g) => s + g, 0);
  return gewichten.map((g) => Math.floor((TABEL_BREEDTE * g) / som));
}

function wordTabel(b) {
  const breedtes = verdeel(b.kolommen.map((k) => GEWICHT[k] ?? 1));
  return new Table({
    width: { size: breedtes.reduce((s, x) => s + x, 0), type: WidthType.DXA },
    columnWidths: breedtes,
    borders: RANDEN,
    rows: [
      new TableRow({ tableHeader: true, children: b.kolommen.map((k, i) => cel(k, breedtes[i], { kop: true })) }),
      ...b.rijen.map((r, n) => new TableRow({ cantSplit: true, children: r.map((c, i) => cel(c, breedtes[i], { schaduw: n % 2 === 1 })) })),
    ],
  });
}

/**
 * Het profiel in Word: een tabel met per onderdeel een balk van blokjes. Gevuld is het niveau, de
 * streep staat achter het doelniveau.
 */
function wordProfiel(b) {
  const metBewijs = b.kolommen.length > 4;
  const breedtes = verdeel([3, 2.2, 2, 1, 1.4, ...(metBewijs ? [1.6] : [])]);
  const totaal = breedtes.reduce((s, x) => s + x, 0);
  const balk = (r) => {
    let uit = "";
    for (let n = 1; n <= MAX_NIVEAU; n++) uit += (r.niveau !== null && n <= r.niveau ? "■" : "□") + (n === r.doel ? "│" : "");
    return uit;
  };
  const rijen = [];
  let groep = null;
  for (const r of b.rijen) {
    if (r.groep !== groep) {
      groep = r.groep;
      rijen.push(new TableRow({ cantSplit: true, children: [cel(r.groep, totaal, { schaduw: true, vet: true, kleur: "7B4FEB", kolommen: breedtes.length })] }));
    }
    rijen.push(
      new TableRow({
        cantSplit: true,
        children: [
          cel(r.naam, breedtes[0], { vet: true, kleur: "241B4B" }),
          cel(balk(r), breedtes[1], { kleur: "7B4FEB" }),
          cel(r.niveauTekst, breedtes[2]),
          cel(r.doelTekst, breedtes[3]),
          cel(r.gatTekst, breedtes[4]),
          ...(metBewijs ? [cel(r.onderbouwing ?? "", breedtes[5])] : []),
        ],
      })
    );
  }
  const koppen = [b.kolommen[0], "", ...b.kolommen.slice(1)];
  return new Table({
    width: { size: totaal, type: WidthType.DXA },
    columnWidths: breedtes,
    borders: RANDEN,
    rows: [new TableRow({ tableHeader: true, children: koppen.map((k, i) => cel(k, breedtes[i], { kop: true })) }), ...rijen],
  });
}

/** Een uitgelicht kader: wit vlak met een limoengroene streep links. */
function wordKader(b) {
  const opmaak = {
    shading: { type: ShadingType.CLEAR, fill: "FFFFFF" },
    border: { left: { style: BorderStyle.SINGLE, size: 36, color: "7B4FEB", space: 10 } },
    indent: { left: 240, right: 120 },
  };
  return [
    new Paragraph({ ...opmaak, spacing: { before: 120, after: 80 }, keepNext: true, children: [new TextRun({ text: b.titel, bold: true, color: "241B4B", size: 24 })] }),
    ...b.items.map(
      (item, n) => new Paragraph({ ...opmaak, spacing: { after: n === b.items.length - 1 ? 200 : 80 }, children: [new TextRun({ text: `${n + 1}. ${item}` })] })
    ),
  ];
}

// ---- De blokken van het verhalende rapport in Word ------------------------------------------------
// Word kan de vormgeving van de pdf niet volgen; de inhoud is dezelfde, in tabellen en gewone alinea's.

const blokjes = (score) => {
  const n = Math.max(0, Math.min(10, Math.round((score ?? 0) / 10)));
  return "■".repeat(n) + "□".repeat(10 - n);
};
const tekst = (t, opmaak = {}) => new TextRun({ text: String(t), ...opmaak });
const regel = (kinderen, opties = {}) => new Paragraph({ spacing: { after: 80 }, ...opties, children: kinderen });
const ruimte = () => new Paragraph({ spacing: { after: 120 }, children: [] });
const BOEK_OPMAAK = {
  shading: { type: ShadingType.CLEAR, fill: "F7F6FC" },
  border: { left: { style: BorderStyle.SINGLE, size: 36, color: "241B4B", space: 10 } },
  indent: { left: 240, right: 120 },
};

function wordVerhaalBlok(b) {
  if (b.soort === "onderdelen") {
    return b.groepen.flatMap((g) => [
      regel([tekst(g.naam, { bold: true, color: "7B4FEB", size: 20 })], { keepNext: true, spacing: { before: 120, after: 60 } }),
      ...g.onderdelen.map((o) =>
        regel([tekst(o.naam, { bold: true, color: "241B4B" }), tekst(o.beschrijving, { break: 1 }), tekst(o.themas.join(" · "), { break: 1, size: 18, color: "7B4FEB" })], { indent: { left: 240 } })
      ),
    ]);
  }
  if (b.soort === "treden") {
    return [wordTabel({ kolommen: ["Trede", "Naam", "Betekenis", "Punten"], rijen: b.treden.map((t) => [String(t.niveau), `${t.naam}${t.punten === b.norm ? " (de norm)" : ""}`, t.beschrijving, String(t.punten)]) }), ruimte()];
  }
  if (b.soort === "scorebalken") {
    const metGroep = b.rijen.some((r) => Number.isFinite(r.mediaan));
    return [
      wordTabel({
        kolommen: ["Onderdeel", "Balk", "Score", "Norm", "Stand", ...(metGroep ? ["Groep"] : [])],
        rijen: b.rijen.map((r) => [r.naam, blokjes(r.score), r.score === null ? "" : String(r.score), String(r.norm), r.positie, ...(metGroep ? [Number.isFinite(r.mediaan) ? String(r.mediaan) : ""] : [])]),
      }),
      ruimte(),
    ];
  }
  if (b.soort === "eensheid") {
    return [
      wordTabel({
        kolommen: ["Onderwerp", "Onderdeel", "Score per rol", "Oordeel"],
        rijen: b.rijen.map((r) => [r.naam, r.onderdeel, r.perRol.map((p) => `${p.rol} ${p.score}`).join(", "), r.oordeelTekst]),
      }),
      ruimte(),
    ];
  }
  if (b.soort === "route") {
    return [
      wordTabel({
        kolommen: ["Stap", "Titel", "Score", "Stand", "Onderwerpen"],
        rijen: b.stappen.map((s) => [s.label, s.titel, s.score === null ? "" : String(s.score), s.positie, s.themas.join(", ")]),
      }),
      ruimte(),
    ];
  }
  if (b.soort === "themakaart") {
    const uit = [
      regel([tekst(b.naam, { bold: true, size: 24, color: "241B4B" }), tekst(`   ${b.score ?? "–"} van 100, ${b.positie}`, { bold: true, color: "7B4FEB" })], { keepNext: true, spacing: { before: 200, after: 40 } }),
      regel([tekst(b.beschrijving, { size: 18, color: "6B6A8F" }), ...(b.stap ? [tekst(`  ${b.stap}`, { size: 18, color: "7B4FEB" })] : [])], { keepNext: true, spacing: { after: 40 } }),
      regel([tekst(blokjes(b.score), { color: "7B4FEB" }), tekst(`  norm ${b.norm}`, { size: 18, color: "6B6A8F" }), ...(b.overleg ? [tekst(`   ${b.overleg}`, { size: 18, bold: true, color: "C23B3B" })] : [])], { keepNext: true }),
      wordTabel({ kolommen: ["Trede", "Ingevuld", "Stelling"], rijen: b.stellingen.map((s) => [String(s.niveau), s.stemmen || s.standTekst, s.tekst]) }),
    ];
    if (b.actie) {
      uit.push(
        regel([tekst(`${b.actie.kop} (+${b.actie.winst})`, { bold: true, color: "7B4FEB", size: 18 })], { keepNext: true, spacing: { before: 100, after: 40 } }),
        regel([tekst(b.actie.tekst), ...(b.actie.concreet ? [tekst(b.actie.concreet, { break: 1, color: "4D4A70" })] : [])], { spacing: { after: 160 } })
      );
    } else {
      uit.push(regel([tekst("Alle treden staan. Houd dit vast en toets af en toe of het nog klopt.", { color: "15926A" })], { spacing: { before: 100, after: 160 } }));
    }
    return uit;
  }
  if (b.soort === "boekkader") {
    return [
      new Paragraph({ ...BOEK_OPMAAK, spacing: { before: 160, after: 40 }, keepNext: true, children: [tekst(b.stap, { bold: true, color: "7B4FEB", size: 18 })] }),
      new Paragraph({ ...BOEK_OPMAAK, spacing: { after: 40 }, keepNext: true, children: [tekst(b.titel, { bold: true, color: "241B4B", size: 24 })] }),
      new Paragraph({ ...BOEK_OPMAAK, spacing: { after: 60 }, keepNext: true, children: [tekst(b.kernzin, { italics: true, color: "241B4B", size: 26 })] }),
      new Paragraph({ ...BOEK_OPMAAK, spacing: { after: 40 }, children: [tekst(b.tekst)] }),
      new Paragraph({ ...BOEK_OPMAAK, spacing: { after: 200 }, children: [tekst(b.verwijzing, { size: 18, color: "6B6A8F" })] }),
    ];
  }
  if (b.soort === "acties") {
    return b.items.flatMap((i) => [
      regel([tekst(`${i.nr}. ${i.titel}`, { bold: true, size: 24, color: "241B4B" }), tekst(`   ${i.onderdeel}${i.stap ? ` · ${i.stap}` : ""}   +${i.winst}`, { size: 18, color: "7B4FEB" })], { keepNext: true, spacing: { before: 160, after: 40 } }),
      regel([tekst(i.tekst), ...(i.concreet ? [tekst(i.concreet, { break: 1, color: "4D4A70" })] : [])], { indent: { left: 360 }, spacing: { after: 120 } }),
    ]);
  }
  return null;
}

const VERHAAL_SOORTEN = new Set(["onderdelen", "treden", "scorebalken", "eensheid", "route", "themakaart", "boekkader", "acties"]);

const RADAR_BREEDTE = 560;

/**
 * Het radardiagram in Word: een afbeelding met de legenda eronder. Word kan geen svg tonen die overal
 * werkt, dus de tekening wordt eerst een png. Dat doet `maakPng` (zie renderSvgToPng in pdf.js); zonder
 * die functie, of als het omzetten mislukt, staat alleen de legenda er en volgt de tabel met de scores.
 */
async function wordRadar(b, maakPng) {
  const uit = [];
  if (maakPng) {
    try {
      const png = await maakPng(radarSvg(b, { kleuren: RADAR_KLEUREN.papier }));
      uit.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 80, after: 60 },
          keepNext: true,
          children: [new ImageRun({ type: "png", data: png, transformation: { width: RADAR_BREEDTE, height: Math.round((RADAR_BREEDTE * 470) / 640) }, altText: { title: "Radardiagram", description: b.titel, name: "Radardiagram" } })],
        })
      );
    } catch {
      // Zonder afbeelding blijft het rapport bruikbaar: de tabel eronder bevat dezelfde getallen.
    }
  }
  const tekens = ["▬", "┅", "▒", "┈"];
  uit.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: b.legenda.flatMap((tekst, i) => [new TextRun({ text: `${i > 0 ? "     " : ""}${tekens[i] ?? "▬"} `, size: 18, color: i === 0 ? "7B4FEB" : "0E7FA3" }), new TextRun({ text: tekst, size: 18, color: "4D4A70" })]),
    })
  );
  return uit;
}

/**
 * @param {object} [opties] { maakPng }: een functie die een svg (tekst) omzet naar een png (Buffer),
 *                          voor het radardiagram. Zonder komt er geen afbeelding in het document.
 */
export async function generateVolwassenheidDocx(model, { maakPng = null } = {}) {
  const children = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: model.titel, bold: true, size: 44 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: model.ondertitel, size: 28, color: "4D4A70" })] }),
    ...model.meta.map((m) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: m, size: 18, color: "9D9BBD" })] })),
    new Paragraph({ spacing: { before: 160, after: 240 }, children: [new TextRun({ text: model.disclaimer, italics: true, size: 18, color: "6B6A8F" })] }),
  ];

  for (const b of model.blokken) {
    if (b.soort === "kop") {
      children.push(
        new Paragraph({
          text: b.tekst,
          heading: b.niveau === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 150 },
          keepNext: true,
          pageBreakBefore: Boolean(b.nieuwePagina),
        })
      );
    } else if (b.soort === "alinea") {
      const opmaak =
        b.stijl === "noot"
          ? { italics: true, size: 18, color: "6B6A8F" }
          : b.stijl === "waarschuwing"
            ? { color: "B45309" }
            : b.stijl === "lead"
              ? { bold: true, size: 26, color: "241B4B" }
              : {};
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: b.label
            ? [new TextRun({ text: b.label, bold: true, color: "241B4B" }), new TextRun({ text: b.tekst, break: 1, ...opmaak })]
            : [new TextRun({ text: b.tekst, ...opmaak })],
        })
      );
    } else if (b.soort === "lijst") {
      for (const item of b.items) children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 60 }, children: [new TextRun({ text: item })] }));
    } else if (b.soort === "genummerd") {
      b.items.forEach((item, n) =>
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            indent: { left: 360, hanging: 360 },
            children: [new TextRun({ text: `${n + 1}. ${item}` })],
          })
        )
      );
    } else if (b.soort === "kader") {
      children.push(...wordKader(b));
    } else if (b.soort === "profiel") {
      children.push(wordProfiel(b), new Paragraph({ spacing: { after: 120 }, children: [] }));
    } else if (b.soort === "radar") {
      children.push(...(await wordRadar(b, maakPng)));
    } else if (VERHAAL_SOORTEN.has(b.soort)) {
      children.push(...wordVerhaalBlok(b));
    } else if (b.soort === "tabel") {
      children.push(wordTabel(b), new Paragraph({ spacing: { after: 120 }, children: [] }));
    }
  }

  return Packer.toBuffer(new Document({ sections: [{ properties: {}, children }] }));
}
