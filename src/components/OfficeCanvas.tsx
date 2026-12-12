import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  DESK_SLOTS,
  ROOMS,
  RoomRect,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/officeLayout';
import { DepartmentId, Employee, GameState } from '../types/game';

interface OfficeCanvasProps {
  gameState: GameState;
  selectedEmployeeId: string | null;
  onSelectEmployee: (id: string | null) => void;
  onClickLockedRoom: (roomId: 'finance' | 'marketing' | 'conference_area') => void;
  onRepairDesk: (deskId: string) => void;
}

interface HoverInfo {
  employee: Employee;
  screenX: number;
  screenY: number;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[]
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number, radius = 14) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.beginPath();
  ctx.arc(x + 2, y + 3, radius, 0, Math.PI * 2);
  ctx.fill();

  // Pot
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // Leaves
  const leafColors = ['#15803D', '#16A34A', '#22C55E'];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const lx = x + Math.cos(angle) * (radius * 0.55);
    const ly = y + Math.sin(angle) * (radius * 0.55);
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.beginPath();
    ctx.ellipse(lx, ly, radius * 0.45, radius * 0.25, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDesk(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  computerLevel: number,
  isBroken: boolean,
  timeSec: number,
  occupied: boolean
) {
  ctx.save();
  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
  roundRect(ctx, x - 30, y - 16 + 3, 64, 34, 6);
  ctx.fill();

  // Desk surface
  ctx.fillStyle = isBroken ? '#FEF2F2' : '#F8FAFC';
  ctx.strokeStyle = isBroken ? '#EF4444' : '#CBD5E1';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 30, y - 16, 64, 34, 6);
  ctx.fill();
  ctx.stroke();

  // Wood trim edge
  ctx.fillStyle = '#D97706';
  roundRect(ctx, x - 30, y - 16, 64, 5, [6, 6, 0, 0]);
  ctx.fill();

  // Chair (positioned below desk)
  ctx.fillStyle = '#334155';
  roundRect(ctx, x - 10, y + 22, 24, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#475569';
  roundRect(ctx, x - 12, y + 32, 28, 6, 3);
  ctx.fill();

  // Monitors
  const monitorColor = isBroken
    ? '#DC2626'
    : occupied
    ? computerLevel >= 3
      ? '#06B6D4'
      : computerLevel === 2
      ? '#38BDF8'
      : '#0EA5E9'
    : '#64748B';

  if (computerLevel >= 2 && !isBroken) {
    // Dual monitors
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, x - 20, y - 9, 20, 11, 2);
    ctx.fill();
    roundRect(ctx, x + 3, y - 9, 20, 11, 2);
    ctx.fill();

    ctx.fillStyle = monitorColor;
    roundRect(ctx, x - 18, y - 7, 16, 7, 1);
    ctx.fill();
    roundRect(ctx, x + 5, y - 7, 16, 7, 1);
    ctx.fill();
  } else {
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, x - 11, y - 9, 26, 11, 2);
    ctx.fill();
    ctx.fillStyle = monitorColor;
    roundRect(ctx, x - 9, y - 7, 22, 7, 1);
    ctx.fill();
  }

  // Keyboard
  ctx.fillStyle = '#94A3B8';
  roundRect(ctx, x - 9, y + 6, 22, 5, 1.5);
  ctx.fill();

  // Coffee mug
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + 22, y + 6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (isBroken) {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ REPAIR', x + 2, y - 22);
  }
  ctx.restore();
}

