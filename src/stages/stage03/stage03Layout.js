export const WORLD = { width: 1200, height: 660, ground: 580 };
export const floor = { x: 0, y: WORLD.ground, w: WORLD.width, h: 80 };
export const ROOMS = ['exterior', 'counterweight', 'solar', 'chamber'];
export const TITLES = {
  exterior: 'DE STILLE PIRAMIDE',
  counterweight: 'ZAAL VAN HET TEGENWICHT',
  solar: 'DE ZONNEGALERIJ',
  chamber: 'KAMER VAN DE DRIE STERREN',
};
export const door = { x: 1080, y: 460, w: 70, h: 120 };
export const COUNTERWEIGHT = {
  winch: { x: 290, y: 535, w: 44, h: 45 },
  lift: { x: 430, y: 565, w: 100, h: 15 },
  ledge: { x: 530, y: 350, w: 440, h: 24 },
  tunnel: { x: 650, y: 130, w: 105, h: 194 },
  rune: { x: 570, y: 320, w: 32, h: 30 },
  latch: { x: 875, y: 310, w: 40, h: 40 },
};
export const SOLAR = {
  steps: [ { x: 200,y:520,w:90,h:60 },{ x:290,y:460,w:90,h:18 },{ x:380,y:400,w:105,h:18 } ],
  reader: { x:420,y:350,w:40,h:50 },
  shutter: { x:125,y:530,w:42,h:50 },
  dials: ['sun','wave','eye'].map((symbol,i)=>({x:630+i*110,y:532,w:50,h:48,symbol})),
  spikes: { x:555,y:567,w:400,h:13 },
  code: ['eye','sun','wave'],
};
export function roomSolids(room, liftY = 565) {
  if(room==='counterweight') return [floor, {...COUNTERWEIGHT.lift,y:liftY},COUNTERWEIGHT.ledge,COUNTERWEIGHT.tunnel];
  if(room==='solar') return [floor,...SOLAR.steps];
  return [floor];
}
