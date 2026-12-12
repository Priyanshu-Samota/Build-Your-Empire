import { DeskSlot, Point, RoomId } from '../types/game';

export const WORLD_WIDTH = 1400;
export const WORLD_HEIGHT = 880;

export interface RoomRect {
  id: RoomId;
  label: string;
  subtitle?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorType: 'wood' | 'carpet' | 'tile' | 'terrazzo';
  accentColor: string;
  floorColor: string;
  doorway: Point;
  isDepartment?: boolean;
}

export const ROOMS: RoomRect[] = [
  {
    id: 'managers_cabin',
    label: "Manager's Cabin",
    x: 30,
    y: 30,
    w: 290,
    h: 220,
    floorType: 'wood',
    accentColor: '#334155',
    floorColor: '#EADBC8',
    doorway: { x: 320, y: 185 },
  },
  {
    id: 'hr',
    label: 'HR Department',
    x: 350,
    y: 30,
    w: 360,
    h: 260,
    floorType: 'carpet',
    accentColor: '#E11D48',
    floorColor: '#FFF1F2',
    doorway: { x: 520, y: 290 },
    isDepartment: true,
  },
  {
    id: 'operations',
    label: 'Operations Department',
    x: 740,
    y: 30,
    w: 400,
    h: 260,
    floorType: 'carpet',
    accentColor: '#0284C7',
    floorColor: '#F0F9FF',
    doorway: { x: 920, y: 290 },
    isDepartment: true,
  },
  {
    id: 'restrooms',
    label: 'Restrooms',
    x: 1170,
    y: 30,
    w: 200,
    h: 260,
    floorType: 'tile',
    accentColor: '#64748B',
    floorColor: '#F1F5F9',
    doorway: { x: 1170, y: 220 },
  },
  {
    id: 'reception',
    label: 'Reception',
    x: 30,
    y: 280,
    w: 290,
    h: 260,
    floorType: 'terrazzo',
    accentColor: '#0F766E',
    floorColor: '#F0FDFA',
    doorway: { x: 320, y: 400 },
  },
  {
    id: 'meeting_room',
    label: 'Meeting Room',
    x: 350,
    y: 340,
    w: 310,
    h: 210,
    floorType: 'wood',
    accentColor: '#6366F1',
    floorColor: '#EEF2FF',
    doorway: { x: 505, y: 340 },
  },
  {
    id: 'pantry',
    label: 'Pantry',
    x: 690,
    y: 340,
    w: 250,
    h: 210,
    floorType: 'tile',
    accentColor: '#D97706',
    floorColor: '#FFFBEB',
    doorway: { x: 815, y: 340 },
  },
  {
    id: 'break_room',
    label: 'Break Room',
    x: 970,
    y: 340,
    w: 400,
    h: 210,
    floorType: 'carpet',
    accentColor: '#7C3AED',
    floorColor: '#F5F3FF',
    doorway: { x: 1090, y: 340 },
  },
  {
    id: 'finance',
    label: 'Finance Department',
    x: 30,
    y: 570,
    w: 410,
    h: 280,
    floorType: 'carpet',
    accentColor: '#059669',
    floorColor: '#ECFDF5',
    doorway: { x: 240, y: 570 },
    isDepartment: true,
  },
  {
    id: 'marketing',
    label: 'Marketing Department',
    x: 470,
    y: 570,
    w: 440,
    h: 280,
    floorType: 'carpet',
    accentColor: '#D97706',
    floorColor: '#FEF3C7',
    doorway: { x: 690, y: 570 },
    isDepartment: true,
  },
  {
    id: 'conference_area',
    label: 'Conference Area',
    x: 940,
    y: 570,
    w: 430,
    h: 280,
    floorType: 'wood',
    accentColor: '#1E293B',
    floorColor: '#F1F5F9',
    doorway: { x: 1120, y: 570 },
  },
];

