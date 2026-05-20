<!-- AudioController.svelte
     Invisible component. Subscribes to $gameState and $page to drive audioManager.
     Mounted once at layout level. Does NOT modify any game logic.
-->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/stores';
  import { gameState } from '$lib/stores/game-state.js';
  import { audioManager, type SfxName } from '$lib/systems/audio-manager.js';
  import { GamePhase, CellType } from '$lib/core/types.js';
  import type { GameState } from '$lib/core/types.js';

  // ── Internal state ───────────────────────────────────────────

  let prev: GameState | null = null;
  let currentPath = '';

  // ── Helpers ──────────────────────────────────────────────────

  function play(sfx: SfxName) {
    audioManager.playSfx(sfx);
  }

  // ── Route change handler ──────────────────────────────────────
  // Fired every time the SvelteKit route changes.
  // Responsible for: landing page music on load, and switching
  // back to menu music when the user navigates away from /game.

  function handleRouteChange(pathname: string) {
    const prevPath = currentPath;
    currentPath = pathname;

    const isHome  = pathname === '/';
    const wasHome = prevPath === '/';

    if (isHome) {
      // Navigated to (or started on) landing page → always play menu music
      audioManager.startMusic('menu');
    } else if (!isHome && wasHome) {
      // Navigated away from home (→ /game) — music is driven by gameState diff
      // Stop menu music so game music can take over cleanly
      audioManager.stopMusic();
    }
  }

  // ── Reactive diff — gameplay audio ───────────────────────────
  // Only fires SFX / biome music logic; route music is in handleRouteChange.

  function diff(next: GameState) {
    if (!prev) {
      // First emission: if we're already in-game (page reload on /game),
      // start the correct biome music immediately.
      prev = next;
      if (
        currentPath.startsWith('/game') &&
        (next.phase === GamePhase.PLAYING || next.phase === GamePhase.ROUND_INTRO)
      ) {
        audioManager.startMusic(next.currentBiome);
      }
      return;
    }

    const p = prev;
    prev = next;

    // ── Phase transitions ──────────────────────────────────────

    // Game started (MENU → ROUND_INTRO / PLAYING)
    if (
      p.phase === GamePhase.MENU &&
      (next.phase === GamePhase.ROUND_INTRO || next.phase === GamePhase.PLAYING)
    ) {
      audioManager.startMusic(next.currentBiome);
      play('round_intro');
      return;
    }

    // New round started (any → ROUND_INTRO)
    if (p.phase !== GamePhase.ROUND_INTRO && next.phase === GamePhase.ROUND_INTRO) {
      play('round_intro');
      if (p.currentBiome !== next.currentBiome) {
        audioManager.startMusic(next.currentBiome);
      }
      return;
    }

    // ROUND_INTRO → PLAYING
    if (p.phase === GamePhase.ROUND_INTRO && next.phase === GamePhase.PLAYING) {
      return; // nothing extra needed
    }

    // Game Over
    if (p.phase !== GamePhase.GAME_OVER && next.phase === GamePhase.GAME_OVER) {
      audioManager.stopMusic();
      play('game_over');
      return;
    }

    // Resumed from pause — restart music if it was lost
    if (p.phase === GamePhase.PAUSED && next.phase === GamePhase.PLAYING) {
      if (!audioManager.hasMusicPlaying()) {
        audioManager.startMusic(next.currentBiome);
      }
    }

    // Only check gameplay events while PLAYING
    if (next.phase !== GamePhase.PLAYING) return;

    // ── Lives lost ─────────────────────────────────────────────
    if (next.lives < p.lives) {
      play('hit');
    }

    // ── Enemy neutralised ──────────────────────────────────────
    if (
      next.score > p.score &&
      next.enemies.some((e, i) => {
        const pe = p.enemies[i];
        return pe && e.pos.row === 1 && e.pos.col === 1 && (pe.pos.row !== 1 || pe.pos.col !== 1);
      })
    ) {
      play('enemy_eat');
    }

    // ── Player moved ───────────────────────────────────────────
    if (
      next.player.pos.row !== p.player.pos.row ||
      next.player.pos.col !== p.player.pos.col
    ) {
      const cell = next.grid[next.player.pos.row]?.[next.player.pos.col];

      if (cell === CellType.MUD) {
        play('move_mud');
      } else if (
        cell === CellType.CONVEYOR_UP   ||
        cell === CellType.CONVEYOR_DOWN ||
        cell === CellType.CONVEYOR_LEFT ||
        cell === CellType.CONVEYOR_RIGHT
      ) {
        play('conveyor_boost');
      } else if (cell === CellType.STEALTH_NODE) {
        const prevCell = p.grid[p.player.pos.row]?.[p.player.pos.col];
        if (prevCell !== CellType.STEALTH_NODE) play('stealth_enter');
        else play('move');
      } else {
        play('move');
      }
    }

    // ── Pickups ────────────────────────────────────────────────

    // Crystal / power-up
    if (p.player.powerUpTimer === 0 && next.player.powerUpTimer > 0) {
      play('crystal_pickup');
    }
    // Power-up expired
    if (p.player.powerUpTimer > 0 && next.player.powerUpTimer === 0) {
      play('power_expire');
    }
    // Freeze clock
    if (p.player.freezeTimer === 0 && next.player.freezeTimer > 0) {
      play('freeze_pickup');
    }
    // Bomb acquired
    if (next.player.wallBombs > p.player.wallBombs) {
      play('bomb_pickup');
    }
    // Wall bomb used
    if (next.player.wallBombs < p.player.wallBombs && next.lives >= p.lives) {
      play('wall_bomb_use');
    }

    // ── Volatile detonation ────────────────────────────────────
    if (next.volatileHot.size > 0 && p.volatileHot.size === 0) {
      play('volatile_explode');
    }

    // ── AoE events ─────────────────────────────────────────────
    if (next.aoeEvents.length > p.aoeEvents.length) {
      play('aoe_warning');
    }
    const pDet = p.aoeEvents.filter(e => e.detonated).length;
    const nDet = next.aoeEvents.filter(e => e.detonated).length;
    if (nDet > pDet) play('aoe_explode');

    // ── Round complete ─────────────────────────────────────────
    if (next.wave > p.wave) {
      play('round_complete');
      if (next.currentBiome !== p.currentBiome) {
        audioManager.startMusic(next.currentBiome);
      }
    }
  }

  // ── Subscriptions ────────────────────────────────────────────

  let unsubState: () => void;
  let unsubPage:  () => void;

  onMount(() => {
    // Subscribe to page FIRST so currentPath is set before gameState diff runs
    unsubPage  = page.subscribe(p  => handleRouteChange(p.url.pathname));
    unsubState = gameState.subscribe(next => diff(next));

    // ── Browser autoplay policy fix ──────────────────────────────
    // Try to resume AudioContext immediately — works when browser permits autoplay
    // (localhost dev, or after user has previously interacted with the domain).
    // The subscriptions above have already called startMusic('menu'), which stored
    // _pendingBiome. Calling resumeAndStartPending() now will un-suspend the context
    // and start the music right away without waiting for a click.
    audioManager.resumeAndStartPending();

    // Hard fallback: any gesture will start music on strict-autoplay browsers.
    const wakeAudio = () => audioManager.resumeAndStartPending();
    document.addEventListener('click',      wakeAudio, { once: true });
    document.addEventListener('keydown',    wakeAudio, { once: true });
    document.addEventListener('touchstart', wakeAudio, { once: true, passive: true } as EventListenerOptions);
  });

  onDestroy(() => {
    unsubState?.();
    unsubPage?.();
    audioManager.stopMusic();
  });
</script>

<!-- No markup — purely behavioural -->
