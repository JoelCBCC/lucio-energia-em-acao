import { SoundFX } from "../audio/SoundFX.js";

// Inimigo patrulheiro (Curto-Circuito no chão ou Drone aéreo)
export class InimigoPatrulha extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, cfg) {
    const textureKey = cfg.tipo === "drone" ? "inimigo_drone" : "inimigo_curto";
    super(scene, cfg.x, cfg.y, textureKey);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.tipo = cfg.tipo;
    this.minX = cfg.minX;
    this.maxX = cfg.maxX;
    this.speed = cfg.speed || 100;
    this.hp = cfg.tipo === "drone" ? 2 : 2;
    this.baseY = cfg.y;

    this.body.setAllowGravity(cfg.tipo !== "drone");
    this.setVelocityX(this.speed);
    this.setDepth(12);
  }

  update(time) {
    if (!this.active) return;

    if (this.x <= this.minX) {
      this.setVelocityX(Math.abs(this.speed));
      this.setFlipX(false);
    } else if (this.x >= this.maxX) {
      this.setVelocityX(-Math.abs(this.speed));
      this.setFlipX(true);
    }

    if (this.tipo === "drone") {
      this.y = this.baseY + Math.sin(time * 0.005) * 18;
    } else {
      // Leve trepidar elétrico
      this.angle = Math.sin(time * 0.025) * 6;
    }
  }

  hit(damage = 1) {
    this.hp -= damage;
    SoundFX.hitEnemy();
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) {
      this.scene.spawnSparkBurst(this.x, this.y, 0x38d9ff);
      this.destroy();
      return true;
    }
    return false;
  }
}

// Boss: Transformador em Sobrecarga (4 estágios visuais de recuperação!)
export class BossTransformador extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, cfg) {
    const startKey = scene.textures.exists("boss_stage_0")
      ? "boss_stage_0"
      : "boss_transformador";
    super(scene, cfg.x, cfg.y + 84, startKey);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.scene = scene;
    this.nome = cfg.nome;
    this.maxHp = cfg.maxHp;
    this.hp = cfg.maxHp;
    this.engaged = false;
    this.defeated = false;
    this.nextAttackAt = 0;
    this.hasStageArt = scene.textures.exists("boss_stage_0");

    this.setOrigin(0.5, 1);
    if (this.hasStageArt) {
      this.setScale(1.65);
    }
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    if (this.hasStageArt) {
      this.body.setSize(124, 152);
      this.body.setOffset(33, 54);
    }
    this.setDepth(11);

    this.orbs = scene.physics.add.group({ allowGravity: false });

    // Sequência previsível estilo Nintendo (3 baixo, 3 cima, 2 baixo, 2 cima, 1 baixo, 1 cima)
    this.patternQueue = [
      { row: "low", delay: 850 },
      { row: "low", delay: 850 },
      { row: "low", delay: 1100 },
      { row: "high", delay: 800 },
      { row: "high", delay: 800 },
      { row: "high", delay: 1100 },
      { row: "low", delay: 800 },
      { row: "low", delay: 1000 },
      { row: "high", delay: 800 },
      { row: "high", delay: 1000 },
      { row: "low", delay: 850 },
      { row: "high", delay: 1500 },
    ];
    this.patternIndex = 0;
  }

  engage(time) {
    if (this.engaged || this.defeated) return;
    this.engaged = true;
    this.patternIndex = 0;
    // Tempo inicial seguro para o jogador observar o Boss antes do primeiro disparo
    this.nextAttackAt = time + 1500;
    this.scene.events.emit("boss-engaged", {
      nome: this.nome,
      hp: this.hp,
      maxHp: this.maxHp,
    });
  }

  update(time) {
    if (!this.active || this.defeated) return;

    // Vibração de sobrecarga
    this.x += Math.sin(time * 0.05) * 0.4;

    if (this.engaged && time >= this.nextAttackAt) {
      const step = this.patternQueue[this.patternIndex];
      this.firePatternOrb(step.row);
      this.nextAttackAt = time + step.delay;
      this.patternIndex = (this.patternIndex + 1) % this.patternQueue.length;
    }

    // Limpar descargas antigas (copia a lista antes de destruir para nao quebrar a iteracao do Phaser)
    this.orbs.getChildren().slice().forEach((orb) => {
      if (!orb || !orb.active) return;
      if (orb.x < this.x - 1050 || orb.y > 560 || orb.y < -60) {
        orb.destroy();
      }
    });
  }

  firePatternOrb(row) {
    // "low" = altura dos pés (pular por cima) | "high" = acima da cabeça (ficar parado no chão!)
    const orbY = row === "low" ? 446 : 352;
    const orb = this.orbs.create(this.x - 52, orbY, "orb_boss");
    if (!orb) return;

    orb.setVelocityX(-285);
    orb.setDepth(14);
    this.scene.cameras.main.shake(70, 0.003);
  }

  hit(damage = 1) {
    if (!this.engaged || this.defeated) return false;

    this.hp = Math.max(0, this.hp - damage);
    SoundFX.hitEnemy();

    if (this.hasStageArt) {
      const ratio = this.hp / Math.max(1, this.maxHp);
      const stage =
        this.hp <= 0 ? 3 : ratio <= 0.34 ? 2 : ratio <= 0.67 ? 1 : 0;
      const key = `boss_stage_${stage}`;
      if (this.scene.textures.exists(key)) {
        this.setTexture(key);
      }
    }

    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => {
      if (this.active) this.clearTint();
    });

    this.scene.events.emit("boss-hp-changed", this.hp, this.maxHp);

    if (this.hp <= 0) {
      this.defeated = true;
      this.orbs.clear(true, true);
      this.clearTint();
      if (!this.hasStageArt) {
        this.setTint(0x4dff9b); // Fallback se não houver arte
      }
      this.scene.spawnSparkBurst(this.x, this.y - 75, 0xffd84d, 28);
      return true;
    }
    return false;
  }
}
