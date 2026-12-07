import * as THREE from 'three';
import {
  HoverboardPreset,
  PowerupType,
  SurferCharacter,
} from './types';
import {
  createBackTagTexture,
  createBuildingTexture,
  createHazardStripeTexture,
  createRampChevronTexture,
  createTrainSideTexture,
} from './textures';
import { applyWorldCurve, WorldCurveUniforms } from './worldShader';

export interface RunnerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Mesh;
  backBadge: THREE.Mesh;
  head: THREE.Group;
  capMesh: THREE.Mesh;
  capVisor: THREE.Mesh;
  capeGroup: THREE.Group;
  capeLower: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shoeL: THREE.Mesh;
  shoeR: THREE.Mesh;
  superShoeL: THREE.Group;
  superShoeR: THREE.Group;
  hoverboard: THREE.Group;
  boardDeck: THREE.Mesh;
  boardTrim: THREE.Mesh;
  boardGlow: THREE.Mesh;
  jetpack: THREE.Group;
  flameL: THREE.Mesh;
  flameR: THREE.Mesh;
  magnetHalo: THREE.Group;
  applyCosmetics: (char: SurferCharacter, board: HoverboardPreset) => void;
  setPrewarmVisible: (active: boolean) => void;
  setRainbowPhase: (phase: number) => void;
}

function stdMat(
  params: THREE.MeshStandardMaterialParameters,
  curve: WorldCurveUniforms,
  key: string,
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(params);
  return applyWorldCurve(m, curve, key);
}