// Central corridor spine for natural obstacle-free walking
export const CORRIDOR_Y_TOP = 315;
export const CORRIDOR_Y_BOT = 560;
export const CORRIDOR_X_LEFT = 335;
export const CORRIDOR_X_MID = 675;
export const CORRIDOR_X_RIGHT = 955;

export const DESK_SLOTS: DeskSlot[] = [
  // HR Department (3 base + 2 expandable = 5 desks)
  { id: 'hr-d1', roomId: 'hr', department: 'hr', x: 390, y: 82, chairX: 422, chairY: 132, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'hr-d2', roomId: 'hr', department: 'hr', x: 500, y: 82, chairX: 532, chairY: 132, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'hr-d3', roomId: 'hr', department: 'hr', x: 610, y: 82, chairX: 642, chairY: 132, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'hr-d4', roomId: 'hr', department: 'hr', x: 390, y: 195, chairX: 422, chairY: 245, facing: -Math.PI / 2, requiredExtraDeskIndex: 1 },
  { id: 'hr-d5', roomId: 'hr', department: 'hr', x: 610, y: 195, chairX: 642, chairY: 245, facing: -Math.PI / 2, requiredExtraDeskIndex: 2 },

  // Operations Department (4 base + 2 expandable = 6 desks)
  { id: 'ops-d1', roomId: 'operations', department: 'operations', x: 775, y: 82, chairX: 807, chairY: 132, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'ops-d2', roomId: 'operations', department: 'operations', x: 895, y: 82, chairX: 927, chairY: 132, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'ops-d3', roomId: 'operations', department: 'operations', x: 1015, y: 82, chairX: 1047, chairY: 132, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'ops-d4', roomId: 'operations', department: 'operations', x: 775, y: 195, chairX: 807, chairY: 245, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'ops-d5', roomId: 'operations', department: 'operations', x: 895, y: 195, chairX: 927, chairY: 245, facing: -Math.PI / 2, requiredExtraDeskIndex: 1 },
  { id: 'ops-d6', roomId: 'operations', department: 'operations', x: 1015, y: 195, chairX: 1047, chairY: 245, facing: -Math.PI / 2, requiredExtraDeskIndex: 2 },

  // Finance Department (3 base + 2 expandable = 5 desks)
  { id: 'fin-d1', roomId: 'finance', department: 'finance', x: 65, y: 635, chairX: 97, chairY: 685, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'fin-d2', roomId: 'finance', department: 'finance', x: 190, y: 635, chairX: 222, chairY: 685, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'fin-d3', roomId: 'finance', department: 'finance', x: 315, y: 635, chairX: 347, chairY: 685, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'fin-d4', roomId: 'finance', department: 'finance', x: 65, y: 745, chairX: 97, chairY: 795, facing: -Math.PI / 2, requiredExtraDeskIndex: 1 },
  { id: 'fin-d5', roomId: 'finance', department: 'finance', x: 315, y: 745, chairX: 347, chairY: 795, facing: -Math.PI / 2, requiredExtraDeskIndex: 2 },

  // Marketing Department (3 base + 2 expandable = 5 desks)
  { id: 'mkt-d1', roomId: 'marketing', department: 'marketing', x: 505, y: 635, chairX: 537, chairY: 685, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'mkt-d2', roomId: 'marketing', department: 'marketing', x: 640, y: 635, chairX: 672, chairY: 685, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'mkt-d3', roomId: 'marketing', department: 'marketing', x: 775, y: 635, chairX: 807, chairY: 685, facing: -Math.PI / 2, requiredExtraDeskIndex: 0 },
  { id: 'mkt-d4', roomId: 'marketing', department: 'marketing', x: 505, y: 745, chairX: 537, chairY: 795, facing: -Math.PI / 2, requiredExtraDeskIndex: 1 },
  { id: 'mkt-d5', roomId: 'marketing', department: 'marketing', x: 775, y: 745, chairX: 807, chairY: 795, facing: -Math.PI / 2, requiredExtraDeskIndex: 2 },
];

