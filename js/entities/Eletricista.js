import { getCharacterData } from "../state/Character.js";
import { getDifficultyData } from "../state/Difficulty.js";
import { SoundFX } from "../audio/SoundFX.js";

export class Eletricista extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, clima) {
    super(scene, x, y, getCharacterData().base, 0);
    this.charData = getCharacterData();
    this.baseKey = this.charData.base;
    this.climbKey = this.charData.climb;
    this.ak = (n) => this.charData.prefix + n;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.scene = scene;
    this.clima = clima;

    // Personagem maior e mais expressivo (proporção estilo Super Mario Run)
    this.setScale(0.88);
    this.body.setSize(56, 98);
    this.body.setOffset(36, 26);
    this.setCollideWorldBounds(true);

    // Atributos
    this.maxHp = 5;
    this.hp = this.maxHp;
    this.facing = 1; // 1 = direita, -1 = esquerda
    this.onRamp = false;
    this.climbingLadder = null;
    this.invulnerableUntil = 0;
    this.lastShotAt = 0;
    this.shotCooldown = 260;

    // Sensação de pulo responsiva (coyote time + jump buffer)
    this.coyoteTimeMs = 110;
    this.lastOnGroundAt = 0;
    this.jumpBufferMs = 120;
    this.jumpPressedAt = -999;

    // Física progressiva sutil estilo Super Mario World (aceleração gradual + pulo proporcional)
    this.walkSpeed = 185;
    this.maxSpeed = 305;
    this.jumpMinVelocity = -315;
    this.jumpBoostUntil = 0;
    this.elNinoActive = false;
    if (clima && clima.pisoEscorregadio) {
      this.accel = 390;
      this.dragX = 460;
    } else {
      this.accel = 540;
      this.dragX = 1100;
    }
    this.body.setMaxVelocity(this.maxSpeed, 900);
    this.body.setDragX(this.dragX);

    // Animações usando os 3 frames limpos do spritesheet (0=idle, 1=run, 2=jump)
    if (!scene.anims.exists(this.ak("idle"))) {
      scene.anims.create({
        key: this.ak("idle"),
        frames: [{ key: this.baseKey, frame: 0 }],
        frameRate: 4,
      });
      scene.anims.create({
        key: this.ak("run"),
        frames: [
          { key: this.baseKey, frame: 1 },
          { key: this.baseKey, frame: 0 },
        ],
        frameRate: 9,
        repeat: -1,
      });
      scene.anims.create({
        key: this.ak("jump"),
        frames: [{ key: this.baseKey, frame: 2 }],
        frameRate: 4,
      });
    }
    if (!scene.anims.exists(this.ak("climb")) && scene.textures.exists(this.climbKey)) {
      scene.anims.create({
        key: this.ak("climb"),
        frames: [
          { key: this.climbKey, frame: 0 },
          { key: this.climbKey, frame: 1 },
          { key: this.climbKey, frame: 2 },
        ],
        frameRate: 8,
        repeat: -1,
      });
    }

