// Gerenciador central de músicas de fundo com fade-in suave e troca garantida entre cenas
export const MAIN_BGM_KEY = "bgm_main";
export const MAIN_BGM_PATH = "assets/audio/lnplusmusic-racing-racing-music-638969.mp3";

let activeMusicKey = null;
const knownMusicKeys = new Set([MAIN_BGM_KEY, "bgm_guaratuba", "bgm_curitiba", "bgm_maringa"]);

export function stopAllMusic(scene, exceptKey = null) {
  const playing = scene.sound.getAllPlaying ? scene.sound.getAllPlaying() : [];
  playing.forEach((s) => {
    if (s && s.key && s.key.startsWith("bgm_") && s.key !== exceptKey) {
      scene.tweens.killTweensOf(s);
      s.stop();
    }
  });

  if (scene.sound.getAll) {
    knownMusicKeys.forEach((k) => {
      if (k === exceptKey) return;
      scene.sound.getAll(k).forEach((s) => {
        scene.tweens.killTweensOf(s);
        if (s.isPlaying) s.stop();
      });
    });
  }

  if (!exceptKey) activeMusicKey = null;
}

export function playMusic(scene, key, targetVolume = 0.28, fadeInMs = 1500) {
  knownMusicKeys.add(key);
  // Sempre interrompe qualquer outra música de fundo primeiro
  stopAllMusic(scene, key);
  activeMusicKey = key;

  if (!scene.cache.audio.exists(key)) return;

  let track = scene.sound.get(key);
  if (!track) {
    track = scene.sound.add(key, { loop: true, volume: 0 });
  }

  // Se já está tocando a mesma música (ex: Splash -> Mapa ou Checkpoint), mantém sem reiniciar
  if (track.isPlaying) {
    return;
  }

  const startWithFade = () => {
    if (activeMusicKey !== key) return;
    if (track.isPlaying) return;

    const initialVol = fadeInMs > 0 ? 0 : targetVolume;
    track.play({ loop: true, volume: initialVol });

    if (fadeInMs > 0) {
      scene.tweens.killTweensOf(track);
      scene.tweens.add({
        targets: track,
        volume: targetVolume,
        duration: fadeInMs,
        ease: "Sine.easeOut",
      });
    }
  };

  if (scene.sound.locked) {
    scene.sound.once(Phaser.Sound.Events.UNLOCKED, startWithFade);
  } else {
    startWithFade();
  }
}

export function playMainMusic(scene, volume = 0.28, fadeInMs = 1400) {
  playMusic(scene, MAIN_BGM_KEY, volume, fadeInMs);
}

export function stopMainMusic(scene) {
  stopAllMusic(scene, null);
}
