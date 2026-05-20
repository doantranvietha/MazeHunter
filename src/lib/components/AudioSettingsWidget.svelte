<!-- AudioSettingsWidget.svelte
     Standalone audio controls panel.
     Import and use anywhere in the app without touching existing files.
-->
<script lang="ts">
  import { fade } from 'svelte/transition';
  import { audioManager } from '$lib/systems/audio-manager.js';

  let enabled     = $state(audioManager.getEnabled());
  let sfxVolume   = $state(audioManager.getSfxVolume());
  let musicVolume = $state(audioManager.getMusicVolume());

  function toggleEnabled() {
    enabled = !enabled;
    audioManager.setEnabled(enabled);
  }

  function onSfxChange(e: Event) {
    sfxVolume = +(e.target as HTMLInputElement).value;
    audioManager.setSfxVolume(sfxVolume);
  }

  function onMusicChange(e: Event) {
    musicVolume = +(e.target as HTMLInputElement).value;
    audioManager.setMusicVolume(musicVolume);
  }
</script>

<div class="audio-widget" aria-label="Audio Settings">
  <div class="aw-header">
    <span class="material-symbols-outlined aw-icon" aria-hidden="true">
      {enabled ? 'volume_up' : 'volume_off'}
    </span>
    <span class="aw-title">AUDIO</span>
    <button
      class="aw-toggle"
      class:aw-toggle--off={!enabled}
      onclick={toggleEnabled}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute audio' : 'Unmute audio'}
      id="audio-toggle-btn"
    >
      {enabled ? 'ON' : 'OFF'}
    </button>
  </div>

  {#if enabled}
    <div class="aw-sliders" transition:fade={{ duration: 150 }}>
      <label class="aw-row" for="sfx-slider">
        <span class="material-symbols-outlined aw-row-icon" aria-hidden="true">tune</span>
        <span class="aw-label">SFX</span>
        <input
          id="sfx-slider"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={sfxVolume}
          oninput={onSfxChange}
          class="aw-range"
          aria-label="SFX volume"
        />
        <span class="aw-val">{Math.round(sfxVolume * 100)}</span>
      </label>

      <label class="aw-row" for="music-slider">
        <span class="material-symbols-outlined aw-row-icon" aria-hidden="true">music_note</span>
        <span class="aw-label">BGM</span>
        <input
          id="music-slider"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={musicVolume}
          oninput={onMusicChange}
          class="aw-range"
          aria-label="Music volume"
        />
        <span class="aw-val">{Math.round(musicVolume * 100)}</span>
      </label>
    </div>
  {/if}
</div>

<style>
  .audio-widget {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 6px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-family: 'Outfit', sans-serif;
  }

  .aw-header {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .aw-icon {
    font-family: 'Material Symbols Outlined', sans-serif;
    font-size: 18px;
    line-height: 1;
    color: rgba(255, 255, 255, 0.5);
  }

  .aw-title {
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.16em;
    color: rgba(255, 255, 255, 0.5);
    flex: 1;
  }

  .aw-toggle {
    font-family: 'Outfit', sans-serif;
    font-size: 10px;
    font-weight: 900;
    letter-spacing: 0.12em;
    padding: 3px 10px;
    border-radius: 4px;
    cursor: pointer;
    border: 1px solid rgba(78, 222, 163, 0.5);
    background: rgba(78, 222, 163, 0.12);
    color: #4edea3;
    transition: background 0.15s, color 0.15s;
  }

  .aw-toggle:hover {
    background: rgba(78, 222, 163, 0.25);
  }

  .aw-toggle--off {
    border-color: rgba(255, 255, 255, 0.2);
    background: transparent;
    color: rgba(255, 255, 255, 0.35);
  }

  .aw-sliders {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .aw-row {
    display: grid;
    grid-template-columns: 20px 36px 1fr 28px;
    align-items: center;
    gap: 8px;
    cursor: pointer;
  }

  .aw-row-icon {
    font-family: 'Material Symbols Outlined', sans-serif;
    font-size: 15px;
    line-height: 1;
    color: rgba(255, 255, 255, 0.38);
  }

  .aw-label {
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.14em;
    color: rgba(255, 255, 255, 0.45);
  }

  .aw-range {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 3px;
    background: rgba(255, 255, 255, 0.15);
    border-radius: 99px;
    outline: none;
    cursor: pointer;
  }

  .aw-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #4edea3;
    box-shadow: 0 0 6px rgba(78, 222, 163, 0.6);
    cursor: pointer;
    transition: transform 0.1s;
  }

  .aw-range::-webkit-slider-thumb:hover {
    transform: scale(1.2);
  }

  .aw-range::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #4edea3;
    border: none;
    cursor: pointer;
  }

  .aw-val {
    font-size: 10px;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.4);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