export function createRunnerRig(
  initialChar: SurferCharacter,
  initialBoard: HoverboardPreset,
  curve: WorldCurveUniforms,
): RunnerRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Materials updated dynamically on character/board change
  const hoodieMat = stdMat({ color: initialChar.hoodieColor, roughness: 0.72, metalness: 0.05 }, curve, 'runner_hoodie');
  const accentMat = stdMat({ color: initialChar.hoodieAccent, roughness: 0.55, metalness: 0.1 }, curve, 'runner_accent');
  const capMat = stdMat({ color: initialChar.capColor, roughness: 0.6, metalness: 0.05 }, curve, 'runner_cap');
  const pantsMat = stdMat({ color: initialChar.pantsColor, roughness: 0.8, metalness: 0.05 }, curve, 'runner_pants');
  const shoeMat = stdMat({ color: initialChar.shoeColor, roughness: 0.42, metalness: 0.12 }, curve, 'runner_shoe');
  const skinMat = stdMat({ color: initialChar.skinColor, roughness: 0.65, metalness: 0.02 }, curve, 'runner_skin');
  const darkMat = stdMat({ color: 0x0f172a, roughness: 0.5, metalness: 0.2 }, curve, 'runner_dark');
  const whiteMat = stdMat({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 }, curve, 'runner_white');

  // Flanbot Rainbow Metallic Materials
  const flanPrimaryMat = stdMat(
    { color: 0xfacc15, emissive: 0x3b0764, emissiveIntensity: 0.18, roughness: 0.22, metalness: 0.78 },
    curve,
    'flan_primary',
  );
  const flanAccentMat = stdMat(
    { color: 0xec4899, emissive: 0xec4899, emissiveIntensity: 0.28, roughness: 0.25, metalness: 0.68 },
    curve,
    'flan_accent',
  );
  const flanDarkMat = stdMat(
    { color: 0x090d16, roughness: 0.35, metalness: 0.55 },
    curve,
    'flan_dark',
  );
  const flanEyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const humanMeshes: THREE.Object3D[] = [];
  const standardOnlyMeshes: THREE.Object3D[] = [];
  const trickyMeshes: THREE.Object3D[] = [];
  const freshMeshes: THREE.Object3D[] = [];
  const shakeMeshes: THREE.Object3D[] = [];
  const flanbotMeshes: THREE.Object3D[] = [];
  const rukiaMeshes: THREE.Object3D[] = [];
  const gojoMeshes: THREE.Object3D[] = [];

  // Torso (hoodie or Fresh tank top)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.36), hoodieMat);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);
  humanMeshes.push(torso);

  // Hoodie hood folded at back of neck (hidden for Tricky, Fresh, Shake & Flanbot)
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 14), accentMat);
  hoodCollar.rotation.x = Math.PI / 2.2;
  hoodCollar.position.set(0, 1.46, 0.06);
  bodyPivot.add(hoodCollar);
  standardOnlyMeshes.push(hoodCollar);

  // Iconic back spray tag on hoodie back (+Z faces camera!)
  const tagTex = createBackTagTexture(initialChar.backTag, initialChar.hoodieColor, initialChar.hoodieAccent);
  const backBadgeMat = stdMat({ map: tagTex, roughness: 0.65, metalness: 0.05 }, curve, 'runner_tag');
  const backBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), backBadgeMat);
  backBadge.position.set(0, 1.14, 0.185);
  bodyPivot.add(backBadge);
  standardOnlyMeshes.push(backBadge);

  // Tricky's Signature Outfit (white crop top + bare midriff + red boxer band + black belt w/ silver buckle + baggy blue jeans)
  const trickyTorsoGroup = new THREE.Group();
  bodyPivot.add(trickyTorsoGroup);
  trickyMeshes.push(trickyTorsoGroup);

  const trickyTopMat = stdMat({ color: 0xf8fafc, roughness: 0.62, metalness: 0.04 }, curve, 'tricky_top');
  const trickyRedMat = stdMat({ color: 0xdc2626, roughness: 0.58, metalness: 0.06 }, curve, 'tricky_red');
  const trickyJeansMat = stdMat({ color: 0x60a5fa, roughness: 0.82, metalness: 0.04 }, curve, 'tricky_jeans');
  const trickySilverMat = stdMat({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 }, curve, 'tricky_silver');
  const trickyGreenMat = stdMat({ color: 0x65a30d, roughness: 0.48, metalness: 0.08 }, curve, 'tricky_green');

  const trickyCropTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.32), trickyTopMat);
  trickyCropTop.position.set(0, 1.24, 0);
  trickyCropTop.castShadow = true;
  trickyTorsoGroup.add(trickyCropTop);

  const trickyMidriff = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.27), skinMat);
  trickyMidriff.position.set(0, 0.96, 0);
  trickyTorsoGroup.add(trickyMidriff);

  const trickyBoxerBand = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.33), trickyRedMat);
  trickyBoxerBand.position.set(0, 0.87, 0);
  trickyTorsoGroup.add(trickyBoxerBand);

  const trickyJeansHip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.36), trickyJeansMat);
  trickyJeansHip.position.set(0, 0.77, 0);
  trickyTorsoGroup.add(trickyJeansHip);

  const trickyBelt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.375), darkMat);
  trickyBelt.position.set(0, 0.82, 0);
  trickyTorsoGroup.add(trickyBelt);

  const trickyBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.03), trickySilverMat);
  trickyBuckle.position.set(0.06, 0.82, -0.19);
  trickyTorsoGroup.add(trickyBuckle);

  // Shake's Tracksuit Waist Green & Red Trim + Scarf Drape (visible de costas!)
  const shakeTorsoGroup = new THREE.Group();
  bodyPivot.add(shakeTorsoGroup);
  shakeMeshes.push(shakeTorsoGroup);

  const shakeRedMat = stdMat({ color: 0xdc2626, roughness: 0.55, metalness: 0.08 }, curve, 'shake_red');
  const shakeGreenMat = stdMat({ color: 0x16a34a, roughness: 0.55, metalness: 0.08 }, curve, 'shake_green');
  const shakeCreamMat = stdMat({ color: 0xf5f0dc, roughness: 0.78, metalness: 0.03 }, curve, 'shake_cream');
  const shakeAgalMat = stdMat({ color: 0x2b1215, roughness: 0.75, metalness: 0.08 }, curve, 'shake_agal');
  const shakeGoldMat = stdMat({ color: 0xfacc15, emissive: 0x92400e, emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.82 }, curve, 'shake_gold');

  const hemGreen = new THREE.Mesh(new THREE.BoxGeometry(0.635, 0.045, 0.375), shakeGreenMat);
  hemGreen.position.set(0, 0.815, 0);
  shakeTorsoGroup.add(hemGreen);

  const hemRed = new THREE.Mesh(new THREE.BoxGeometry(0.635, 0.045, 0.375), shakeRedMat);
  hemRed.position.set(0, 0.77, 0);
  shakeTorsoGroup.add(hemRed);

  // Draped keffiyeh neck scarf wrapping around neck and upper shoulders (+Z back + -Z front)
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.095, 10, 18), shakeCreamMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 1.48, 0.02);
  shakeTorsoGroup.add(scarfCollar);

  const scarfBib = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 12), shakeCreamMat);
  scarfBib.rotation.x = Math.PI;
  scarfBib.scale.set(1.0, 1.0, 0.55);
  scarfBib.position.set(0, 1.38, -0.14);
  shakeTorsoGroup.add(scarfBib);

  const scarfBackFold = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.09), shakeCreamMat);
  scarfBackFold.position.set(0, 1.44, 0.16);
  scarfBackFold.rotation.x = 0.12;
  shakeTorsoGroup.add(scarfBackFold);

  // Flanbot Segmented Egg Robot Torso + Pelvis
  const flanTorsoGroup = new THREE.Group();
  bodyPivot.add(flanTorsoGroup);
  flanbotMeshes.push(flanTorsoGroup);

  const flanChest = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 14), flanPrimaryMat);
  flanChest.scale.set(1.0, 1.32, 0.85);
  flanChest.position.set(0, 1.2, 0);
  flanChest.castShadow = true;
  flanTorsoGroup.add(flanChest);

  const flanPelvis = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), flanPrimaryMat);
  flanPelvis.scale.set(1.06, 0.82, 0.88);
  flanPelvis.position.set(0, 0.86, 0);
  flanPelvis.castShadow = true;
  flanTorsoGroup.add(flanPelvis);

  const flanWaistRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.016, 8, 22), flanDarkMat);
  flanWaistRing.rotation.x = Math.PI / 2;
  flanWaistRing.position.set(0, 0.98, 0);
  flanTorsoGroup.add(flanWaistRing);

  const flanCenterSeam = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.47), flanDarkMat);
  flanCenterSeam.position.set(0, 1.22, 0);
  flanTorsoGroup.add(flanCenterSeam);

  // Neck strut connecting robot torso to boombox head
  const flanNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 12), flanDarkMat);
  flanNeck.position.set(0, 1.54, 0);
  flanTorsoGroup.add(flanNeck);

  // Rukia's Shinigami Kimono + White Ruffle Trim + White Obi Bow + Flared Pleated Dress ("vestido com babado") + Silver Katana ("espada prata")
  const rukiaTorsoGroup = new THREE.Group();
  bodyPivot.add(rukiaTorsoGroup);
  rukiaMeshes.push(rukiaTorsoGroup);

  const rukiaBlackMat = stdMat({ color: 0x0b0f19, roughness: 0.72, metalness: 0.06 }, curve, 'rukia_black');
  const rukiaWhiteMat = stdMat({ color: 0xf8fafc, roughness: 0.55, metalness: 0.04 }, curve, 'rukia_white');
  const rukiaHairMat = stdMat({ color: 0x080b12, roughness: 0.62, metalness: 0.08 }, curve, 'rukia_hair');
  const rukiaSilverMat = stdMat(
    { color: 0xf1f5f9, emissive: 0x7dd3fc, emissiveIntensity: 0.18, roughness: 0.14, metalness: 0.94 },
    curve,
    'rukia_silver',
  );

  const rukiaKimonoTop = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.32), rukiaBlackMat);
  rukiaKimonoTop.position.set(0, 1.18, 0);
  rukiaKimonoTop.castShadow = true;
  rukiaTorsoGroup.add(rukiaKimonoTop);

  // White inner kimono V-collar
  const rukiaCollarV = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16), rukiaWhiteMat);
  rukiaCollarV.rotation.x = Math.PI / 2;
  rukiaCollarV.position.set(0, 1.45, 0);
  rukiaTorsoGroup.add(rukiaCollarV);

  // White Obi Waist Sash + Bow Knot visible on back (+Z)
  const rukiaObi = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.35), rukiaWhiteMat);
  rukiaObi.position.set(0, 0.91, 0);
  rukiaTorsoGroup.add(rukiaObi);

  [-0.1, 0.1].forEach((bx) => {
    const bowWing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), rukiaWhiteMat);
    bowWing.position.set(bx, 0.92, 0.19);
    bowWing.rotation.z = bx < 0 ? 0.32 : -0.32;
    rukiaTorsoGroup.add(bowWing);

    const bowTail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.24, 0.04), rukiaWhiteMat);
    bowTail.position.set(bx * 0.7, 0.76, 0.195);
    bowTail.rotation.z = bx < 0 ? -0.14 : 0.14;
    rukiaTorsoGroup.add(bowTail);
  });

  // Flowing Pleated Black Hakama Dress + Layered White & Black Ruffle Hem ("vestido com babado")
  const rukiaSkirtCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.52, 0.68, 18, 1, true),
    stdMat({ color: 0x0b0f19, roughness: 0.72, metalness: 0.06, side: THREE.DoubleSide }, curve, 'rukia_skirt'),
  );
  rukiaSkirtCone.position.set(0, 0.52, 0);
  rukiaSkirtCone.castShadow = true;
  rukiaTorsoGroup.add(rukiaSkirtCone);

  for (let p = 0; p < 10; p++) {
    const ang = (p / 10) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.09), rukiaBlackMat);
    pleat.position.set(Math.sin(ang) * 0.38, 0.51, Math.cos(ang) * 0.36);
    pleat.rotation.y = ang;
    pleat.rotation.x = 0.24 * Math.cos(ang);
    pleat.rotation.z = -0.24 * Math.sin(ang);
    rukiaTorsoGroup.add(pleat);
  }

  // Ruffled skirt hem ("babado" scalloped white & black edge)
  for (let r = 0; r < 14; r++) {
    const ang = (r / 14) * Math.PI * 2;
    const ruffle = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), r % 2 === 0 ? rukiaBlackMat : rukiaWhiteMat);
    ruffle.scale.set(1.25, 0.75, 1.0);
    ruffle.position.set(Math.sin(ang) * 0.50, 0.18, Math.cos(ang) * 0.48);
    rukiaTorsoGroup.add(ruffle);
  }

  // Silver Katana (Sode no Shirayuki — "espada prata") strapped across back/hip + white ribbon loop
  const rukiaSwordGroup = new THREE.Group();
  rukiaSwordGroup.position.set(0.28, 0.92, 0.22);
  rukiaSwordGroup.rotation.set(0.15, 0.22, -0.58);
  rukiaTorsoGroup.add(rukiaSwordGroup);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.15, 0.018), rukiaSilverMat);
  blade.position.set(0, 0.35, 0);
  rukiaSwordGroup.add(blade);

  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 4), rukiaSilverMat);
  bladeTip.position.set(0, 0.98, 0);
  rukiaSwordGroup.add(bladeTip);

  const tsuba = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.12), rukiaSilverMat);
  tsuba.position.set(0, -0.24, 0);
  rukiaSwordGroup.add(tsuba);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.32, 8), rukiaWhiteMat);
  hilt.position.set(0, -0.42, 0);
  rukiaSwordGroup.add(hilt);

  const ribbonLoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.016, 6, 18), rukiaWhiteMat);
  ribbonLoop.position.set(0.08, -0.64, 0.02);
  rukiaSwordGroup.add(ribbonLoop);

  const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.95, 8), rukiaBlackMat);
  scabbard.position.set(-0.22, -0.28, 0.02);
  scabbard.rotation.z = 0.28;
  rukiaSwordGroup.add(scabbard);

  // Gojo's Jujutsu High-Collar Jacket ("gola alta")
  const gojoTorsoGroup = new THREE.Group();
  bodyPivot.add(gojoTorsoGroup);
  gojoMeshes.push(gojoTorsoGroup);

  const gojoUniformMat = stdMat({ color: 0x0f1221, roughness: 0.62, metalness: 0.1 }, curve, 'gojo_uniform');
  const gojoShadeMat = stdMat({ color: 0x1e1b4b, roughness: 0.55, metalness: 0.14 }, curve, 'gojo_shade');
  const gojoBlindfoldMat = stdMat({ color: 0x06080f, roughness: 0.72, metalness: 0.08 }, curve, 'gojo_blindfold');
  const gojoHairMat = stdMat(
    { color: 0xf8fafc, emissive: 0xbae6fd, emissiveIntensity: 0.14, roughness: 0.5, metalness: 0.05 },
    curve,
    'gojo_hair',
  );
  const gojoButtonMat = stdMat({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 }, curve, 'gojo_btn');

  // Structured High Collar ("gola alta") wrapping high up around neck & jawline
  const gojoHighCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.265, 0.30, 16, 1, true), gojoUniformMat);
  gojoHighCollar.position.set(0, 1.56, 0.01);
  gojoHighCollar.castShadow = true;
  gojoTorsoGroup.add(gojoHighCollar);

  const gojoCollarRim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 8, 18), gojoShadeMat);
  gojoCollarRim.rotation.x = Math.PI / 2;
  gojoCollarRim.position.set(0, 1.70, 0.01);
  gojoTorsoGroup.add(gojoCollarRim);

  const gojoCollarButton = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), gojoButtonMat);
  gojoCollarButton.rotation.x = Math.PI / 2;
  gojoCollarButton.position.set(0, 1.54, -0.25);
  gojoTorsoGroup.add(gojoCollarButton);

  const gojoPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.70, 0.38), gojoShadeMat);
  gojoPlacket.position.set(0, 1.12, 0);
  gojoTorsoGroup.add(gojoPlacket);

  // Head + Cap + Visor
  const head = new THREE.Group();
  head.position.set(0, 1.54, 0);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.225, 16, 14), skinMat);
  skull.position.y = 0.2;
  skull.castShadow = true;
  head.add(skull);
  humanMeshes.push(skull);

  const capGroup = new THREE.Group();
  head.add(capGroup);

  const capMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.252, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    capMat,
  );
  capMesh.position.y = 0.215;
  capMesh.castShadow = true;
  capGroup.add(capMesh);

  const capButton = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 10), capMat);
  capButton.position.y = 0.47;
  capGroup.add(capButton);

  // Curved backwards baseball visor (+Z) sculpted with rounded shape and downward tilt
  const visorShape = new THREE.Shape();
  visorShape.moveTo(-0.22, 0);
  visorShape.absarc(0, 0, 0.22, Math.PI, 0, true);
  visorShape.lineTo(0.24, -0.18);
  visorShape.quadraticCurveTo(0, -0.34, -0.24, -0.18);
  visorShape.closePath();
  const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  visorGeo.rotateX(-Math.PI / 2);

  const capVisor = new THREE.Mesh(visorGeo, capMat);
  capVisor.position.set(0, 0.22, 0.12);
  capVisor.rotation.x = 0.16; // slopes cleanly downward away from the back of the cap
  capVisor.castShadow = true;
  capGroup.add(capVisor);

  // Subtle snapback keyhole arch flush on the forehead (-Z)
  const capStrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.014, 6, 12, Math.PI),
    darkMat,
  );
  capStrap.position.set(0, 0.225, -0.245);
  capGroup.add(capStrap);

  // Tricky's Red Beanie + Blonde Bangs & Dual Pigtails + Thick Black Nerd Glasses
  const beanieHairGroup = new THREE.Group();
  head.add(beanieHairGroup);

  const hairMat = stdMat({ color: 0xfbbf24, roughness: 0.68, metalness: 0.05 }, curve, 'tricky_hair');
  const beanieRedMat = stdMat({ color: 0xdc2626, roughness: 0.78, metalness: 0.04 }, curve, 'tricky_beanie_red');
  const beanieRibMat = stdMat({ color: 0xb91c1c, roughness: 0.82, metalness: 0.03 }, curve, 'tricky_cuff_red');
  const trickyGlassMat = stdMat({ color: 0x090d16, roughness: 0.25, metalness: 0.25 }, curve, 'tricky_glasses');

  // Red knit beanie dome + folded ribbed cuff covering top & back of crown
  const beanieDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.258, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    beanieRedMat,
  );
  beanieDome.position.y = 0.23;
  beanieDome.castShadow = true;
  beanieHairGroup.add(beanieDome);

  const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.046, 10, 22), beanieRibMat);
  beanieCuff.rotation.x = Math.PI / 2;
  beanieCuff.position.y = 0.235;
  beanieHairGroup.add(beanieCuff);

  // Blonde front bang tufts peeking from under red beanie
  const trickyBang = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.11), hairMat);
  trickyBang.position.set(0, 0.295, -0.21);
  trickyBang.rotation.z = -0.14;
  beanieHairGroup.add(trickyBang);

  // Signature twin puffy blonde pigtails sticking out left & right (super clear de costas!)
  [-1, 1].forEach((side) => {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), hairMat);
    bun.scale.set(1.12, 0.95, 1.02);
    bun.position.set(side * 0.255, 0.085, 0.045);
    bun.castShadow = true;
    beanieHairGroup.add(bun);

    const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 4, 8), hairMat);
    sideLock.position.set(side * 0.2, 0.17, 0.02);
    sideLock.rotation.z = side * 0.35;
    beanieHairGroup.add(sideLock);
  });

  // Thick black square nerd glasses
  [-0.095, 0.095].forEach((gx) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.115, 0.03), trickyGlassMat);
    rim.position.set(gx, 0.205, -0.225);
    beanieHairGroup.add(rim);
  });
  const trickyBridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.03), trickyGlassMat);
  trickyBridge.position.set(0, 0.215, -0.228);
  beanieHairGroup.add(trickyBridge);
  [-0.205, 0.205].forEach((tx) => {
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.26), trickyGlassMat);
    temple.position.set(tx, 0.215, -0.09);
    beanieHairGroup.add(temple);
  });

  // Fresh's Tall Flat-Top Afro + Black Square Glasses + Shoulder Boombox
  const freshHeadGroup = new THREE.Group();
  head.add(freshHeadGroup);
  freshMeshes.push(freshHeadGroup);

  const freshHairMat = stdMat({ color: 0x3b1c0a, roughness: 0.88, metalness: 0.03 }, curve, 'fresh_hair');
  const freshHairBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.21, 0.44, 16), freshHairMat);
  freshHairBlock.position.set(0, 0.48, 0.01);
  freshHairBlock.scale.set(1.0, 1.0, 0.94);
  freshHairBlock.castShadow = true;
  freshHeadGroup.add(freshHairBlock);

  const freshHairTop = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.235, 0.06, 16), freshHairMat);
  freshHairTop.position.set(0, 0.72, 0.01);
  freshHairTop.scale.set(1.0, 1.0, 0.94);
  freshHeadGroup.add(freshHairTop);

  // Black thick square glasses (front frames + side temples visible from back/side)
  const freshGlassMat = stdMat({ color: 0x090d16, roughness: 0.3, metalness: 0.2 }, curve, 'fresh_glasses');
  [-0.095, 0.095].forEach((gx) => {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.11, 0.03), freshGlassMat);
    rim.position.set(gx, 0.21, -0.225);
    freshHeadGroup.add(rim);
  });
  const glassBridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.03), freshGlassMat);
  glassBridge.position.set(0, 0.22, -0.228);
  freshHeadGroup.add(glassBridge);
  [-0.205, 0.205].forEach((tx) => {
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.26), freshGlassMat);
    temple.position.set(tx, 0.22, -0.09);
    freshHeadGroup.add(temple);
  });

  // Retro Orange & Blue Boombox on Fresh's left shoulder (clearly visible de costas!)
  const freshBoombox = new THREE.Group();
  freshBoombox.position.set(-0.52, 1.56, 0.03);
  freshBoombox.rotation.set(0.06, 0.22, 0.14);
  bodyPivot.add(freshBoombox);
  freshMeshes.push(freshBoombox);

  const fBoxOrangeMat = stdMat({ color: 0xea580c, roughness: 0.36, metalness: 0.22 }, curve, 'fresh_boom_orange');
  const fBoxBlueMat = stdMat({ color: 0x64748b, roughness: 0.35, metalness: 0.45 }, curve, 'fresh_boom_blue');
  const fBoxDialMat = stdMat({ color: 0xfacc15, roughness: 0.3, metalness: 0.3 }, curve, 'fresh_boom_dial');

  const fBoxCore = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.24), fBoxOrangeMat);
  fBoxCore.castShadow = true;
  freshBoombox.add(fBoxCore);

  [-0.295, 0.295].forEach((sx) => {
    const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.25), fBoxBlueMat);
    sideCap.position.set(sx, 0, 0);
    freshBoombox.add(sideCap);
  });

  // Black carry handle on top
  [-0.14, 0.14].forEach((hx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.045), freshGlassMat);
    post.position.set(hx, 0.22, 0);
    freshBoombox.add(post);
  });
  const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.048), freshGlassMat);
  fHandle.position.set(0, 0.26, 0);
  freshBoombox.add(fHandle);

  // Speaker grille ribs & cassette details on BOTH front (-Z) & back (+Z) so it reads from behind
  [-1, 1].forEach((zSign) => {
    for (let g = -3; g <= 3; g++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.015), freshGlassMat);
      slot.position.set(g * 0.055, 0.02, zSign * 0.125);
      freshBoombox.add(slot);
    }
    const tapeDeck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.018), fBoxBlueMat);
    tapeDeck.position.set(-0.14, -0.09, zSign * 0.124);
    freshBoombox.add(tapeDeck);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 10), fBoxDialMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.22, 0.09, zSign * 0.125);
    freshBoombox.add(dial);
  });

  // Shake's Keffiyeh Headwrap + Dark Ribbed Agal Crown + Gold Aviator Sunglasses
  const shakeHeadGroup = new THREE.Group();
  head.add(shakeHeadGroup);
  shakeMeshes.push(shakeHeadGroup);

  // Cream keffiyeh wrapping sides, top, and back of head (leaving face open at -Z)
  const keffiyehHood = new THREE.Mesh(
    new THREE.SphereGeometry(0.265, 20, 16, -Math.PI * 0.68, Math.PI * 1.36, 0, Math.PI * 0.92),
    shakeCreamMat,
  );
  keffiyehHood.rotation.y = Math.PI / 2; // open toward -Z face, full wrap on +Z back & sides!
  keffiyehHood.position.set(0, 0.21, 0.015);
  keffiyehHood.castShadow = true;
  shakeHeadGroup.add(keffiyehHood);

  // Back drape covering back of neck cleanly (de costas silhouette!)
  const keffiyehBackTail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.3, 14), shakeCreamMat);
  keffiyehBackTail.scale.set(1.05, 1.0, 0.68);
  keffiyehBackTail.position.set(0, 0.06, 0.11);
  shakeHeadGroup.add(keffiyehBackTail);

  // Dark maroon/brown ribbed agal headband crown on top
  const agalCrown = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.068, 12, 22), shakeAgalMat);
  agalCrown.rotation.x = Math.PI / 2 - 0.12;
  agalCrown.position.set(0, 0.38, 0.01);
  agalCrown.castShadow = true;
  shakeHeadGroup.add(agalCrown);

  const agalCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.36),
    shakeAgalMat,
  );
  agalCap.position.set(0, 0.34, 0.01);
  shakeHeadGroup.add(agalCap);

  // Gold Aviator Sunglasses (gold frame + dark lenses + side temples)
  const aviatorLensMat = stdMat({ color: 0x0f172a, roughness: 0.12, metalness: 0.65 }, curve, 'shake_lens');
  [-0.095, 0.095].forEach((ax) => {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.025, 12), shakeGoldMat);
    frame.rotation.x = Math.PI / 2;
    frame.position.set(ax, 0.21, -0.225);
    shakeHeadGroup.add(frame);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.03, 12), aviatorLensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(ax, 0.21, -0.23);
    shakeHeadGroup.add(lens);
  });
  const aviatorBridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.025), shakeGoldMat);
  aviatorBridge.position.set(0, 0.25, -0.232);
  shakeHeadGroup.add(aviatorBridge);
  [-0.19, 0.19].forEach((tx) => {
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.24), shakeGoldMat);
    temple.position.set(tx, 0.23, -0.1);
    shakeHeadGroup.add(temple);
  });

  // Rukia's Layered Black Bob Hair + Cheek Locks + Center Bang
  const rukiaHeadGroup = new THREE.Group();
  head.add(rukiaHeadGroup);
  rukiaMeshes.push(rukiaHeadGroup);

  const rukiaHairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.258, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.64),
    rukiaHairMat,
  );
  rukiaHairCap.position.set(0, 0.22, 0.015);
  rukiaHairCap.castShadow = true;
  rukiaHeadGroup.add(rukiaHairCap);

  const rukiaBackBob = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.32, 16), rukiaHairMat);
  rukiaBackBob.scale.set(1.06, 1.0, 0.72);
  rukiaBackBob.position.set(0, 0.09, 0.11);
  rukiaHeadGroup.add(rukiaBackBob);

  [-1, 1].forEach((side) => {
    const cheekLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 4, 8), rukiaHairMat);
    cheekLock.position.set(side * 0.20, 0.12, -0.06);
    cheekLock.rotation.z = side * -0.18;
    rukiaHeadGroup.add(cheekLock);

    const wingTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), rukiaHairMat);
    wingTip.position.set(side * 0.24, -0.02, 0.10);
    wingTip.rotation.z = side * 0.65;
    rukiaHeadGroup.add(wingTip);
  });

  const rukiaCenterStrand = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 5), rukiaHairMat);
  rukiaCenterStrand.rotation.x = Math.PI;
  rukiaCenterStrand.position.set(0, 0.24, -0.225);
  rukiaHeadGroup.add(rukiaCenterStrand);

  // Gojo's Black Blindfold ("faixa preta") + Tall Spiky White Hair ("cabelo espetado")
  const gojoHeadGroup = new THREE.Group();
  head.add(gojoHeadGroup);
  gojoMeshes.push(gojoHeadGroup);

  const gojoBlindfold = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.242, 0.145, 22), gojoBlindfoldMat);
  gojoBlindfold.position.set(0, 0.225, 0);
  gojoHeadGroup.add(gojoBlindfold);

  const gojoHairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.248, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    gojoHairMat,
  );
  gojoHairBase.position.set(0, 0.28, 0.01);
  gojoHeadGroup.add(gojoHairBase);

  // 15 Tall Sharp White Hair Spikes shooting up & out (iconic Gojo silhouette de costas!)
  const gojoSpikeSpecs: [number, number, number, number, number, number][] = [
    [0, 0.56, 0.0, 0.08, 0.36, 0],
    [-0.11, 0.54, 0.04, 0.075, 0.34, 0.35],
    [0.11, 0.54, 0.04, 0.075, 0.34, -0.35],
    [-0.20, 0.48, 0.06, 0.068, 0.30, 0.62],
    [0.20, 0.48, 0.06, 0.068, 0.30, -0.62],
    [0, 0.52, 0.14, 0.072, 0.32, 0],
    [-0.13, 0.47, 0.16, 0.065, 0.28, 0.45],
    [0.13, 0.47, 0.16, 0.065, 0.28, -0.45],
    [0, 0.41, 0.22, 0.06, 0.25, 0],
    [-0.19, 0.37, 0.16, 0.055, 0.23, 0.72],
    [0.19, 0.37, 0.16, 0.055, 0.23, -0.72],
    [-0.10, 0.52, -0.10, 0.065, 0.30, 0.28],
    [0.10, 0.52, -0.10, 0.065, 0.30, -0.28],
    [0, 0.50, -0.16, 0.065, 0.28, 0],
    [-0.22, 0.40, -0.05, 0.058, 0.24, 0.78],
    [0.22, 0.40, -0.05, 0.058, 0.24, -0.78],
  ];
  gojoSpikeSpecs.forEach(([sx, sy, sz, rad, len, tiltZ], idx) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 6), gojoHairMat);
    spike.position.set(sx, sy, sz);
    spike.rotation.z = tiltZ;
    spike.rotation.x = sz > 0.1 ? 0.32 : sz < -0.08 ? -0.28 : (idx % 2 === 0 ? 0.1 : -0.08);
    spike.castShadow = true;
    gojoHeadGroup.add(spike);
  });

  capGroup.visible =
    initialChar.id !== 'tricky' &&
    initialChar.id !== 'flanbot' &&
    initialChar.id !== 'fresh' &&
    initialChar.id !== 'shake' &&
    initialChar.id !== 'rukia' &&
    initialChar.id !== 'gojo';
  beanieHairGroup.visible = initialChar.id === 'tricky';
  freshMeshes.forEach((m) => {
    m.visible = initialChar.id === 'fresh';
  });
  shakeMeshes.forEach((m) => {
    m.visible = initialChar.id === 'shake';
  });
  rukiaMeshes.forEach((m) => {
    m.visible = initialChar.id === 'rukia';
  });
  gojoMeshes.forEach((m) => {
    m.visible = initialChar.id === 'gojo';
  });

  // Flanbot Boombox Head (mounted on articulated head pivot)
  const flanHeadGroup = new THREE.Group();
  head.add(flanHeadGroup);
  flanbotMeshes.push(flanHeadGroup);

  const boomboxBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.30), flanPrimaryMat);
  boomboxBody.position.set(0, 0.28, 0);
  boomboxBody.castShadow = true;
  flanHeadGroup.add(boomboxBody);

  // Top carry handle
  [-0.20, 0.20].forEach((hx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.08), flanPrimaryMat);
    post.position.set(hx, 0.535, 0);
    flanHeadGroup.add(post);
  });
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.055, 0.08), flanAccentMat);
  handleBar.position.set(0, 0.575, 0);
  flanHeadGroup.add(handleBar);

  // Center cassette bay ribs & deck (visible front & back)
  [-0.125, 0.125].forEach((dx) => {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.45, 0.315), flanDarkMat);
    seam.position.set(dx, 0.28, 0);
    flanHeadGroup.add(seam);
  });

  // Front face (-Z, facing forward down the track)
  const frontZ = -1;
  const deckFrame = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.20, 0.03), flanAccentMat);
  deckFrame.position.set(0, 0.25, frontZ * 0.155);
  flanHeadGroup.add(deckFrame);

  const deckWindow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.025), flanDarkMat);
  deckWindow.position.set(0, 0.26, frontZ * 0.168);
  flanHeadGroup.add(deckWindow);

  for (let b = -2; b <= 2; b++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.024), flanDarkMat);
    btn.position.set(b * 0.04, 0.41, frontZ * 0.156);
    flanHeadGroup.add(btn);
  }

  [-0.25, 0.25].forEach((sx) => {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.016, 10, 22), flanAccentMat);
    bezel.position.set(sx, 0.29, frontZ * 0.155);
    flanHeadGroup.add(bezel);

    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.055, 0.035, 18),
      flanDarkMat,
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(sx, 0.29, frontZ * 0.148);
    flanHeadGroup.add(cone);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), flanDarkMat);
    pupil.position.set(sx, 0.29, frontZ * 0.16);
    flanHeadGroup.add(pupil);

    const eyeGlint = new THREE.Mesh(new THREE.ConeGeometry(0.021, 0.032, 3), flanEyeHighlightMat);
    eyeGlint.position.set(sx + 0.028, 0.322, frontZ * 0.195);
    eyeGlint.rotation.z = -0.35;
    flanHeadGroup.add(eyeGlint);
  });

  // Rear boombox backplate (+Z, clearly facing the camera so Flanbot is "de costas")
  const rearBatteryPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.025), flanDarkMat);
  rearBatteryPlate.position.set(0, 0.27, 0.152);
  flanHeadGroup.add(rearBatteryPlate);

  const rearAccentBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.018), flanAccentMat);
  rearAccentBar.position.set(0, 0.39, 0.162);
  flanHeadGroup.add(rearAccentBar);

  // Cooling vent louvers on left & right back speaker housings
  [-0.25, 0.25].forEach((sx) => {
    for (let v = 0; v < 4; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.02), flanDarkMat);
      vent.position.set(sx, 0.19 + v * 0.065, 0.155);
      flanHeadGroup.add(vent);
    }
  });

  // Black Superhero Cape (two-segment articulated cloth pivoted at shoulders)
  const capeMat = stdMat(
    { color: 0x090b10, roughness: 0.52, metalness: 0.14, side: THREE.DoubleSide },
    curve,
    'runner_cape',
  );
  const claspMat = stdMat({ color: 0x334155, roughness: 0.35, metalness: 0.6 }, curve, 'cape_clasp');

  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 1.44, 0.19);
  capeGroup.visible = initialChar.id !== 'flanbot';
  bodyPivot.add(capeGroup);

  const capeCollar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.07), claspMat);
  capeCollar.position.set(0, 0.02, 0.01);
  capeGroup.add(capeCollar);

  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.24, 0);
  upperShape.lineTo(0.24, 0);
  upperShape.lineTo(0.42, -0.58);
  upperShape.lineTo(-0.42, -0.58);
  upperShape.closePath();
  const upperCapeGeo = new THREE.ShapeGeometry(upperShape);
  const upperCape = new THREE.Mesh(upperCapeGeo, capeMat);
  upperCape.position.set(0, 0, 0.02);
  upperCape.castShadow = true;
  capeGroup.add(upperCape);

  const capeLower = new THREE.Group();
  capeLower.position.set(0, -0.58, 0.02);
  capeGroup.add(capeLower);

  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-0.42, 0);
  lowerShape.lineTo(0.42, 0);
  lowerShape.lineTo(0.54, -0.58);
  lowerShape.lineTo(0.0, -0.52);
  lowerShape.lineTo(-0.54, -0.58);
  lowerShape.closePath();
  const lowerCapeGeo = new THREE.ShapeGeometry(lowerShape);
  const lowerCape = new THREE.Mesh(lowerCapeGeo, capeMat);
  lowerCape.castShadow = true;
  capeLower.add(lowerCape);

  // Left & Right Arms
  const buildArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.39, 1.4, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.42, 4, 8), hoodieMat);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    armGroup.add(sleeve);
    standardOnlyMeshes.push(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), accentMat);
    cuff.position.y = -0.46;
    armGroup.add(cuff);
    standardOnlyMeshes.push(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.54;
    armGroup.add(hand);
    humanMeshes.push(hand);

    // Shake: Black tracksuit sleeve + green/red cuff stripes + big gold watch on left wrist
    const shakeArmGroup = new THREE.Group();
    armGroup.add(shakeArmGroup);
    shakeMeshes.push(shakeArmGroup);

    const shakeSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.42, 4, 8), hoodieMat);
    shakeSleeve.position.y = -0.24;
    shakeSleeve.castShadow = true;
    shakeArmGroup.add(shakeSleeve);

    const shakeCuffGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.04, 10), shakeGreenMat);
    shakeCuffGreen.position.y = -0.42;
    shakeArmGroup.add(shakeCuffGreen);

    const shakeCuffRed = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.04, 10), shakeRedMat);
    shakeCuffRed.position.y = -0.46;
    shakeArmGroup.add(shakeCuffRed);

    if (side === -1) {
      const watchStrap = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.022, 8, 14), shakeGoldMat);
      watchStrap.rotation.x = Math.PI / 2;
      watchStrap.position.y = -0.49;
      shakeArmGroup.add(watchStrap);

      const watchDial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.032, 12), shakeGoldMat);
      watchDial.rotation.z = Math.PI / 2;
      watchDial.position.set(-0.085, -0.49, 0);
      shakeArmGroup.add(watchDial);

      const watchFace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.036, 12), whiteMat);
      watchFace.rotation.z = Math.PI / 2;
      watchFace.position.set(-0.088, -0.49, 0);
      shakeArmGroup.add(watchFace);
    }

    // Tricky bare arms w/ white sleeveless shoulder cap
    const trickyArmGroup = new THREE.Group();
    armGroup.add(trickyArmGroup);
    trickyMeshes.push(trickyArmGroup);

    const trickyCapSleeve = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), trickyTopMat);
    trickyCapSleeve.position.y = -0.02;
    trickyArmGroup.add(trickyCapSleeve);

    const trickyBareArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.44, 4, 8), skinMat);
    trickyBareArm.position.y = -0.24;
    trickyBareArm.castShadow = true;
    trickyArmGroup.add(trickyBareArm);

    // Fresh bare brown athletic arm (sleeveless lime tank top!)
    const freshArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.44, 4, 8), skinMat);
    freshArm.position.y = -0.24;
    freshArm.castShadow = true;
    armGroup.add(freshArm);
    freshMeshes.push(freshArm);

    // Rukia wide kimono sleeve + crisp white under-sleeve ruffle ("babado na manga")
    const rukiaArmGroup = new THREE.Group();
    armGroup.add(rukiaArmGroup);
    rukiaMeshes.push(rukiaArmGroup);

    const rukiaSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.145, 0.42, 10), rukiaBlackMat);
    rukiaSleeve.position.y = -0.22;
    rukiaSleeve.castShadow = true;
    rukiaArmGroup.add(rukiaSleeve);

    const rukiaCuffRuffle = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.09, 10), rukiaWhiteMat);
    rukiaCuffRuffle.position.y = -0.45;
    rukiaArmGroup.add(rukiaCuffRuffle);

    // Gojo fitted dark navy-black Jujutsu sleeve
    const gojoArmGroup = new THREE.Group();
    armGroup.add(gojoArmGroup);
    gojoMeshes.push(gojoArmGroup);

    const gojoSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.43, 4, 8), gojoUniformMat);
    gojoSleeve.position.y = -0.24;
    gojoSleeve.castShadow = true;
    gojoArmGroup.add(gojoSleeve);

    const gojoCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 10), gojoShadeMat);
    gojoCuff.position.y = -0.46;
    gojoArmGroup.add(gojoCuff);

    // Flanbot articulated robot arm
    const flanArm = new THREE.Group();
    armGroup.add(flanArm);
    flanbotMeshes.push(flanArm);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), flanPrimaryMat);
    shoulderBall.position.set(-side * 0.06, -0.02, 0);
    flanArm.add(shoulderBall);

    const upperStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.22, 10), flanPrimaryMat);
    upperStrut.position.set(-side * 0.02, -0.14, 0);
    upperStrut.castShadow = true;
    flanArm.add(upperStrut);

    const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 14), flanDarkMat);
    elbowRing.rotation.x = Math.PI / 2;
    elbowRing.position.set(0, -0.24, 0);
    flanArm.add(elbowRing);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.24, 12), flanPrimaryMat);
    gauntlet.position.set(0, -0.36, 0);
    gauntlet.castShadow = true;
    flanArm.add(gauntlet);

    const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 14), flanAccentMat);
    wristRing.rotation.x = Math.PI / 2;
    wristRing.position.set(0, -0.47, 0);
    flanArm.add(wristRing);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), flanPrimaryMat);
    palm.position.set(0, -0.52, 0);
    flanArm.add(palm);

    const fingerOuter = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 6), flanAccentMat);
    fingerOuter.rotation.x = Math.PI;
    fingerOuter.rotation.z = side * 0.25;
    fingerOuter.position.set(side * 0.032, -0.60, 0);
    flanArm.add(fingerOuter);

    const fingerThumb = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.09, 6), flanAccentMat);
    fingerThumb.rotation.x = Math.PI;
    fingerThumb.rotation.z = -side * 0.4;
    fingerThumb.position.set(-side * 0.04, -0.58, -0.02);
    flanArm.add(fingerThumb);

    bodyPivot.add(armGroup);
    return armGroup;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Left & Right Legs + Sneakers + Super Sneakers
  const buildLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.17, 0.76, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.44, 4, 10), pantsMat);
    thigh.position.y = -0.3;
    thigh.castShadow = true;
    legGroup.add(thigh);
    standardOnlyMeshes.push(thigh);

    // Fresh: Red shorts + bare brown lower leg + white striped tube sock!
    const freshLegGroup = new THREE.Group();
    legGroup.add(freshLegGroup);
    freshMeshes.push(freshLegGroup);

    const freshShort = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.24, 12), pantsMat);
    freshShort.position.y = -0.14;
    freshShort.castShadow = true;
    freshLegGroup.add(freshShort);

    const freshShin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.24, 10), skinMat);
    freshShin.position.y = -0.34;
    freshLegGroup.add(freshShin);

    const freshSock = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.18, 10), whiteMat);
    freshSock.position.y = -0.51;
    freshLegGroup.add(freshSock);

    const freshSockStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.032, 10), accentMat);
    freshSockStripe.position.y = -0.46;
    freshLegGroup.add(freshSockStripe);

    // Shake: Black shorts w/ red side stripe + bare brown shin + white sock w/ green & red bands!
    const shakeLegGroup = new THREE.Group();
    legGroup.add(shakeLegGroup);
    shakeMeshes.push(shakeLegGroup);

    const shakeShort = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.132, 0.25, 12), pantsMat);
    shakeShort.position.y = -0.14;
    shakeShort.castShadow = true;
    shakeLegGroup.add(shakeShort);

    const shakeShortStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.04), shakeRedMat);
    shakeShortStripe.position.set(side * 0.122, -0.14, 0);
    shakeLegGroup.add(shakeShortStripe);

    const shakeShin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.24, 10), skinMat);
    shakeShin.position.y = -0.34;
    shakeLegGroup.add(shakeShin);

    const shakeSock = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.18, 10), whiteMat);
    shakeSock.position.y = -0.51;
    shakeLegGroup.add(shakeSock);

    const shakeSockGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 10), shakeGreenMat);
    shakeSockGreen.position.y = -0.45;
    shakeLegGroup.add(shakeSockGreen);

    const shakeSockRed = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 10), shakeRedMat);
    shakeSockRed.position.y = -0.485;
    shakeLegGroup.add(shakeSockRed);

    // Tricky: Baggy light-blue jeans + chunky cream high-top sneakers w/ lime-green tongue & red heel
    const trickyLegGroup = new THREE.Group();
    legGroup.add(trickyLegGroup);
    trickyMeshes.push(trickyLegGroup);

    const trickyBaggyJean = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.168, 0.56, 12), trickyJeansMat);
    trickyBaggyJean.position.y = -0.28;
    trickyBaggyJean.castShadow = true;
    trickyLegGroup.add(trickyBaggyJean);

    const trickyJeanCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.08, 12), trickyJeansMat);
    trickyJeanCuff.position.y = -0.54;
    trickyLegGroup.add(trickyJeanCuff);

    const trickyShoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.42), trickyTopMat);
    trickyShoeBody.position.set(0, -0.64, -0.04);
    trickyShoeBody.castShadow = true;
    trickyLegGroup.add(trickyShoeBody);

    const trickyShoeTongue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 0.12), trickyGreenMat);
    trickyShoeTongue.position.set(0, -0.56, -0.17);
    trickyLegGroup.add(trickyShoeTongue);

    const trickyShoeHeel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), trickyRedMat);
    trickyShoeHeel.position.set(0, -0.58, 0.15);
    trickyLegGroup.add(trickyShoeHeel);

    const trickyShoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.06, 0.44), whiteMat);
    trickyShoeSole.position.set(0, -0.74, -0.04);
    trickyLegGroup.add(trickyShoeSole);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.38), shoeMat);
    shoe.position.set(0, -0.66, -0.06);
    shoe.castShadow = true;
    legGroup.add(shoe);
    standardOnlyMeshes.push(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.4), whiteMat);
    sole.position.set(0, -0.73, -0.06);
    legGroup.add(sole);
    standardOnlyMeshes.push(sole);

    // Rukia leg under hakama + white tabi sock & traditional waraji sandal
    const rukiaLegGroup = new THREE.Group();
    legGroup.add(rukiaLegGroup);
    rukiaMeshes.push(rukiaLegGroup);

    const rukiaTabiLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.44, 4, 8), rukiaWhiteMat);
    rukiaTabiLeg.position.y = -0.32;
    rukiaLegGroup.add(rukiaTabiLeg);

    const rukiaSandal = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.08, 0.34), rukiaWhiteMat);
    rukiaSandal.position.set(0, -0.70, -0.04);
    rukiaLegGroup.add(rukiaSandal);

    const rukiaSandalSole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.36), stdMat({ color: 0x78350f, roughness: 0.85 }, curve, 'rukia_sandal'));
    rukiaSandalSole.position.set(0, -0.74, -0.04);
    rukiaLegGroup.add(rukiaSandalSole);

    // Gojo slim dark Jujutsu pants + boots
    const gojoLegGroup = new THREE.Group();
    legGroup.add(gojoLegGroup);
    gojoMeshes.push(gojoLegGroup);

    const gojoPant = new THREE.Mesh(new THREE.CapsuleGeometry(0.108, 0.45, 4, 10), gojoUniformMat);
    gojoPant.position.y = -0.3;
    gojoPant.castShadow = true;
    gojoLegGroup.add(gojoPant);

    const gojoBoot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.16, 0.38), gojoBlindfoldMat);
    gojoBoot.position.set(0, -0.66, -0.06);
    gojoBoot.castShadow = true;
    gojoLegGroup.add(gojoBoot);

    const gojoSole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.4), gojoShadeMat);
    gojoSole.position.set(0, -0.73, -0.06);
    gojoLegGroup.add(gojoSole);

    // Flanbot articulated robot leg + flared conical boot
    const flanLeg = new THREE.Group();
    legGroup.add(flanLeg);
    flanbotMeshes.push(flanLeg);

    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), flanPrimaryMat);
    hipBall.position.set(0, -0.02, 0);
    flanLeg.add(hipBall);

    const thighStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.25, 10), flanPrimaryMat);
    thighStrut.position.set(0, -0.16, 0);
    thighStrut.castShadow = true;
    flanLeg.add(thighStrut);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 12, 10), flanPrimaryMat);
    kneeCap.position.set(0, -0.31, 0);
    flanLeg.add(kneeCap);

    const kneeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.19), flanDarkMat);
    kneeStripe.position.set(0, -0.31, 0);
    flanLeg.add(kneeStripe);

    const shinGreave = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.08, 0.24, 12), flanPrimaryMat);
    shinGreave.position.set(0, -0.45, 0);
    shinGreave.castShadow = true;
    flanLeg.add(shinGreave);

    const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.015, 8, 16), flanDarkMat);
    ankleRing.rotation.x = Math.PI / 2;
    ankleRing.position.set(0, -0.56, 0);
    flanLeg.add(ankleRing);

    const robotBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.165, 0.17, 16), flanAccentMat);
    robotBoot.position.set(0, -0.65, -0.02);
    robotBoot.castShadow = true;
    flanLeg.add(robotBoot);

    const robotSole = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.036, 16), flanDarkMat);
    robotSole.position.set(0, -0.74, -0.02);
    flanLeg.add(robotSole);

    // Super Sneakers attachment (toggled on power-up)
    const superShoe = new THREE.Group();
    superShoe.visible = false;
    const bootUpper = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.48),
      stdMat({ color: 0xf97316, roughness: 0.3, metalness: 0.2 }, curve, 'super_boot'),
    );
    bootUpper.position.set(0, -0.65, -0.06);
    superShoe.add(bootUpper);
    const springCoil = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.035, 8, 16),
      stdMat({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.6 }, curve, 'super_spring'),
    );
    springCoil.rotation.x = Math.PI / 2;
    springCoil.position.set(0, -0.79, -0.06);
    superShoe.add(springCoil);

    // Boot-sole magnet ("imã na sola da bota")
    const soleMagArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.028, 8, 14, Math.PI),
      stdMat({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 }, curve, 'boot_mag_steel'),
    );
    soleMagArch.rotation.x = Math.PI / 2;
    soleMagArch.rotation.z = Math.PI;
    soleMagArch.position.set(0, -0.825, -0.05);
    superShoe.add(soleMagArch);

    [-0.145, 0.145].forEach((mx) => {
      const poleTip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.045, 0.09),
        stdMat({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.4 }, curve, 'boot_mag_pole'),
      );
      poleTip.position.set(mx, -0.825, -0.1);
      superShoe.add(poleTip);
    });

    legGroup.add(superShoe);

    bodyPivot.add(legGroup);
    return { legGroup, shoe, superShoe };
  };
  const left = buildLeg(-1);
  const right = buildLeg(1);

  const syncCharacterMode = (charId: string) => {
    const isFlanbot = charId === 'flanbot';
    const isTricky = charId === 'tricky';
    const isFresh = charId === 'fresh';
    const isShake = charId === 'shake';
    const isRukia = charId === 'rukia';
    const isGojo = charId === 'gojo';
    const isCustomOutfit = isFlanbot || isTricky || isFresh || isShake || isRukia || isGojo;
    humanMeshes.forEach((m) => {
      m.visible = !isFlanbot && ((!isTricky && !isRukia) || m !== torso);
    });
    standardOnlyMeshes.forEach((m) => {
      m.visible = !isCustomOutfit;
    });
    trickyMeshes.forEach((m) => {
      m.visible = isTricky;
    });
    freshMeshes.forEach((m) => {
      m.visible = isFresh;
    });
    shakeMeshes.forEach((m) => {
      m.visible = isShake;
    });
    rukiaMeshes.forEach((m) => {
      m.visible = isRukia;
    });
    gojoMeshes.forEach((m) => {
      m.visible = isGojo;
    });
    flanbotMeshes.forEach((m) => {
      m.visible = isFlanbot;
    });
    capGroup.visible = !isCustomOutfit;
    beanieHairGroup.visible = isTricky;
    capeGroup.visible = !isCustomOutfit;
  };
  syncCharacterMode(initialChar.id);

  // Hoverboard under feet
  const hoverboard = new THREE.Group();
  hoverboard.visible = false;
  hoverboard.position.set(0, 0.12, 0);
  const boardDeckMat = stdMat({ color: initialBoard.primaryColor, roughness: 0.28, metalness: 0.35 }, curve, 'board_deck');
  const boardTrimMat = stdMat({ color: initialBoard.secondaryColor, roughness: 0.3, metalness: 0.5 }, curve, 'board_trim');
  const boardGlowMat = stdMat({
    color: initialBoard.trailColor,
    emissive: initialBoard.trailColor,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  }, curve, 'board_glow');

  const boardDeck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 1.85), boardDeckMat);
  boardDeck.castShadow = false;
  hoverboard.add(boardDeck);

  const boardNose = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 14), boardDeckMat);
  boardNose.position.set(0, 0, -0.92);
  hoverboard.add(boardNose);

  const boardTail = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 14), boardDeckMat);
  boardTail.position.set(0, 0, 0.92);
  hoverboard.add(boardTail);

  const boardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 1.55), boardTrimMat);
  hoverboard.add(boardTrim);

  const boardGlow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 1.6), boardGlowMat);
  boardGlow.position.y = -0.05;
  hoverboard.add(boardGlow);

  // Sparkling diamond crystal details for secret "La Gold" hoverboard
  const boardDiamonds = new THREE.Group();
  boardDiamonds.visible = initialBoard.id === 'la_gold';
  const diamondMat = stdMat({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
    roughness: 0.08,
    metalness: 0.92,
  }, curve, 'la_gold_diamond');
  const diamondGeo = new THREE.OctahedronGeometry(0.1, 0);
  const diamondPositions: [number, number, number, number][] = [
    [0, 0.08, -0.92, 1.25],
    [0, 0.08, 0.92, 1.25],
    [0, 0.085, 0, 1.4],
    [-0.25, 0.065, -0.45, 0.85],
    [0.25, 0.065, -0.45, 0.85],
    [-0.25, 0.065, 0.45, 0.85],
    [0.25, 0.065, 0.45, 0.85],
  ];
  diamondPositions.forEach(([dx, dy, dz, sc]) => {
    const gem = new THREE.Mesh(diamondGeo, diamondMat);
    gem.position.set(dx, dy, dz);
    gem.scale.set(sc, sc * 0.75, sc);
    boardDiamonds.add(gem);
  });
  hoverboard.add(boardDiamonds);

  group.add(hoverboard);

  // Jetpack on torso back
  const jetpack = new THREE.Group();
  jetpack.visible = false;
  jetpack.position.set(0, 1.15, 0.25);
  const tankMat = stdMat({ color: 0xe11d48, roughness: 0.25, metalness: 0.65 }, curve, 'jp_tank');
  const nozzleMat = stdMat({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 }, curve, 'jp_nozzle');
  const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 12), tankMat);
  tankL.position.set(-0.14, 0, 0);
  const tankR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 12), tankMat);
  tankR.position.set(0.14, 0, 0);
  const jpBridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.14), darkMat);
  const nozL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.14, 10), nozzleMat);
  nozL.position.set(-0.14, -0.32, 0);
  const nozR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.14, 10), nozzleMat);
  nozR.position.set(0.14, -0.32, 0);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const flameL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 10), flameMat);
  flameL.rotation.x = Math.PI;
  flameL.position.set(-0.14, -0.72, 0);
  const flameR = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 10), flameMat);
  flameR.rotation.x = Math.PI;
  flameR.position.set(0.14, -0.72, 0);

  jetpack.add(tankL, tankR, jpBridge, nozL, nozR, flameL, flameR);
  bodyPivot.add(jetpack);

  // Orbiting Magnet halo
  const magnetHalo = new THREE.Group();
  magnetHalo.visible = false;
  magnetHalo.position.set(0, 1.3, 0);
  const magArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.045, 8, 20, Math.PI * 1.1),
    stdMat({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.5 }, curve, 'mag_halo'),
  );
  magArc.rotation.x = Math.PI / 2;
  magnetHalo.add(magArc);
  bodyPivot.add(magnetHalo);

  const setRainbowPhase = (phase: number) => {
    const h1 = ((phase * 0.22) % 1 + 1) % 1;
    const h2 = ((phase * 0.22 + 0.18) % 1 + 1) % 1;
    flanPrimaryMat.color.setHSL(h1, 0.94, 0.56);
    flanPrimaryMat.emissive.setHSL(h1, 0.9, 0.15);
    flanAccentMat.color.setHSL(h2, 0.98, 0.6);
    flanAccentMat.emissive.setHSL(h2, 0.95, 0.24);
  };

  let appliedCharId = initialChar.id;
  let appliedBoardId = initialBoard.id;

  const syncBoardAppearance = (board: HoverboardPreset) => {
    const isLaGold = board.id === 'la_gold';
    boardDeckMat.color.set(board.primaryColor);
    boardDeckMat.metalness = isLaGold ? 0.92 : 0.35;
    boardDeckMat.roughness = isLaGold ? 0.12 : 0.28;
    boardDeckMat.emissive.set(isLaGold ? '#b45309' : '#000000');
    boardDeckMat.emissiveIntensity = isLaGold ? 0.42 : 0;

    boardTrimMat.color.set(board.secondaryColor);
    boardTrimMat.metalness = isLaGold ? 0.95 : 0.5;
    boardTrimMat.roughness = isLaGold ? 0.08 : 0.3;
    boardTrimMat.emissive.set(isLaGold ? '#7dd3fc' : '#000000');
    boardTrimMat.emissiveIntensity = isLaGold ? 0.35 : 0;

    boardGlowMat.color.set(board.trailColor);
    boardGlowMat.emissive.set(board.trailColor);
    boardDiamonds.visible = isLaGold;
  };
  syncBoardAppearance(initialBoard);

  const applyCosmetics = (char: SurferCharacter, board: HoverboardPreset) => {
    if (char.id !== appliedCharId) {
      appliedCharId = char.id;
      hoodieMat.color.set(char.hoodieColor);
      accentMat.color.set(char.hoodieAccent);
      capMat.color.set(char.capColor);
      pantsMat.color.set(char.pantsColor);
      shoeMat.color.set(char.shoeColor);
      skinMat.color.set(char.skinColor);
      syncCharacterMode(char.id);
      if (backBadgeMat.map) backBadgeMat.map.dispose();
      backBadgeMat.map = createBackTagTexture(char.backTag, char.hoodieColor, char.hoodieAccent);
      backBadgeMat.needsUpdate = true;
    }

    if (board.id !== appliedBoardId) {
      appliedBoardId = board.id;
      syncBoardAppearance(board);
    }
  };

  const setPrewarmVisible = (active: boolean) => {
    if (active) {
      humanMeshes.forEach((m) => {
        m.visible = true;
      });
      standardOnlyMeshes.forEach((m) => {
        m.visible = true;
      });
      trickyMeshes.forEach((m) => {
        m.visible = true;
      });
      freshMeshes.forEach((m) => {
        m.visible = true;
      });
      shakeMeshes.forEach((m) => {
        m.visible = true;
      });
      rukiaMeshes.forEach((m) => {
        m.visible = true;
      });
      gojoMeshes.forEach((m) => {
        m.visible = true;
      });
      flanbotMeshes.forEach((m) => {
        m.visible = true;
      });
      capGroup.visible = true;
      beanieHairGroup.visible = true;
      capeGroup.visible = true;
      hoverboard.visible = true;
      boardDiamonds.visible = true;
      jetpack.visible = true;
      magnetHalo.visible = true;
      left.superShoe.visible = true;
      right.superShoe.visible = true;
    } else {
      syncCharacterMode(appliedCharId);
      hoverboard.visible = false;
      boardDiamonds.visible = appliedBoardId === 'la_gold';
      jetpack.visible = false;
      magnetHalo.visible = false;
      left.superShoe.visible = false;
      right.superShoe.visible = false;
    }
  };

  return {
    group,
    bodyPivot,
    torso,
    backBadge,
    head,
    capMesh,
    capVisor,
    capeGroup,
    capeLower,
    leftArm,
    rightArm,
    leftLeg: left.legGroup,
    rightLeg: right.legGroup,
    shoeL: left.shoe,
    shoeR: right.shoe,
    superShoeL: left.superShoe,
    superShoeR: right.superShoe,
    hoverboard,
    boardDeck,
    boardTrim,
    boardGlow,
    jetpack,
    flameL,
    flameR,
    magnetHalo,
    applyCosmetics,
    setPrewarmVisible,
    setRainbowPhase,
  };
}

