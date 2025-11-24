// @ts-nocheck
import React, { useState } from 'react';

// 1. Basic piece + board setup---------------------------------------------------

const pieceVals = { p: 1, n: 3, b: 3, r: 5, q: 9, g: 0 };
const fallingGlyphs = ['♔', '♕', '♖', '♗', '♘', '♙'];
const glyph = (p) => {
  if (!p) return '';
  const w = p.color === 'w';
  switch (p.type) {
    case 'k':
      return w ? '♔' : '♚';
    case 'q':
      return w ? '♕' : '♛';
    case 'r':
      return w ? '♖' : '♜';
    case 'b':
      return w ? '♗' : '♝';
    case 'n':
      return w ? '♘' : '♞';
    case 'p':
      return w ? '♙' : '♟';
    case 'g':
      return w ? '△' : '▲';
    default:
      return '';
  }
};
const emptyRow = () => Array(8).fill(null);
const makePiece = (t, c) => ({ type: t, color: c, moved: false });
const initialBoard = () => {
  const b = [];
  b.push(
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'].map((t) => makePiece(t, 'b'))
  );
  b.push(
    Array(8)
      .fill(0)
      .map(() => makePiece('p', 'b'))
  );
  for (let i = 0; i < 4; i++) b.push(emptyRow());
  b.push(
    Array(8)
      .fill(0)
      .map(() => makePiece('p', 'w'))
  );
  b.push(
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'].map((t) => makePiece(t, 'w'))
  );
  return b;
};
const cloneBoard = (bd) => bd.map((r) => r.map((p) => (p ? { ...p } : null)));
const inBounds = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const countBishops = (bd, col) =>
  bd.reduce(
    (s, row) =>
      s + row.filter((p) => p && p.color === col && p.type === 'b').length,
    0
  );
const findKing = (bd, col) => {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = bd[r][c];
      if (p && p.type === 'k' && p.color === col) return { r, c };
    }
  return null;
};
const dirFor = (c) => (c === 'w' ? -1 : 1);

// 2. Upgrade definition + helper utilities ----------------------------------------

const upgradeDefs = {
  p: [
    {
      code: 1,
      path: 'A',
      tier: 1,
      cost: 4,
      name: 'Ninja (1-0)',
      desc: 'Pawns may move one square sideways (no capture).',
    },
    {
      code: 2,
      path: 'A',
      tier: 2,
      cost: 13,
      name: 'Warrior (2-0)',
      desc: 'Pawns move and capture like a king except directly behind.',
    },
    {
      code: 3,
      path: 'B',
      tier: 1,
      cost: 7,
      name: 'Spear (0-1)',
      desc: 'Pawns may dash 2 forward from any rank (no capture).',
    },
    {
      code: 4,
      path: 'B',
      tier: 2,
      cost: 11,
      name: 'Clone (0-2)',
      desc: 'When a pawn captures, it leaves a pawn clone on its original square.',
    },
  ],
  n: [
    {
      code: 1,
      path: 'A',
      tier: 1,
      cost: 4,
      name: 'Prince (1-0)',
      desc: 'Knights also move/take one square straight forward.',
    },
    {
      code: 2,
      path: 'A',
      tier: 2,
      cost: 8,
      name: 'Lance (2-0)',
      desc: 'Ability: Lance Charge (2 pts) – knight attacks a target in range without moving.',
    },
    {
      code: 3,
      path: 'B',
      tier: 1,
      cost: 7,
      name: 'Fighter (0-1)',
      desc: 'Knights also move one square diagonally.',
    },
    {
      code: 4,
      path: 'B',
      tier: 2,
      cost: 9,
      name: 'Knight (0-2)',
      desc: 'Knights gain a shield that blocks one capture.',
    },
  ],
  b: [
    {
      code: 1,
      path: 'A',
      tier: 1,
      cost: 8,
      name: 'Merchant (1-0)',
      desc: 'Moves give 1 + 0.3 points per living bishop instead of 1.',
    },
    {
      code: 2,
      path: 'A',
      tier: 2,
      cost: 12,
      name: 'Witch (2-0)',
      desc: 'Ability: Golden Sacrifice – sacrifice a non-pawn/non-king to steal all opponent points.',
    },
    {
      code: 3,
      path: 'B',
      tier: 1,
      cost: 4,
      name: 'Whirlwind (0-1)',
      desc: 'Ability: Whirlwind (3 pts) – move an enemy piece to its back rank.',
    },
    {
      code: 4,
      path: 'B',
      tier: 2,
      cost: 9,
      name: 'Teleporter (0-2)',
      desc: 'Ability: Teleport (4 pts) – move a bishop to any empty square.',
    },
  ],
  r: [
    {
      code: 1,
      path: 'A',
      tier: 1,
      cost: 6,
      name: 'Fortress (1-0)',
      desc: 'Rooks cannot be captured from any adjacent square (8 surrounding).',
    },
    {
      code: 2,
      path: 'A',
      tier: 2,
      cost: 10,
      name: 'Kingdom (2-0)',
      desc: 'Rooks slide through own pieces (X-ray) but not enemies.',
    },
    {
      code: 3,
      path: 'B',
      tier: 1,
      cost: 6,
      name: 'Catapult (0-1)',
      desc: 'Ability: Catapult (2 pts) – mark a square to be hit after your next move (does not harm your pieces).',
    },
    {
      code: 4,
      path: 'B',
      tier: 2,
      cost: 12,
      name: 'Crossbow (0-2)',
      desc: 'Rooks gain a ranged attack along a double-knight line; rook stays in place.',
    },
  ],
  q: [
    {
      code: 1,
      path: 'A',
      tier: 1,
      cost: 11,
      name: 'Huntress (1-0)',
      desc: 'Queen also moves like a knight.',
    },
    {
      code: 2,
      path: 'A',
      tier: 2,
      cost: 8,
      name: 'Dragon (2-0)',
      desc: "Ability: Dragon's Breath (1 pt) – destroy enemies on the 8 surrounding squares.",
    },
    {
      code: 3,
      path: 'B',
      tier: 1,
      cost: 10,
      name: 'Guardian (0-1)',
      desc: 'Ability: Guardian (1 pt) – summon a guardian in front/front-left/front-right of the queen.',
    },
    {
      code: 4,
      path: 'B',
      tier: 2,
      cost: 11,
      name: 'Assassin (0-2)',
      desc: 'Ability: Assassin (3 pts) – poison an enemy piece; it dies after 2 of their moves.',
    },
  ],
  k: [
    {
      code: 1,
      path: 'A',
      tier: 1,
      cost: 8,
      name: 'Warlord (1-0)',
      desc: 'Ability: Execution (4 pts) – kill any enemy pawn on the board.',
    },
    {
      code: 2,
      path: 'A',
      tier: 2,
      cost: 11,
      name: 'Domain (2-0)',
      desc: 'Ability: Domain Expansion (10 pts) – create a permanent void square.',
    },
    {
      code: 3,
      path: 'B',
      tier: 1,
      cost: 6,
      name: 'Escapist (0-1)',
      desc: 'King dash 2 squares forward (can capture).',
    },
    {
      code: 4,
      path: 'B',
      tier: 2,
      cost: 9,
      name: 'Magician (0-2)',
      desc: 'Ability: Magic Trick (2 pts) – swap the king with one of your other pieces (removing it).',
    },
  ],
};
const initialUpgrades = () => ({
  w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
});
const upgradeTier = (u) => (u === 0 ? 0 : u === 1 || u === 3 ? 1 : 2);
const isPathA = (u) => u === 1 || u === 2;
const isPathB = (u) => u === 3 || u === 4;
const getUpgradeDef = (t, code) => upgradeDefs[t].find((d) => d.code === code);

