import { assetUrl } from '../../core/assetUrl.js';
export const CRAFT_ASSETS = {
  plankA: assetUrl('/assets/images/stage2/crafting/plank-a.png'),
  plankB: assetUrl('/assets/images/stage2/crafting/plank-b.png'),
  connector: assetUrl('/assets/images/stage2/crafting/connector.png'),
  nail: assetUrl('/assets/images/stage2/crafting/nail.png'),
  hammer: assetUrl('/assets/images/stage2/crafting/hammer.png'),
  bench: assetUrl('/assets/images/stage2/crafting/workbench.png'),
  crossing: assetUrl('/assets/images/stage2/crafting/crossing-planks.png'),
  rack: assetUrl('/assets/images/stage2/crafting/tool-rack.png'),
  frame: assetUrl('/assets/images/stage2/crafting/crafting-frame.png'),
};

// Anchors are normalized in the FULL source PNG, including transparent margins.
export const ASSET_GEOMETRY = {
  hammer: {
    width: 643,
    height: 1119,
    trim: { x: 3, y: 3, w: 634, h: 1112 },
    anchors: { grip: { x: 0.5, y: 0.9 }, face: { x: 4 / 643, y: 160 / 1119 } },
  },
  nail: {
    width: 374,
    height: 1021,
    trim: { x: 21, y: 5, w: 337, h: 1015 },
    anchors: { head: { x: 0.5, y: 0.008 }, tip: { x: 0.5, y: 0.995 } },
  },
  connector: {
    width: 1100,
    height: 345,
    trim: { x: 0, y: 0, w: 1095, h: 344 },
    anchors: {
      holes: [
        { x: 235.42345 / 1100, y: 171.39414 / 345 },
        { x: 854.74678 / 1100, y: 172.39713 / 345 },
      ],
    },
  },
};
export const TOOL_VISUALS = {
  hammer: { w: 60, h: 104 },
  nail: { w: 12, h: 32, seatedHead: 3 },
  glow: { color: '#e8c66c', blur: 5, alpha: 0.75, pulseSpeed: 2.4 },
};
export const HAMMER_MOTION = {
  idleAngle: -Math.PI / 2 + 0.18,
  windupAngle: -Math.PI / 2 + 0.64,
  impactAngle: -Math.PI / 2,
  reboundAngle: -Math.PI / 2 + 0.28,
  duration: 0.38,
  windupEnd: 0.11,
  impactTime: 0.18,
  reboundEnd: 0.245,
  travelTime: 0.22,
  retargetDepthTime: 0.1,
};