export interface GuardRig {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export function createGuardRig(curve: WorldCurveUniforms): GuardRig {
  const group = new THREE.Group();
  const santaRed = stdMat({ color: 0xdc2626, roughness: 0.65, metalness: 0.04 }, curve, 'santa_suit');
  const furWhite = stdMat({ color: 0xf8fafc, roughness: 0.85, metalness: 0.02 }, curve, 'santa_fur');
  const skinMat = stdMat({ color: 0xf5cba7, roughness: 0.65, metalness: 0.02 }, curve, 'guard_skin');
  const noseMat = stdMat({ color: 0xf87171, roughness: 0.55, metalness: 0.04 }, curve, 'santa_nose');
  const beltMat = stdMat({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 }, curve, 'guard_belt');
  const goldMat = stdMat({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 }, curve, 'guard_gold');

  // Jolly Santa Claus belly & red coat
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.47, 14, 12), santaRed);
  torso.scale.set(1.12, 1.16, 0.98);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true;
  group.add(torso);

  // White fur coat vertical trim & bottom hem
  const coatHem = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.065, 8, 18), furWhite);
  coatHem.rotation.x = Math.PI / 2;
  coatHem.position.set(0, 0.78, 0);
  group.add(coatHem);

  const frontFurStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.72, 0.06), furWhite);
  frontFurStrip.position.set(0, 1.18, -0.44);
  group.add(frontFurStrip);

  // Black Santa belt + gold buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.11, 16), beltMat);
  belt.position.set(0, 0.94, 0);
  group.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.07), goldMat);
  buckle.position.set(0, 0.94, -0.46);
  group.add(buckle);

  // Head + rosy nose + fluffy white beard + Santa hat with pom-pom
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat);
  head.position.set(0, 1.82, 0);
  head.castShadow = true;
  group.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), noseMat);
  nose.position.set(0, 1.82, -0.25);
  group.add(nose);

  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), furWhite);
  beard.scale.set(1.05, 1.25, 0.85);
  beard.position.set(0, 1.66, -0.14);
  group.add(beard);

  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.11), furWhite);
  mustache.position.set(0, 1.77, -0.24);
  group.add(mustache);

  // White fur hat brim + tilted red Santa hat + pom-pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.06, 10, 20), furWhite);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.set(0, 1.98, 0);
  group.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 14), santaRed);
  hatCone.position.set(0, 2.21, 0.05);
  hatCone.rotation.x = 0.25;
  hatCone.castShadow = true;
  group.add(hatCone);

  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), furWhite);
  hatPom.position.set(0, 2.42, 0.14);
  group.add(hatPom);

  const buildArm = (side: -1 | 1) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.54, 1.48, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), santaRed);
    arm.position.y = -0.23;
    arm.castShadow = true;
    ag.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.09, 10), furWhite);
    cuff.position.y = -0.44;
    ag.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), furWhite);
    hand.position.y = -0.53;
    ag.add(hand);
    if (side === 1) {
      // Candy cane staff instead of police baton
      const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.48, 8), furWhite);
      cane.rotation.x = Math.PI / 2;
      cane.position.set(0, -0.54, -0.22);
      ag.add(cane);
      const caneStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), santaRed);
      caneStripe.rotation.x = Math.PI / 2;
      caneStripe.position.set(0, -0.54, -0.24);
      ag.add(caneStripe);
      const caneHook = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.028, 6, 10, Math.PI), santaRed);
      caneHook.position.set(0, -0.54, -0.46);
      caneHook.rotation.y = Math.PI / 2;
      ag.add(caneHook);
    }
    group.add(ag);
    return ag;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const buildLeg = (side: -1 | 1) => {
    const lg = new THREE.Group();
    lg.position.set(side * 0.22, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 8), santaRed);
    leg.position.y = -0.24;
    leg.castShadow = true;
    lg.add(leg);
    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 10), furWhite);
    bootCuff.position.set(0, -0.47, 0);
    lg.add(bootCuff);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.36), beltMat);
    boot.position.set(0, -0.58, -0.05);
    lg.add(boot);
    group.add(lg);
    return lg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return { group, leftArm, rightArm, leftLeg, rightLeg };
}