// 3. Movement + check logic -------------------------------------------------------

const simulateBasicMove = (bd, fr, fc, tr, tc) => {
  const nb = cloneBoard(bd);
  const p = nb[fr][fc];
  if (!p) return nb;
  const isCastle = p.type === 'k' && Math.abs(tc - fc) === 2;
  nb[fr][fc] = null;
  if (isCastle) {
    const row = fr,
      side = tc > fc ? 'k' : 'q';
    if (side === 'k') {
      nb[row][6] = { ...p, moved: true };
      const rook = nb[row][7];
      nb[row][5] = rook ? { ...rook, moved: true } : null;
      nb[row][7] = null;
    } else {
      nb[row][2] = { ...p, moved: true };
      const rook = nb[row][0];
      nb[row][3] = rook ? { ...rook, moved: true } : null;
      nb[row][0] = null;
    }
  } else nb[tr][tc] = { ...p, moved: true };
  return nb;
};

const canCaptureSquare = (bd, fromR, fromC, toR, toC, upgs, attCol) => {
  const target = bd[toR][toC];
  if (!target) return true;
  if (target.type === 'r' && target.color !== attCol) {
    const rc = target.color,
      code = upgs[rc].r;
    if (code === 1 || code === 2) {
      if (
        Math.abs(fromR - toR) <= 1 &&
        Math.abs(fromC - toC) <= 1 &&
        (fromR !== toR || fromC !== toC)
      )
        return false;
    }
  }
  return true;
};

const isSquareAttacked = (bd, r, c, byCol, upgs) => {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const p = bd[i][j];
      if (p && p.color === byCol && p.type !== 'v') {
        const ms = getPseudoMoves(bd, i, j, upgs, true);
        if (ms.some((m) => m.r === r && m.c === c)) return true;
      }
    }
  return false;
};
const isInCheck = (bd, col, upgs) => {
  const k = findKing(bd, col);
  if (!k) return false;
  const enemy = col === 'w' ? 'b' : 'w';
  return isSquareAttacked(bd, k.r, k.c, enemy, upgs);
};

function getPseudoMoves(board, row, col, upgs, forAttackOnly = false) {
  const p = board[row][col];
  if (!p || p.type === 'v') return [];
  const { type, color } = p;
  if (color !== 'w' && color !== 'b') return [];
  const moves = [];
  const dir = dirFor(color);
  const u = upgs[color];
  const uCode = u[type] || 0;
  const tier = upgradeTier(uCode);
  const pathA = isPathA(uCode),
    pathB = isPathB(uCode);
  const add = (r, c) => {
    if (!inBounds(r, c)) return;
    const t = board[r][c];
    if (!t) moves.push({ r, c });
    else if (
      t.type !== 'v' &&
      t.color !== color &&
      canCaptureSquare(board, row, col, r, c, upgs, color)
    )
      moves.push({ r, c });
  };

  if (type === 'p') {
    const warrior = pathA && tier === 2;
    if (!warrior) {
      const nr = row + dir;
      if (!forAttackOnly && inBounds(nr, col) && !board[nr][col]) {
        moves.push({ r: nr, c: col });
        const startRow = color === 'w' ? 6 : 1,
          nr2 = row + 2 * dir;
        if (
          row === startRow &&
          inBounds(nr2, col) &&
          !board[nr2][col] &&
          !board[nr][col]
        )
          moves.push({ r: nr2, c: col });
      }
      [-1, 1].forEach((dc) => {
        const r2 = row + dir,
          c2 = col + dc;
        if (!inBounds(r2, c2)) return;
        const t = board[r2][c2];
        if (
          t &&
          t.type !== 'v' &&
          t.color !== color &&
          canCaptureSquare(board, row, col, r2, c2, upgs, color)
        )
          moves.push({ r: r2, c: c2 });
      });
      if (!forAttackOnly && pathA && tier >= 1)
        [-1, 1].forEach((dc) => {
          const r2 = row,
            c2 = col + dc;
          if (inBounds(r2, c2) && !board[r2][c2]) moves.push({ r: r2, c: c2 });
        });
      if (!forAttackOnly && pathB && tier >= 1) {
        const r2 = row + 2 * dir;
        if (inBounds(r2, col) && !board[row + dir][col] && !board[r2][col])
          moves.push({ r: r2, c: col });
      }
    } else {
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          if (dr === -dir && dc === 0) continue;
          const r2 = row + dr,
            c2 = col + dc;
          if (!inBounds(r2, c2)) continue;
          const t = board[r2][c2];
          if (!t && !forAttackOnly) moves.push({ r: r2, c: c2 });
          else if (
            t &&
            t.type !== 'v' &&
            t.color !== color &&
            canCaptureSquare(board, row, col, r2, c2, upgs, color)
          )
            moves.push({ r: r2, c: c2 });
        }
    }
    return moves;
  }

  if (type === 'n') {
    const jumps = [
      [2, 1],
      [2, -1],
      [-2, 1],
      [-2, -1],
      [1, 2],
      [1, -2],
      [-1, 2],
      [-1, -2],
    ];
    jumps.forEach(([dr, dc]) => add(row + dr, col + dc));
    if (pathB && tier >= 1)
      [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].forEach(([dr, dc]) => add(row + dr, col + dc));
    if (pathA && tier >= 1) {
      const r2 = row + dir,
        c2 = col;
      if (inBounds(r2, c2)) {
        const t = board[r2][c2];
        if (!t && !forAttackOnly) moves.push({ r: r2, c: c2 });
        else if (
          t &&
          t.type !== 'v' &&
          t.color !== color &&
          canCaptureSquare(board, row, col, r2, c2, upgs, color)
        )
          moves.push({ r: r2, c: c2 });
      }
    }
    return moves;
  }

  if (type === 'g') {
    [-2, -1, 1, 2].forEach((dc) => add(row, col + dc));
    return moves;
  }

  const slideDirs = [];
  if (type === 'b' || type === 'q')
    slideDirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  if (type === 'r' || type === 'q')
    slideDirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  if (slideDirs.length) {
    const xrayR = type === 'r' && pathA && tier === 2;
    slideDirs.forEach(([dr, dc]) => {
      let r = row + dr,
        c = col + dc;
      while (inBounds(r, c)) {
        const t = board[r][c];
        if (!t) moves.push({ r, c });
        else {
          if (
            t.type !== 'v' &&
            t.color !== color &&
            canCaptureSquare(board, row, col, r, c, upgs, color)
          )
            moves.push({ r, c });
          if (!(xrayR && t.color === color)) break;
        }
        r += dr;
        c += dc;
      }
    });
    if (type === 'q' && pathA && tier >= 1)
      [
        [2, 1],
        [2, -1],
        [-2, 1],
        [-2, -1],
        [1, 2],
        [1, -2],
        [-1, 2],
        [-1, -2],
      ].forEach(([dr, dc]) => add(row + dr, col + dc));
    if (type === 'r' && pathB && tier === 2) {
      const xs = [
        [4, 2],
        [4, -2],
        [-4, 2],
        [-4, -2],
        [2, 4],
        [2, -4],
        [-2, 4],
        [-2, -4],
      ];
      xs.forEach(([dr, dc]) => {
        const r = row + dr,
          c = col + dc;
        if (!inBounds(r, c)) return;
        const t = board[r][c];
        if (
          t &&
          t.type !== 'v' &&
          t.color !== color &&
          canCaptureSquare(board, row, col, r, c, upgs, color)
        )
          moves.push({ r, c, crossbow: true });
        if (!t) moves.push({ r, c, crossbow: true });
      });
    }
    return moves;
  }

  if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(row + dr, col + dc);
    if (pathB && tier >= 1 && !forAttackOnly) {
      const r2 = row + 2 * dir,
        c2 = col;
      if (inBounds(r2, c2)) {
        const mid = row + dir,
          midP = board[mid][col],
          t = board[r2][c2];
        if (!midP && (!t || t.color !== color) && (!t || t.type !== 'v'))
          moves.push({ r: r2, c: c2, kingDash: true });
      }
    }
    return moves;
  }
  return moves;
}

