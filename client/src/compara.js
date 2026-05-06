/** puntúa productos para elegir cuál conviene más al cliente */
export function compararLista(items, presMax, uso, prio) {
  const max = Number(presMax) > 0 ? Number(presMax) : 1e9;
  return items
    .filter((p) => Number(p.precio) <= max)
    .map((p) => ({ p, pts: puntos(p, uso, prio), texto: motivo(p, uso, prio) }))
    .sort((a, b) => b.pts - a.pts);
}

function texto(p) {
  return (`${p.nombre} ${p.specs || ""}`).toLowerCase();
}

function puntos(p, uso, prio) {
  let s = 40;
  const t = texto(p);
  const u = uso || "general";
  if (u === "gaming") { if (/rtx|gaming|4060|144hz|hz|ghz/i.test(t)) s += 45; else s -= 8; }
  if (u === "oficina") { if (/ssd|mini|oficina|i5|n100|compact/i.test(t)) s += 40; else s -= 6; }
  if (u === "estudio") { if (/ram|ssd|2k|ips|tablet|ipad/i.test(t)) s += 35; else s -= 5; }
  if (u === "casa_light") { if (/tablet|mini|basic/i.test(t)) s += 25; else s -= 4; }
  if (u === "red") { if (/router|switch|wifi|gigabit|ax/i.test(t)) s += 50; else s -= 25; }
  const pr = Number(p.precio) || 1;
  if ((prio || "mix") === "precio") s += 3800 / pr;
  else if (prio === "potencia") s += pr / 18;
  else s += 2000 / pr + pr / 55;
  return s;
}

function motivo(p, uso, prio) {
  const t = texto(p);
  const trozos = [];
  if (prio === "precio") trozos.push("buen precio");
  else if (prio === "potencia") trozos.push("más potencia");
  else trozos.push("equilibrio");
  if (/rtx|gaming|4060/i.test(t)) trozos.push("orientado a juegos");
  if (/ssd|ram|i5/i.test(t)) trozos.push("fluido día a día");
  if (/monitor|144|2k|ips/i.test(t)) trozos.push("trabajar o jugar con mejor pantalla");
  if (/router|switch|wifi/i.test(t)) trozos.push("red / conexiones");
  if (/webcam|auricular|mic/i.test(t)) trozos.push("comunicación y streaming");
  return trozos.join(" · ") || "encaja lo que pusiste";
}
