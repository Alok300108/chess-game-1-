/**
 * Grandmaster Chess — Full Rules Engine, AI, Hint System & UI Controller
 * Supports: Local Multiplayer (2P), Player vs AI (Easy/Medium/Hard),
 * Full move validation, Castling, En Passant, Promotion, Check/Checkmate/Draw detection,
 * Move History (SAN), Undo stack, Hint highlighting, and Drag-and-Drop / Click-to-Move.
 */

(() => {
  "use strict";

  // =========================================================================
  // 1. CONSTANTS & PIECE DEFINITIONS
  // =========================================================================

  const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const PIECE_VALUES = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000,
  };

  // Piece-Square Tables (from White's perspective, row 0 = rank 8, row 7 = rank 1)
  const PST = {
    p: [
      [0,  0,  0,  0,  0,  0,  0,  0],
      [50, 50, 50, 50, 50, 50, 50, 50],
      [10, 10, 20, 30, 30, 20, 10, 10],
      [5,  5, 10, 27, 27, 10,  5,  5],
      [0,  0,  0, 24, 24,  0,  0,  0],
      [5, -5,-10,  0,  0,-10, -5,  5],
      [5, 10, 10,-22,-22, 10, 10,  5],
      [0,  0,  0,  0,  0,  0,  0,  0],
    ],
    n: [
      [-50,-40,-30,-30,-30,-30,-40,-50],
      [-40,-20,  0,  0,  0,  0,-20,-40],
      [-30,  0, 10, 15, 15, 10,  0,-30],
      [-30,  5, 15, 20, 20, 15,  5,-30],
      [-30,  0, 15, 20, 20, 15,  0,-30],
      [-30,  5, 10, 15, 15, 10,  5,-30],
      [-40,-20,  0,  5,  5,  0,-20,-40],
      [-50,-40,-30,-30,-30,-30,-40,-50],
    ],
    b: [
      [-20,-10,-10,-10,-10,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5, 10, 10,  5,  0,-10],
      [-10,  5,  5, 10, 10,  5,  5,-10],
      [-10,  0, 10, 10, 10, 10,  0,-10],
      [-10, 10, 10, 10, 10, 10, 10,-10],
      [-10,  5,  0,  0,  0,  0,  5,-10],
      [-20,-10,-10,-10,-10,-10,-10,-20],
    ],
    r: [
      [0,  0,  0,  0,  0,  0,  0,  0],
      [5, 10, 10, 10, 10, 10, 10,  5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [-5,  0,  0,  0,  0,  0,  0, -5],
      [0,  0,  0,  5,  5,  0,  0,  0],
    ],
    q: [
      [-20,-10,-10, -5, -5,-10,-10,-20],
      [-10,  0,  0,  0,  0,  0,  0,-10],
      [-10,  0,  5,  5,  5,  5,  0,-10],
      [-5,  0,  5,  5,  5,  5,  0, -5],
      [0,  0,  5,  5,  5,  5,  0, -5],
      [-10,  5,  5,  5,  5,  5,  0,-10],
      [-10,  0,  5,  0,  0,  0,  0,-10],
      [-20,-10,-10, -5, -5,-10,-10,-20],
    ],
    k: [
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-30,-40,-40,-50,-50,-40,-40,-30],
      [-20,-30,-30,-40,-40,-30,-30,-20],
      [-10,-20,-20,-20,-20,-20,-20,-10],
      [20, 20,  0,  0,  0,  0, 20, 20],
      [20, 30, 10,  0,  0, 10, 30, 20],
    ],
  };

  // Crisp Staunton-style SVG pieces
  function createPieceSVG(color, type) {
    const isWhite = color === "w";
    const fill = isWhite ? "#ffffff" : "#1e293b";
    const stroke = isWhite ? "#1e293b" : "#0f172a";
    const innerStroke = isWhite ? "#334155" : "#e2e8f0";

    const shapes = {
      p: `
        <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
          fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/>
      `,
      r: `
        <g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/>
          <path d="M34 14l-3 3H14l-3-3"/>
          <path d="M31 17v12.5H14V17"/>
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/>
          <path d="M11 14h23" fill="none" stroke="${innerStroke}" stroke-width="1.3"/>
        </g>
      `,
      n: `
        <g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/>
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/>
          <circle cx="15" cy="15.5" r="1.2" fill="${innerStroke}" stroke="none"/>
          <path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill="${innerStroke}" stroke="none"/>
        </g>
      `,
      b: `
        <g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z"/>
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/>
          <circle cx="22.5" cy="8" r="2.5"/>
          <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="${innerStroke}" stroke-width="1.4"/>
        </g>
      `,
      q: `
        <g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="6" cy="12" r="2.5"/>
          <circle cx="14" cy="9" r="2.5"/>
          <circle cx="22.5" cy="8" r="2.5"/>
          <circle cx="31" cy="9" r="2.5"/>
          <circle cx="39" cy="12" r="2.5"/>
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/>
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/>
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${innerStroke}" stroke-width="1.3"/>
        </g>
      `,
      k: `
        <g fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22.5 11.63V6M20 8h5"/>
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/>
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/>
          <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" fill="none" stroke="${innerStroke}" stroke-width="1.3"/>
        </g>
      `,
    };

    return `<svg viewBox="0 0 45 45" aria-hidden="true">${shapes[type]}</svg>`;
  }

  // =========================================================================
  // 2. SOUND SYNTHESIS (Web Audio API — zero external assets)
  // =========================================================================

  let audioCtx = null;
  let soundEnabled = true;

  function playSound(kind) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (kind === "move") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (kind === "capture") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(310, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (kind === "check") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (kind === "gameover") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.1);
        osc.frequency.setValueAtTime(554, now + 0.2);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.start(now);
        osc.stop(now + 0.42);
      }
    } catch {
      // Ignore audio restrictions if browser blocks autoplay
    }
  }

  // =========================================================================
  // 3. CHESS ENGINE — STATE, LOOPS, MOVE VALIDATION & CHECKMATE DETECTION
  // =========================================================================

  function createInitialBoard() {
    const backRank = ["r", "n", "b", "q", "k", "b", "n", "r"];
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));

    for (let c = 0; c < 8; c++) {
      board[0][c] = { type: backRank[c], color: "b" };
      board[1][c] = { type: "p", color: "b" };
      board[6][c] = { type: "p", color: "w" };
      board[7][c] = { type: backRank[c], color: "w" };
    }
    return board;
  }

  function cloneBoard(board) {
    return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
  }

  function cloneState(state) {
    return {
      board: cloneBoard(state.board),
      turn: state.turn,
      castling: { ...state.castling },
      enPassant: state.enPassant ? { ...state.enPassant } : null,
      halfmoveClock: state.halfmoveClock,
      fullmoveNumber: state.fullmoveNumber,
      captured: {
        w: state.captured.w.slice(),
        b: state.captured.b.slice(),
      },
      lastMove: state.lastMove ? { ...state.lastMove } : null,
      history: state.history.map((m) => ({ ...m })),
      positionCounts: new Map(state.positionCounts),
      status: { ...state.status },
    };
  }

  function isInside(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function coordOf(r, c) {
    return `${FILES[c]}${8 - r}`;
  }

  function opponentOf(color) {
    return color === "w" ? "b" : "w";
  }

  function findKing(board, color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.color === color && piece.type === "k") {
          return { row: r, col: c };
        }
      }
    }
    return null;
  }

  /**
   * Checks whether square (targetRow, targetCol) is attacked by `attackerColor`.
   * Uses offset loops for pawns/knights/kings and ray-casting loops for sliding pieces.
   */
  function isSquareAttacked(board, targetRow, targetCol, attackerColor) {
    // 1. Pawn attacks
    const pawnSourceRow = attackerColor === "w" ? targetRow + 1 : targetRow - 1;
    if (isInside(pawnSourceRow, targetCol - 1)) {
      const p = board[pawnSourceRow][targetCol - 1];
      if (p && p.color === attackerColor && p.type === "p") return true;
    }
    if (isInside(pawnSourceRow, targetCol + 1)) {
      const p = board[pawnSourceRow][targetCol + 1];
      if (p && p.color === attackerColor && p.type === "p") return true;
    }

    // 2. Knight attacks
    const knightOffsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2],  [1, 2],  [2, -1],  [2, 1],
    ];
    for (let i = 0; i < knightOffsets.length; i++) {
      const nr = targetRow + knightOffsets[i][0];
      const nc = targetCol + knightOffsets[i][1];
      if (isInside(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === attackerColor && p.type === "n") return true;
      }
    }

    // 3. King attacks
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const kr = targetRow + dr;
        const kc = targetCol + dc;
        if (isInside(kr, kc)) {
          const p = board[kr][kc];
          if (p && p.color === attackerColor && p.type === "k") return true;
        }
      }
    }

    // 4. Orthogonal sliding rays (Rook / Queen)
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let i = 0; i < orthoDirs.length; i++) {
      let r = targetRow + orthoDirs[i][0];
      let c = targetCol + orthoDirs[i][1];
      while (isInside(r, c)) {
        const p = board[r][c];
        if (p) {
          if (p.color === attackerColor && (p.type === "r" || p.type === "q")) {
            return true;
          }
          break;
        }
        r += orthoDirs[i][0];
        c += orthoDirs[i][1];
      }
    }

    // 5. Diagonal sliding rays (Bishop / Queen)
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (let i = 0; i < diagDirs.length; i++) {
      let r = targetRow + diagDirs[i][0];
      let c = targetCol + diagDirs[i][1];
      while (isInside(r, c)) {
        const p = board[r][c];
        if (p) {
          if (p.color === attackerColor && (p.type === "b" || p.type === "q")) {
            return true;
          }
          break;
        }
        r += diagDirs[i][0];
        c += diagDirs[i][1];
      }
    }

    return false;
  }

  function isKingInCheck(board, color) {
    const kingPos = findKing(board, color);
    if (!kingPos) return false;
    return isSquareAttacked(board, kingPos.row, kingPos.col, opponentOf(color));
  }

  /**
   * Generates all pseudo-legal moves for the piece at (row, col).
   */
  function generatePseudoLegalMoves(state, row, col) {
    const board = state.board;
    const piece = board[row][col];
    if (!piece) return [];

    const moves = [];
    const color = piece.color;
    const enemy = opponentOf(color);

    if (piece.type === "p") {
      const dir = color === "w" ? -1 : 1;
      const startRow = color === "w" ? 6 : 1;
      const promoRow = color === "w" ? 0 : 7;

      const addPawnMove = (toRow, toCol, extra = {}) => {
        if (toRow === promoRow) {
          const promos = ["q", "r", "b", "n"];
          for (let i = 0; i < promos.length; i++) {
            moves.push({
              fromRow: row,
              fromCol: col,
              toRow,
              toCol,
              promotion: promos[i],
              ...extra,
            });
          }
        } else {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow,
            toCol,
            ...extra,
          });
        }
      };

      // Single push
      const oneStep = row + dir;
      if (isInside(oneStep, col) && !board[oneStep][col]) {
        addPawnMove(oneStep, col);
        // Double push from starting rank
        const twoStep = row + dir * 2;
        if (row === startRow && !board[twoStep][col]) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: twoStep,
            toCol: col,
            isDoublePawnPush: true,
          });
        }
      }

      // Diagonal captures + En Passant
      const captureCols = [col - 1, col + 1];
      for (let i = 0; i < captureCols.length; i++) {
        const tc = captureCols[i];
        if (!isInside(oneStep, tc)) continue;
        const target = board[oneStep][tc];
        if (target && target.color === enemy) {
          addPawnMove(oneStep, tc, { isCapture: true });
        } else if (
          state.enPassant &&
          state.enPassant.row === oneStep &&
          state.enPassant.col === tc
        ) {
          const epPawn = board[row][tc];
          if (epPawn && epPawn.color === enemy && epPawn.type === "p") {
            moves.push({
              fromRow: row,
              fromCol: col,
              toRow: oneStep,
              toCol: tc,
              isCapture: true,
              isEnPassant: true,
            });
          }
        }
      }
    } else if (piece.type === "n") {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2],  [1, 2],  [2, -1],  [2, 1],
      ];
      for (let i = 0; i < offsets.length; i++) {
        const nr = row + offsets[i][0];
        const nc = col + offsets[i][1];
        if (!isInside(nr, nc)) continue;
        const target = board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: nr,
            toCol: nc,
            isCapture: Boolean(target),
          });
        }
      }
    } else if (piece.type === "b" || piece.type === "r" || piece.type === "q") {
      const dirs = [];
      if (piece.type === "b" || piece.type === "q") {
        dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      }
      if (piece.type === "r" || piece.type === "q") {
        dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      }

      for (let i = 0; i < dirs.length; i++) {
        let nr = row + dirs[i][0];
        let nc = col + dirs[i][1];
        while (isInside(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            moves.push({
              fromRow: row,
              fromCol: col,
              toRow: nr,
              toCol: nc,
            });
          } else {
            if (target.color === enemy) {
              moves.push({
                fromRow: row,
                fromCol: col,
                toRow: nr,
                toCol: nc,
                isCapture: true,
              });
            }
            break;
          }
          nr += dirs[i][0];
          nc += dirs[i][1];
        }
      }
    } else if (piece.type === "k") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr;
          const nc = col + dc;
          if (!isInside(nr, nc)) continue;
          const target = board[nr][nc];
          if (!target || target.color === enemy) {
            moves.push({
              fromRow: row,
              fromCol: col,
              toRow: nr,
              toCol: nc,
              isCapture: Boolean(target),
            });
          }
        }
      }

      // Castling validation (king must not be in check, path clear & unattacked)
      const homeRow = color === "w" ? 7 : 0;
      if (row === homeRow && col === 4 && !isSquareAttacked(board, homeRow, 4, enemy)) {
        // Kingside
        const canK = color === "w" ? state.castling.wK : state.castling.bK;
        const rookK = board[homeRow][7];
        if (
          canK &&
          rookK &&
          rookK.color === color &&
          rookK.type === "r" &&
          !board[homeRow][5] &&
          !board[homeRow][6] &&
          !isSquareAttacked(board, homeRow, 5, enemy) &&
          !isSquareAttacked(board, homeRow, 6, enemy)
        ) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: homeRow,
            toCol: 6,
            isCastle: "K",
          });
        }

        // Queenside
        const canQ = color === "w" ? state.castling.wQ : state.castling.bQ;
        const rookQ = board[homeRow][0];
        if (
          canQ &&
          rookQ &&
          rookQ.color === color &&
          rookQ.type === "r" &&
          !board[homeRow][3] &&
          !board[homeRow][2] &&
          !board[homeRow][1] &&
          !isSquareAttacked(board, homeRow, 3, enemy) &&
          !isSquareAttacked(board, homeRow, 2, enemy)
        ) {
          moves.push({
            fromRow: row,
            fromCol: col,
            toRow: homeRow,
            toCol: 2,
            isCastle: "Q",
          });
        }
      }
    }

    return moves;
  }

  /**
   * Applies a move on a lightweight copy of the state (used for legality check & AI search).
   */
  function applyMoveLightweight(state, move) {
    const nextBoard = cloneBoard(state.board);
    const movingPiece = { ...nextBoard[move.fromRow][move.fromCol] };
    const color = movingPiece.color;

    let capturedPiece = nextBoard[move.toRow][move.toCol]
      ? { ...nextBoard[move.toRow][move.toCol] }
      : null;

    if (move.isEnPassant) {
      capturedPiece = { ...nextBoard[move.fromRow][move.toCol] };
      nextBoard[move.fromRow][move.toCol] = null;
    }

    nextBoard[move.fromRow][move.fromCol] = null;
    if (move.promotion) {
      movingPiece.type = move.promotion;
    }
    nextBoard[move.toRow][move.toCol] = movingPiece;

    // Move rook for castling
    if (move.isCastle === "K") {
      nextBoard[move.toRow][5] = nextBoard[move.toRow][7];
      nextBoard[move.toRow][7] = null;
    } else if (move.isCastle === "Q") {
      nextBoard[move.toRow][3] = nextBoard[move.toRow][0];
      nextBoard[move.toRow][0] = null;
    }

    // Update castling rights
    const nextCastling = { ...state.castling };
    if (movingPiece.type === "k") {
      if (color === "w") {
        nextCastling.wK = false;
        nextCastling.wQ = false;
      } else {
        nextCastling.bK = false;
        nextCastling.bQ = false;
      }
    }
    if (movingPiece.type === "r") {
      if (move.fromRow === 7 && move.fromCol === 0) nextCastling.wQ = false;
      if (move.fromRow === 7 && move.fromCol === 7) nextCastling.wK = false;
      if (move.fromRow === 0 && move.fromCol === 0) nextCastling.bQ = false;
      if (move.fromRow === 0 && move.fromCol === 7) nextCastling.bK = false;
    }
    if (capturedPiece && capturedPiece.type === "r") {
      if (move.toRow === 7 && move.toCol === 0) nextCastling.wQ = false;
      if (move.toRow === 7 && move.toCol === 7) nextCastling.wK = false;
      if (move.toRow === 0 && move.toCol === 0) nextCastling.bQ = false;
      if (move.toRow === 0 && move.toCol === 7) nextCastling.bK = false;
    }

    // Update en passant target
    let nextEnPassant = null;
    if (move.isDoublePawnPush) {
      nextEnPassant = {
        row: (move.fromRow + move.toRow) / 2,
        col: move.fromCol,
      };
    }

    const nextHalfmove =
      movingPiece.type === "p" || capturedPiece ? 0 : state.halfmoveClock + 1;
    const nextFullmove =
      color === "b" ? state.fullmoveNumber + 1 : state.fullmoveNumber;

    return {
      board: nextBoard,
      turn: opponentOf(color),
      castling: nextCastling,
      enPassant: nextEnPassant,
      halfmoveClock: nextHalfmove,
      fullmoveNumber: nextFullmove,
      capturedPiece,
    };
  }

  /**
   * Filters pseudo-legal moves by ensuring the moving player's king is not left in check.
   */
  function generateLegalMovesForPiece(state, row, col) {
    const piece = state.board[row][col];
    if (!piece) return [];
    const pseudo = generatePseudoLegalMoves(state, row, col);
    const legal = [];

    for (let i = 0; i < pseudo.length; i++) {
      const next = applyMoveLightweight(state, pseudo[i]);
      if (!isKingInCheck(next.board, piece.color)) {
        legal.push(pseudo[i]);
      }
    }
    return legal;
  }

  /**
   * Loops across all 64 squares to collect every legal move for `color`.
   */
  function generateAllLegalMoves(state, color = state.turn) {
    const allMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = state.board[r][c];
        if (piece && piece.color === color) {
          const pieceMoves = generateLegalMovesForPiece(state, r, c);
          for (let i = 0; i < pieceMoves.length; i++) {
            allMoves.push(pieceMoves[i]);
          }
        }
      }
    }
    return allMoves;
  }

  function getPositionKey(state) {
    let key = "";
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.board[r][c];
        key += p ? `${p.color}${p.type}` : "..";
      }
    }
    const c = state.castling;
    key += `|${state.turn}|${c.wK ? "K" : ""}${c.wQ ? "Q" : ""}${c.bK ? "k" : ""}${c.bQ ? "q" : ""}`;
    if (state.enPassant) {
      key += `|${state.enPassant.row},${state.enPassant.col}`;
    }
    return key;
  }

  function isInsufficientMaterial(board) {
    const pieces = { w: [], b: [] };
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type !== "k") {
          pieces[p.color].push({ type: p.type, squareColor: (r + c) % 2 });
        }
      }
    }

    const wCount = pieces.w.length;
    const bCount = pieces.b.length;

    // King vs King
    if (wCount === 0 && bCount === 0) return true;

    // King + minor piece vs King
    if (
      (wCount === 1 && bCount === 0 && (pieces.w[0].type === "b" || pieces.w[0].type === "n")) ||
      (bCount === 1 && wCount === 0 && (pieces.b[0].type === "b" || pieces.b[0].type === "n"))
    ) {
      return true;
    }

    // King + Bishop vs King + Bishop on same color squares
    if (
      wCount === 1 &&
      bCount === 1 &&
      pieces.w[0].type === "b" &&
      pieces.b[0].type === "b" &&
      pieces.w[0].squareColor === pieces.b[0].squareColor
    ) {
      return true;
    }

    return false;
  }

  /**
   * Evaluates terminal conditions (Checkmate, Stalemate, Draws) and Check status.
   */
  function evaluateGameStatus(state) {
    const activeColor = state.turn;
    const inCheck = isKingInCheck(state.board, activeColor);
    const legalMoves = generateAllLegalMoves(state, activeColor);

    if (legalMoves.length === 0) {
      if (inCheck) {
        return {
          gameOver: true,
          reason: "checkmate",
          winner: opponentOf(activeColor),
          inCheck: true,
          checkedColor: activeColor,
        };
      }
      return {
        gameOver: true,
        reason: "stalemate",
        winner: null,
        inCheck: false,
        checkedColor: null,
      };
    }

    if (isInsufficientMaterial(state.board)) {
      return {
        gameOver: true,
        reason: "insufficient",
        winner: null,
        inCheck,
        checkedColor: inCheck ? activeColor : null,
      };
    }

    if (state.halfmoveClock >= 100) {
      return {
        gameOver: true,
        reason: "fifty-move",
        winner: null,
        inCheck,
        checkedColor: inCheck ? activeColor : null,
      };
    }

    const posKey = getPositionKey(state);
    if ((state.positionCounts.get(posKey) || 0) >= 3) {
      return {
        gameOver: true,
        reason: "repetition",
        winner: null,
        inCheck,
        checkedColor: inCheck ? activeColor : null,
      };
    }

    return {
      gameOver: false,
      reason: null,
      winner: null,
      inCheck,
      checkedColor: inCheck ? activeColor : null,
    };
  }

  function buildSAN(stateBefore, move, statusAfter) {
    if (move.isCastle === "K") {
      return statusAfter.reason === "checkmate"
        ? "O-O#"
        : statusAfter.inCheck
        ? "O-O+"
        : "O-O";
    }
    if (move.isCastle === "Q") {
      return statusAfter.reason === "checkmate"
        ? "O-O-O#"
        : statusAfter.inCheck
        ? "O-O-O+"
        : "O-O-O";
    }

    const piece = stateBefore.board[move.fromRow][move.fromCol];
    const dest = coordOf(move.toRow, move.toCol);
    let san = "";

    if (piece.type === "p") {
      if (move.isCapture) {
        san += `${FILES[move.fromCol]}x`;
      }
      san += dest;
      if (move.promotion) {
        san += `=${move.promotion.toUpperCase()}`;
      }
    } else {
      san += piece.type.toUpperCase();

      // Check disambiguation against other pieces of same color & type
      const allMoves = generateAllLegalMoves(stateBefore, piece.color);
      const ambiguous = allMoves.filter(
        (m) =>
          m.toRow === move.toRow &&
          m.toCol === move.toCol &&
          (m.fromRow !== move.fromRow || m.fromCol !== move.fromCol) &&
          stateBefore.board[m.fromRow][m.fromCol]?.type === piece.type
      );

      if (ambiguous.length > 0) {
        const sameFile = ambiguous.some((m) => m.fromCol === move.fromCol);
        const sameRank = ambiguous.some((m) => m.fromRow === move.fromRow);
        if (!sameFile) {
          san += FILES[move.fromCol];
        } else if (!sameRank) {
          san += `${8 - move.fromRow}`;
        } else {
          san += coordOf(move.fromRow, move.fromCol);
        }
      }

      if (move.isCapture) {
        san += "x";
      }
      san += dest;
    }

    if (statusAfter.reason === "checkmate") {
      san += "#";
    } else if (statusAfter.inCheck) {
      san += "+";
    }
    return san;
  }

  // =========================================================================
  // 4. AI ENGINE & HINT SYSTEM (Minimax + Alpha-Beta + Quiescence)
  // =========================================================================

  function evaluateBoardStatic(board, aiColor) {
    let score = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        const pstRow = p.color === "w" ? r : 7 - r;
        const value = PIECE_VALUES[p.type] + PST[p.type][pstRow][c];
        score += p.color === aiColor ? value : -value;
      }
    }
    return score;
  }

  function scoreMoveForOrdering(state, move) {
    let score = 0;
    const moving = state.board[move.fromRow][move.fromCol];
    const target = state.board[move.toRow][move.toCol];

    if (move.promotion) {
      score += PIECE_VALUES[move.promotion] * 10;
    }
    if (move.isCapture) {
      const victimVal = target ? PIECE_VALUES[target.type] : PIECE_VALUES.p;
      const attackerVal = moving ? PIECE_VALUES[moving.type] : 100;
      score += 10000 + victimVal * 10 - attackerVal;
    }
    if (move.isCastle) {
      score += 250;
    }
    // Slight center bonus
    const centerDist = Math.abs(3.5 - move.toRow) + Math.abs(3.5 - move.toCol);
    score += Math.round((7 - centerDist) * 4);
    return score;
  }

  function orderMoves(state, moves) {
    return moves
      .map((m) => ({ move: m, order: scoreMoveForOrdering(state, m) }))
      .sort((a, b) => b.order - a.order)
      .map((item) => item.move);
  }

  function quiescence(state, alpha, beta, maximizingPlayer, aiColor, qDepth) {
    const standPat = evaluateBoardStatic(state.board, aiColor);
    if (qDepth <= 0) return standPat;

    if (maximizingPlayer) {
      if (standPat >= beta) return beta;
      if (alpha < standPat) alpha = standPat;

      const captures = orderMoves(
        state,
        generateAllLegalMoves(state, state.turn).filter((m) => m.isCapture || m.promotion)
      );

      for (let i = 0; i < captures.length; i++) {
        const next = applyMoveLightweight(state, captures[i]);
        const score = quiescence(next, alpha, beta, false, aiColor, qDepth - 1);
        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    } else {
      if (standPat <= alpha) return alpha;
      if (beta > standPat) beta = standPat;

      const captures = orderMoves(
        state,
        generateAllLegalMoves(state, state.turn).filter((m) => m.isCapture || m.promotion)
      );

      for (let i = 0; i < captures.length; i++) {
        const next = applyMoveLightweight(state, captures[i]);
        const score = quiescence(next, alpha, beta, true, aiColor, qDepth - 1);
        if (score <= alpha) return alpha;
        if (score < beta) beta = score;
      }
      return beta;
    }
  }

  function minimax(state, depth, alpha, beta, maximizingPlayer, aiColor, qDepth) {
    const legalMoves = generateAllLegalMoves(state, state.turn);

    if (legalMoves.length === 0) {
      if (isKingInCheck(state.board, state.turn)) {
        // Checkmate: prefer faster mates and slower losses
        return state.turn === aiColor ? -100000 - depth : 100000 + depth;
      }
      return 0; // Stalemate
    }

    if (state.halfmoveClock >= 100 || isInsufficientMaterial(state.board)) {
      return 0;
    }

    if (depth === 0) {
      return quiescence(state, alpha, beta, maximizingPlayer, aiColor, qDepth);
    }

    const ordered = orderMoves(state, legalMoves);

    if (maximizingPlayer) {
      let maxEval = -Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const next = applyMoveLightweight(state, ordered[i]);
        const ev = minimax(next, depth - 1, alpha, beta, false, aiColor, qDepth);
        if (ev > maxEval) maxEval = ev;
        if (ev > alpha) alpha = ev;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const next = applyMoveLightweight(state, ordered[i]);
        const ev = minimax(next, depth - 1, alpha, beta, true, aiColor, qDepth);
        if (ev < minEval) minEval = ev;
        if (ev < beta) beta = ev;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  function findBestMove(state, difficulty = "medium") {
    const aiColor = state.turn;
    const legalMoves = orderMoves(state, generateAllLegalMoves(state, aiColor));
    if (legalMoves.length === 0) return null;

    let depth = 2;
    let qDepth = 2;
    if (difficulty === "easy") {
      depth = 1;
      qDepth = 0;
    } else if (difficulty === "hard") {
      depth = 3;
      qDepth = 3;
    }

    const scoredMoves = [];
    let bestScore = -Infinity;

    for (let i = 0; i < legalMoves.length; i++) {
      const move = legalMoves[i];
      const next = applyMoveLightweight(state, move);
      const score = minimax(
        next,
        depth - 1,
        -Infinity,
        Infinity,
        false,
        aiColor,
        qDepth
      );
      scoredMoves.push({ move, score });
      if (score > bestScore) {
        bestScore = score;
      }
    }

    if (difficulty === "easy") {
      // Introduce mild variety among decent moves on Easy
      const candidates = scoredMoves.filter((m) => m.score >= bestScore - 110);
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      return pick.move;
    }

    // Break exact ties randomly so games aren't identical
    const topMoves = scoredMoves.filter((m) => m.score === bestScore);
    return topMoves[Math.floor(Math.random() * topMoves.length)].move;
  }

  // =========================================================================
  // 5. APPLICATION STATE & UI CONTROLLER
  // =========================================================================

  const dom = {
    gameMode: document.getElementById("game-mode"),
    aiDifficulty: document.getElementById("ai-difficulty"),
    playerColor: document.getElementById("player-color"),
    difficultyGroup: document.getElementById("difficulty-group"),
    playerColorGroup: document.getElementById("player-color-group"),
    soundToggleBtn: document.getElementById("sound-toggle-btn"),

    boardFrame: document.getElementById("board-frame"),
    chessboard: document.getElementById("chessboard"),
    squares: Array.from(document.querySelectorAll("#chessboard .square")),

    topPlayerCard: document.getElementById("top-player-card"),
    topAvatar: document.getElementById("top-avatar"),
    topPlayerName: document.getElementById("top-player-name"),
    topPlayerMeta: document.getElementById("top-player-meta"),
    topCaptured: document.getElementById("top-captured"),
    topAdvantage: document.getElementById("top-advantage"),

    bottomPlayerCard: document.getElementById("bottom-player-card"),
    bottomAvatar: document.getElementById("bottom-avatar"),
    bottomPlayerName: document.getElementById("bottom-player-name"),
    bottomPlayerMeta: document.getElementById("bottom-player-meta"),
    bottomCaptured: document.getElementById("bottom-captured"),
    bottomAdvantage: document.getElementById("bottom-advantage"),

    statusPanel: document.getElementById("status-panel"),
    turnDot: document.getElementById("turn-dot"),
    statusText: document.getElementById("status-text"),
    statusDetail: document.getElementById("status-detail"),
    hintBanner: document.getElementById("hint-banner"),
    hintText: document.getElementById("hint-text"),

    newGameBtn: document.getElementById("new-game-btn"),
    undoBtn: document.getElementById("undo-btn"),
    hintBtn: document.getElementById("hint-btn"),
    flipBtn: document.getElementById("flip-btn"),

    moveCount: document.getElementById("move-count"),
    historyList: document.getElementById("history-list"),
    historyEmpty: document.getElementById("history-empty"),
    historyTable: document.getElementById("history-table"),
    historyTbody: document.getElementById("history-tbody"),

    promotionModal: document.getElementById("promotion-modal"),
    promotionChoices: document.getElementById("promotion-choices"),
    gameoverModal: document.getElementById("gameover-modal"),
    gameoverTrophy: document.getElementById("gameover-trophy"),
    gameoverTitle: document.getElementById("gameover-title"),
    gameoverMessage: document.getElementById("gameover-message"),
    gameoverUndoBtn: document.getElementById("gameover-undo-btn"),
    gameoverNewBtn: document.getElementById("gameover-new-btn"),
  };

  // Map squares by "row,col" for O(1) lookup
  const squareElements = Array.from({ length: 8 }, () => Array(8).fill(null));
  dom.squares.forEach((sq) => {
    const r = Number(sq.dataset.row);
    const c = Number(sq.dataset.col);
    squareElements[r][c] = sq;
  });

  let gameState = null;
  let undoStack = [];
  let selectedSquare = null; // { row, col }
  let selectedLegalMoves = []; // array of legal move objects from selectedSquare
  let activeHint = null; // { fromRow, fromCol, toRow, toCol, san }
  let pendingPromotionMoves = null; // array of promotion moves awaiting modal selection
  let isFlipped = false;
  let isAiThinking = false;
  let aiTimerId = null;

  let settings = {
    mode: "ai", // "ai" | "multiplayer"
    difficulty: "medium", // "easy" | "medium" | "hard"
    humanColor: "w", // "w" | "b"
  };

  function createFreshGameState() {
    const state = {
      board: createInitialBoard(),
      turn: "w",
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      enPassant: null,
      halfmoveClock: 0,
      fullmoveNumber: 1,
      captured: { w: [], b: [] },
      lastMove: null,
      history: [],
      positionCounts: new Map(),
      status: {
        gameOver: false,
        reason: null,
        winner: null,
        inCheck: false,
        checkedColor: null,
      },
    };
    state.positionCounts.set(getPositionKey(state), 1);
    return state;
  }

  function cancelAiTimer() {
    if (aiTimerId !== null) {
      clearTimeout(aiTimerId);
      aiTimerId = null;
    }
    isAiThinking = false;
  }

  function isHumanTurn() {
    if (gameState.status.gameOver) return false;
    if (settings.mode === "multiplayer") return true;
    return gameState.turn === settings.humanColor;
  }

  function startNewGame() {
    cancelAiTimer();
    gameState = createFreshGameState();
    undoStack = [];
    selectedSquare = null;
    selectedLegalMoves = [];
    activeHint = null;
    pendingPromotionMoves = null;
    dom.promotionModal.classList.add("hidden");
    dom.gameoverModal.classList.add("hidden");

    // Auto-orient board toward human player in AI mode
    if (settings.mode === "ai") {
      isFlipped = settings.humanColor === "b";
    } else {
      isFlipped = false;
    }

    renderAll();
    maybeTriggerAiMove();
  }

  /**
   * Executes a validated move, records history/undo snapshot, updates status, and triggers AI if needed.
   */
  function commitMove(move) {
    // Save full snapshot for Undo
    undoStack.push(cloneState(gameState));

    const stateBefore = cloneState(gameState);
    const movingPiece = gameState.board[move.fromRow][move.fromCol];
    const color = movingPiece.color;
    const next = applyMoveLightweight(gameState, move);

    gameState.board = next.board;
    gameState.turn = next.turn;
    gameState.castling = next.castling;
    gameState.enPassant = next.enPassant;
    gameState.halfmoveClock = next.halfmoveClock;
    gameState.fullmoveNumber = next.fullmoveNumber;

    if (next.capturedPiece) {
      gameState.captured[color].push(next.capturedPiece.type);
    }

    gameState.lastMove = {
      fromRow: move.fromRow,
      fromCol: move.fromCol,
      toRow: move.toRow,
      toCol: move.toCol,
    };

    const posKey = getPositionKey(gameState);
    gameState.positionCounts.set(
      posKey,
      (gameState.positionCounts.get(posKey) || 0) + 1
    );

    gameState.status = evaluateGameStatus(gameState);

    const san = buildSAN(stateBefore, move, gameState.status);
    gameState.history.push({
      san,
      color,
      from: coordOf(move.fromRow, move.fromCol),
      to: coordOf(move.toRow, move.toCol),
    });

    selectedSquare = null;
    selectedLegalMoves = [];
    activeHint = null;

    // Play appropriate audio cue
    if (gameState.status.gameOver) {
      playSound("gameover");
    } else if (gameState.status.inCheck) {
      playSound("check");
    } else if (move.isCapture) {
      playSound("capture");
    } else {
      playSound("move");
    }

    renderAll();

    if (gameState.status.gameOver) {
      showGameOverModal();
    } else {
      maybeTriggerAiMove();
    }
  }

  function maybeTriggerAiMove() {
    if (
      settings.mode === "ai" &&
      !gameState.status.gameOver &&
      gameState.turn !== settings.humanColor
    ) {
      isAiThinking = true;
      renderStatus();
      renderControls();

      aiTimerId = setTimeout(() => {
        aiTimerId = null;
        if (gameState.status.gameOver || settings.mode !== "ai") {
          isAiThinking = false;
          renderStatus();
          renderControls();
          return;
        }
        const aiMove = findBestMove(gameState, settings.difficulty);
        isAiThinking = false;
        if (aiMove) {
          commitMove(aiMove);
        } else {
          renderAll();
        }
      }, 120);
    }
  }

  function handleUndo() {
    if (undoStack.length === 0) return;

    // Cancel pending AI calculation if any
    const wasAiThinking = isAiThinking;
    cancelAiTimer();
    dom.gameoverModal.classList.add("hidden");
    dom.promotionModal.classList.add("hidden");
    pendingPromotionMoves = null;

    if (settings.mode === "ai") {
      // If AI hasn't moved yet (was thinking, or game ended on human's move), pop 1 ply back to human.
      // Otherwise pop 2 plies (AI's response + human's move) so it's human's turn again.
      if (wasAiThinking || gameState.turn !== settings.humanColor) {
        gameState = undoStack.pop();
      } else if (undoStack.length >= 2) {
        undoStack.pop();
        gameState = undoStack.pop();
      } else {
        // Human plays Black and only AI has made opening move
        return;
      }
    } else {
      gameState = undoStack.pop();
    }

    selectedSquare = null;
    selectedLegalMoves = [];
    activeHint = null;
    renderAll();
  }

  function handleHint() {
    if (gameState.status.gameOver || isAiThinking || !isHumanTurn()) return;

    const best = findBestMove(gameState, "hard");
    if (!best) return;

    const tempAfter = applyMoveLightweight(gameState, best);
    const tempState = {
      ...gameState,
      board: tempAfter.board,
      turn: tempAfter.turn,
    };
    const tempStatus = {
      inCheck: isKingInCheck(tempAfter.board, tempAfter.turn),
      reason:
        generateAllLegalMoves(tempState, tempAfter.turn).length === 0 &&
        isKingInCheck(tempAfter.board, tempAfter.turn)
          ? "checkmate"
          : null,
    };

    const san = buildSAN(gameState, best, tempStatus);
    activeHint = {
      fromRow: best.fromRow,
      fromCol: best.fromCol,
      toRow: best.toRow,
      toCol: best.toCol,
      san,
    };

    renderBoard();
    renderStatus();
  }

  // =========================================================================
  // 6. INTERACTION HANDLERS (Click-to-Move, Drag-and-Drop & Modals)
  // =========================================================================

  function selectSquare(row, col) {
    if (!isHumanTurn() || isAiThinking || pendingPromotionMoves) return;

    const clickedPiece = gameState.board[row][col];

    // If a piece is already selected, check if clicked square is a legal destination
    if (selectedSquare) {
      const matchingMoves = selectedLegalMoves.filter(
        (m) => m.toRow === row && m.toCol === col
      );

      if (matchingMoves.length > 0) {
        if (matchingMoves.length > 1 && matchingMoves[0].promotion) {
          openPromotionModal(matchingMoves);
        } else {
          commitMove(matchingMoves[0]);
        }
        return;
      }

      // Clicking same square deselects
      if (selectedSquare.row === row && selectedSquare.col === col) {
        selectedSquare = null;
        selectedLegalMoves = [];
        renderBoard();
        return;
      }
    }

    // Select own piece
    if (clickedPiece && clickedPiece.color === gameState.turn) {
      selectedSquare = { row, col };
      selectedLegalMoves = generateLegalMovesForPiece(gameState, row, col);
      renderBoard();
    } else {
      selectedSquare = null;
      selectedLegalMoves = [];
      renderBoard();
    }
  }

  function openPromotionModal(moves) {
    pendingPromotionMoves = moves;
    const color = gameState.turn;
    const buttons = dom.promotionChoices.querySelectorAll(".promo-btn");
    const labels = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };

    buttons.forEach((btn) => {
      const pieceType = btn.dataset.piece;
      btn.innerHTML = `${createPieceSVG(color, pieceType)}<span>${labels[pieceType]}</span>`;
    });

    dom.promotionModal.classList.remove("hidden");
  }

  function showGameOverModal() {
    const st = gameState.status;
    if (!st.gameOver) return;

    if (st.reason === "checkmate") {
      const winnerName = st.winner === "w" ? "White" : "Black";
      dom.gameoverTrophy.textContent = "🏆";
      dom.gameoverTitle.textContent = "Checkmate!";
      dom.gameoverMessage.textContent = `${winnerName} wins by checkmate.`;
    } else if (st.reason === "stalemate") {
      dom.gameoverTrophy.textContent = "🤝";
      dom.gameoverTitle.textContent = "Stalemate";
      dom.gameoverMessage.textContent = "Draw — no legal moves remaining.";
    } else if (st.reason === "insufficient") {
      dom.gameoverTrophy.textContent = "🤝";
      dom.gameoverTitle.textContent = "Draw";
      dom.gameoverMessage.textContent = "Draw by insufficient checkmating material.";
    } else if (st.reason === "fifty-move") {
      dom.gameoverTrophy.textContent = "🤝";
      dom.gameoverTitle.textContent = "Draw";
      dom.gameoverMessage.textContent = "Draw by the 50-move rule.";
    } else if (st.reason === "repetition") {
      dom.gameoverTrophy.textContent = "🤝";
      dom.gameoverTitle.textContent = "Draw";
      dom.gameoverMessage.textContent = "Draw by threefold repetition.";
    }

    dom.gameoverUndoBtn.disabled = !canUndoNow();
    dom.gameoverModal.classList.remove("hidden");
  }

  function canUndoNow() {
    if (undoStack.length === 0) return false;
    if (settings.mode === "ai" && settings.humanColor === "b" && undoStack.length < 2 && !isAiThinking && gameState.turn === "b") {
      return false;
    }
    return true;
  }

  // Bind Square Click & Drag-and-Drop Events
  let dragSource = null;

  dom.squares.forEach((sq) => {
    const row = Number(sq.dataset.row);
    const col = Number(sq.dataset.col);

    sq.addEventListener("click", () => {
      selectSquare(row, col);
    });

    sq.addEventListener("dragover", (e) => {
      if (dragSource && isHumanTurn()) {
        e.preventDefault();
      }
    });

    sq.addEventListener("drop", (e) => {
      e.preventDefault();
      if (!dragSource || !isHumanTurn() || isAiThinking) return;
      const matchingMoves = selectedLegalMoves.filter(
        (m) => m.toRow === row && m.toCol === col
      );
      dragSource = null;
      if (matchingMoves.length > 0) {
        if (matchingMoves.length > 1 && matchingMoves[0].promotion) {
          openPromotionModal(matchingMoves);
        } else {
          commitMove(matchingMoves[0]);
        }
      } else {
        renderBoard();
      }
    });
  });

  // =========================================================================
  // 7. RENDERING FUNCTIONS
  // =========================================================================

  function renderAll() {
    renderBoard();
    renderPlayerCards();
    renderStatus();
    renderHistory();
    renderControls();
  }

  function renderBoard() {
    dom.boardFrame.classList.toggle("flipped", isFlipped);

    // Determine king square if in check
    let checkedKing = null;
    if (gameState.status.inCheck && gameState.status.checkedColor) {
      checkedKing = findKing(gameState.board, gameState.status.checkedColor);
    }

    const legalDestMap = new Map();
    for (let i = 0; i < selectedLegalMoves.length; i++) {
      const m = selectedLegalMoves[i];
      legalDestMap.set(`${m.toRow},${m.toCol}`, m);
    }

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = squareElements[r][c];
        const idx = r * 8 + c;
        sq.style.order = isFlipped ? String(63 - idx) : String(idx);

        // Reset visual feedback classes while keeping base square/color classes
        sq.classList.remove(
          "selected",
          "last-move",
          "legal-move",
          "legal-capture",
          "in-check",
          "hint-from",
          "hint-to"
        );

        if (
          gameState.lastMove &&
          ((gameState.lastMove.fromRow === r && gameState.lastMove.fromCol === c) ||
            (gameState.lastMove.toRow === r && gameState.lastMove.toCol === c))
        ) {
          sq.classList.add("last-move");
        }

        if (selectedSquare && selectedSquare.row === r && selectedSquare.col === c) {
          sq.classList.add("selected");
        }

        const legalMove = legalDestMap.get(`${r},${c}`);
        if (legalMove) {
          sq.classList.add(legalMove.isCapture ? "legal-capture" : "legal-move");
        }

        if (checkedKing && checkedKing.row === r && checkedKing.col === c) {
          sq.classList.add("in-check");
        }

        if (activeHint) {
          if (activeHint.fromRow === r && activeHint.fromCol === c) {
            sq.classList.add("hint-from");
          } else if (activeHint.toRow === r && activeHint.toCol === c) {
            sq.classList.add("hint-to");
          }
        }

        // Render piece element inside square
        const piece = gameState.board[r][c];
        sq.innerHTML = "";
        if (piece) {
          const pieceEl = document.createElement("div");
          pieceEl.className = "piece";
          pieceEl.innerHTML = createPieceSVG(piece.color, piece.type);
          pieceEl.setAttribute(
            "aria-label",
            `${piece.color === "w" ? "White" : "Black"} ${piece.type}`
          );

          const canDrag = isHumanTurn() && !isAiThinking && piece.color === gameState.turn;
          pieceEl.draggable = canDrag;

          if (canDrag) {
            pieceEl.addEventListener("dragstart", (e) => {
              dragSource = { row: r, col: c };
              selectedSquare = { row: r, col: c };
              selectedLegalMoves = generateLegalMovesForPiece(gameState, r, c);
              pieceEl.classList.add("dragging");
              if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", `${r},${c}`);
              }
              // Defer highlight update slightly so drag ghost captures cleanly
              requestAnimationFrame(() => {
                for (let mr = 0; mr < 8; mr++) {
                  for (let mc = 0; mc < 8; mc++) {
                    const mSq = squareElements[mr][mc];
                    mSq.classList.remove("selected", "legal-move", "legal-capture");
                  }
                }
                sq.classList.add("selected");
                selectedLegalMoves.forEach((m) => {
                  squareElements[m.toRow][m.toCol].classList.add(
                    m.isCapture ? "legal-capture" : "legal-move"
                  );
                });
              });
            });

            pieceEl.addEventListener("dragend", () => {
              pieceEl.classList.remove("dragging");
              dragSource = null;
            });
          }

          sq.appendChild(pieceEl);
        }
      }
    }
  }

  function renderPlayerCards() {
    const topColor = isFlipped ? "w" : "b";
    const bottomColor = isFlipped ? "b" : "w";

    const describePlayer = (color) => {
      const colorLabel = color === "w" ? "White" : "Black";
      if (settings.mode === "ai") {
        if (color === settings.humanColor) {
          return `You (${colorLabel})`;
        }
        const diffLabel =
          settings.difficulty.charAt(0).toUpperCase() + settings.difficulty.slice(1);
        return `AI (${diffLabel} • ${colorLabel})`;
      }
      return color === "w" ? "Player 1 (White)" : "Player 2 (Black)";
    };

    const describeMeta = (color) => {
      if (gameState.status.gameOver) {
        if (gameState.status.reason === "checkmate") {
          return gameState.status.winner === color ? "Winner!" : "Checkmated";
        }
        return "Draw";
      }
      if (gameState.turn !== color) return "Waiting";
      if (settings.mode === "ai" && color !== settings.humanColor && isAiThinking) {
        return "Thinking...";
      }
      return gameState.status.inCheck ? "In Check!" : "Active Turn";
    };

    // Material calculation
    const orderRank = { q: 5, r: 4, b: 3, n: 2, p: 1 };
    const sumCaptured = (arr) =>
      arr.reduce((sum, t) => sum + PIECE_VALUES[t] / 100, 0);

    const wPoints = Math.round(sumCaptured(gameState.captured.w));
    const bPoints = Math.round(sumCaptured(gameState.captured.b));
    const diff = wPoints - bPoints;

    const renderSide = (color, cardEl, avatarEl, nameEl, metaEl, capEl, advEl) => {
      cardEl.classList.toggle(
        "active-turn",
        !gameState.status.gameOver && gameState.turn === color
      );
      avatarEl.className = `player-avatar ${color === "w" ? "white-avatar" : "black-avatar"}`;
      avatarEl.textContent = color === "w" ? "♔" : "♚";
      nameEl.textContent = describePlayer(color);
      metaEl.textContent = describeMeta(color);

      // Render captured enemy pieces
      const enemyColor = opponentOf(color);
      const sortedCaps = gameState.captured[color]
        .slice()
        .sort((a, b) => orderRank[b] - orderRank[a]);
      capEl.innerHTML = sortedCaps
        .map(
          (type) =>
            `<span class="captured-piece-icon">${createPieceSVG(enemyColor, type)}</span>`
        )
        .join("");

      const advantage = color === "w" ? diff : -diff;
      if (advantage > 0) {
        advEl.textContent = `+${advantage}`;
        advEl.classList.remove("hidden");
      } else {
        advEl.classList.add("hidden");
      }
    };

    renderSide(
      topColor,
      dom.topPlayerCard,
      dom.topAvatar,
      dom.topPlayerName,
      dom.topPlayerMeta,
      dom.topCaptured,
      dom.topAdvantage
    );

    renderSide(
      bottomColor,
      dom.bottomPlayerCard,
      dom.bottomAvatar,
      dom.bottomPlayerName,
      dom.bottomPlayerMeta,
      dom.bottomCaptured,
      dom.bottomAdvantage
    );
  }

  function renderStatus() {
    const st = gameState.status;
    const turnName = gameState.turn === "w" ? "White" : "Black";

    dom.statusPanel.classList.remove("is-check", "is-gameover");
    dom.turnDot.className = `turn-dot ${gameState.turn === "w" ? "white-dot" : "black-dot"}`;

    if (st.gameOver) {
      dom.statusPanel.classList.add("is-gameover");
      if (st.reason === "checkmate") {
        const winnerName = st.winner === "w" ? "White" : "Black";
        dom.statusText.textContent = `Checkmate — ${winnerName} Wins!`;
        dom.statusDetail.textContent = "Use Undo to step back or start a New Game.";
      } else if (st.reason === "stalemate") {
        dom.statusText.textContent = "Draw by Stalemate";
        dom.statusDetail.textContent = `${turnName} has no legal moves.`;
      } else if (st.reason === "insufficient") {
        dom.statusText.textContent = "Draw — Insufficient Material";
        dom.statusDetail.textContent = "Neither side can force checkmate.";
      } else if (st.reason === "fifty-move") {
        dom.statusText.textContent = "Draw — 50-Move Rule";
        dom.statusDetail.textContent = "50 consecutive moves without pawn push or capture.";
      } else if (st.reason === "repetition") {
        dom.statusText.textContent = "Draw — Threefold Repetition";
        dom.statusDetail.textContent = "Same position occurred three times.";
      }
    } else if (isAiThinking) {
      dom.statusText.textContent = `${turnName} (AI) is thinking...`;
      dom.statusDetail.textContent = "Calculating best response.";
    } else if (st.inCheck) {
      dom.statusPanel.classList.add("is-check");
      dom.statusText.textContent = `${turnName} is in Check!`;
      dom.statusDetail.textContent = "You must protect or move your King.";
    } else {
      dom.statusText.textContent = `${turnName} to Move`;
      dom.statusDetail.textContent =
        gameState.history.length === 0
          ? "Click or drag a piece to start the game."
          : "Select a piece to highlight legal moves.";
    }

    if (activeHint) {
      dom.hintBanner.classList.remove("hidden");
      dom.hintText.textContent = `Suggested move: ${activeHint.san} (${coordOf(
        activeHint.fromRow,
        activeHint.fromCol
      )} → ${coordOf(activeHint.toRow, activeHint.toCol)})`;
    } else {
      dom.hintBanner.classList.add("hidden");
    }
  }

  function renderHistory() {
    const moves = gameState.history;
    const totalPlies = moves.length;
    dom.moveCount.textContent = `${totalPlies} ${totalPlies === 1 ? "move" : "moves"}`;

    if (totalPlies === 0) {
      dom.historyEmpty.classList.remove("hidden");
      dom.historyTable.classList.add("hidden");
      dom.historyTbody.innerHTML = "";
      return;
    }

    dom.historyEmpty.classList.add("hidden");
    dom.historyTable.classList.remove("hidden");

    const rowsHtml = [];
    for (let i = 0; i < totalPlies; i += 2) {
      const moveNumber = Math.floor(i / 2) + 1;
      const whiteMove = moves[i];
      const blackMove = moves[i + 1];
      const whiteLatest = i === totalPlies - 1 ? "latest-move" : "";
      const blackLatest = i + 1 === totalPlies - 1 ? "latest-move" : "";

      rowsHtml.push(`
        <tr>
          <td class="move-num">${moveNumber}.</td>
          <td class="move-cell ${whiteLatest}">${whiteMove.san}</td>
          <td class="move-cell ${blackLatest}">${blackMove ? blackMove.san : ""}</td>
        </tr>
      `);
    }

    dom.historyTbody.innerHTML = rowsHtml.join("");
    dom.historyList.scrollTop = dom.historyList.scrollHeight;
  }

  function renderControls() {
    const isAiMode = settings.mode === "ai";
    dom.difficultyGroup.classList.toggle("hidden", !isAiMode);
    dom.playerColorGroup.classList.toggle("hidden", !isAiMode);

    dom.undoBtn.disabled = !canUndoNow();
    dom.hintBtn.disabled =
      gameState.status.gameOver || isAiThinking || !isHumanTurn();
  }

  // =========================================================================
  // 8. EVENT LISTENERS FOR CONTROLS & MODALS
  // =========================================================================

  dom.gameMode.addEventListener("change", (e) => {
    settings.mode = e.target.value;
    startNewGame();
  });

  dom.aiDifficulty.addEventListener("change", (e) => {
    settings.difficulty = e.target.value;
    renderPlayerCards();
  });

  dom.playerColor.addEventListener("change", (e) => {
    settings.humanColor = e.target.value;
    startNewGame();
  });

  dom.soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    dom.soundToggleBtn.textContent = soundEnabled ? "🔊 Sound" : "🔇 Muted";
    dom.soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
  });

  dom.newGameBtn.addEventListener("click", startNewGame);
  dom.undoBtn.addEventListener("click", handleUndo);
  dom.hintBtn.addEventListener("click", handleHint);

  dom.flipBtn.addEventListener("click", () => {
    isFlipped = !isFlipped;
    renderBoard();
    renderPlayerCards();
  });

  dom.promotionChoices.addEventListener("click", (e) => {
    const btn = e.target.closest(".promo-btn");
    if (!btn || !pendingPromotionMoves) return;
    const chosenType = btn.dataset.piece;
    const chosenMove = pendingPromotionMoves.find((m) => m.promotion === chosenType);
    pendingPromotionMoves = null;
    dom.promotionModal.classList.add("hidden");
    if (chosenMove) {
      commitMove(chosenMove);
    }
  });

  dom.gameoverUndoBtn.addEventListener("click", handleUndo);
  dom.gameoverNewBtn.addEventListener("click", startNewGame);

  // Initialize game on load
  startNewGame();
})();