function drawRoom(
  ctx: CanvasRenderingContext2D,
  room: RoomRect,
  state: GameState,
  timeSec: number
) {
  ctx.save();
  const isLockedDept =
    (room.id === 'finance' && !state.departments.finance.unlocked) ||
    (room.id === 'marketing' && !state.departments.marketing.unlocked);
  const isLockedConf = room.id === 'conference_area' && !state.upgrades.conferenceUnlocked;
  const isLocked = isLockedDept || isLockedConf;

  // Floor fill
  ctx.fillStyle = isLocked ? '#E2E8F0' : room.floorColor;
  roundRect(ctx, room.x, room.y, room.w, room.h, 10);
  ctx.fill();

  // Subtle floor pattern
  if (!isLocked) {
    ctx.save();
    roundRect(ctx, room.x, room.y, room.w, room.h, 10);
    ctx.clip();

    if (room.floorType === 'wood') {
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.08)';
      ctx.lineWidth = 1;
      for (let py = room.y + 18; py < room.y + room.h; py += 18) {
        ctx.beginPath();
        ctx.moveTo(room.x, py);
        ctx.lineTo(room.x + room.w, py);
        ctx.stroke();
      }
    } else if (room.floorType === 'tile') {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
      ctx.lineWidth = 1;
      for (let px = room.x + 28; px < room.x + room.w; px += 28) {
        ctx.beginPath();
        ctx.moveTo(px, room.y);
        ctx.lineTo(px, room.y + room.h);
        ctx.stroke();
      }
      for (let py = room.y + 28; py < room.y + room.h; py += 28) {
        ctx.beginPath();
        ctx.moveTo(room.x, py);
        ctx.lineTo(room.x + room.w, py);
        ctx.stroke();
      }
    } else if (room.floorType === 'carpet') {
      ctx.fillStyle = room.accentColor;
      ctx.globalAlpha = 0.06;
      roundRect(ctx, room.x + 18, room.y + 38, room.w - 36, room.h - 56, 12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // Room outer walls
  ctx.strokeStyle = isLocked ? '#94A3B8' : '#334155';
  ctx.lineWidth = isLocked ? 2 : 3;
  if (isLocked) ctx.setLineDash([8, 6]);
  roundRect(ctx, room.x, room.y, room.w, room.h, 10);
  ctx.stroke();
  ctx.setLineDash([]);

  // Doorway threshold gap
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(room.doorway.x - 18, room.doorway.y - 5, 36, 10);

  // Room Header Tag
  ctx.fillStyle = isLocked ? '#64748B' : room.accentColor;
  ctx.font = '700 13px "Outfit", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(room.label.toUpperCase(), room.x + 16, room.y + 24);

  if (room.isDepartment && !isLocked) {
    const dept = state.departments[room.id as DepartmentId];
    ctx.fillStyle = '#475569';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `PERF ${dept.performance}% · PC T${dept.computerLevel}`,
      room.x + room.w - 16,
      room.y + 24
    );
  }

  // Room-specific interior furniture
  if (room.id === 'managers_cabin') {
    // Executive mahogany desk
    ctx.fillStyle = '#78350F';
    roundRect(ctx, 110, 88, 120, 48, 8);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, 152, 98, 36, 14, 2);
    ctx.fill();
    // Executive chair
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(170, 72, 16, 0, Math.PI * 2);
    ctx.fill();
    // Bookshelf
    ctx.fillStyle = '#92400E';
    roundRect(ctx, 48, 52, 22, 110, 4);
    ctx.fill();
    // Level plaque
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, 48, 185, 160, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#FBBF24';
    ctx.font = '700 12px "Outfit", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`LEVEL ${state.companyLevel} HQ`, 62, 206);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(state.companyName, 62, 220);
    drawPlant(ctx, 285, 65, 14);
  } else if (room.id === 'reception') {
    // Curved reception counter
    ctx.fillStyle = '#0F766E';
    roundRect(ctx, 85, 345, 130, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#CCFBF1';
    roundRect(ctx, 95, 353, 110, 12, 4);
    ctx.fill();
    // Visitor couch
    ctx.fillStyle = '#334155';
    roundRect(ctx, 52, 435, 95, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#64748B';
    roundRect(ctx, 58, 441, 83, 10, 4);
    ctx.fill();
    // Coffee table
    ctx.fillStyle = '#D97706';
    roundRect(ctx, 175, 455, 60, 36, 6);
    ctx.fill();
    drawPlant(ctx, 275, 315, 15);
    drawPlant(ctx, 60, 320, 13);
  } else if (room.id === 'meeting_room') {
    // Glass conference table
    ctx.fillStyle = 'rgba(99, 102, 241, 0.22)';
    ctx.strokeStyle = '#6366F1';
    ctx.lineWidth = 2;
    roundRect(ctx, 415, 415, 180, 66, 20);
    ctx.fill();
    ctx.stroke();
    // Chairs
    [435, 505, 575].forEach((cx) => {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(cx, 400, 11, 0, Math.PI * 2);
      ctx.arc(cx, 495, 11, 0, Math.PI * 2);
      ctx.fill();
    });
    // Presentation screen
    ctx.fillStyle = '#1E293B';
    roundRect(ctx, 445, 350, 120, 10, 3);
    ctx.fill();
  } else if (room.id === 'pantry') {
    // Countertop
    ctx.fillStyle = '#78350F';
    roundRect(ctx, 710, 380, 210, 32, 6);
    ctx.fill();
    // Espresso machine
    ctx.fillStyle = '#1E293B';
    roundRect(ctx, 732, 385, 32, 22, 4);
    ctx.fill();
    if (state.upgrades.pantryLevel >= 2) {
      // Animated steam dot
      const steamOffset = (timeSec * 14) % 10;
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(748, 382 - steamOffset, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Water cooler & fridge
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(815, 396, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    roundRect(ctx, 865, 382, 42, 28, 4);
    ctx.fill();
    // High round tables
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(760, 490, 20, 0, Math.PI * 2);
    ctx.arc(870, 490, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (room.id === 'break_room') {
    // Cozy rug
    ctx.fillStyle = '#DDD6FE';
    roundRect(ctx, 1005, 385, 330, 140, 14);
    ctx.fill();
    // Sofa
    ctx.fillStyle = '#7C3AED';
    roundRect(ctx, 1020, 405, 115, 34, 10);
    ctx.fill();
    // Foosball / Ping pong table
    ctx.fillStyle = state.upgrades.breakRoomLevel >= 2 ? '#15803D' : '#64748B';
    roundRect(ctx, 1185, 425, 110, 56, 6);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(1240, 427);
    ctx.lineTo(1240, 479);
    ctx.stroke();
    drawPlant(ctx, 1340, 370, 14);
  } else if (room.id === 'restrooms') {
    // Stalls
    [1195, 1255, 1315].forEach((sx) => {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      roundRect(ctx, sx, 68, 46, 64, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx + 23, 95, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    // Sinks
    ctx.fillStyle = '#CBD5E1';
    roundRect(ctx, 1215, 225, 130, 32, 6);
    ctx.fill();
    [1245, 1280, 1315].forEach((cx) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, 241, 8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (room.id === 'conference_area' && !isLocked) {
    ctx.fillStyle = '#334155';
    roundRect(ctx, 1015, 675, 220, 80, 28);
    ctx.fill();
    CONFERENCE_TABLE_SEATS(ctx);
    drawPlant(ctx, 1330, 610, 15);
  }

  // Locked expansion overlay
  if (isLocked) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.06)';
    roundRect(ctx, room.x + 12, room.y + 40, room.w - 24, room.h - 52, 8);
    ctx.fill();

    const cost =
      room.id === 'finance'
        ? state.departments.finance.unlockCost
        : room.id === 'marketing'
        ? state.departments.marketing.unlockCost
        : 7500;

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 15px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Expansion Wing Available', room.x + room.w / 2, room.y + room.h / 2 - 6);

    ctx.fillStyle = '#0284C7';
    roundRect(ctx, room.x + room.w / 2 - 86, room.y + room.h / 2 + 8, 172, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Click to Build ($${cost.toLocaleString()})`, room.x + room.w / 2, room.y + room.h / 2 + 29);
  }

  ctx.restore();
}

function CONFERENCE_TABLE_SEATS(ctx: CanvasRenderingContext2D) {
  [1030, 1120, 1210].forEach((cx) => {
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(cx, 660, 11, 0, Math.PI * 2);
    ctx.arc(cx, 770, 11, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawEmployee(
  ctx: CanvasRenderingContext2D,
  emp: Employee,
  isSelected: boolean,
  isHovered: boolean,
  timeSec: number
) {
  if (emp.attendance === 'Absent') return;

  ctx.save();
  ctx.translate(emp.x, emp.y);

  // Selection / hover halo
  if (isSelected || isHovered) {
    const pulse = isSelected ? 22 + Math.sin(timeSec * 5) * 2.5 : 21;
    ctx.strokeStyle = isSelected ? '#0284C7' : '#64748B';
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.stroke();

    if (isSelected) {
      ctx.fillStyle = 'rgba(2, 132, 199, 0.14)';
      ctx.beginPath();
      ctx.arc(0, 0, pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const isWalking = emp.activity === 'walking';
  const isWorking = emp.activity === 'working';
  const bob = isWalking ? Math.abs(Math.sin(emp.animPhase)) * 2.5 : isWorking ? Math.sin(emp.animPhase * 2) * 0.8 : 0;

  ctx.save();
  ctx.translate(0, -bob);

  // Feet / stride when walking
  if (isWalking) {
    const stride = Math.sin(emp.animPhase) * 6;
    ctx.fillStyle = emp.appearance.pantsColor;
    ctx.beginPath();
    ctx.arc(Math.cos(emp.facing) * stride - Math.sin(emp.facing) * 5, Math.sin(emp.facing) * stride + Math.cos(emp.facing) * 5, 4.5, 0, Math.PI * 2);
    ctx.arc(-Math.cos(emp.facing) * stride + Math.sin(emp.facing) * 5, -Math.sin(emp.facing) * stride - Math.cos(emp.facing) * 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso / Shoulders
  ctx.save();
  ctx.rotate(emp.facing);

  // Hands (typing animation when working!)
  const handOffsetL = isWorking ? Math.sin(emp.animPhase * 3) * 3 : isWalking ? Math.sin(emp.animPhase) * 4 : 0;
  const handOffsetR = isWorking ? Math.cos(emp.animPhase * 3) * 3 : isWalking ? -Math.sin(emp.animPhase) * 4 : 0;
  ctx.fillStyle = emp.appearance.skinColor;
  ctx.beginPath();
  ctx.arc(8 + handOffsetL, -10, 4, 0, Math.PI * 2);
  ctx.arc(8 + handOffsetR, 10, 4, 0, Math.PI * 2);
  ctx.fill();

  // Shirt torso
  ctx.fillStyle = emp.appearance.shirtColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  roundRect(ctx, -8, -12, 16, 24, 7);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = emp.appearance.skinColor;
  ctx.beginPath();
  ctx.arc(1, 0, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glasses
  if (emp.appearance.hasGlasses) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(5, -6, 4, 4.5);
    ctx.strokeRect(5, 1.5, 4, 4.5);
  }

  // Hair styles
  ctx.fillStyle = emp.appearance.hairColor;
  if (emp.appearance.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(-2, 0, 9, Math.PI * 0.45, Math.PI * 1.55);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-10, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (emp.appearance.hairStyle === 'long') {
    ctx.beginPath();
    ctx.ellipse(-4, 0, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (emp.appearance.hairStyle === 'curly') {
    [-5, 0, 5].forEach((hy) => {
      ctx.beginPath();
      ctx.arc(-4, hy, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (emp.appearance.hairStyle === 'bob') {
    ctx.beginPath();
    ctx.arc(-2, 0, 9.5, Math.PI * 0.4, Math.PI * 1.6);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-2, 0, 8.8, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();

  // Manager star badge
  if (emp.isManager) {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(12, -13, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Stress warning icon
  if (emp.stress >= 72) {
    ctx.fillStyle = '#EF4444';
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💧', -15, -14);
  }

  // Speech bubble
  if (emp.speechBubble) {
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(emp.speechBubble).width;
    const bw = Math.max(46, textW + 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.2;
    roundRect(ctx, -bw / 2, -40, bw, 20, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.fillText(emp.speechBubble, 0, -26);
  }

  // Nameplate below character
  const firstName = emp.name.split(' ')[0];
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  const nw = ctx.measureText(firstName).width + 10;
  ctx.fillStyle = isSelected ? '#0284C7' : 'rgba(15, 23, 42, 0.78)';
  roundRect(ctx, -nw / 2, 16, nw, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(firstName, 0, 28);

  ctx.restore();
}

export const OfficeCanvas: React.FC<OfficeCanvasProps> = ({
  gameState,
  selectedEmployeeId,
  onSelectEmployee,
  onClickLockedRoom,
  onRepairDesk,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const selectedRef = useRef(selectedEmployeeId);
  selectedRef.current = selectedEmployeeId;

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  zoomRef.current = zoom;
  panRef.current = pan;

  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const draggingRef = useRef<{ active: boolean; startX: number; startY: number; origPanX: number; origPanY: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    moved: false,
  });

  // Helper: convert client coordinates to world coordinates
  const screenToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;

    const fitScale = Math.min(rect.width / WORLD_WIDTH, rect.height / WORLD_HEIGHT) * 0.96;
    const scale = fitScale * zoomRef.current;
    const offsetX = (rect.width - WORLD_WIDTH * scale) / 2 + panRef.current.x;
    const offsetY = (rect.height - WORLD_HEIGHT * scale) / 2 + panRef.current.y;

    return {
      x: (cx - offsetX) / scale,
      y: (cy - offsetY) / scale,
    };
  };

  useEffect(() => {
    let rafId = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dpr = window.devicePixelRatio || 1;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const timeSec = now / 1000;
      const st = stateRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Architectural studio background
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 0, w, h);

      const fitScale = Math.min(w / WORLD_WIDTH, h / WORLD_HEIGHT) * 0.96;
      const scale = fitScale * zoomRef.current;
      const offsetX = (w - WORLD_WIDTH * scale) / 2 + panRef.current.x;
      const offsetY = (h - WORLD_HEIGHT * scale) / 2 + panRef.current.y;

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Office building base plate + hallway floor
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      roundRect(ctx, 10, 14, WORLD_WIDTH - 20, WORLD_HEIGHT - 20, 18);
      ctx.fill();

      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      roundRect(ctx, 8, 8, WORLD_WIDTH - 16, WORLD_HEIGHT - 16, 16);
      ctx.fill();
      ctx.stroke();

      // Subtle hallway directional dots / guide lines
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.15)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(40, 315);
      ctx.lineTo(1360, 315);
      ctx.moveTo(40, 560);
      ctx.lineTo(1360, 560);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw all rooms
      for (const room of ROOMS) {
        drawRoom(ctx, room, st, timeSec);
      }

      // Draw unlocked workstations
      const occupiedDesks = new Set(st.employees.map((e) => e.deskId).filter(Boolean));
      for (const desk of DESK_SLOTS) {
        if (!desk.department) continue;
        const dept = st.departments[desk.department];
        if (!dept.unlocked) continue;
        if ((desk.requiredExtraDeskIndex ?? 0) > dept.extraDesks) continue;

        const isBroken = st.brokenDeskIds.includes(desk.id);
        drawDesk(
          ctx,
          desk.x + 30,
          desk.y + 16,
          dept.computerLevel,
          isBroken,
          timeSec,
          occupiedDesks.has(desk.id)
        );
      }

      // Sort employees by Y coordinate for natural 2.5D overlap
      const sortedEmployees = [...st.employees].sort((a, b) => a.y - b.y);
      for (const emp of sortedEmployees) {
        drawEmployee(
          ctx,
          emp,
          emp.id === selectedRef.current,
          emp.id === hoveredIdRef.current,
          timeSec
        );
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current.active) {
      const dx = e.clientX - draggingRef.current.startX;
      const dy = e.clientY - draggingRef.current.startY;
      if (Math.hypot(dx, dy) > 5) {
        draggingRef.current.moved = true;
        setPan({
          x: draggingRef.current.origPanX + dx,
          y: draggingRef.current.origPanY + dy,
        });
      }
      return;
    }

    const pt = screenToWorld(e.clientX, e.clientY);
    const hitEmp = gameState.employees.find(
      (emp) => emp.attendance !== 'Absent' && Math.hypot(emp.x - pt.x, emp.y - pt.y) < 22
    );

    if (hitEmp) {
      hoveredIdRef.current = hitEmp.id;
      const rect = containerRef.current?.getBoundingClientRect();
      setHoverInfo({
        employee: hitEmp,
        screenX: e.clientX - (rect?.left ?? 0),
        screenY: e.clientY - (rect?.top ?? 0),
      });
    } else {
      hoveredIdRef.current = null;
      if (hoverInfo) setHoverInfo(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = draggingRef.current.moved;
    draggingRef.current.active = false;
    if (wasMoved) return;

    const pt = screenToWorld(e.clientX, e.clientY);

    // 1. Check employee click
    const hitEmp = gameState.employees.find(
      (emp) => emp.attendance !== 'Absent' && Math.hypot(emp.x - pt.x, emp.y - pt.y) < 24
    );
    if (hitEmp) {
      onSelectEmployee(hitEmp.id);
      return;
    }

    // 2. Check broken desk click
    const hitBrokenDesk = DESK_SLOTS.find(
      (d) =>
        gameState.brokenDeskIds.includes(d.id) &&
        pt.x >= d.x - 10 &&
        pt.x <= d.x + 74 &&
        pt.y >= d.y - 10 &&
        pt.y <= d.y + 44
    );
    if (hitBrokenDesk) {
      onRepairDesk(hitBrokenDesk.id);
      return;
    }

    // 3. Check locked expansion wing click
    const clickedRoom = ROOMS.find(
      (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h
    );
    if (clickedRoom) {
      if (clickedRoom.id === 'finance' && !gameState.departments.finance.unlocked) {
        onClickLockedRoom('finance');
        return;
      }
      if (clickedRoom.id === 'marketing' && !gameState.departments.marketing.unlocked) {
        onClickLockedRoom('marketing');
        return;
      }
      if (clickedRoom.id === 'conference_area' && !gameState.upgrades.conferenceUnlocked) {
        onClickLockedRoom('conference_area');
        return;
      }
    }

    onSelectEmployee(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.max(0.75, Math.min(2.1, Number((z + delta).toFixed(2)))));
  };

  const activityLabel: Record<Employee['activity'], string> = {
    working: 'Working at workstation',
    walking: 'Walking across office',
    meeting: 'In team meeting',
    chatting: 'Collaborating with colleagues',
    break: 'Taking a break',
    pantry: 'At the pantry',
    restroom: 'Restroom break',
    idle: 'Awaiting assignment',
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-slate-300 select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          draggingRef.current.active = false;
          hoveredIdRef.current = null;
          setHoverInfo(null);
        }}
        onWheel={handleWheel}
        className={`w-full h-full block ${hoverInfo ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* Zoom & View Controls */}
      <div className="absolute bottom-4 left-4 flex items-center gap-1 bg-white/95 border border-slate-200 rounded-lg p-1 shadow-sm">
        <button
          onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
          className="p-2 text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="px-2 text-xs font-mono-tabular font-semibold text-slate-700 whitespace-nowrap">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))))}
          className="p-2 text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="p-2 text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
          title="Reset View"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Hover Tooltip */}
      {hoverInfo && (
        <div
          className="pointer-events-none absolute z-20 bg-slate-900/95 text-white px-3 py-2 rounded-lg shadow-lg text-xs max-w-[230px]"
          style={{
            left: Math.min(hoverInfo.screenX + 14, (containerRef.current?.clientWidth ?? 800) - 240),
            top: Math.max(12, hoverInfo.screenY - 68),
          }}
        >
          <div className="font-semibold text-sm flex items-center justify-between gap-2">
            <span>{hoverInfo.employee.name}</span>
            {hoverInfo.employee.isManager && (
              <span className="text-amber-400 text-[11px] font-medium">Manager</span>
            )}
          </div>
          <div className="text-slate-300 text-[11px] mt-0.5">
            {hoverInfo.employee.title} · {activityLabel[hoverInfo.employee.activity]}
          </div>
          <div className="flex items-center gap-3 mt-1.5 font-mono-tabular text-[11px] text-slate-200">
            <span>Prod {Math.round(hoverInfo.employee.productivity)}%</span>
            <span>Hap {Math.round(hoverInfo.employee.happiness)}%</span>
            <span>Stress {Math.round(hoverInfo.employee.stress)}%</span>
          </div>
        </div>
      )}
    </div>
  );
};
