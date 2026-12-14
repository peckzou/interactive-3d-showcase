/**
 * Renders the subtle light-gray vertical scrolling motion-design preview tiles
 * flanking the left & right margins of the page (just like yui. video!).
 */
const LEFT_TILES = [
  `<svg viewBox="0 0 100 100" class="tile-svg"><path d="M22 60 A24 24 0 0 1 78 60" stroke="#c8c5c1" stroke-width="6" fill="none" stroke-linecap="round"/><line x1="16" y1="68" x2="84" y2="68" stroke="#c8c5c1" stroke-width="6" stroke-linecap="round"/><line x1="50" y1="22" x2="50" y2="30" stroke="#c8c5c1" stroke-width="5" stroke-linecap="round"/><line x1="28" y1="30" x2="34" y2="36" stroke="#c8c5c1" stroke-width="5" stroke-linecap="round"/><line x1="72" y1="30" x2="66" y2="36" stroke="#c8c5c1" stroke-width="5" stroke-linecap="round"/></svg>`,
  `<div class="tile-dots"><span></span><span></span><span></span></div>`,
  `<div class="tile-word">LOAD</div>`,
  `<div class="tile-blob">A</div>`,
  `<div class="tile-slash"><span>E</span></div>`,
];

const RIGHT_TILES = [
  `<div class="tile-word">LOAD</div>`,
  `<div class="tile-bars"><div class="bars-row"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><small>LOADING</small></div>`,
  `<div class="tile-ring"></div>`,
  `<div class="tile-word">LO</div>`,
  `<div class="tile-venn"><span></span><span></span></div>`,
];

function populateTrack(container, tiles, reverse = false) {
  const track = document.createElement('div');
  track.className = `marquee-track ${reverse ? 'is-reverse' : ''}`;
  // Duplicate for seamless infinite vertical marquee loop
  const items = [...tiles, ...tiles];
  for (const html of items) {
    const card = document.createElement('div');
    card.className = 'marquee-tile';
    card.innerHTML = html;
    track.appendChild(card);
  }
  container.innerHTML = '';
  container.appendChild(track);
}

export function initSideMarquees() {
  const left = document.getElementById('marquee-left');
  const right = document.getElementById('marquee-right');
  if (left) populateTrack(left, LEFT_TILES, false);
  if (right) populateTrack(right, RIGHT_TILES, true);
}