export interface DogRig {
  group: THREE.Group;
  legs: THREE.Mesh[];
  tail: THREE.Mesh;
}

export function createDogRig(curve: WorldCurveUniforms): DogRig {
  const group = new THREE.Group();
  const whiteCoat = stdMat({ color: 0xf8fafc, roughness: 0.75, metalness: 0.02 }, curve, 'dog_white');
  const brownPatch = stdMat({ color: 0x92400e, roughness: 0.75, metalness: 0.02 }, curve, 'dog_brown');
  const collarMat = stdMat({ color: 0xdc2626, roughness: 0.4, metalness: 0.2 }, curve, 'dog_collar');
  const rudolphMat = stdMat({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.5, roughness: 0.3 }, curve, 'dog_rudolph');

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.36, 4, 10), whiteCoat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.34, 0);
  body.castShadow = true;
  group.add(body);

  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), brownPatch);
  spot.position.set(0.08, 0.4, 0.05);
  group.add(spot);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.28), whiteCoat);
  head.position.set(0, 0.52, -0.28);
  group.add(head);

  // Cute glowing red Rudolph nose
  const rNose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), rudolphMat);
  rNose.position.set(0, 0.52, -0.43);
  group.add(rNose);

  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.12), brownPatch);
  earL.position.set(-0.14, 0.56, -0.26);
  const earR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.12), brownPatch);
  earR.position.set(0.14, 0.56, -0.26);
  group.add(earL, earR);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 12), collarMat);
  collar.rotation.x = Math.PI / 2.2;
  collar.position.set(0, 0.44, -0.18);
  group.add(collar);

  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.16, 4, 6), whiteCoat);
  tail.rotation.x = -0.7;
  tail.position.set(0, 0.46, 0.28);
  group.add(tail);

  const legs: THREE.Mesh[] = [];
  const legPositions: [number, number][] = [
    [-0.12, -0.16],
    [0.12, -0.16],
    [-0.12, 0.16],
    [0.12, 0.16],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 4, 6), whiteCoat);
    leg.position.set(lx, 0.16, lz);
    group.add(leg);
    legs.push(leg);
  });

  return { group, legs, tail };
}

