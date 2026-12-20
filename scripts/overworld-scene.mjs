// The gallery's one drawn work, "Overworld": a game's overworld (sky, snowy
// mountains, a castle, a lake, a field, a path and its hero) as an SVG,
// 640 × 576, four times the Game Boy's screen. The castle and the hero sit
// on a grid of four pixels, so each of their blocks lands on one of its
// pixels. scripts/generate-previews.mjs rasterizes it into the original.

export const OVERWORLD_SIZE = { width: 640, height: 576 };

export function overworldSvg() {
  const px = (x, y, w, h, fill) =>
    `<rect x="${x * 4}" y="${y * 4}" width="${w * 4}" height="${h * 4}" fill="${fill}"/>`;
  const tree = (x, y, s) => {
    const t = (dy, w) =>
      `<polygon points="${x},${y + dy - 26 * s} ${x - w * s},${y + dy} ${x + w * s},${y + dy}" fill="#24502c"/>` +
      `<polygon points="${x},${y + dy - 26 * s} ${x},${y + dy} ${x + w * s},${y + dy}" fill="#1a3d22"/>`;
    return (
      `<rect x="${x - 3 * s}" y="${y}" width="${6 * s}" height="${12 * s}" fill="#3b2a1c"/>` +
      t(0, 18) +
      t(-14 * s, 15) +
      t(-28 * s, 11)
    );
  };
  // Castle walls and towers, in grid units.
  const castle = [
    px(112, 56, 26, 14, "#4a4a5e"),
    px(108, 46, 8, 24, "#3c3c4e"),
    px(134, 46, 8, 24, "#3c3c4e"),
    px(120, 50, 10, 20, "#55556c"),
    // roofs
    `<polygon points="${108 * 4 - 4},${46 * 4} ${112 * 4},${36 * 4} ${116 * 4 + 4},${46 * 4}" fill="#2a2a38"/>`,
    `<polygon points="${134 * 4 - 4},${46 * 4} ${138 * 4},${36 * 4} ${142 * 4 + 4},${46 * 4}" fill="#2a2a38"/>`,
    `<polygon points="${120 * 4 - 4},${50 * 4} ${125 * 4},${41 * 4} ${130 * 4 + 4},${50 * 4}" fill="#2a2a38"/>`,
    // crenellations
    ...[112, 116, 120, 126, 130, 134].map((x) => px(x, 54, 2, 2, "#4a4a5e")),
    // windows and gate
    px(111, 52, 2, 3, "#ffe9a8"),
    px(137, 52, 2, 3, "#ffe9a8"),
    px(124, 54, 2, 3, "#ffe9a8"),
    px(122, 63, 6, 7, "#1d1d27"),
    // flag
    px(125, 37, 1, 4, "#2a2a38"),
    px(126, 37, 4, 2, "#e8e8e8"),
  ].join("");
  // The hero on the path: 8 × 12 pixels.
  const hero = [
    [2, 0, 4, 1, "#2a1e14"],
    [1, 1, 6, 1, "#2a1e14"],
    [2, 2, 4, 2, "#f2c9a0"],
    [1, 4, 6, 4, "#3b6fb6"],
    [0, 4, 1, 5, "#b23a3a"],
    [7, 4, 1, 5, "#b23a3a"],
    [2, 8, 4, 2, "#3b6fb6"],
    [2, 10, 1, 2, "#2a1e14"],
    [5, 10, 1, 2, "#2a1e14"],
    [7, 1, 1, 4, "#f4f4f4"],
  ]
    .map(([x, y, w, h, c]) => px(70 + x, 106 + y, w, h, c))
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="576" viewBox="0 0 640 576">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f93c9"/><stop offset="1" stop-color="#eaf5ff"/></linearGradient>
<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8195b0"/><stop offset="1" stop-color="#b7c6d6"/></linearGradient>
<linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8a5a"/><stop offset="1" stop-color="#3f6b3f"/></linearGradient>
<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9ecfa"/><stop offset="1" stop-color="#7fa9cf"/></linearGradient>
<linearGradient id="field" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cbf5a"/><stop offset="1" stop-color="#3f7a33"/></linearGradient>
</defs>
<rect width="640" height="576" fill="url(#sky)"/>
<circle cx="476" cy="104" r="70" fill="#fff6d8" opacity="0.55"/>
<circle cx="476" cy="104" r="42" fill="#fffbee"/>
<g fill="#ffffff"><ellipse cx="120" cy="92" rx="58" ry="18"/><circle cx="96" cy="80" r="20"/><circle cx="130" cy="72" r="26"/><circle cx="158" cy="86" r="16"/></g>
<g fill="#d3e3f0"><ellipse cx="124" cy="104" rx="52" ry="7"/></g>
<g fill="#ffffff"><ellipse cx="318" cy="150" rx="44" ry="12"/><circle cx="302" cy="142" r="14"/><circle cx="328" cy="136" r="18"/></g>
<polygon points="0,300 70,220 120,262 190,170 260,250 320,205 400,270 470,190 540,250 600,215 640,240 640,330 0,330" fill="url(#far)"/>
<polygon points="190,170 172,192 182,190 192,200 204,186 214,194" fill="#f4f8fc"/>
<polygon points="470,190 452,212 464,208 474,218 486,204 494,212" fill="#f4f8fc"/>
<polygon points="70,220 58,234 68,232 78,240 86,230" fill="#f4f8fc"/>
<path d="M0,330 C80,280 160,300 230,320 C300,290 380,250 460,262 C520,270 600,250 640,262 L640,600 L0,600 Z" fill="url(#mid)"/>
<path d="M400,300 C440,226 560,226 600,300 Z" fill="#4c7a47"/>
${castle}
<path d="M0,352 C60,340 180,338 260,350 C220,372 80,382 0,380 Z" fill="url(#lake)"/>
<g stroke="#ffffff" stroke-width="4"><line x1="40" y1="356" x2="96" y2="356"/><line x1="128" y1="362" x2="200" y2="362"/><line x1="60" y1="370" x2="108" y2="370"/></g>
<path d="M0,396 C120,370 260,372 380,388 C470,400 560,384 640,370 L640,576 L0,576 Z" fill="url(#field)"/>
<path d="M300,576 C300,520 250,480 290,440 C330,404 440,380 500,282 L512,282 C470,384 360,420 330,450 C300,484 352,520 356,576 Z" fill="#e6d7a6"/>
<path d="M330,450 C300,484 352,520 356,576 L340,576 C336,524 292,488 322,452 Z" fill="#c9b783"/>
${tree(48, 420, 1.5)}${tree(112, 452, 1.9)}${tree(186, 430, 1.3)}${tree(586, 430, 1.6)}${tree(538, 470, 2.0)}${tree(612, 500, 1.4)}
${tree(372, 300, 0.7)}${tree(398, 306, 0.6)}${tree(612, 300, 0.7)}
<g fill="#356b30"><circle cx="240" cy="520" r="20"/><circle cx="262" cy="530" r="16"/><circle cx="430" cy="500" r="18"/><circle cx="452" cy="508" r="13"/></g>
${hero}
</svg>`;
}