const getLegalMoves = (bd, row, col, turn, upgs) => {
  const p = bd[row][col];
  if (!p || p.color !== turn || p.type === 'v') return [];
  let ms = getPseudoMoves(bd, row, col, upgs, false);
  if (p.type === 'k' && !p.moved) {
    const enemy = turn === 'w' ? 'b' : 'w';
    const base = turn === 'w' ? 7 : 0;
    if (row === base && col === 4 && !isInCheck(bd, turn, upgs)) {
      if (bd[row][5] === null && bd[row][6] === null) {
        const rook = bd[row][7];
        if (rook && rook.type === 'r' && !rook.moved) {
          let safe = true;
          [
            [row, 5],
            [row, 6],
          ].forEach(([r, c]) => {
            if (isSquareAttacked(bd, r, c, enemy, upgs)) safe = false;
          });
          if (safe) ms.push({ r: row, c: 6, castle: 'k' });
        }
      }
      if (bd[row][1] === null && bd[row][2] === null && bd[row][3] === null) {
        const rookQ = bd[row][0];
        if (rookQ && rookQ.type === 'r' && !rookQ.moved) {
          let safe = true;
          [
            [row, 2],
            [row, 3],
          ].forEach(([r, c]) => {
            if (isSquareAttacked(bd, r, c, enemy, upgs)) safe = false;
          });
          if (safe) ms.push({ r: row, c: 2, castle: 'q' });
        }
      }
    }
  }
  return ms.filter((m) => {
    if (m.crossbow) return true;
    const nb = simulateBasicMove(bd, row, col, m.r, m.c);
    return !isInCheck(nb, turn, upgs);
  });
};

const fallingPieces = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  char: fallingGlyphs[i % fallingGlyphs.length],
  left: Math.random() * 100,
  delay: Math.random() * 9,
  duration: (8 + Math.random() * 6) * 0.7,
}));

// 4. Components of Upgrade chess. Game state. Points and upgrades. Abilities. Rendering. -------------