export interface WorldAssetCache {
  trainSideMats: Record<'blue_yellow' | 'green_orange' | 'red_white' | 'graffiti', THREE.MeshStandardMaterial>;
  trainCabMat: THREE.MeshStandardMaterial;
  trainRoofMat: THREE.MeshStandardMaterial;
  trainDarkMat: THREE.MeshStandardMaterial;
  trainGlassMat: THREE.MeshStandardMaterial;
  trainHeadlightMat: THREE.MeshBasicMaterial;
  trainRampMat: THREE.MeshStandardMaterial;
  trainRampSideMat: THREE.MeshStandardMaterial;
  trainChassisGeo: THREE.BoxGeometry;
  trainAxleGeo: THREE.CylinderGeometry;
  trainBodyGeo: THREE.BoxGeometry;
  trainRibGeo: THREE.BoxGeometry;
  trainWindshieldGeo: THREE.BoxGeometry;
  trainDestGeo: THREE.BoxGeometry;
  trainLampGeo: THREE.CylinderGeometry;
  trainBumperGeo: THREE.BoxGeometry;
  trainRampGeo: THREE.ExtrudeGeometry;
  trainRampDeckGeo: THREE.PlaneGeometry;

  barrierBeamMat: THREE.MeshStandardMaterial;
  barrierLegMat: THREE.MeshStandardMaterial;
  barrierLowGeo: THREE.BoxGeometry;
  barrierLowLegGeo: THREE.BoxGeometry;
  barrierHighGeo: THREE.BoxGeometry;
  barrierHighPostGeo: THREE.CylinderGeometry;
  barrierMidGeo: THREE.BoxGeometry;
  barrierMidPostGeo: THREE.BoxGeometry;

