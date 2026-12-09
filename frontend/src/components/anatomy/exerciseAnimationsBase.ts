export interface Point {
  x: number;
  y: number;
}

export interface Pose {
  head: Point;
  shoulderL: Point;
  shoulderR: Point;
  elbowL: Point;
  elbowR: Point;
  handL: Point;
  handR: Point;
  hip: Point;
  kneeL: Point;
  kneeR: Point;
  footL: Point;
  footR: Point;
}

export interface ExerciseAnimationSpec {
  view: "side" | "front";
  equipment: "band" | "dumbbell" | "bodyweight";
  anchor?: { x: number; y: number; label?: string };
  bandMode?:
    | "to_hands"
    | "under_feet_to_hands"
    | "under_feet_to_shoulders"
    | "loop_knees"
    | "loop_ankles"
    | "across_back"
    | "between_hands"
    | "none";
  prop?: "floor" | "bench" | "step" | "chair";
  targetZone:
    | "chest"
    | "back"
    | "shoulders"
    | "biceps"
    | "triceps"
    | "forearms"
    | "core"
    | "glutes"
    | "quads"
    | "hamstrings"
    | "calves";
  startPose: Pose;
  endPose: Pose;
  phaseLabels: [string, string];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPt = (p1: Point, p2: Point, t: number): Point => ({
  x: lerp(p1.x, p2.x, t),
  y: lerp(p1.y, p2.y, t),
});

export function interpolatePose(start: Pose, end: Pose, t: number): Pose {
  return {
    head: lerpPt(start.head, end.head, t),
    shoulderL: lerpPt(start.shoulderL, end.shoulderL, t),
    shoulderR: lerpPt(start.shoulderR, end.shoulderR, t),
    elbowL: lerpPt(start.elbowL, end.elbowL, t),
    elbowR: lerpPt(start.elbowR, end.elbowR, t),
    handL: lerpPt(start.handL, end.handL, t),
    handR: lerpPt(start.handR, end.handR, t),
    hip: lerpPt(start.hip, end.hip, t),
    kneeL: lerpPt(start.kneeL, end.kneeL, t),
    kneeR: lerpPt(start.kneeR, end.kneeR, t),
    footL: lerpPt(start.footL, end.footL, t),
    footR: lerpPt(start.footR, end.footR, t),
  };
}

export function sidePose(opts: {
  head: Point;
  shoulder: Point;
  elbow: Point;
  hand: Point;
  hip: Point;
  kneeF: Point;
  kneeB?: Point;
  footF: Point;
  footB?: Point;
}): Pose {
  return {
    head: opts.head,
    shoulderL: opts.shoulder,
    shoulderR: { x: opts.shoulder.x + 2, y: opts.shoulder.y + 1 },
    elbowL: opts.elbow,
    elbowR: { x: opts.elbow.x + 2, y: opts.elbow.y + 2 },
    handL: opts.hand,
    handR: { x: opts.hand.x + 2, y: opts.hand.y + 2 },
    hip: opts.hip,
    kneeL: opts.kneeF,
    kneeR: opts.kneeB ?? { x: opts.kneeF.x + 3, y: opts.kneeF.y },
    footL: opts.footF,
    footR: opts.footB ?? { x: opts.footF.x + 4, y: opts.footF.y },
  };
}

export const ARCHETYPES: Record<string, ExerciseAnimationSpec> = {
  "chest-press": {
    view: "side",
    equipment: "band",
    anchor: { x: 26, y: 72, label: "Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "chest",
    phaseLabels: ["Controlled Return", "Press & Squeeze"],
    startPose: sidePose({
      head: { x: 108, y: 42 },
      shoulder: { x: 106, y: 66 },
      elbow: { x: 86, y: 74 },
      hand: { x: 108, y: 74 },
      hip: { x: 104, y: 108 },
      kneeF: { x: 118, y: 132 },
      kneeB: { x: 94, y: 134 },
      footF: { x: 122, y: 158 },
      footB: { x: 86, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 110, y: 42 },
      shoulder: { x: 108, y: 66 },
      elbow: { x: 136, y: 68 },
      hand: { x: 164, y: 68 },
      hip: { x: 104, y: 108 },
      kneeF: { x: 118, y: 132 },
      kneeB: { x: 94, y: 134 },
      footF: { x: 122, y: 158 },
      footB: { x: 86, y: 158 },
    }),
  },

  "chest-fly": {
    view: "front",
    equipment: "band",
    anchor: { x: 120, y: 68, label: "Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "chest",
    phaseLabels: ["Open Stretch", "Squeeze Together"],
    startPose: {
      head: { x: 120, y: 38 },
      shoulderL: { x: 100, y: 62 },
      shoulderR: { x: 140, y: 62 },
      elbowL: { x: 72, y: 68 },
      elbowR: { x: 168, y: 68 },
      handL: { x: 52, y: 72 },
      handR: { x: 188, y: 72 },
      hip: { x: 120, y: 106 },
      kneeL: { x: 108, y: 132 },
      kneeR: { x: 132, y: 132 },
      footL: { x: 104, y: 158 },
      footR: { x: 136, y: 158 },
    },
    endPose: {
      head: { x: 120, y: 38 },
      shoulderL: { x: 100, y: 62 },
      shoulderR: { x: 140, y: 62 },
      elbowL: { x: 88, y: 74 },
      elbowR: { x: 152, y: 74 },
      handL: { x: 112, y: 74 },
      handR: { x: 128, y: 74 },
      hip: { x: 120, y: 106 },
      kneeL: { x: 108, y: 132 },
      kneeR: { x: 132, y: 132 },
      footL: { x: 104, y: 158 },
      footR: { x: 136, y: 158 },
    },
  },

  "push-up": {
    view: "side",
    equipment: "bodyweight",
    bandMode: "none",
    prop: "floor",
    targetZone: "chest",
    phaseLabels: ["Lower Chest", "Push Up"],
    startPose: sidePose({
      head: { x: 174, y: 124 },
      shoulder: { x: 158, y: 132 },
      elbow: { x: 142, y: 126 },
      hand: { x: 154, y: 156 },
      hip: { x: 108, y: 136 },
      kneeF: { x: 76, y: 144 },
      footF: { x: 46, y: 156 },
    }),
    endPose: sidePose({
      head: { x: 172, y: 94 },
      shoulder: { x: 156, y: 104 },
      elbow: { x: 155, y: 130 },
      hand: { x: 154, y: 156 },
      hip: { x: 106, y: 122 },
      kneeF: { x: 76, y: 138 },
      footF: { x: 46, y: 156 },
    }),
  },

  "lat-pulldown": {
    view: "front",
    equipment: "band",
    anchor: { x: 120, y: 16, label: "High Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "back",
    phaseLabels: ["Overhead Stretch", "Drive Elbows Down"],
    startPose: {
      head: { x: 120, y: 66 },
      shoulderL: { x: 102, y: 84 },
      shoulderR: { x: 138, y: 84 },
      elbowL: { x: 96, y: 56 },
      elbowR: { x: 144, y: 56 },
      handL: { x: 104, y: 34 },
      handR: { x: 136, y: 34 },
      hip: { x: 120, y: 124 },
      kneeL: { x: 106, y: 154 },
      kneeR: { x: 134, y: 154 },
      footL: { x: 102, y: 158 },
      footR: { x: 138, y: 158 },
    },
    endPose: {
      head: { x: 120, y: 68 },
      shoulderL: { x: 102, y: 86 },
      shoulderR: { x: 138, y: 86 },
      elbowL: { x: 82, y: 106 },
      elbowR: { x: 158, y: 106 },
      handL: { x: 92, y: 84 },
      handR: { x: 148, y: 84 },
      hip: { x: 120, y: 124 },
      kneeL: { x: 106, y: 154 },
      kneeR: { x: 134, y: 154 },
      footL: { x: 102, y: 158 },
      footR: { x: 138, y: 158 },
    },
  },

  "band-row": {
    view: "side",
    equipment: "band",
    bandMode: "under_feet_to_hands",
    prop: "floor",
    targetZone: "back",
    phaseLabels: ["Reach Forward", "Pull & Squeeze Back"],
    startPose: sidePose({
      head: { x: 78, y: 84 },
      shoulder: { x: 76, y: 108 },
      elbow: { x: 112, y: 118 },
      hand: { x: 144, y: 128 },
      hip: { x: 74, y: 148 },
      kneeF: { x: 126, y: 148 },
      footF: { x: 174, y: 148 },
    }),
    endPose: sidePose({
      head: { x: 72, y: 82 },
      shoulder: { x: 72, y: 106 },
      elbow: { x: 52, y: 118 },
      hand: { x: 78, y: 124 },
      hip: { x: 74, y: 148 },
      kneeF: { x: 126, y: 148 },
      footF: { x: 174, y: 148 },
    }),
  },

  "overhead-press": {
    view: "front",
    equipment: "band",
    bandMode: "under_feet_to_hands",
    prop: "floor",
    targetZone: "shoulders",
    phaseLabels: ["Rack at Shoulders", "Press Overhead"],
    startPose: {
      head: { x: 120, y: 40 },
      shoulderL: { x: 100, y: 64 },
      shoulderR: { x: 140, y: 64 },
      elbowL: { x: 86, y: 84 },
      elbowR: { x: 154, y: 84 },
      handL: { x: 92, y: 62 },
      handR: { x: 148, y: 62 },
      hip: { x: 120, y: 108 },
      kneeL: { x: 108, y: 134 },
      kneeR: { x: 132, y: 134 },
      footL: { x: 106, y: 158 },
      footR: { x: 134, y: 158 },
    },
    endPose: {
      head: { x: 120, y: 40 },
      shoulderL: { x: 100, y: 64 },
      shoulderR: { x: 140, y: 64 },
      elbowL: { x: 98, y: 42 },
      elbowR: { x: 142, y: 42 },
      handL: { x: 102, y: 20 },
      handR: { x: 138, y: 20 },
      hip: { x: 120, y: 108 },
      kneeL: { x: 108, y: 134 },
      kneeR: { x: 132, y: 134 },
      footL: { x: 106, y: 158 },
      footR: { x: 134, y: 158 },
    },
  },

  "lateral-raise": {
    view: "front",
    equipment: "band",
    bandMode: "under_feet_to_hands",
    prop: "floor",
    targetZone: "shoulders",
    phaseLabels: ["Lower Smoothly", "Raise to Shoulder Height"],
    startPose: {
      head: { x: 120, y: 38 },
      shoulderL: { x: 100, y: 62 },
      shoulderR: { x: 140, y: 62 },
      elbowL: { x: 92, y: 86 },
      elbowR: { x: 148, y: 86 },
      handL: { x: 90, y: 108 },
      handR: { x: 150, y: 108 },
      hip: { x: 120, y: 106 },
      kneeL: { x: 108, y: 132 },
      kneeR: { x: 132, y: 132 },
      footL: { x: 106, y: 158 },
      footR: { x: 134, y: 158 },
    },
    endPose: {
      head: { x: 120, y: 38 },
      shoulderL: { x: 100, y: 62 },
      shoulderR: { x: 140, y: 62 },
      elbowL: { x: 74, y: 64 },
      elbowR: { x: 166, y: 64 },
      handL: { x: 48, y: 66 },
      handR: { x: 192, y: 66 },
      hip: { x: 120, y: 106 },
      kneeL: { x: 108, y: 132 },
      kneeR: { x: 132, y: 132 },
      footL: { x: 106, y: 158 },
      footR: { x: 134, y: 158 },
    },
  },

  "face-pull": {
    view: "side",
    equipment: "band",
    anchor: { x: 26, y: 50, label: "Face Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "shoulders",
    phaseLabels: ["Extend Forward", "Pull to Forehead"],
    startPose: sidePose({
      head: { x: 150, y: 40 },
      shoulder: { x: 150, y: 64 },
      elbow: { x: 118, y: 60 },
      hand: { x: 86, y: 56 },
      hip: { x: 154, y: 108 },
      kneeF: { x: 140, y: 134 },
      kneeB: { x: 168, y: 134 },
      footF: { x: 136, y: 158 },
      footB: { x: 174, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 152, y: 40 },
      shoulder: { x: 152, y: 64 },
      elbow: { x: 166, y: 58 },
      hand: { x: 146, y: 44 },
      hip: { x: 154, y: 108 },
      kneeF: { x: 140, y: 134 },
      kneeB: { x: 168, y: 134 },
      footF: { x: 136, y: 158 },
      footB: { x: 174, y: 158 },
    }),
  },

  "bicep-curl": {
    view: "side",
    equipment: "band",
    bandMode: "under_feet_to_hands",
    prop: "floor",
    targetZone: "biceps",
    phaseLabels: ["Full Extension", "Curl & Squeeze"],
    startPose: sidePose({
      head: { x: 116, y: 38 },
      shoulder: { x: 116, y: 62 },
      elbow: { x: 116, y: 88 },
      hand: { x: 120, y: 112 },
      hip: { x: 114, y: 106 },
      kneeF: { x: 118, y: 132 },
      footF: { x: 118, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 116, y: 38 },
      shoulder: { x: 116, y: 62 },
      elbow: { x: 118, y: 88 },
      hand: { x: 132, y: 64 },
      hip: { x: 114, y: 106 },
      kneeF: { x: 118, y: 132 },
      footF: { x: 118, y: 158 },
    }),
  },

  "tricep-pushdown": {
    view: "side",
    equipment: "band",
    anchor: { x: 40, y: 18, label: "High Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "triceps",
    phaseLabels: ["90° Bend", "Lockout Down"],
    startPose: sidePose({
      head: { x: 126, y: 40 },
      shoulder: { x: 126, y: 64 },
      elbow: { x: 124, y: 90 },
      hand: { x: 96, y: 82 },
      hip: { x: 128, y: 108 },
      kneeF: { x: 122, y: 134 },
      footF: { x: 120, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 126, y: 40 },
      shoulder: { x: 126, y: 64 },
      elbow: { x: 124, y: 90 },
      hand: { x: 118, y: 116 },
      hip: { x: 128, y: 108 },
      kneeF: { x: 122, y: 134 },
      footF: { x: 120, y: 158 },
    }),
  },

  "forearms": {
    view: "side",
    equipment: "band",
    bandMode: "under_feet_to_hands",
    prop: "chair",
    targetZone: "forearms",
    phaseLabels: ["Lower Wrist", "Curl Up"],
    startPose: sidePose({
      head: { x: 94, y: 54 },
      shoulder: { x: 92, y: 78 },
      elbow: { x: 112, y: 104 },
      hand: { x: 140, y: 114 },
      hip: { x: 88, y: 114 },
      kneeF: { x: 132, y: 114 },
      footF: { x: 136, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 94, y: 54 },
      shoulder: { x: 92, y: 78 },
      elbow: { x: 112, y: 104 },
      hand: { x: 140, y: 96 },
      hip: { x: 88, y: 114 },
      kneeF: { x: 132, y: 114 },
      footF: { x: 136, y: 158 },
    }),
  },

  "core-pallof": {
    view: "front",
    equipment: "band",
    anchor: { x: 24, y: 80, label: "Side Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "core",
    phaseLabels: ["Hands at Chest", "Press & Resist Rotation"],
    startPose: {
      head: { x: 130, y: 38 },
      shoulderL: { x: 110, y: 62 },
      shoulderR: { x: 150, y: 62 },
      elbowL: { x: 104, y: 82 },
      elbowR: { x: 156, y: 82 },
      handL: { x: 126, y: 80 },
      handR: { x: 134, y: 80 },
      hip: { x: 130, y: 108 },
      kneeL: { x: 116, y: 134 },
      kneeR: { x: 144, y: 134 },
      footL: { x: 112, y: 158 },
      footR: { x: 148, y: 158 },
    },
    endPose: {
      head: { x: 130, y: 38 },
      shoulderL: { x: 110, y: 62 },
      shoulderR: { x: 150, y: 62 },
      elbowL: { x: 116, y: 80 },
      elbowR: { x: 144, y: 80 },
      handL: { x: 126, y: 82 },
      handR: { x: 134, y: 82 },
      hip: { x: 130, y: 108 },
      kneeL: { x: 116, y: 134 },
      kneeR: { x: 144, y: 134 },
      footL: { x: 112, y: 158 },
      footR: { x: 148, y: 158 },
    },
  },

  "core-crunch": {
    view: "side",
    equipment: "band",
    anchor: { x: 42, y: 20, label: "High Anchor" },
    bandMode: "to_hands",
    prop: "floor",
    targetZone: "core",
    phaseLabels: ["Tall Kneel", "Flex Ribs to Pelvis"],
    startPose: sidePose({
      head: { x: 128, y: 58 },
      shoulder: { x: 126, y: 80 },
      elbow: { x: 108, y: 68 },
      hand: { x: 116, y: 58 },
      hip: { x: 128, y: 122 },
      kneeF: { x: 128, y: 154 },
      footF: { x: 154, y: 156 },
    }),
    endPose: sidePose({
      head: { x: 104, y: 86 },
      shoulder: { x: 112, y: 98 },
      elbow: { x: 96, y: 90 },
      hand: { x: 98, y: 82 },
      hip: { x: 128, y: 122 },
      kneeF: { x: 128, y: 154 },
      footF: { x: 154, y: 156 },
    }),
  },

  "core-plank": {
    view: "side",
    equipment: "bodyweight",
    bandMode: "none",
    prop: "floor",
    targetZone: "core",
    phaseLabels: ["Brace Core", "Isometric Hold"],
    startPose: sidePose({
      head: { x: 174, y: 118 },
      shoulder: { x: 158, y: 124 },
      elbow: { x: 156, y: 152 },
      hand: { x: 174, y: 154 },
      hip: { x: 106, y: 128 },
      kneeF: { x: 74, y: 140 },
      footF: { x: 44, y: 156 },
    }),
    endPose: sidePose({
      head: { x: 174, y: 116 },
      shoulder: { x: 158, y: 122 },
      elbow: { x: 156, y: 152 },
      hand: { x: 174, y: 154 },
      hip: { x: 106, y: 124 },
      kneeF: { x: 74, y: 138 },
      footF: { x: 44, y: 156 },
    }),
  },

  "core-deadbug": {
    view: "side",
    equipment: "bodyweight",
    bandMode: "none",
    prop: "floor",
    targetZone: "core",
    phaseLabels: ["Tabletop", "Extend Opposite Limb"],
    startPose: sidePose({
      head: { x: 52, y: 142 },
      shoulder: { x: 76, y: 148 },
      elbow: { x: 78, y: 122 },
      hand: { x: 78, y: 98 },
      hip: { x: 124, y: 150 },
      kneeF: { x: 124, y: 118 },
      footF: { x: 154, y: 118 },
    }),
    endPose: sidePose({
      head: { x: 52, y: 142 },
      shoulder: { x: 76, y: 148 },
      elbow: { x: 54, y: 144 },
      hand: { x: 32, y: 142 },
      hip: { x: 124, y: 150 },
      kneeF: { x: 156, y: 144 },
      footF: { x: 186, y: 142 },
    }),
  },

  "glute-bridge": {
    view: "side",
    equipment: "band",
    bandMode: "loop_knees",
    prop: "floor",
    targetZone: "glutes",
    phaseLabels: ["Hips Down", "Thrust & Squeeze Glutes"],
    startPose: sidePose({
      head: { x: 48, y: 142 },
      shoulder: { x: 74, y: 148 },
      elbow: { x: 92, y: 154 },
      hand: { x: 112, y: 156 },
      hip: { x: 118, y: 150 },
      kneeF: { x: 146, y: 116 },
      footF: { x: 166, y: 156 },
    }),
    endPose: sidePose({
      head: { x: 48, y: 142 },
      shoulder: { x: 74, y: 148 },
      elbow: { x: 92, y: 154 },
      hand: { x: 112, y: 156 },
      hip: { x: 118, y: 116 },
      kneeF: { x: 148, y: 114 },
      footF: { x: 166, y: 156 },
    }),
  },

  "glute-walk": {
    view: "front",
    equipment: "band",
    bandMode: "loop_ankles",
    prop: "floor",
    targetZone: "glutes",
    phaseLabels: ["Athletic Stance", "Step Out Against Band"],
    startPose: {
      head: { x: 108, y: 46 },
      shoulderL: { x: 88, y: 68 },
      shoulderR: { x: 128, y: 68 },
      elbowL: { x: 80, y: 86 },
      elbowR: { x: 136, y: 86 },
      handL: { x: 94, y: 92 },
      handR: { x: 122, y: 92 },
      hip: { x: 108, y: 112 },
      kneeL: { x: 94, y: 132 },
      kneeR: { x: 122, y: 132 },
      footL: { x: 94, y: 158 },
      footR: { x: 122, y: 158 },
    },
    endPose: {
      head: { x: 124, y: 48 },
      shoulderL: { x: 104, y: 70 },
      shoulderR: { x: 144, y: 70 },
      elbowL: { x: 96, y: 88 },
      elbowR: { x: 152, y: 88 },
      handL: { x: 110, y: 94 },
      handR: { x: 138, y: 94 },
      hip: { x: 124, y: 114 },
      kneeL: { x: 100, y: 132 },
      kneeR: { x: 148, y: 132 },
      footL: { x: 96, y: 158 },
      footR: { x: 156, y: 158 },
    },
  },

  "squat": {
    view: "side",
    equipment: "band",
    bandMode: "under_feet_to_shoulders",
    prop: "floor",
    targetZone: "quads",
    phaseLabels: ["Stand Tall", "Squat to Parallel"],
    startPose: sidePose({
      head: { x: 120, y: 36 },
      shoulder: { x: 118, y: 60 },
      elbow: { x: 130, y: 74 },
      hand: { x: 124, y: 58 },
      hip: { x: 116, y: 104 },
      kneeF: { x: 120, y: 132 },
      footF: { x: 120, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 118, y: 68 },
      shoulder: { x: 112, y: 88 },
      elbow: { x: 128, y: 98 },
      hand: { x: 120, y: 86 },
      hip: { x: 92, y: 126 },
      kneeF: { x: 134, y: 126 },
      footF: { x: 120, y: 158 },
    }),
  },

  "lunge": {
    view: "side",
    equipment: "bodyweight",
    bandMode: "none",
    prop: "floor",
    targetZone: "quads",
    phaseLabels: ["Split Stance", "Lower Back Knee"],
    startPose: sidePose({
      head: { x: 122, y: 38 },
      shoulder: { x: 120, y: 62 },
      elbow: { x: 120, y: 86 },
      hand: { x: 124, y: 102 },
      hip: { x: 118, y: 104 },
      kneeF: { x: 138, y: 130 },
      kneeB: { x: 96, y: 130 },
      footF: { x: 144, y: 158 },
      footB: { x: 84, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 122, y: 62 },
      shoulder: { x: 120, y: 86 },
      elbow: { x: 120, y: 108 },
      hand: { x: 124, y: 122 },
      hip: { x: 118, y: 124 },
      kneeF: { x: 144, y: 124 },
      kneeB: { x: 96, y: 150 },
      footF: { x: 144, y: 158 },
      footB: { x: 78, y: 158 },
    }),
  },

  "hinge": {
    view: "side",
    equipment: "band",
    bandMode: "under_feet_to_hands",
    prop: "floor",
    targetZone: "hamstrings",
    phaseLabels: ["Lockout Tall", "Push Hips Back"],
    startPose: sidePose({
      head: { x: 120, y: 36 },
      shoulder: { x: 118, y: 60 },
      elbow: { x: 122, y: 84 },
      hand: { x: 124, y: 108 },
      hip: { x: 116, y: 102 },
      kneeF: { x: 118, y: 132 },
      footF: { x: 120, y: 158 },
    }),
    endPose: sidePose({
      head: { x: 154, y: 74 },
      shoulder: { x: 140, y: 86 },
      elbow: { x: 136, y: 110 },
      hand: { x: 134, y: 134 },
      hip: { x: 96, y: 102 },
      kneeF: { x: 114, y: 132 },
      footF: { x: 120, y: 158 },
    }),
  },

  "calf-raise": {
    view: "side",
    equipment: "band",
    bandMode: "under_feet_to_shoulders",
    prop: "step",
    targetZone: "calves",
    phaseLabels: ["Heel Stretch", "Rise onto Toes"],
    startPose: sidePose({
      head: { x: 120, y: 38 },
      shoulder: { x: 118, y: 62 },
      elbow: { x: 128, y: 76 },
      hand: { x: 122, y: 60 },
      hip: { x: 116, y: 104 },
      kneeF: { x: 120, y: 130 },
      footF: { x: 124, y: 154 },
    }),
    endPose: sidePose({
      head: { x: 120, y: 28 },
      shoulder: { x: 118, y: 52 },
      elbow: { x: 128, y: 66 },
      hand: { x: 122, y: 50 },
      hip: { x: 116, y: 94 },
      kneeF: { x: 120, y: 120 },
      footF: { x: 126, y: 144 },
    }),
  },
};