function UpgradeChess() {
  const [screen, setScreen] = useState('home');
  const [playerNames, setPlayerNames] = useState({
    w: 'Player 1',
    b: 'Player 2',
  });
  const [nameInputs, setNameInputs] = useState({ w: '', b: '' });
  const [board, setBoard] = useState(initialBoard);
  const [turn, setTurn] = useState('w');
  const [selected, setSelected] = useState(null);
  const [legal, setLegal] = useState([]);
  const [msg, setMsg] = useState('White to move');
  const [points, setPoints] = useState({ w: 0, b: 0 });
  const [upgrades, setUpgrades] = useState(initialUpgrades);
  const [shopPiece, setShopPiece] = useState(null);
  const [flash, setFlash] = useState(null);
  const [orientation, setOrientation] = useState('w');
  const [flipEnabled, setFlipEnabled] = useState(false);
  const [lastMove, setLastMove] = useState(null);
  const [captures, setCaptures] = useState({ w: [], b: [] });
  const [abilityMode, setAbilityMode] = useState(null);
  const [catapult, setCatapult] = useState({ w: null, b: null });
  const [poison, setPoison] = useState([]);
  const turnColorName = turn === 'w' ? 'White' : 'Black';
  const topColor = orientation === 'w' ? 'b' : 'w',
    bottomColor = orientation === 'w' ? 'w' : 'b';

  const resetGame = () => {
    setBoard(initialBoard());
    setTurn('w');
    setSelected(null);
    setLegal([]);
    setMsg('White to move');
    setPoints({ w: 0, b: 0 });
    setUpgrades(initialUpgrades());
    setShopPiece(null);
    setFlash(null);
    setOrientation('w');
    setFlipEnabled(false);
    setLastMove(null);
    setCaptures({ w: [], b: [] });
    setAbilityMode(null);
    setCatapult({ w: null, b: null });
    setPoison([]);
  };

  const upgradeTierLabel = (p) => {
    if (!p || !p.color) return 0;
    const u = upgrades[p.color][p.type] || 0;
    return upgradeTier(u);
  };
  const materialScoreFor = (color) => {
    const enemy = color === 'w' ? 'b' : 'w';
    return captures[enemy].reduce((s, p) => s + (pieceVals[p.type] || 0), 0);
  };
  const awardLossPoints = (color, type) => {
    const base = pieceVals[type] || 0;
    if (!base) return;
    setPoints((ps) => ({ ...ps, [color]: ps[color] + base }));
  };
  const applyMerchantGain = (color, bd, wasAbility) => {
    if (wasAbility) return;
    const uc = upgrades[color].b;
    const tier = upgradeTier(uc),
      pathA = isPathA(uc);
    let gain = 1;
    if (pathA && tier >= 1) {
      const cnt = countBishops(bd, color);
      gain = 1 + 0.3 * cnt;
    }
    setPoints((ps) => ({ ...ps, [color]: +(ps[color] + gain).toFixed(1) }));
  };

  const updatePoisonAfterMove = (mover) => {
    const enemy = mover === 'w' ? 'b' : 'w';
    let changed = false;
    const nb = cloneBoard(board);
    let newPoison = poison.map((p) => ({ ...p }));
    newPoison = newPoison.filter((p) => {
      if (p.targetColor !== enemy) return true;
      const piece = nb[p.r]?.[p.c];
      if (!piece || piece.color !== p.targetColor) return false;
      p.movesLeft--;
      if (p.movesLeft <= 0) {
        nb[p.r][p.c] = null;
        awardLossPoints(p.targetColor, p.type || 'q');
        changed = true;
        return false;
      }
      return true;
    });
    if (changed) setBoard(nb);
    setPoison(newPoison);
  };

  const resolveCatapult = (color, bd) => {
    const state = catapult[color];
    if (!state || !state.armed) return bd;
    const { r, c } = state.target;
    const nb = cloneBoard(bd);
    const target = nb[r][c];
    if (target && target.color !== color && target.type !== 'v') {
      awardLossPoints(target.color, target.type);
      setCaptures((cp) => ({
        ...cp,
        [target.color]: [
          ...cp[target.color],
          { type: target.type, color: target.color },
        ],
      }));
      nb[r][c] = null;
    }
    setCatapult((prev) => ({ ...prev, [color]: null }));
    return nb;
  };

  const buyUpgrade = (piece, code) => {
    const color = turn;
    const cur = upgrades[color][piece];
    if (cur === code) return;
    const def = getUpgradeDef(piece, code);
    if (!def) return;
    if (cur !== 0) {
      const curDef = getUpgradeDef(piece, cur);
      if (!curDef) return;
      if (curDef.path !== def.path) return;
      if (def.tier === 2 && upgradeTier(cur) !== 1) return;
      if (def.tier === 1) return;
    } else if (def.tier !== 1) return;
    if (points[color] < def.cost) return;
    setPoints((p) => ({ ...p, [color]: p[color] - def.cost }));
    setUpgrades((u) => ({ ...u, [color]: { ...u[color], [piece]: code } }));
    setFlash({ color, piece });
    setTimeout(() => setFlash(null), 500);
  };

  const handleSquareClick = (r, c) => {
    const p = board[r][c];
    if (abilityMode) {
      const { kind, color, data } = abilityMode;
      if (color !== turn) {
        setAbilityMode(null);
        return;
      }
      if (kind === 'domain') {
        if (p) return setAbilityMode(null);
        if (points[color] < 10) return;
        const nb = cloneBoard(board);
        nb[r][c] = { type: 'v', color: 'x', moved: true };
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 10 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (void created)`);
        return;
      }
      if (kind === 'guardian') {
        if (points[color] < 1) return;
        const dir = dirFor(color);
        const qs = [
          [data.r + dir, data.c - 1],
          [data.r + dir, data.c],
          [data.r + dir, data.c + 1],
        ];
        const valid = qs.find(([rr, cc]) => inBounds(rr, cc) && !board[rr][cc]);
        if (!valid) {
          setAbilityMode(null);
          return;
        }
        const [rr, cc] = valid;
        const nb = cloneBoard(board);
        nb[rr][cc] = { type: 'g', color, moved: true };
        const after = resolveCatapult(color, nb);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 1 }));
        setBoard(after);
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r: rr, c: cc });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (guardian)`);
        return;
      }
      if (kind === 'witch-sac') {
        if (!p || p.color !== color || p.type === 'p' || p.type === 'k') {
          setAbilityMode(null);
          return;
        }
        const enemy = color === 'w' ? 'b' : 'w';
        const nb = cloneBoard(board);
        nb[r][c] = null;
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({
          ...ps,
          [color]: ps[color] + ps[enemy],
          [enemy]: 0,
        }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = enemy;
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(
          `${next === 'w' ? 'White' : 'Black'} to move (Golden Sacrifice)`
        );
        return;
      }
      if (kind === 'whirlwind-target') {
        if (!p || p.color === color || p.type === 'k') {
          setAbilityMode(null);
          return;
        }
        setAbilityMode({
          kind: 'whirlwind-dest',
          color,
          data: { from: { r, c } },
        });
        setMsg('Select back-rank destination');
        return;
      }
      if (kind === 'whirlwind-dest') {
        if (points[color] < 3) return;
        const enemy = color === 'w' ? 'b' : 'w';
        const backRank = enemy === 'w' ? 7 : 0;
        if (r !== backRank || board[r][c]) {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        const { r: sr, c: sc } = data.from;
        const target = nb[sr][sc];
        if (!target || target.color !== enemy) {
          setAbilityMode(null);
          return;
        }
        nb[sr][sc] = null;
        nb[r][c] = target;
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 3 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = enemy;
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (Whirlwind)`);
        return;
      }
      if (kind === 'teleport-bishop-select') {
        if (!p || p.color !== color || p.type !== 'b') {
          setAbilityMode(null);
          return;
        }
        setAbilityMode({
          kind: 'teleport-bishop-dest',
          color,
          data: { from: { r, c } },
        });
        setMsg('Select destination for bishop');
        return;
      }
      if (kind === 'teleport-bishop-dest') {
        if (points[color] < 4 || board[r][c]) {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        const { r: sr, c: sc } = data.from;
        const bp = nb[sr][sc];
        if (!bp || bp.color !== color || bp.type !== 'b') {
          setAbilityMode(null);
          return;
        }
        nb[sr][sc] = null;
        nb[r][c] = { ...bp, moved: true };
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 4 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (Teleport)`);
        return;
      }
      if (kind === 'lance-knight-select') {
        if (!p || p.color !== color || p.type !== 'n') {
          setAbilityMode(null);
          return;
        }
        setAbilityMode({
          kind: 'lance-target',
          color,
          data: { from: { r, c } },
        });
        setMsg('Select target for Lance Charge');
        return;
      }
      if (kind === 'lance-target') {
        if (points[color] < 2) return;
        const { r: sr, c: sc } = data.from;
        const nb = cloneBoard(board);
        const kn = nb[sr][sc];
        if (!kn || kn.color !== color || kn.type !== 'n') {
          setAbilityMode(null);
          return;
        }
        const atks = getPseudoMoves(nb, sr, sc, upgrades, true);
        const targetMove = atks.find((m) => m.r === r && m.c === c);
        if (!targetMove) {
          setAbilityMode(null);
          return;
        }
        const victim = nb[r][c];
        if (!victim || victim.color === color) {
          setAbilityMode(null);
          return;
        }
        awardLossPoints(victim.color, victim.type);
        setCaptures((cp) => ({
          ...cp,
          [victim.color]: [
            ...cp[victim.color],
            { type: victim.type, color: victim.color },
          ],
        }));
        nb[r][c] = null;
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 2 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (Lance Charge)`);
        return;
      }
      if (kind === 'warlord') {
        if (points[color] < 4 || !p || p.color === color || p.type !== 'p') {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        awardLossPoints(p.color, 'p');
        setCaptures((cp) => ({
          ...cp,
          [p.color]: [...cp[p.color], { type: 'p', color: p.color }],
        }));
        nb[r][c] = null;
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 4 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (Execution)`);
        return;
      }
      if (kind === 'magician-select') {
        if (points[color] < 2 || !p || p.color !== color || p.type === 'k') {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        let kr, kc;
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            const q = nb[i][j];
            if (q && q.type === 'k' && q.color === color) {
              kr = i;
              kc = j;
            }
          }
        if (kr === undefined) return;
        nb[r][c] = nb[kr][kc];
        nb[kr][kc] = null;
        if (isInCheck(nb, color, upgrades)) {
          setAbilityMode(null);
          return;
        }
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 2 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (Magic Trick)`);
        return;
      }
      if (kind === 'assassin') {
        if (points[color] < 3 || !p || p.color === color || p.type === 'k') {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        const target = nb[r][c];
        if (!target) {
          setAbilityMode(null);
          return;
        }
        setPoison((prev) => [
          ...prev,
          {
            color,
            targetColor: target.color,
            r,
            c,
            movesLeft: 2,
            type: target.type,
          },
        ]);
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 3 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (poisoned)`);
        return;
      }
      if (kind === 'dragon') {
        if (points[color] < 1 || !p || p.color !== color || p.type !== 'q') {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const rr = r + dr,
              cc = c + dc;
            if (!inBounds(rr, cc)) continue;
            const t = nb[rr][cc];
            if (t && t.color !== color && t.type !== 'v') {
              awardLossPoints(t.color, t.type);
              setCaptures((cp) => ({
                ...cp,
                [t.color]: [...cp[t.color], { type: t.type, color: t.color }],
              }));
              nb[rr][cc] = null;
            }
          }
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 1 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (Dragon's Breath)`);
        return;
      }
      if (kind === 'catapult-target') {
        if (points[color] < 2) {
          setAbilityMode(null);
          return;
        }
        const nb = cloneBoard(board);
        setCatapult((prev) => ({
          ...prev,
          [color]: { target: { r, c }, armed: true },
        }));
        const after = resolveCatapult(color, nb);
        setBoard(after);
        setPoints((ps) => ({ ...ps, [color]: ps[color] - 2 }));
        applyMerchantGain(color, after, true);
        setAbilityMode(null);
        const next = color === 'w' ? 'b' : 'w';
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove({ r, c });
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (catapult armed)`);
        return;
      }
      setAbilityMode(null);
      return;
    }

    if (selected) {
      const mv = legal.find((m) => m.r === r && m.c === c);
      if (mv) return makeMove(selected.r, selected.c, r, c, mv);
    }
    if (p && p.color === turn && p.type !== 'v') {
      const ms = getLegalMoves(board, r, c, turn, upgrades);
      setSelected({ r, c });
      setLegal(ms);
      setMsg(`${turnColorName} selected ${p.type.toUpperCase()}`);
    } else {
      setSelected(null);
      setLegal([]);
    }
  };

  const makeMove = (fr, fc, tr, tc, meta) => {
    let nb = cloneBoard(board);
    const moving = nb[fr][fc];
    if (!moving || moving.type === 'v') return;
    const enemy = turn === 'w' ? 'b' : 'w';
    let target = nb[tr][tc];

    if (meta && meta.crossbow) {
      if (target && target.color === turn) return;
      if (target && target.type !== 'v' && target.color === enemy) {
        awardLossPoints(enemy, target.type);
        setCaptures((cp) => ({
          ...cp,
          [enemy]: [...cp[enemy], { type: target.type, color: enemy }],
        }));
        nb[tr][tc] = null;
      }
      nb = resolveCatapult(turn, nb);
      setBoard(nb);
      applyMerchantGain(turn, board, false);
      updatePoisonAfterMove(turn);
      const next = enemy;
      if (flipEnabled) setOrientation(next);
      setTurn(next);
      setSelected(null);
      setLegal([]);
      setLastMove({ r: fr, c: fc });
      setMsg(`${next === 'w' ? 'White' : 'Black'} to move`);
      return;
    }

    if (
      target &&
      target.color === enemy &&
      target.type === 'n' &&
      upgrades[enemy].n === 4
    ) {
      const hp = target.hp ?? 2;
      if (hp > 1) {
        nb[fr][fc] = moving;
        nb[tr][tc] = { ...target, hp: 1 };
        setBoard(nb);
        updatePoisonAfterMove(turn);
        const next = enemy;
        if (flipEnabled) setOrientation(next);
        setTurn(next);
        setSelected(null);
        setLegal([]);
        setLastMove(null);
        setMsg(`${next === 'w' ? 'White' : 'Black'} to move (shield used)`);
        return;
      }
    }

    if (target && target.type !== 'v') {
      awardLossPoints(target.color, target.type);
      setCaptures((cp) => ({
        ...cp,
        [target.color]: [
          ...cp[target.color],
          { type: target.type, color: target.color },
        ],
      }));
    }
    nb[fr][fc] = null;

    if (moving.type === 'k' && meta && meta.castle) {
      const row = fr,
        side = meta.castle;
      if (side === 'k') {
        nb[row][6] = { ...moving, moved: true };
        const rook = nb[row][7];
        nb[row][5] = rook ? { ...rook, moved: true } : null;
        nb[row][7] = null;
        setLastMove({ r: row, c: 6 });
      } else {
        nb[row][2] = { ...moving, moved: true };
        const rook = nb[row][0];
        nb[row][3] = rook ? { ...rook, moved: true } : null;
        nb[row][0] = null;
        setLastMove({ r: row, c: 2 });
      }
    } else if (moving.type === 'k' && meta && meta.kingDash) {
      nb[tr][tc] = { ...moving, moved: true };
      setLastMove({ r: tr, c: tc });
    } else {
      let movedPiece = { ...moving, moved: true };
      if (moving.type === 'p') {
        const endRow = moving.color === 'w' ? 0 : 7;
        if (tr === endRow) movedPiece.type = 'q';
        if (target && upgrades[moving.color].p === 4)
          nb[fr][fc] = { type: 'p', color: moving.color, moved: true };
      }
      nb[tr][tc] = movedPiece;
      setLastMove({ r: tr, c: tc });
    }

    nb = resolveCatapult(turn, nb);
    setBoard(nb);
    applyMerchantGain(turn, board, false);
    updatePoisonAfterMove(turn);
    const next = enemy;
    if (flipEnabled) setOrientation(next);
    setTurn(next);
    setSelected(null);
    setLegal([]);
    setMsg(`${next === 'w' ? 'White' : 'Black'} to move`);
  };

  const colorShop = turn;
  const canUseAbility = (type) => {
    const uCode = upgrades[turn][type],
      tier = upgradeTier(uCode),
      pathA = isPathA(uCode),
      pathB = isPathB(uCode);
    if (type === 'b' && pathA && tier === 2) return true;
    if (type === 'b' && pathB && tier >= 1) return true;
    if (type === 'r' && pathB && tier >= 1) return true;
    if (type === 'q' && pathA && tier === 2) return true;
    if (type === 'q' && pathB && tier >= 1) return true;
    if (type === 'k' && pathA && tier >= 1) return true;
    if (type === 'k' && pathB && tier === 2) return true;
    if (type === 'n' && pathA && tier === 2) return true;
    return false;
  };

  const triggerAbility = (kind) => {
    const color = turn;
    const u = upgrades[color];
    if (kind === 'domain' && isPathA(u.k) && upgradeTier(u.k) === 2) {
      setAbilityMode({ kind: 'domain', color });
      setMsg('Choose an empty square to become a void.');
      return;
    }
    if (kind === 'guardian' && isPathB(u.q) && upgradeTier(u.q) >= 1) {
      let qs = [];
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const p = board[r][c];
          if (p && p.type === 'q' && p.color === color) qs.push({ r, c });
        }
      if (!qs.length) return;
      setAbilityMode({ kind: 'guardian', color, data: qs[0] });
      setMsg('Guardian: a forward square from your queen will be used.');
      return;
    }
    if (kind === 'witch-sac' && isPathA(u.b) && upgradeTier(u.b) === 2) {
      setAbilityMode({ kind: 'witch-sac', color });
      setMsg('Golden Sacrifice: click one of your non-pawn, non-king pieces.');
      return;
    }
    if (kind === 'whirlwind' && isPathB(u.b) && upgradeTier(u.b) >= 1) {
      setAbilityMode({ kind: 'whirlwind-target', color });
      setMsg('Whirlwind: select enemy piece.');
      return;
    }
    if (kind === 'teleport-bishop' && isPathB(u.b) && upgradeTier(u.b) === 2) {
      setAbilityMode({ kind: 'teleport-bishop-select', color });
      setMsg('Teleport: select one of your bishops.');
      return;
    }
    if (kind === 'lance' && isPathA(u.n) && upgradeTier(u.n) === 2) {
      setAbilityMode({ kind: 'lance-knight-select', color });
      setMsg('Lance Charge: select one of your knights.');
      return;
    }
    if (kind === 'warlord' && isPathA(u.k) && upgradeTier(u.k) >= 1) {
      setAbilityMode({ kind: 'warlord', color });
      setMsg('Execution: click an enemy pawn to kill it.');
      return;
    }
    if (kind === 'magician' && isPathB(u.k) && upgradeTier(u.k) === 2) {
      setAbilityMode({ kind: 'magician-select', color });
      setMsg('Magic Trick: click one of your pieces to swap with the king.');
      return;
    }
    if (kind === 'assassin' && isPathB(u.q) && upgradeTier(u.q) === 2) {
      setAbilityMode({ kind: 'assassin', color });
      setMsg('Assassin: click an enemy piece to poison it.');
      return;
    }
    if (kind === 'dragon' && isPathA(u.q) && upgradeTier(u.q) === 2) {
      setAbilityMode({ kind: 'dragon', color });
      setMsg("Dragon's Breath: click your queen.");
      return;
    }
    if (kind === 'catapult' && isPathB(u.r) && upgradeTier(u.r) >= 1) {
      if (points[color] < 2) return;
      setAbilityMode({ kind: 'catapult-target', color });
      setMsg('Catapult: click any target square.');
      return;
    }
  };

  const renderSquare = (r, c) => {
    const p = board[r][c];
    const isDark = (r + c) % 2 === 1;
    const sel = selected && selected.r === r && selected.c === c;
    const move = legal.some((m) => m.r === r && m.c === c);
    const isVoid = p && p.type === 'v';

    // background colour
    let bgColor;
    if (isVoid) bgColor = '#000000';
    else if (isDark) bgColor = sel ? '#5f8b4a' : '#769656';
    else bgColor = sel ? '#ccd882' : '#EEEED2';

    const tierLabel = upgradeTierLabel(p);
    const knightShield =
      p && p.type === 'n' && upgrades[p.color].n === 4 && (p.hp ?? 2) > 1;
    const rookCode = p ? upgrades[p.color].r : 0;
    const showFortress =
      p && p.type === 'r' && isPathA(rookCode) && upgradeTier(rookCode) >= 1;
    const isLastMoveDest = lastMove && lastMove.r === r && lastMove.c === c;
    const fileChar = String.fromCharCode(97 + c);
    const rankNum = 8 - r;
    const onClick = () => handleSquareClick(r, c);

    return (
      <button
        key={`${r}-${c}`}
        onClick={onClick}
        className="relative w-full h-full flex items-center justify-center focus:outline-none"
        style={{ backgroundColor: bgColor, border: 'none', padding: 0 }}
      >
        {/* move highlight circle – thinner, scales with screen size */}
        {move && (
          <div className="absolute rounded-full w-3/4 h-3/4 opacity-50 border-[2px] sm:border-[3px] lg:border-[4px] border-black/40" />
        )}

        {/* selection ring */}
        {sel && (
          <div className="absolute inset-0 ring-4 ring-yellow-300/80 pointer-events-none z-20" />
        )}

        {/* upgrade flash */}
        {flash &&
          p &&
          p.type !== 'v' &&
          p.color === flash.color &&
          p.type === flash.piece && (
            <span className="absolute inset-0 flex items-center justify-center text-yellow-300 text-6xl animate-ping pointer-events-none">
              ★
            </span>
          )}

        {/* piece glyph */}
        {p && p.type !== 'v' && (
          <span className="relative z-10 font-semibold text-black select-none">
            <span
              style={{
                display: 'inline-block',
                transform: 'translateX(-2px)',
                fontFamily:
                  '"Segoe UI Symbol","Noto Sans Symbols","DejaVu Sans","Arial Unicode MS",system-ui,sans-serif',
                fontSize: 'clamp(4px, 6vw, 68px)',
              }}
            >
              {glyph(p)}
            </span>
          </span>
        )}

        {/* small upgrade tier label */}
        {tierLabel > 0 && p && p.type !== 'v' && (
          <span className="absolute bottom-0 inset-x-0 text-[11px] text-center text-black">
            {tierLabel}
          </span>
        )}

        {/* knight shield icon */}
        {knightShield && (
          <span className="absolute bottom-1 right-1 text-sm text-black">
            {glyph(p)}
          </span>
        )}

        {/* fortress X markers */}
        {showFortress &&
          [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].map(([dr, dc], i) => {
            const rr = r + dr,
              cc = c + dc;
            if (!inBounds(rr, cc)) return null;
            return (
              <span
                key={i}
                className="absolute text-[11px] text-black opacity-70"
                style={{
                  top: dr < 0 ? '4%' : 'auto',
                  bottom: dr > 0 ? '4%' : 'auto',
                  left: dc < 0 ? '4%' : 'auto',
                  right: dc > 0 ? '4%' : 'auto',
                }}
              >
                X
              </span>
            );
          })}

        {/* rank/file labels */}
        {c === 0 && (
          <span className="absolute left-1 top-1 text-[10px] text-black/70 select-none">
            {rankNum}
          </span>
        )}
        {r === 7 && (
          <span className="absolute right-1 bottom-1 text-[10px] text-black/70 select-none">
            {fileChar}
          </span>
        )}
      </button>
    );
  };

  const renderBoardSquares = () => {
    const sq = [];
    for (let vr = 0; vr < 8; vr++)
      for (let vc = 0; vc < 8; vc++) {
        const r = orientation === 'w' ? vr : 7 - vr,
          c = orientation === 'w' ? vc : 7 - vc;
        sq.push(renderSquare(r, c));
      }
    return sq;
  };

  const renderCapturedRow = (color) => {
    const enemy = color === 'w' ? 'b' : 'w';
    const arr = captures[enemy];
    const sorted = [...arr].sort(
      (a, b) => (pieceVals[b.type] || 0) - (pieceVals[a.type] || 0)
    );
    const diff = materialScoreFor(color) - materialScoreFor(enemy);
    const plus = diff > 0 ? `+${diff}` : '';
    return (
      <div className="flex items-center justify-between text-xs text-zinc-100 mt-1">
        <span className="text-[11px]">
          {color === 'w' ? playerNames.w : playerNames.b} captures:
        </span>
        <div className="flex items-center gap-1">
          <div className="flex">
            {sorted.map((p, i) => (
              <span key={i} className="text-sm mx-[1px]">
                {glyph({ type: p.type, color: p.color })}
              </span>
            ))}
          </div>
          {plus && (
            <span className="ml-1 text-[11px] text-emerald-300 font-semibold">
              {plus}
            </span>
          )}
        </div>
      </div>
    );
  };

  const renderHome = () => (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-zinc-900 via-black to-emerald-900 text-white">
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="w-full h-full bg-[radial-gradient(circle_at_center,#1f2933_1px,transparent_0)] bg-[length:40px_40px]" />
      </div>
      <style>{`@keyframes chessFall{0%{transform:translateY(-120%);opacity:0;}10%{opacity:1;}70%{opacity:1;}100%{transform:translateY(270%);opacity:0;}@keyframes glideMove{from{transform:translateY(-20%);}to{transform:translateY(0);}}`}</style>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {fallingPieces.map((f) => (
          <span
            key={f.id}
            className="absolute text-6xl sm:text-7xl text-white/20"
            style={{
              left: `${f.left}%`,
              // keep them invisible & above the screen until the animation starts
              opacity: 0,
              transform: 'translateY(-120%)',
              animation: `chessFall ${f.duration}s linear ${f.delay}s infinite`,
            }}
          >
            {f.char}
          </span>
        ))}
      </div>
      <div className="relative z-10 text-center px-4">
        <h1 className="text-3xl sm:text-4xl font-bold mb-4 tracking-wide">
          Upgrade Chess
        </h1>
        <p className="max-w-xl mx-auto text-sm sm:text-base text-zinc-300 mb-8">
          Classic chess with a twist: earn points, choose upgrade paths, and
          unleash abilities inspired by tower defenses.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button
            onClick={() => setScreen('setup')}
            className="px-6 py-2 rounded-lg border border-emerald-400 text-sm font-semibold hover:bg-emerald-400 hover:text-black transition"
          >
            Play
          </button>
          <button
            onClick={() => setScreen('rules')}
            className="px-6 py-2 rounded-lg border border-zinc-600 text-sm hover:bg-zinc-800 transition"
          >
            Rule-book
          </button>
        </div>
      </div>
    </div>
  );

  const renderRules = () => (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="max-w-3xl w-full p-6 space-y-3 text-sm">
        <h2 className="text-2xl font-bold mb-2">Upgrade Chess – Rule-book</h2>
        <p>
          Upgrade Chess is normal chess plus a dual-path upgrade and ability
          system. You still win by checkmating the enemy king.
        </p>
        <ul className="list-disc list-inside space-y-1">
          <li>White moves first.</li>
          <li>
            Normal chess rules apply (including castling and check). En passant
            and stalemates are not implemented.
          </li>
          <li>
            Each normal move gives 1 point by default. With Bishop Merchant,
            moves give{' '}
            <span className="font-semibold">1 + 0.3 × your bishops</span>.
          </li>
          <li>
            Whenever one of your pieces is captured, you gain points equal to
            its value: Pawn 1, Knight/Bishop 3, Rook 5, Queen 9.
          </li>
          <li>
            Upgrades are per piece type and color, and apply to all pieces of
            that type (including promoted queens).
          </li>
          <li>
            Each piece has two paths (A and B). You may buy only one path per
            piece type.
          </li>
          <li>
            You can go Tier 1 then Tier 2 on a path (1-0 → 2-0 or 0-1 → 0-2).
            You cannot combine paths (no 2-2 or 2-1).
          </li>
          <li>
            Abilities have their own point costs and always consume your move.
          </li>
        </ul>

        <p className="font-semibold mt-1">Pawns</p>
        <ul className="list-disc list-inside text-sm">
          <li>
            Path A – 1-0 Ninja (4): move 1 square left/right without capturing.
          </li>
          <li>
            Path A – 2-0 Warrior (13): move and capture like a king, except
            directly behind.
          </li>
          <li>
            Path B – 0-1 Spear (7): dash 2 forward from any rank (no capture).
          </li>
          <li>
            Path B – 0-2 Clone (11): after capturing, leave a pawn clone on the
            original square.
          </li>
        </ul>

        <p className="font-semibold mt-1">Knights</p>
        <ul className="list-disc list-inside text-sm">
          <li>
            Path A – 1-0 Prince (4): also move/take 1 square straight forward.
          </li>
          <li>
            Path A – 2-0 Lance (8): ability “Lance Charge” (2 pts) – knight
            captures in-range without moving.
          </li>
          <li>Path B – 0-1 Fighter (7): also move/take 1 square diagonally.</li>
          <li>
            Path B – 0-2 Knight (9): gain a shield absorbing the first capture
            attempt.
          </li>
        </ul>

        <p className="font-semibold mt-1">Bishops</p>
        <ul className="list-disc list-inside text-sm">
          <li>
            Path A – 1-0 Merchant (8): moves give 1 + 0.3 × your bishops
            (instead of 1 point).
          </li>
          <li>
            Path A – 2-0 Witch (12): ability “Golden Sacrifice” (0 pts) –
            sacrifice a non-pawn/non-king piece to steal all opponent points.
          </li>
          <li>
            Path B – 0-1 Whirlwind (4): ability “Whirlwind” (3 pts) – pick an
            enemy piece, then an empty back-rank square; teleport it there.
          </li>
          <li>
            Path B – 0-2 Teleporter (9): ability “Teleport” (4 pts) – move one
            of your bishops to any empty square.
          </li>
        </ul>

        <p className="font-semibold mt-1">Rooks (Castles)</p>
        <ul className="list-disc list-inside text-sm">
          <li>
            Path A – 1-0 Fortress (6): rook cannot be captured from adjacent
            squares (X markers show the zone).
          </li>
          <li>
            Path A – 2-0 Kingdom (10): rook may move through friendly pieces
            (X-ray), but not through enemies.
          </li>
          <li>
            Path B – 0-1 Catapult (6): ability “Catapult” (2 pts) – choose a
            target square; after your next move, a rock lands there and destroys
            any enemy piece on that square (your pieces are safe).
          </li>
          <li>
            Path B – 0-2 Crossbow (12): rook gains a ranged attack along a
            double-knight line. The rook stays in place and can even fire at
            empty squares to effectively skip a turn.
          </li>
        </ul>

        <p className="font-semibold mt-1">Queen</p>
        <ul className="list-disc list-inside text-sm">
          <li>Path A – 1-0 Huntress (11): queen also moves like a knight.</li>
          <li>
            Path A – 2-0 Dragon (8): ability “Dragon's Breath” (1 pt) – burn all
            enemy pieces on the 8 surrounding squares of your queen.
          </li>
          <li>
            Path B – 0-1 Guardian (10): ability “Guardian” (1 pt) – summon a
            guardian in front/front-left/front-right on an empty square;
            guardians move 1 or 2 squares sideways.
          </li>
          <li>
            Path B – 0-2 Assassin (11): ability “Assassin” (3 pts) – poison an
            enemy piece; it dies after two of that player’s moves unless taken
            first.
          </li>
        </ul>

        <p className="font-semibold mt-1">King</p>
        <ul className="list-disc list-inside text-sm">
          <li>
            Path A – 1-0 Warlord (8): ability “Execution” (4 pts) – execute any
            enemy pawn anywhere on the board.
          </li>
          <li>
            Path A – 2-0 Domain Expansion (11): ability “Domain Expansion” (10
            pts) – create a void square. Pieces cannot move onto or through it;
            knights may still jump over.
          </li>
          <li>
            Path B – 0-1 Escapist (6): king may dash 2 squares forward,
            capturing on the landing square if occupied by an enemy piece.
          </li>
          <li>
            Path B – 0-2 Magician (9): ability “Magic Trick” (2 pts) – swap your
            king with one of your other pieces, destroying that piece. The king
            may not end in check.
          </li>
        </ul>

        <div className="flex justify-between mt-4">
          <button
            onClick={() => setScreen('home')}
            className="px-4 py-1 rounded-md border border-zinc-600 text-xs hover:bg-zinc-800"
          >
            Back
          </button>
          <button
            onClick={() => setScreen('setup')}
            className="px-4 py-1 rounded-md border border-emerald-400 text-xs hover:bg-emerald-400 hover:text-black"
          >
            Play
          </button>
        </div>
      </div>
    </div>
  );

  const renderSetup = () => (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="bg-zinc-950 border border-zinc-700 rounded-2xl p-6 w-full max-w-md shadow-xl space-y-4 text-sm">
        <h2 className="text-xl font-bold text-center mb-2">Start Game</h2>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              White player name
            </label>
            <input
              className="w-full bg-zinc-900 border border-zinc-700 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-400"
              value={nameInputs.w}
              onChange={(e) =>
                setNameInputs((p) => ({ ...p, w: e.target.value }))
              }
              placeholder="Player 1"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Black player name
            </label>
            <input
              className="w-full bg-zinc-900 border border-zinc-700 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-400"
              value={nameInputs.b}
              onChange={(e) =>
                setNameInputs((p) => ({ ...p, b: e.target.value }))
              }
              placeholder="Player 2"
            />
          </div>
        </div>
        <div className="flex justify-between mt-4">
          <button
            onClick={() => {
              setPlayerNames({ w: 'Player 1', b: 'Player 2' });
              resetGame();
              setScreen('game');
            }}
            className="px-3 py-1 rounded-md border border-zinc-600 text-xs hover:bg-zinc-800"
          >
            Skip
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => setScreen('home')}
              className="px-3 py-1 rounded-md border border-zinc-600 text-xs hover:bg-zinc-800"
            >
              Back
            </button>
            <button
              onClick={() => {
                const wName = nameInputs.w.trim() || 'Player 1';
                const bName = nameInputs.b.trim() || 'Player 2';
                setPlayerNames({ w: wName, b: bName });
                resetGame();
                setScreen('game');
              }}
              className="px-4 py-1 rounded-md border border-emerald-400 text-xs hover:bg-emerald-400 hover:text-black"
            >
              Start
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderGame = () => {
    const whiteMat = materialScoreFor('w'),
      blackMat = materialScoreFor('b');
    const topMat = topColor === 'w' ? whiteMat : blackMat,
      bottomMat = bottomColor === 'w' ? whiteMat : blackMat;
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-white">
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start p-4 w-full max-w-6xl">
          <div className="bg-zinc-950 border border-zinc-700 rounded-2xl p-4 shadow-xl flex-1">
            <div className="flex justify-between items-center mb-3 text-xs sm:text-sm">
              <div>
                <div className="uppercase tracking-wide text-zinc-400">
                  Upgrade Chess
                </div>
                <div className="mt-1">
                  Turn: <span className="font-semibold">{turnColorName}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={resetGame}
                  className="px-2 py-1 rounded-md border border-zinc-600 text-xs hover:bg-zinc-800"
                >
                  Reset
                </button>
                <button
                  onClick={() => setScreen('home')}
                  className="px-2 py-1 rounded-md border border-zinc-600 text-xs hover:bg-zinc-800"
                >
                  Home
                </button>
              </div>
            </div>
            <div className="text-center text-[12px] text-zinc-300 mb-1">
              {topColor === 'w' ? playerNames.w : playerNames.b} (
              {topColor === 'w' ? 'White' : 'Black'}) – material {topMat}
            </div>
            {renderCapturedRow(topColor)}
            <div className="mt-2 relative w-full max-w-[600px] mx-auto aspect-square">
              <div
                className="absolute inset-0 grid grid-cols-8 grid-rows-8 rounded-xl overflow-hidden"
                style={{ transform: 'scale(1.002)', transformOrigin: 'center' }}
              >
                {renderBoardSquares()}
              </div>
            </div>

            {renderCapturedRow(bottomColor)}
            <div className="text-center text-[12px] text-zinc-300 mt-1">
              {bottomColor === 'w' ? playerNames.w : playerNames.b} (
              {bottomColor === 'w' ? 'White' : 'Black'}) – material {bottomMat}
            </div>
            <div className="mt-3 text-xs sm:text-sm text-zinc-200 min-h-[1.2rem]">
              {msg}
            </div>
          </div>

          <div className="bg-zinc-950 border border-zinc-700 rounded-2xl p-4 w-full lg:w-80 flex flex-col gap-3 text-xs sm:text-sm">
            <div className="flex justify-between mb-2">
              <div>
                <div className="uppercase text-zinc-400 tracking-wide">
                  Points
                </div>
                <div className="mt-1">
                  White:{' '}
                  <span className="font-semibold">{points.w.toFixed(1)}</span>
                </div>
                <div>
                  Black:{' '}
                  <span className="font-semibold">{points.b.toFixed(1)}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="uppercase text-zinc-400 tracking-wide">
                  Upgrades
                </div>
                <div className="mt-1">
                  You are:{' '}
                  <span className="font-semibold">{turnColorName}</span>
                </div>
              </div>
            </div>
            <div className="text-[11px] flex items-center gap-2">
              <input
                type="checkbox"
                checked={flipEnabled}
                onChange={(e) => setFlipEnabled(e.target.checked)}
              />
              <span>Flip board after each move</span>
            </div>

            <div className="border-t border-zinc-700 pt-2">
              <div className="mb-1 text-zinc-400 uppercase tracking-wide text-[10px]">
                Shop ({turnColorName})
              </div>
              <div className="flex gap-1 mb-2">
                {Object.keys(upgradeDefs).map((k) => (
                  <button
                    key={k}
                    onClick={() => setShopPiece((p) => (p === k ? null : k))}
                    className={`flex-1 border border-zinc-700 rounded-md px-1 py-1 text-[14px] hover:bg-zinc-800 flex items-center justify-center ${
                      shopPiece === k ? 'bg-zinc-800' : ''
                    }`}
                  >
                    <span className="text-base">
                      {glyph({ type: k, color: turn })}
                    </span>
                  </button>
                ))}
              </div>
              {shopPiece && (
                <div className="space-y-2">
                  {upgradeDefs[shopPiece].map((d) => {
                    const cur = upgrades[colorShop][shopPiece];
                    const owned =
                      cur === d.code ||
                      (upgradeTier(cur) === d.tier &&
                        isPathA(cur) === (d.path === 'A'));
                    const pathConflict =
                      cur !== 0 &&
                      ((isPathA(cur) && d.path === 'B') ||
                        (isPathB(cur) && d.path === 'A'));
                    const needPrev =
                      d.tier === 2 &&
                      !owned &&
                      !(
                        (d.path === 'A' && cur === 1) ||
                        (d.path === 'B' && cur === 3)
                      );
                    const affordable = points[colorShop] >= d.cost;
                    const disabled =
                      owned || pathConflict || needPrev || !affordable;
                    return (
                      <div
                        key={d.code}
                        className="border border-zinc-700 rounded-md p-2"
                      >
                        <div className="flex justify-between mb-1">
                          <span>
                            {glyph({ type: shopPiece, color: colorShop })} –{' '}
                            {d.name}
                          </span>
                          <span className="text-[11px] text-zinc-300">
                            Cost: {d.cost}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-300 mb-1">
                          {d.desc}
                        </div>
                        <button
                          disabled={disabled}
                          onClick={() => buyUpgrade(shopPiece, d.code)}
                          className={`w-full text-[11px] border rounded-md py-1 ${
                            disabled
                              ? 'border-zinc-600 text-zinc-500'
                              : 'border-white hover:bg-white hover:text-black'
                          }`}
                        >
                          {owned
                            ? 'Purchased'
                            : pathConflict
                            ? 'Other path chosen'
                            : needPrev
                            ? 'Buy Tier 1 of this path first'
                            : affordable
                            ? 'Buy'
                            : 'Not enough points'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-zinc-700 pt-2 space-y-2">
              <div className="text-zinc-400 uppercase tracking-wide text-[10px] mb-1">
                Abilities ({turnColorName})
              </div>
              <div className="flex flex-col gap-2">
                <button
                  disabled={!canUseAbility('b')}
                  onClick={() => triggerAbility('witch-sac')}
                  className="group relative inline-block border border-zinc-600 rounded-md px-2 py-1 text-[11px] text-left hover:bg-zinc-800 disabled:opacity-40"
                >
                  Bishop: Witch / Whirlwind / Teleporter
                  <div className="pointer-events-none absolute left-0 top-full mt-1 w-64 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-500 bg-zinc-900 border border-zinc-700 rounded-md p-2 text-[11px]">
                    If you have Witch: Golden Sacrifice (no point cost). With
                    Whirlwind or Teleporter, use the board after clicking this
                    to target and choose a destination.
                  </div>
                </button>
                <div className="flex gap-2">
                  <button
                    disabled={!canUseAbility('r')}
                    onClick={() => triggerAbility('catapult')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Catapult
                  </button>
                  <button
                    disabled={!canUseAbility('q')}
                    onClick={() => triggerAbility('guardian')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Guardian
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={!canUseAbility('q')}
                    onClick={() => triggerAbility('dragon')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Dragon's Breath
                  </button>
                  <button
                    disabled={!canUseAbility('q')}
                    onClick={() => triggerAbility('assassin')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Assassin
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={!canUseAbility('k')}
                    onClick={() => triggerAbility('warlord')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Execution
                  </button>
                  <button
                    disabled={!canUseAbility('k')}
                    onClick={() => triggerAbility('domain')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Domain Expansion
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={!canUseAbility('k')}
                    onClick={() => triggerAbility('magician')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Magic Trick
                  </button>
                  <button
                    disabled={!canUseAbility('n')}
                    onClick={() => triggerAbility('lance')}
                    className="border border-zinc-600 rounded-md px-2 py-1 text-[11px] hover:bg-zinc-800 disabled:opacity-40"
                  >
                    Lance Charge
                  </button>
                </div>
                {!canUseAbility('b') &&
                  !canUseAbility('r') &&
                  !canUseAbility('q') &&
                  !canUseAbility('k') &&
                  !canUseAbility('n') && (
                    <div className="text-[11px] text-zinc-500">
                      No special abilities available right now.
                    </div>
                  )}
              </div>
            </div>

            <div className="border-t border-zinc-700 pt-2 text-[10px] text-zinc-400 leading-snug">
              Moving pieces earns points and losing pieces refunds their value.
              Upgrades are per piece type and follow Bloons-style dual paths.
              Abilities have their own costs and always consume your move – see
              the Rule-book for detailed effects.
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (screen === 'home') return renderHome();
  if (screen === 'rules') return renderRules();
  if (screen === 'setup') return renderSetup();
  return renderGame();
}

function App() {
  return <UpgradeChess />;
}

export default App;