  coinTemplate: THREE.Group;
  keyTemplate: THREE.Group;
  boxTemplate: THREE.Group;
  powerupTemplates: Record<PowerupType, THREE.Group>;
  letterTemplates: Map<string, THREE.Group>;

  trackBedMat: THREE.MeshStandardMaterial;
  outerGroundMat: THREE.MeshStandardMaterial;
  railMat: THREE.MeshStandardMaterial;
  brickMat: THREE.MeshStandardMaterial;
  copingMat: THREE.MeshStandardMaterial;
  bushMat: THREE.MeshStandardMaterial;
  recessMat: THREE.MeshStandardMaterial;
  gantryMat: THREE.MeshStandardMaterial;
  sigRedMat: THREE.MeshBasicMaterial;
  sigGreenMat: THREE.MeshBasicMaterial;
  blackRoofMat: THREE.MeshStandardMaterial;
  whiteRoofMat: THREE.MeshStandardMaterial;
  buildingMats: THREE.MeshStandardMaterial[];

  desertPyramidMat: THREE.MeshStandardMaterial;
  desertDuneMat: THREE.MeshStandardMaterial;
  desertCamelMat: THREE.MeshStandardMaterial;
  desertCamelDarkMat: THREE.MeshStandardMaterial;

  cyberTowerMat: THREE.MeshStandardMaterial;
  cyberNeonCyanMat: THREE.MeshStandardMaterial;
  cyberNeonMagMat: THREE.MeshStandardMaterial;
  cyberRobotMat: THREE.MeshStandardMaterial;
  cyberRobotDarkMat: THREE.MeshStandardMaterial;

  xmasSnowMat: THREE.MeshStandardMaterial;
  xmasWallRedMat: THREE.MeshStandardMaterial;
  xmasWallCreamMat: THREE.MeshStandardMaterial;
  xmasPineMat: THREE.MeshStandardMaterial;
  xmasTrunkMat: THREE.MeshStandardMaterial;
  xmasWindowMat: THREE.MeshStandardMaterial;

  tunBarrierWallMat: THREE.MeshStandardMaterial;
  tunBarrierRibMat: THREE.MeshStandardMaterial;
  tunBarrierBaseMat: THREE.MeshStandardMaterial;
  tunBarrierPostMat: THREE.MeshStandardMaterial;

  tunStationWallMat: THREE.MeshStandardMaterial;
  tunStationArchMat: THREE.MeshStandardMaterial;
  tunStationLightMat: THREE.MeshBasicMaterial;
  tunSidewalkMat: THREE.MeshStandardMaterial;
  tunOrangeMat: THREE.MeshStandardMaterial;
  tunBenchRedMat: THREE.MeshStandardMaterial;
  tunPlaqueMat: THREE.MeshStandardMaterial;
}

export function createWorldAssetCache(
  maxAniso: number,
  curve: WorldCurveUniforms,
  trackTex: THREE.Texture,
  brickTex: THREE.Texture,
): WorldAssetCache {
  const trainSideMats = {
    blue_yellow: stdMat({ map: createTrainSideTexture(maxAniso, 'blue_yellow'), roughness: 0.42, metalness: 0.18 }, curve, 'train_side_blue_yellow'),
    green_orange: stdMat({ map: createTrainSideTexture(maxAniso, 'green_orange'), roughness: 0.42, metalness: 0.18 }, curve, 'train_side_green_orange'),
    red_white: stdMat({ map: createTrainSideTexture(maxAniso, 'red_white'), roughness: 0.42, metalness: 0.18 }, curve, 'train_side_red_white'),
    graffiti: stdMat({ map: createTrainSideTexture(maxAniso, 'graffiti'), roughness: 0.42, metalness: 0.18 }, curve, 'train_side_graffiti'),
  };

  const carLength = 15.6;
  const carW = 2.15;
  const carH = 2.9;

  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(6.4, 0);
  rampShape.lineTo(6.4, 3.35);
  rampShape.lineTo(0, 0);
  const trainRampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 1.98, bevelEnabled: false });
  trainRampGeo.rotateY(Math.PI / 2);
  trainRampGeo.translate(-0.99, 0, 14.2);

  const slopeLen = Math.hypot(6.4, 3.35);
  const trainRampDeckGeo = new THREE.PlaneGeometry(1.94, slopeLen);

  const stripeTex = createHazardStripeTexture(maxAniso, '#e2e8f0', '#ffffff');
  const barrierBeamMat = stdMat({ map: stripeTex, color: 0xffffff, roughness: 0.32, metalness: 0.08 }, curve, 'bar_beam');
  const barrierLegMat = stdMat({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.25 }, curve, 'bar_leg');

  const powerupTemplates: Record<PowerupType, THREE.Group> = {
    jetpack: createPowerupMesh('jetpack', curve),
    magnet: createPowerupMesh('magnet', curve),
    multiplier: createPowerupMesh('multiplier', curve),
    sneakers: createPowerupMesh('sneakers', curve),
    pogo: createPowerupMesh('pogo', curve),
  };

  return {
    trainSideMats,
    trainCabMat: stdMat({ color: 0x090d16, roughness: 0.36, metalness: 0.28 }, curve, 'train_cab'),
    trainRoofMat: stdMat({ color: 0x1e293b, roughness: 0.52, metalness: 0.35 }, curve, 'train_roof'),
    trainDarkMat: stdMat({ color: 0x030712, roughness: 0.55, metalness: 0.5 }, curve, 'train_dark'),
    trainGlassMat: stdMat({ color: 0x38bdf8, roughness: 0.12, metalness: 0.7 }, curve, 'train_glass'),
    trainHeadlightMat: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    trainRampMat: stdMat({ map: createRampChevronTexture(maxAniso), roughness: 0.5, metalness: 0.15 }, curve, 'train_ramp'),
    trainRampSideMat: stdMat({ color: 0xeab308, roughness: 0.45, metalness: 0.3 }, curve, 'train_ramp_side'),
    trainChassisGeo: new THREE.BoxGeometry(carW - 0.15, 0.45, carLength - 0.3),
    trainAxleGeo: new THREE.CylinderGeometry(0.28, 0.28, carW - 0.08, 10),
    trainBodyGeo: new THREE.BoxGeometry(carW, carH, carLength),
    trainRibGeo: new THREE.BoxGeometry(0.12, 0.08, carLength - 0.8),
    trainWindshieldGeo: new THREE.BoxGeometry(1.55, 0.82, 0.06),
    trainDestGeo: new THREE.BoxGeometry(1.1, 0.22, 0.06),
    trainLampGeo: new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10),
    trainBumperGeo: new THREE.BoxGeometry(carW + 0.06, 0.24, 0.18),
    trainRampGeo,
    trainRampDeckGeo,

    barrierBeamMat,
    barrierLegMat,
    barrierLowGeo: new THREE.BoxGeometry(2.15, 0.52, 0.22),
    barrierLowLegGeo: new THREE.BoxGeometry(0.14, 1.12, 0.28),
    barrierHighGeo: new THREE.BoxGeometry(2.2, 1.05, 0.24),
    barrierHighPostGeo: new THREE.CylinderGeometry(0.08, 0.1, 2.52, 8),
    barrierMidGeo: new THREE.BoxGeometry(2.15, 0.58, 0.22),
    barrierMidPostGeo: new THREE.BoxGeometry(0.14, 1.7, 0.26),

    coinTemplate: createCoinMesh(curve),
    keyTemplate: createKeyMesh(curve),
    boxTemplate: createMysteryBoxMesh(curve),
    powerupTemplates,
    letterTemplates: new Map<string, THREE.Group>(),

    trackBedMat: stdMat({ map: trackTex, roughness: 0.92, metalness: 0.04 }, curve, 'track_bed'),
    outerGroundMat: stdMat({ color: 0x475569, roughness: 0.95, metalness: 0.02 }, curve, 'outer_ground'),
    railMat: stdMat({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 }, curve, 'track_rail'),
    brickMat: stdMat({ map: brickTex, roughness: 0.82, metalness: 0.05 }, curve, 'viaduct_brick'),
    copingMat: stdMat({ color: 0x9a3412, roughness: 0.78, metalness: 0.05 }, curve, 'viaduct_coping'),
    bushMat: stdMat({ color: 0x65a30d, roughness: 0.85, metalness: 0.02 }, curve, 'viaduct_bush'),
    recessMat: stdMat({ color: 0x451a03, roughness: 0.9 }, curve, 'viaduct_recess'),
    gantryMat: stdMat({ color: 0x334155, roughness: 0.45, metalness: 0.65 }, curve, 'gantry_steel'),
    sigRedMat: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    sigGreenMat: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
    blackRoofMat: stdMat({ color: 0xe2e8f0, roughness: 0.6 }, curve, 'bldg_roof_w'),
    whiteRoofMat: stdMat({ color: 0x0f172a, roughness: 0.6 }, curve, 'bldg_roof_b'),
    buildingMats: createBuildingMaterialSet(maxAniso, curve),

    desertPyramidMat: stdMat({ color: 0xf59e0b, roughness: 0.86, metalness: 0.04 }, curve, 'desert_pyr'),
    desertDuneMat: stdMat({ color: 0xfbbf24, roughness: 0.92, metalness: 0.02 }, curve, 'desert_dune'),
    desertCamelMat: stdMat({ color: 0xd97706, roughness: 0.78, metalness: 0.04 }, curve, 'desert_camel'),
    desertCamelDarkMat: stdMat({ color: 0x78350f, roughness: 0.82, metalness: 0.04 }, curve, 'desert_camel_d'),

    cyberTowerMat: stdMat({ color: 0x0f172a, roughness: 0.25, metalness: 0.78 }, curve, 'cyber_tower'),
    cyberNeonCyanMat: stdMat({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.85, roughness: 0.2 }, curve, 'cyber_cyan'),
    cyberNeonMagMat: stdMat({ color: 0xe879f9, emissive: 0xd946ef, emissiveIntensity: 0.85, roughness: 0.2 }, curve, 'cyber_mag'),
    cyberRobotMat: stdMat({ color: 0x64748b, roughness: 0.28, metalness: 0.85 }, curve, 'cyber_bot'),
    cyberRobotDarkMat: stdMat({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.7 }, curve, 'cyber_bot_d'),

    xmasSnowMat: stdMat({ color: 0xf8fafc, roughness: 0.88, metalness: 0.02 }, curve, 'xmas_snow'),
    xmasWallRedMat: stdMat({ color: 0xb91c1c, roughness: 0.72, metalness: 0.04 }, curve, 'xmas_red'),
    xmasWallCreamMat: stdMat({ color: 0xfef3c7, roughness: 0.75, metalness: 0.03 }, curve, 'xmas_cream'),
    xmasPineMat: stdMat({ color: 0x15803d, roughness: 0.82, metalness: 0.03 }, curve, 'xmas_pine'),
    xmasTrunkMat: stdMat({ color: 0x78350f, roughness: 0.88, metalness: 0.02 }, curve, 'xmas_trunk'),
    xmasWindowMat: stdMat({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.75, roughness: 0.2 }, curve, 'xmas_win'),

    tunBarrierWallMat: stdMat({ color: 0xea580c, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide }, curve, 'tun_bar_wall'),
    tunBarrierRibMat: stdMat({ color: 0x9a3412, roughness: 0.82, metalness: 0.05 }, curve, 'tun_bar_rib'),
    tunBarrierBaseMat: stdMat({ color: 0x7c2d12, roughness: 0.84, metalness: 0.06 }, curve, 'tun_bar_base'),
    tunBarrierPostMat: stdMat({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 }, curve, 'tun_bar_post'),

    tunStationWallMat: stdMat({ color: 0xfde68a, roughness: 0.75, metalness: 0.03, side: THREE.DoubleSide }, curve, 'tun_st_wall'),
    tunStationArchMat: stdMat({ color: 0xb45309, roughness: 0.78, metalness: 0.06 }, curve, 'tun_st_arch'),
    tunStationLightMat: new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    tunSidewalkMat: stdMat({ color: 0x1e293b, roughness: 0.88, metalness: 0.06 }, curve, 'tun_sidewalk'),
    tunOrangeMat: stdMat({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.22, roughness: 0.4, metalness: 0.1 }, curve, 'tun_orange'),
    tunBenchRedMat: stdMat({ color: 0xdc2626, roughness: 0.68, metalness: 0.05 }, curve, 'tun_bench_red'),
    tunPlaqueMat: stdMat({ color: 0x0f172a, roughness: 0.4, metalness: 0.35 }, curve, 'tun_plaque'),
  };
}