    // Controles
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shootCtrl: Phaser.Input.Keyboard.KeyCodes.CTRL,
      shoot1: Phaser.Input.Keyboard.KeyCodes.X,
      shoot2: Phaser.Input.Keyboard.KeyCodes.J,
    });

    // Estado de controles virtuais (touch no celular)
    this.touch = {
      left: false,
      right: false,
      up: false,
      down: false,
      jumpDown: false,
      jumpJustPressed: false,
      shootJustPressed: false,
    };

    // Grupo de projéteis (pulsos isoladores estilo Mega Man)
    this.projectiles = scene.physics.add.group({
      allowGravity: false,
      maxSize: 10,
    });
  }

  startClimbing(ladder) {
    this.climbingLadder = ladder;
    this.body.setAllowGravity(false);
    this.setVelocity(0, 0);
    this.setAcceleration(0, 0);
    this.setFlipX(false);
    if (this.scene.anims.exists(this.ak("climb"))) {
      this.play(this.ak("climb"), true);
    }
  }

  stopClimbing(snapToTop = false) {
    const ladder = this.climbingLadder;
    this.climbingLadder = null;
    this.body.setAllowGravity(true);
    this.setTexture(this.baseKey, 0);
    this.play(this.ak("idle"), true);

    if (snapToTop && ladder) {
      // Coloca o Lúcio em pé exatamente em cima da cruzeta no topo do poste!
      const deltaY = ladder.topY - this.body.bottom - 2;
      this.x = ladder.topX;
      this.y += deltaY;
      this.body.y += deltaY;
      this.setVelocity(0, 0);
    }
  }

  update(time) {
    if (!this.active) return;

    // Modo subindo escada (Londrina, Cascavel e Foz do Iguaçu)
    if (this.climbingLadder) {
      const ladder = this.climbingLadder;
      const upDown = this.cursors.up.isDown || this.keys.up.isDown || this.touch.up;
      const downDown = this.cursors.down.isDown || this.keys.down.isDown || this.touch.down;

      // Mantém o Lúcio acompanhando a leve inclinação da escada até o topo do poste
      const progress = Phaser.Math.Clamp(
        (ladder.bottomY - this.body.bottom) / Math.max(1, ladder.bottomY - ladder.topY),
        0,
        1
      );
      this.x = Phaser.Math.Linear(ladder.x, ladder.topX, progress);
      this.setVelocityX(0);

      if (upDown) {
        this.setVelocityY(-185);
        if (this.scene.anims.exists(this.ak("climb"))) {
          this.anims.resume();
          this.play(this.ak("climb"), true);
        }
      } else if (downDown) {
        this.setVelocityY(165);
        if (this.scene.anims.exists(this.ak("climb"))) {
          this.anims.resume();
          this.play(this.ak("climb"), true);
        }
      } else {
        this.setVelocityY(0);
        if (this.anims.isPlaying) this.anims.pause();
      }

      // Chegou no topo do poste -> aparece em pé na cruzeta!
      if (this.body.bottom <= ladder.topY + 4) {
        this.stopClimbing(true);
        return;
      }

      // Desceu até o chão ou apertou Espaço para soltar
      if (
        (downDown && this.body.bottom >= ladder.bottomY - 2) ||
        Phaser.Input.Keyboard.JustDown(this.keys.space)
      ) {
        this.stopClimbing(false);
        return;
      }

      // Piscar se estiver invulnerável
      this.alpha = time < this.invulnerableUntil && Math.floor(time / 70) % 2 === 0 ? 0.35 : 1;
      return;
    }

    const onGround = this.body.blocked.down || this.body.touching.down || this.onRamp;
    if (onGround) {
      this.lastOnGroundAt = time;
    }

    // Movimento horizontal progressivo (começa andando e ganha embalo de corrida estilo Mario World!)
    const leftDown = this.cursors.left.isDown || this.keys.left.isDown || this.touch.left;
    const rightDown = this.cursors.right.isDown || this.keys.right.isDown || this.touch.right;
    const absVx = Math.abs(this.body.velocity.x);

    if (this.elNinoActive) {
      const wm = getDifficultyData().wind;
      this.body.setMaxVelocity(rightDown ? this.maxSpeed - 70 * wm : this.maxSpeed + 40 * wm, 900);
    } else {
      this.body.setMaxVelocity(this.maxSpeed, 900);
    }

    if (leftDown && !rightDown) {
      // Aceleração progressiva sutil: arranca firme andando e ganha embalo até maxSpeed
      const boostFactor = absVx > this.walkSpeed ? 0.82 : 1.0;
      this.setAccelerationX(-this.accel * boostFactor);
      this.facing = -1;
      this.setFlipX(true);
    } else if (rightDown && !leftDown) {
      const boostFactor = absVx > this.walkSpeed ? 0.82 : 1.0;
      const windResist = this.elNinoActive ? 1 - 0.22 * getDifficultyData().wind : 1;
      this.setAccelerationX(this.accel * boostFactor * windResist);
      this.facing = 1;
      this.setFlipX(false);
    } else {
      this.setAccelerationX(0);
      if (this.elNinoActive && onGround && this.body.velocity.x > -75 * getDifficultyData().wind) {
        this.body.velocity.x -= 8 * getDifficultyData().wind;
      }
    }

    // Vento da fase + Rajadas extras do El Niño (mais fortes no ar!)
    const baseWind = (this.clima && this.clima.ventoX) || 0;
    const elNinoWind = this.elNinoActive ? -145 * getDifficultyData().wind : 0;
    const totalWind = baseWind + elNinoWind;
    if (totalWind !== 0) {
      const factor = onGround ? 0.014 : 0.036;
      this.body.velocity.x += totalWind * factor;
    }

    // Buffer de pulo
    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      this.touch.jumpJustPressed;
    this.touch.jumpJustPressed = false;

    if (jumpJustPressed) {
      this.jumpPressedAt = time;
    }

    const canCoyoteJump = time - this.lastOnGroundAt <= this.coyoteTimeMs;
    const hasBufferedJump = time - this.jumpPressedAt <= this.jumpBufferMs;

    if (canCoyoteJump && hasBufferedJump) {
      // Pulo progressivo sutil: toque curto = pulinho ágil (~40px); segurar = até ~170px (postes de 212px seguem exigindo escada!)
      const speedBonus = Math.min(35, Math.abs(this.body.velocity.x) * 0.11);
      this.setVelocityY(this.jumpMinVelocity - speedBonus);
      this.jumpBoostUntil = time + 200;
      this.lastOnGroundAt = -999;
      this.jumpPressedAt = -999;
      SoundFX.jump();
    }

    // Pulo variável progressivo: segurar o botão dá sustentação suave; soltar cedo corta a subida
    const jumpHeld =
      this.cursors.up.isDown ||
      this.keys.up.isDown ||
      this.keys.space.isDown ||
      this.touch.jumpDown;

    if (jumpHeld && time < this.jumpBoostUntil && this.body.velocity.y < 0) {
      this.body.velocity.y = Math.max(-525, this.body.velocity.y - 14);
    } else if (!jumpHeld && this.body.velocity.y < -150) {
      this.jumpBoostUntil = 0;
      this.setVelocityY(this.body.velocity.y * 0.84);
    }

    // Disparo de pulso isolador (CTRL principal, X/J alternativos ou toque)
    const shootJustPressed =
      Phaser.Input.Keyboard.JustDown(this.keys.shootCtrl) ||
      Phaser.Input.Keyboard.JustDown(this.keys.shoot1) ||
      Phaser.Input.Keyboard.JustDown(this.keys.shoot2) ||
      this.touch.shootJustPressed;
    this.touch.shootJustPressed = false;

    if (shootJustPressed && time - this.lastShotAt >= this.shotCooldown) {
      this.firePulse(time);
    }

    // Animações (velocidade da corrida acompanha o embalo do personagem!)
    if (!onGround) {
      this.anims.timeScale = 1;
      this.play(this.ak("jump"), true);
    } else if (absVx > 25) {
      this.anims.timeScale = Phaser.Math.Clamp(absVx / 210, 0.75, 1.65);
      this.play(this.ak("run"), true);
    } else {
      this.anims.timeScale = 1;
      this.play(this.ak("idle"), true);
    }

    // Piscar durante invulnerabilidade
    if (time < this.invulnerableUntil) {
      this.alpha = Math.floor(time / 70) % 2 === 0 ? 0.35 : 1;
    } else {
      this.alpha = 1;
    }

    // Limpar projéteis que saíram muito longe da câmera (copia a lista antes de destruir)
    const cam = this.scene.cameras.main;
    this.projectiles.getChildren().slice().forEach((p) => {
      if (!p || !p.active) return;
      if (p.x < cam.scrollX - 60 || p.x > cam.scrollX + cam.width + 60) {
        p.destroy();
      }
    });
  }

  firePulse(time) {
    this.lastShotAt = time;
    const bolt = this.projectiles.create(
      this.x + this.facing * 42,
      this.y - 6,
      "pulso"
    );
    if (!bolt) return;

    bolt.setVelocityX(this.facing * 590);
    bolt.setDepth(15);
    bolt.setScale(1.25);
    SoundFX.shoot();
  }

  takeDamage(amount, knockbackX, time) {
    if (time < this.invulnerableUntil) return false;
    if (this.climbingLadder) {
      this.stopClimbing(false);
    }

    this.hp = Math.max(0, this.hp - amount);
    this.invulnerableUntil = time + 1250;
    const dir = knockbackX === 0 ? -this.facing : Math.sign(knockbackX);
    const kbX = dir * Math.min(115, Math.abs(knockbackX) || 115);
    this.setVelocity(kbX, -175);
    this.setTintFill(0xfff066);
    this.scene.time.delayedCall(120, () => {
      if (this.active) this.clearTint();
    });

    SoundFX.hurt();
    this.scene.events.emit("player-hp-changed", this.hp, this.maxHp);
    return true;
  }

  healFull() {
    this.hp = this.maxHp;
    this.scene.events.emit("player-hp-changed", this.hp, this.maxHp);
  }
}