export const MEETING_SEATS: Point[] = [
  { x: 435, y: 400 },
  { x: 505, y: 400 },
  { x: 575, y: 400 },
  { x: 435, y: 495 },
  { x: 505, y: 495 },
  { x: 575, y: 495 },
];

export const CONFERENCE_SEATS: Point[] = [
  { x: 1030, y: 660 },
  { x: 1120, y: 660 },
  { x: 1210, y: 660 },
  { x: 1030, y: 770 },
  { x: 1120, y: 770 },
  { x: 1210, y: 770 },
];

export const PANTRY_SPOTS: Point[] = [
  { x: 745, y: 425 },
  { x: 815, y: 425 },
  { x: 880, y: 450 },
  { x: 760, y: 490 },
];

export const BREAK_SPOTS: Point[] = [
  { x: 1045, y: 420 },
  { x: 1110, y: 420 },
  { x: 1205, y: 470 },
  { x: 1280, y: 470 },
  { x: 1150, y: 495 },
];

export const RESTROOM_SPOTS: Point[] = [
  { x: 1235, y: 120 },
  { x: 1305, y: 120 },
  { x: 1265, y: 195 },
];

export const RECEPTION_SPOT: Point = { x: 205, y: 415 };

export function findRoomAt(x: number, y: number): RoomRect | undefined {
  return ROOMS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

/**
 * Generates clean doorway-routed waypoints from (x1, y1) to (x2, y2)
 * so employees walk through room entrances and hallways naturally.
 */
export function buildCorridorPath(from: Point, to: Point): Point[] {
  const fromRoom = findRoomAt(from.x, from.y);
  const toRoom = findRoomAt(to.x, to.y);

  if (fromRoom && toRoom && fromRoom.id === toRoom.id) {
    return [{ x: to.x, y: to.y }];
  }

  const pts: Point[] = [];

  // Step 1: exit current room via doorway
  let exitPoint: Point = from;
  if (fromRoom) {
    pts.push({ x: fromRoom.doorway.x, y: fromRoom.doorway.y });
    exitPoint = fromRoom.doorway;
  }

  // Step 2: move to hallway spine nearest exitPoint -> nearest entryPoint
  const entryPoint = toRoom ? toRoom.doorway : to;

  const exitYCorridor =
    exitPoint.y < 330 ? CORRIDOR_Y_TOP : exitPoint.y > 545 ? CORRIDOR_Y_BOT : CORRIDOR_Y_TOP;
  const entryYCorridor =
    entryPoint.y < 330 ? CORRIDOR_Y_TOP : entryPoint.y > 545 ? CORRIDOR_Y_BOT : CORRIDOR_Y_TOP;

  if (Math.abs(exitPoint.y - exitYCorridor) > 15) {
    pts.push({ x: exitPoint.x, y: exitYCorridor });
  }

  if (exitYCorridor !== entryYCorridor) {
    // Choose closest vertical corridor spine (left, mid, or right)
    const spines = [CORRIDOR_X_LEFT, CORRIDOR_X_MID, CORRIDOR_X_RIGHT];
    const bestSpine = spines.reduce((best, s) =>
      Math.abs(s - exitPoint.x) + Math.abs(s - entryPoint.x) <
      Math.abs(best - exitPoint.x) + Math.abs(best - entryPoint.x)
        ? s
        : best
    );
    pts.push({ x: bestSpine, y: exitYCorridor });
    pts.push({ x: bestSpine, y: entryYCorridor });
  }

  pts.push({ x: entryPoint.x, y: entryYCorridor });

  if (toRoom) {
    pts.push({ x: toRoom.doorway.x, y: toRoom.doorway.y });
  }

  pts.push({ x: to.x, y: to.y });

  // Deduplicate adjacent near-identical points
  const cleaned: Point[] = [];
  for (const p of pts) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 8) {
      cleaned.push(p);
    }
  }
  return cleaned;
}