export function createTrainCar(
  variant: 'blue_yellow' | 'green_orange' | 'red_white' | 'graffiti',
  hasRamp: boolean,
  assets: WorldAssetCache,
): THREE.Group {
  const group = new THREE.Group();
  const sideMat = assets.trainSideMats[variant];
  const carLength = 15.6;
  const carH = 2.9;

  const chassis = new THREE.Mesh(assets.trainChassisGeo, assets.trainDarkMat);
  chassis.position.set(0, 0.28, 0);
  group.add(chassis);

  [-5.2, -3.4, 3.4, 5.2].forEach((wz) => {
    const axle = new THREE.Mesh(assets.trainAxleGeo, assets.trainDarkMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.28, wz);
    group.add(axle);
  });

  const body = new THREE.Mesh(
    assets.trainBodyGeo,
    [sideMat, sideMat, assets.trainRoofMat, assets.trainDarkMat, assets.trainCabMat, assets.trainCabMat],
  );
  body.position.set(0, 0.45 + carH / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Corrugated roof ribs (3 streamlined ribs for lightweight draw calls)
  for (let i = -2; i <= 2; i += 2) {
    const rib = new THREE.Mesh(assets.trainRibGeo, assets.trainRoofMat);
    rib.position.set(i * 0.34, 3.36, 0);
    group.add(rib);
  }

  [1, -1].forEach((dir) => {
    const zFace = dir * (carLength / 2 + 0.02);
    const windshield = new THREE.Mesh(assets.trainWindshieldGeo, assets.trainGlassMat);
    windshield.position.set(0, 2.38, zFace);
    group.add(windshield);

    const destSign = new THREE.Mesh(assets.trainDestGeo, assets.trainDarkMat);
    destSign.position.set(0, 2.98, zFace);
    group.add(destSign);

    [-0.62, 0.62].forEach((hx) => {
      const lamp = new THREE.Mesh(assets.trainLampGeo, assets.trainHeadlightMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(hx, 1.05, zFace);
      group.add(lamp);
    });

    const bumper = new THREE.Mesh(assets.trainBumperGeo, assets.trainDarkMat);
    bumper.position.set(0, 0.56, zFace);
    group.add(bumper);
  });

  if (hasRamp) {
    const rampMesh = new THREE.Mesh(assets.trainRampGeo, [assets.trainRampSideMat, assets.trainRampMat]);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    group.add(rampMesh);

    const slopeAngle = Math.atan2(3.35, 6.4);
    const deck = new THREE.Mesh(assets.trainRampDeckGeo, assets.trainRampMat);
    deck.position.set(0, 3.35 / 2 + 0.03, 7.8 + 6.4 / 2);
    deck.rotation.x = -Math.PI / 2 + slopeAngle;
    group.add(deck);
  }

  return group;
}

export function createBarrierLow(assets: WorldAssetCache): THREE.Group {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(assets.barrierLowGeo, assets.barrierBeamMat);
  beam.position.set(0, 0.85, 0);
  beam.castShadow = true;
  g.add(beam);

  [-0.86, 0.86].forEach((lx) => {
    const leg = new THREE.Mesh(assets.barrierLowLegGeo, assets.barrierLegMat);
    leg.position.set(lx, 0.56, 0);
    g.add(leg);
  });
  return g;
}

export function createBarrierHigh(assets: WorldAssetCache): THREE.Group {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(assets.barrierHighGeo, assets.barrierBeamMat);
  beam.position.set(0, 1.98, 0);
  beam.castShadow = true;
  g.add(beam);

  [-0.98, 0.98].forEach((lx) => {
    const post = new THREE.Mesh(assets.barrierHighPostGeo, assets.barrierLegMat);
    post.position.set(lx, 1.26, 0);
    g.add(post);
  });
  return g;
}

export function createBarrierDouble(assets: WorldAssetCache): THREE.Group {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(assets.barrierMidGeo, assets.barrierBeamMat);
  beam.position.set(0, 1.38, 0);
  beam.castShadow = true;
  g.add(beam);

  [-0.94, 0.94].forEach((lx) => {
    const post = new THREE.Mesh(assets.barrierMidPostGeo, assets.barrierLegMat);
    post.position.set(lx, 0.85, 0);
    g.add(post);
  });
  return g;
}

export function createTunnelPillarBarrier(assets: WorldAssetCache): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 1.85), assets.tunBarrierBaseMat);
  base.position.set(0, 0.48, 0);
  base.castShadow = true;
  g.add(base);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.35), assets.tunBarrierRibMat);
  cap.position.set(0, 1.08, 0);
  g.add(cap);

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.2, 0.42), assets.tunBarrierPostMat);
  post.position.set(0, 3.8, 0);
  post.castShadow = true;
  g.add(post);

  return g;
}

export function createCoinMesh(curve: WorldCurveUniforms): THREE.Group {
  const g = new THREE.Group();
  const goldMat = stdMat({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.85,
  }, curve, 'coin_gold');
  const innerMat = stdMat({
    color: 0xfef08a,
    emissive: 0xeab308,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.9,
  }, curve, 'coin_inner');

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 12), goldMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), innerMat);
  starCore.scale.set(1, 1, 0.42);
  g.add(starCore);

  return g;
}

export function createPowerupMesh(type: PowerupType, curve: WorldCurveUniforms): THREE.Group {
  const g = new THREE.Group();
  if (type === 'jetpack') {
    const redMat = stdMat({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.6 }, curve, 'pu_jp');
    const silver = stdMat({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 }, curve, 'pu_silver');
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.64, 10), redMat);
    t1.position.x = -0.18;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.64, 10), redMat);
    t2.position.x = 0.18;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.22), silver);
    cap.position.y = 0.1;
    g.add(t1, t2, cap);
  } else if (type === 'magnet') {
    const redMat = stdMat({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.5 }, curve, 'pu_mag');
    const tipMat = stdMat({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 }, curve, 'pu_mag_tip');
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 8, 14, Math.PI), redMat);
    const tipL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), tipMat);
    tipL.position.set(-0.32, -0.1, 0);
    const tipR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), tipMat);
    tipR.position.set(0.32, -0.1, 0);
    g.add(arc, tipL, tipR);
  } else if (type === 'multiplier') {
    const starMat = stdMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.7 }, curve, 'pu_mult');
    const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), starMat);
    starA.scale.set(1, 1, 0.45);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 16), stdMat({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.4 }, curve, 'pu_mult_ring'));
    g.add(starA, ring);
  } else if (type === 'sneakers') {
    const bootMat = stdMat({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.35 }, curve, 'pu_shoe');
    const greenMat = stdMat({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.5, roughness: 0.25 }, curve, 'pu_shoe_g');
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.58), bootMat);
    boot.position.y = 0.08;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.62), greenMat);
    sole.position.y = -0.12;
    g.add(boot, sole);
  } else {
    const shaftMat = stdMat({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.6 }, curve, 'pu_pogo');
    const gripMat = stdMat({ color: 0xfacc15, roughness: 0.3, metalness: 0.4 }, curve, 'pu_pogo_g');
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.95, 8), shaftMat);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.1), gripMat);
    handle.position.y = 0.44;
    const peg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.1), gripMat);
    peg.position.y = -0.25;
    g.add(shaft, handle, peg);
  }
  return g;
}

export function createKeyMesh(curve: WorldCurveUniforms): THREE.Group {
  const g = new THREE.Group();
  const keyMat = stdMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.9 }, curve, 'item_key');
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 14), keyMat);
  bow.position.y = 0.22;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), keyMat);
  stem.position.y = -0.14;
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), keyMat);
  tooth.position.set(0.09, -0.32, 0);
  g.add(bow, stem, tooth);
  return g;
}

export function createMysteryBoxMesh(curve: WorldCurveUniforms): THREE.Group {
  const g = new THREE.Group();
  const boxMat = stdMat({ color: 0x9333ea, emissive: 0x6b21a8, emissiveIntensity: 0.3, roughness: 0.35, metalness: 0.35 }, curve, 'item_mbox');
  const ribbonMat = stdMat({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.3, roughness: 0.25, metalness: 0.7 }, curve, 'item_mbox_r');
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), boxMat);
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.72), ribbonMat);
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.72), ribbonMat);
  g.add(cube, rib1, rib2);
  return g;
}

export function createLetterMesh(letter: string, curve: WorldCurveUniforms): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.roundRect(8, 8, 112, 112, 22);
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const badgeMat = stdMat({ map: tex, emissive: 0xca8a04, emissiveIntensity: 0.35, roughness: 0.25 }, curve, `letter_${letter}`);
  const tile = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.14), badgeMat);
  g.add(tile);
  return g;
}

export function createTrackChunk(
  segmentLength: number,
  assets: WorldAssetCache,
  segmentIdx: number,
): THREE.Group {
  const chunk = new THREE.Group();

  // Gravel ballast & wooden ties bed
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(9.6, segmentLength), assets.trackBedMat);
  bed.rotation.x = -Math.PI / 2;
  bed.receiveShadow = true;
  chunk.add(bed);

  // Outer ground beyond viaducts so world never looks like floating void
  [-19, 19].forEach((gx) => {
    const og = new THREE.Mesh(new THREE.PlaneGeometry(24, segmentLength), assets.outerGroundMat);
    og.rotation.x = -Math.PI / 2;
    og.position.set(gx, -0.04, 0);
    chunk.add(og);
  });

  // 6 crisp steel rails (2 per lane)
  const railGeo = new THREE.BoxGeometry(0.08, 0.07, segmentLength);
  [-2.6, 0, 2.6].forEach((laneX) => {
    [-0.58, 0.58].forEach((offset) => {
      const rail = new THREE.Mesh(railGeo, assets.railMat);
      rail.position.set(laneX + offset, 0.035, 0);
      chunk.add(rail);
    });
  });

  const openAirGroup = new THREE.Group();
  chunk.add(openAirGroup);

  // Signature Red Brick Arched Viaduct walls flanking both sides
  const topWallGeo = new THREE.BoxGeometry(1.5, 1.35, segmentLength);
  const copingGeo = new THREE.BoxGeometry(1.75, 0.35, segmentLength);
  const pierGeo = new THREE.BoxGeometry(1.55, 3.6, 2.2);
  const archCount = 3;
  const step = segmentLength / archCount;
  const backPanelGeo = new THREE.BoxGeometry(0.4, 3.6, step);
  const bushGeoA = new THREE.DodecahedronGeometry(0.85, 0);
  const bushGeoB = new THREE.DodecahedronGeometry(1.05, 0);

  [-5.55, 5.55].forEach((wx) => {
    const topWall = new THREE.Mesh(topWallGeo, assets.brickMat);
    topWall.position.set(wx, 4.15, 0);
    openAirGroup.add(topWall);

    const coping = new THREE.Mesh(copingGeo, assets.copingMat);
    coping.position.set(wx, 4.95, 0);
    openAirGroup.add(coping);

    for (let i = 0; i < archCount; i++) {
      const pz = -segmentLength / 2 + step * (i + 0.5);
      const pier = new THREE.Mesh(pierGeo, assets.brickMat);
      pier.position.set(wx, 1.8, pz - step * 0.35);
      openAirGroup.add(pier);

      const backPanel = new THREE.Mesh(backPanelGeo, assets.recessMat);
      backPanel.position.set(wx + (wx > 0 ? 0.55 : -0.55), 1.8, pz);
      openAirGroup.add(backPanel);

      const bush = new THREE.Mesh((i + segmentIdx) % 2 === 0 ? bushGeoA : bushGeoB, assets.bushMat);
      bush.scale.set(1.0, 0.75, 1.4);
      bush.position.set(wx + (wx > 0 ? 0.1 : -0.1), 5.35, pz);
      openAirGroup.add(bush);
    }
  });

  // Overhead Catenary Power Gantry & Railway Signal Lights once per segment
  const postGeo = new THREE.BoxGeometry(0.24, 6.4, 0.24);
  const postL = new THREE.Mesh(postGeo, assets.gantryMat);
  postL.position.set(-4.7, 3.2, 0);
  const postR = new THREE.Mesh(postGeo, assets.gantryMat);
  postR.position.set(4.7, 3.2, 0);
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 0.26), assets.gantryMat);
  crossBeam.position.set(0, 6.3, 0);
  openAirGroup.add(postL, postR, crossBeam);

  const wireGeo = new THREE.CylinderGeometry(0.025, 0.025, segmentLength, 5);
  const lampBoxGeo = new THREE.BoxGeometry(0.32, 0.55, 0.22);
  const sigGeo = new THREE.SphereGeometry(0.1, 6, 6);
  [-2.6, 0, 2.6].forEach((lx) => {
    const wire = new THREE.Mesh(wireGeo, assets.gantryMat);
    wire.rotation.x = Math.PI / 2;
    wire.position.set(lx, 5.95, 0);
    openAirGroup.add(wire);

    const lampBox = new THREE.Mesh(lampBoxGeo, assets.gantryMat);
    lampBox.position.set(lx, 5.75, 0);
    openAirGroup.add(lampBox);

    const isRed = (segmentIdx + Math.round(lx)) % 3 === 0;
    const sigGlow = new THREE.Mesh(sigGeo, isRed ? assets.sigRedMat : assets.sigGreenMat);
    sigGlow.position.set(lx, 5.75, 0.13);
    openAirGroup.add(sigGlow);
  });

  // 1) Classic City Scenery (alternating black & white buildings)
  const classicScenery = new THREE.Group();
  [-11.5, 11.5].forEach((bx, sideIdx) => {
    for (let i = 0; i < 2; i++) {
      const bz = -segmentLength / 4 + i * (segmentLength / 2);
      const colorIdx = (segmentIdx + sideIdx + i) % 2; // 0 = black, 1 = white
      const bMat = assets.buildingMats[colorIdx];
      const h = 11 + ((segmentIdx * 3 + i * 5 + sideIdx) % 7) * 1.8;
      const w = 7.5;
      const d = segmentLength * 0.44;
      const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
      building.position.set(bx, h / 2, bz);
      classicScenery.add(building);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.35, 0.45, d + 0.35),
        colorIdx === 0 ? assets.blackRoofMat : assets.whiteRoofMat,
      );
      roof.position.set(bx, h + 0.22, bz);
      classicScenery.add(roof);
    }
  });
  chunk.add(classicScenery);

  // 2) Desert Scenery (NO buildings — Egyptian Pyramids, Camels & Sand Dunes)
  const desertScenery = new THREE.Group();
  desertScenery.visible = false;
  [-1, 1].forEach((sideSign, sideIdx) => {
    // Sand Dunes flanking the outer ground
    [-9, 9].forEach((dz, dIdx) => {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 8), assets.desertDuneMat);
      dune.scale.set(1.6, 0.42, 2.2);
      dune.position.set(sideSign * (13.5 + (dIdx % 2) * 3), 0.15, dz);
      desertScenery.add(dune);
    });

    // Large Egyptian Pyramid
    const pyrH = 11 + ((segmentIdx + sideIdx) % 3) * 3.5;
    const pyrR = 8.2 + ((segmentIdx + sideIdx) % 2) * 1.8;
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(pyrR, pyrH, 4), assets.desertPyramidMat);
    pyr.rotation.y = Math.PI / 4;
    pyr.position.set(sideSign * 17.2, pyrH / 2, (sideIdx === 0 ? -7 : 7));
    desertScenery.add(pyr);

    // Smaller Companion Pyramid
    const smallPyr = new THREE.Mesh(new THREE.ConeGeometry(4.8, 6.8, 4), assets.desertDuneMat);
    smallPyr.rotation.y = Math.PI / 4;
    smallPyr.position.set(sideSign * 15.0, 3.4, (sideIdx === 0 ? 10 : -10));
    desertScenery.add(smallPyr);

    // 3D Camel standing along the desert dunes facing the track
    const camel = new THREE.Group();
    camel.position.set(sideSign * 8.6, 0, (sideIdx === 0 ? 1 : -1) * 5.5);
    camel.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;

    const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.9), assets.desertCamelMat);
    cBody.position.set(0, 1.35, 0);
    camel.add(cBody);

    const cHump = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), assets.desertCamelMat);
    cHump.scale.set(0.85, 1.1, 1.0);
    cHump.position.set(0, 2.0, 0.05);
    camel.add(cHump);

    const cNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.15, 8), assets.desertCamelMat);
    cNeck.position.set(0, 1.85, -1.02);
    cNeck.rotation.x = 0.45;
    camel.add(cNeck);

    const cHead = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.68), assets.desertCamelMat);
    cHead.position.set(0, 2.42, -1.42);
    camel.add(cHead);

    const cSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.72), assets.desertCamelDarkMat);
    cSaddle.position.set(0, 2.42, 0.05);
    camel.add(cSaddle);

    [
      [-0.3, -0.65],
      [0.3, -0.65],
      [-0.3, 0.65],
      [0.3, 0.65],
    ].forEach(([lx, lz]) => {
      const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.15, 6), assets.desertCamelMat);
      cLeg.position.set(lx, 0.58, lz);
      camel.add(cLeg);
    });

    desertScenery.add(camel);
  });
  chunk.add(desertScenery);

  // 3) Cybernetic Scenery (Futuristic Skyscrapers + Giant Neon Robots)
  const cyberScenery = new THREE.Group();
  cyberScenery.visible = false;
  [-1, 1].forEach((sideSign, sideIdx) => {
    // 2 Towering Neon Skyscrapers ("arranha-céus") per side
    for (let i = 0; i < 2; i++) {
      const bz = -segmentLength / 4 + i * (segmentLength / 2);
      const h = 21 + ((segmentIdx * 5 + i * 7 + sideIdx) % 5) * 3.5;
      const w = 7.2;
      const d = segmentLength * 0.42;
      const neonMat = (i + sideIdx) % 2 === 0 ? assets.cyberNeonCyanMat : assets.cyberNeonMagMat;

      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), assets.cyberTowerMat);
      tower.position.set(sideSign * 13.8, h / 2, bz);
      cyberScenery.add(tower);

      // Glowing vertical neon light edge facing tracks
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, h * 0.92, 0.35), neonMat);
      strip.position.set(sideSign * (13.8 - sideSign * (w / 2 + 0.05)), h / 2, bz - d * 0.3);
      cyberScenery.add(strip);

      const strip2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, h * 0.92, 0.35), neonMat);
      strip2.position.set(sideSign * (13.8 - sideSign * (w / 2 + 0.05)), h / 2, bz + d * 0.3);
      cyberScenery.add(strip2);

      // Stepped skyscraper spire on roof
      const spireBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.0, d * 0.55), assets.cyberTowerMat);
      spireBase.position.set(sideSign * 13.8, h + 2.0, bz);
      cyberScenery.add(spireBase);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.45, d + 0.4), neonMat);
      crown.position.set(sideSign * 13.8, h + 0.1, bz);
      cyberScenery.add(crown);
    }

    // Giant Cybernetic Robot ("robô") guarding beside the track
    const bot = new THREE.Group();
    bot.position.set(sideSign * 8.4, 0, sideIdx === 0 ? -4 : 4);
    bot.rotation.y = sideSign > 0 ? Math.PI / 2.4 : -Math.PI / 2.4;

    const botTorso = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.2, 1.3), assets.cyberRobotMat);
    botTorso.position.set(0, 3.3, 0);
    bot.add(botTorso);

    const botCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 12), assets.cyberNeonCyanMat);
    botCore.rotation.x = Math.PI / 2;
    botCore.position.set(0, 3.4, -0.66);
    bot.add(botCore);

    const botHead = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.05), assets.cyberRobotDarkMat);
    botHead.position.set(0, 4.95, 0);
    bot.add(botHead);

    const botVisor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.16), assets.cyberNeonMagMat);
    botVisor.position.set(0, 5.0, -0.54);
    bot.add(botVisor);

    [-1.25, 1.25].forEach((ax) => {
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.95), assets.cyberNeonCyanMat);
      shoulder.position.set(ax, 4.15, 0);
      bot.add(shoulder);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.85, 0.52), assets.cyberRobotMat);
      arm.position.set(ax, 2.95, 0);
      bot.add(arm);
    });

    [-0.55, 0.55].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.2, 0.72), assets.cyberRobotDarkMat);
      leg.position.set(lx, 1.1, 0);
      bot.add(leg);
    });

    cyberScenery.add(bot);
  });
  chunk.add(cyberScenery);

  // 4) Christmas Scenery (Cozy Christmas Houses + Snow Ground Drifts + Pine Trees)
  const christmasScenery = new THREE.Group();
  christmasScenery.visible = false;
  [-1, 1].forEach((sideSign, sideIdx) => {
    // Snow Ground Carpet ("chão de neve") flanking the track bed
    const snowField = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, segmentLength), assets.xmasSnowMat);
    snowField.position.set(sideSign * 18.5, 0.08, 0);
    christmasScenery.add(snowField);

    // 2 Cozy Christmas Houses ("casas de natal") per side
    for (let i = 0; i < 2; i++) {
      const bz = -segmentLength / 4 + i * (segmentLength / 2);
      const house = new THREE.Group();
      house.position.set(sideSign * 12.2, 0.16, bz);
      house.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;

      const wallMat = (i + sideIdx) % 2 === 0 ? assets.xmasWallRedMat : assets.xmasWallCreamMat;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 6.0), wallMat);
      cabin.position.set(0, 2.6, 0);
      house.add(cabin);

      // Pitched Snow-Blanketed Roof
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.6, 4), assets.xmasSnowMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 6.95, 0);
      house.add(roof);

      // Brick Chimney + Snow Rim
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, 0.95), assets.xmasWallRedMat);
      chimney.position.set(1.8, 7.3, 1.1);
      house.add(chimney);

      // Warm Glowing Golden Windows facing track (-Z local after rotation)
      [-1.75, 1.75].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 0.14), assets.xmasWindowMat);
        win.position.set(wx, 3.1, -3.02);
        house.add(win);
      });

      // Green Festive Door
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 0.16), assets.xmasPineMat);
      door.position.set(0, 1.2, -3.02);
      house.add(door);

      christmasScenery.add(house);
    }

    // Snow-topped Christmas Pine Trees beside the houses
    [-segmentLength / 2 + 3, 0, segmentLength / 2 - 3].forEach((tz) => {
      const tree = new THREE.Group();
      tree.position.set(sideSign * 8.2, 0.16, tz);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.2, 7), assets.xmasTrunkMat);
      trunk.position.y = 0.6;
      tree.add(trunk);

      const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.3, 8), assets.xmasPineMat);
      tier1.position.y = 2.0;
      const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.9, 8), assets.xmasPineMat);
      tier2.position.y = 3.2;
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.25, 8), assets.xmasSnowMat);
      snowCap.position.y = 4.25;
      tree.add(tier1, tier2, snowCap);

      christmasScenery.add(tree);
    });
  });
  chunk.add(christmasScenery);

  // 5) Tunnel with Barrier ("Tunel com barreira" — Terracotta ribbed arch tunnel)
  const tunnelBarrierGroup = new THREE.Group();
  tunnelBarrierGroup.visible = false;
  [-12, 6].forEach((bayZ) => {
    const archShell = new THREE.Mesh(
      new THREE.CylinderGeometry(5.1, 5.1, 13.2, 18, 1, true, 0, Math.PI),
      assets.tunBarrierWallMat,
    );
    archShell.rotation.z = Math.PI / 2;
    archShell.rotation.y = Math.PI / 2;
    archShell.position.set(0, 1.9, bayZ);
    tunnelBarrierGroup.add(archShell);

    [-4.95, 4.95].forEach((wx) => {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.5, 13.2), assets.tunBarrierWallMat);
      sideWall.position.set(wx, 1.25, bayZ);
      tunnelBarrierGroup.add(sideWall);
    });

    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(4.95, 0.18, 8, 20, Math.PI), assets.tunBarrierRibMat);
      rib.position.set(0, 1.9, bayZ + r * 2.8);
      tunnelBarrierGroup.add(rib);
    }

    // Lush green bush visible in the open bay slot beside the tunnel
    [-6.3, 6.3].forEach((bx) => {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), assets.bushMat);
      b.position.set(bx, 0.9, bayZ - 9.0);
      tunnelBarrierGroup.add(b);
    });
  });
  chunk.add(tunnelBarrierGroup);

  // 6) Tunnel Without Barrier ("Tunel sem barreira" — Cream subway vault, glowing ceiling strip, orange-trim sidewalks, red/orange benches & wall posters)
  const tunnelSidewalkGroup = new THREE.Group();
  tunnelSidewalkGroup.visible = false;

  const vaultShell = new THREE.Mesh(
    new THREE.CylinderGeometry(5.35, 5.35, segmentLength, 20, 1, true, 0, Math.PI),
    assets.tunStationWallMat,
  );
  vaultShell.rotation.z = Math.PI / 2;
  vaultShell.rotation.y = Math.PI / 2;
  vaultShell.position.set(0, 2.2, 0);
  tunnelSidewalkGroup.add(vaultShell);

  // Warm glowing ceiling strip light down the center
  const ceilingLightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, segmentLength), assets.tunStationLightMat);
  ceilingLightStrip.position.set(0, 7.38, 0);
  tunnelSidewalkGroup.add(ceilingLightStrip);

  // Left & Right Elevated Station Sidewalks ("calçadas ao lado") with bright orange safety edges!
  [-3.15, 3.15].forEach((sx) => {
    const sidewalkDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, segmentLength), assets.tunSidewalkMat);
    sidewalkDeck.position.set(sx, 0.13, 0);
    sidewalkDeck.receiveShadow = true;
    tunnelSidewalkGroup.add(sidewalkDeck);

    const orangeTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.27, segmentLength),
      assets.tunOrangeMat,
    );
    orangeTrim.position.set(sx > 0 ? 1.48 : -1.48, 0.135, 0);
    tunnelSidewalkGroup.add(orangeTrim);

    const wallPanel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.5, segmentLength), assets.tunStationWallMat);
    wallPanel.position.set(sx > 0 ? 5.15 : -5.15, 1.35, 0);
    tunnelSidewalkGroup.add(wallPanel);
  });

  // Station Arch Portals, Wall Plaques, Red/Orange Benches & Vintage Lamps along the segment
  [-12, 0, 12].forEach((pz, pIdx) => {
    const portalArch = new THREE.Mesh(new THREE.TorusGeometry(5.12, 0.26, 8, 22, Math.PI), assets.tunStationArchMat);
    portalArch.position.set(0, 2.2, pz);
    tunnelSidewalkGroup.add(portalArch);

    [-1, 1].forEach((sideSign) => {
      // Angled ochre station pillar + black wall plaque
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.6, 1.35), assets.tunStationArchMat);
      pillar.position.set(sideSign * 4.55, 2.0, pz);
      tunnelSidewalkGroup.add(pillar);

      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.9), assets.tunPlaqueMat);
      plaque.position.set(sideSign * 4.1, 2.4, pz);
      tunnelSidewalkGroup.add(plaque);

      // Red plinth + 3 orange cushioned subway seats between pillars
      if (pIdx < 2) {
        const bz = pz + 6;
        const benchPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 3.8), assets.tunBenchRedMat);
        benchPlinth.position.set(sideSign * 4.35, 0.52, bz);
        tunnelSidewalkGroup.add(benchPlinth);

        for (let s = -1; s <= 1; s++) {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.95), assets.tunOrangeMat);
          seat.position.set(sideSign * 4.22, 0.84, bz + s * 1.15);
          tunnelSidewalkGroup.add(seat);
          const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.95), assets.tunOrangeMat);
          backRest.position.set(sideSign * 4.55, 1.14, bz + s * 1.15);
          tunnelSidewalkGroup.add(backRest);
        }

        // Framed subway wall poster above bench
        const posterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.85, 2.6), assets.tunPlaqueMat);
        posterFrame.position.set(sideSign * 4.82, 2.8, bz);
        tunnelSidewalkGroup.add(posterFrame);
        const posterInner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 2.1), assets.tunBenchRedMat);
        posterInner.position.set(sideSign * 4.80, 2.8, bz);
        tunnelSidewalkGroup.add(posterInner);
      }
    });
  });

  chunk.add(tunnelSidewalkGroup);

  chunk.userData.openAirGroup = openAirGroup;
  chunk.userData.tunnelBarrierGroup = tunnelBarrierGroup;
  chunk.userData.tunnelSidewalkGroup = tunnelSidewalkGroup;
  chunk.userData.tunnelMode = 'none';
  chunk.userData.scenery = {
    classic: classicScenery,
    desert: desertScenery,
    cybernetic: cyberScenery,
    christmas: christmasScenery,
  };

  return chunk;
}

export function createBuildingMaterialSet(maxAniso: number, curve: WorldCurveUniforms): THREE.MeshStandardMaterial[] {
  const colors = ['#0a0e17', '#f1f5f9']; // Alternating Black & White buildings
  return colors.map((col, idx) =>
    stdMat({ map: createBuildingTexture(maxAniso, col), roughness: 0.72, metalness: 0.08 }, curve, `bldg_mat_${idx}`),
  );
}
