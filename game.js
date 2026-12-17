
const startButton = document.getElementById("startButton");
const menuScreen = document.getElementById("menuScreen");
const gameScreen = document.getElementById("gameScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const restartButton = document.getElementById("restartButton");
const finalScoreText = document.getElementById("finalScore");

const canvas = document.getElementById("gameCanvas");
// GAMBAR KARAKTER SURVIVOR
const survivorImage = new Image();
survivorImage.src = "images/survivor.png";
const ammoText = document.getElementById("ammo");
// SISTEM AUDIO GAME
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
// SUARA GERAMAN ZOMBIE
const zombieGrowl = new Audio("audio/zombie_growl.mp3");
zombieGrowl.volume = 0.7;
// MENYIMPAN SUARA ZOMBIE YANG SEDANG DIPUTAR
let activeZombieSounds = [];

function playZombieSpawnSound() {
    zombieGrowl.currentTime = 0;
    zombieGrowl.play().catch(error => {
        console.log("Suara zombie gagal diputar:", error);
    });
}
// SUARA DETAK JANTUNG SAAT HP RENDAH
function playHeartbeatSound() {
    const now = audioContext.currentTime;

    function makeBeat(startTime, frequency, volume) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(frequency, startTime);
        oscillator.frequency.exponentialRampToValueAtTime(
            frequency * 0.65,
            startTime + 0.12
        );

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(
            volume,
            startTime + 0.025
        );
        gain.gain.exponentialRampToValueAtTime(
            0.0001,
            startTime + 0.16
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(startTime);
        oscillator.stop(startTime + 0.17);
    }

    makeBeat(now, 65, 0.25);
    makeBeat(now + 0.2, 55, 0.20);
}
// SUARA ZOMBIE MENYERANG PEMAIN
function playZombieAttackSound() {
    const attackSound = zombieGrowl.cloneNode();
    attackSound.volume = 0.3;

    activeZombieSounds.push(attackSound);

    attackSound.onended = () => {
        activeZombieSounds = activeZombieSounds.filter(
            sound => sound !== attackSound
        );
    };

    attackSound.play().catch(error => {
        console.log("Suara serangan zombie gagal:", error);
    });
}

function playSound(frequency, duration, type = "square", volume = 0.15) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}
// MUSIK LATAR HOROR
let horrorMusicTimer = null;
let horrorMusicPlaying = false;
function playHorrorMusic() {
    if (horrorMusicPlaying) return;

    horrorMusicPlaying = true;

    const drone1 = audioContext.createOscillator();
    const drone2 = audioContext.createOscillator();
    const drone3 = audioContext.createOscillator();

    const gain1 = audioContext.createGain();
    const gain2 = audioContext.createGain();
    const gain3 = audioContext.createGain();

    const filter = audioContext.createBiquadFilter();

    const now = audioContext.currentTime;

    drone1.type = "sawtooth";
    drone1.frequency.value = 65;

    drone2.type = "triangle";
    drone2.frequency.value = 68;

    drone3.type = "sine";
    drone3.frequency.value = 130;

    filter.type = "lowpass";
    filter.frequency.value = 500;

    gain1.gain.value = 0.16;
    gain2.gain.value = 0.10;
    gain3.gain.value = 0.05;
    drone1.connect(filter);
    drone2.connect(filter);
    drone3.connect(filter);

    filter.connect(gain1);
    gain1.connect(audioContext.destination);

    // Lapisan suara tambahan
    drone2.disconnect();
    drone2.connect(gain2);
    gain2.connect(audioContext.destination);

    drone3.disconnect();
    drone3.connect(gain3);
    gain3.connect(audioContext.destination);

    drone1.start(now);
    drone2.start(now);
    drone3.start(now);

    horrorMusicTimer = [drone1, drone2, drone3];
}



function stopHorrorMusic() {
    horrorMusicPlaying = false;

    if (Array.isArray(horrorMusicTimer)) {
        horrorMusicTimer.forEach(function (oscillator) {
            try {
                oscillator.stop();
            } catch (error) {
                // Oscillator sudah berhenti
            }
        });
    }

    horrorMusicTimer = null;
}

// SUARA TEMBAKAN
function playShootSound() {
    playSound(120, 0.12, "sawtooth", 0.12);
}

// SUARA RELOAD
function playReloadSound() {
    playSound(500, 0.1, "square", 0.1);
    setTimeout(() => playSound(300, 0.15, "square", 0.1), 250);
}




const ctx = canvas.getContext("2d");

const healthText = document.getElementById("health");
const scoreText = document.getElementById("score");
const waveText = document.getElementById("wave");

// DATA KARAKTER
const player = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 17,
    speed: 230,
    health: 100
};
// DATA MEDKIT
let medkits = [];
// DATA AMMO BOX
let ammoBoxes = [];
// DATA GRENADE
let grenades = [];
let grenadeCount = 3;

let keys = {};
let mouse = {
    x: canvas.width / 2,
    y: canvas.height / 2
};

let lastTime = 0;
let gameRunning = false;
// DATA ZOMBIE
let zombies = [];
let bullets = [];
let bloodEffects = [];
let bloodParticles = [];
let zombieDebris = [];
let screenShake = 0;
let screenShakeDuration = 0.2;
// EFEK LAYAR MERAH SAAT TERKENA SERANGAN
let redFlash = 0;
// EFEK DARAH SAAT HP PEMAIN RENDAH
let lowHealthEffect = 0;
// PENGATUR WAKTU DETAK JANTUNG
let heartbeatTimer = 0;
// SISTEM AMUNISI
let maxAmmo = 12;
let currentAmmo = 12;
let reserveAmmo = 60;
let isReloading = false;
let reloadTime = 1.5;
let reloadTimer = 0;
let zombieSpawnTimer = 0;
let zombieSpawnInterval = 2;
let currentWave = 1;
let zombiesKilled = 0;
let zombieAttackCooldown = 0;


function spawnZombie() {
    const side = Math.floor(Math.random() * 4);

    let x, y;

    if (side === 0) {
        x = Math.random() * canvas.width;
        y = 0;
    } else if (side === 1) {
        x = canvas.width;
        y = Math.random() * canvas.height;
    } else if (side === 2) {
        x = Math.random() * canvas.width;
        y = canvas.height;
    } else {
        x = 0;
        y = Math.random() * canvas.height;
    }

    zombies.push({
        x: x,
        y: y,
        radius: 16,
        speed: 65
    });
    playZombieSpawnSound();
}

// TOMBOL KEYBOARD
document.addEventListener("keydown", function (event) {
    keys[event.key.toLowerCase()] = true;

    // RELOAD DENGAN TOMBOL R
    if (event.key.toLowerCase() === "r") {
        if (!isReloading && currentAmmo < maxAmmo && reserveAmmo > 0) {
            isReloading = true;
            reloadTimer = reloadTime;

            playReloadSound();
        }
    }
    // MELEMPAR GRENADE DENGAN TOMBOL G 
    if (event.key.toLowerCase() === "g") {
        if (grenadeCount > 0) {
            const angle = Math.atan2(
                mouse.y - player.y,
                mouse.x - player.x
            );

            grenades.push({
                x: player.x,
                y: player.y,
                targetX: mouse.x,
                targetY: mouse.y,
                dx: Math.cos(angle),
                dy: Math.sin(angle),
                speed: 250,
                timer: 1.5,
                radius: 8
            });

            grenadeCount--;
        }
    }
});

document.addEventListener("keyup", function (event) {
    keys[event.key.toLowerCase()] = false;
});

// POSISI MOUSE
canvas.addEventListener("mousemove", function (event) {
    const rect = canvas.getBoundingClientRect();

    mouse.x = (event.clientX - rect.left) * canvas.width / rect.width;
    mouse.y = (event.clientY - rect.top) * canvas.height / rect.height;
});
// MENEMBAK DENGAN KLIK KIRI
canvas.addEventListener("click", function () {
    // CEK AMUNISI SEBELUM MENEMBAK
    if (isReloading || currentAmmo <= 0) {
        return;
    }

    currentAmmo--;
    playShootSound();
    const angle = Math.atan2(
        mouse.y - player.y,
        mouse.x - player.x
    );

    bullets.push({
        x: player.x,
        y: player.y,
        speed: 500,
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        radius: 5
    });
    console.log("Peluru ditembakkan:", bullets.length);
});
// TOMBOL MAIN ULANG
restartButton.addEventListener("click", function () {
    gameOverScreen.hidden = true;
    menuScreen.hidden = false;

    startButton.click();
});
// MEMULAI GAME
startButton.addEventListener("click", function () {
    menuScreen.hidden = true;
    gameScreen.hidden = false;

    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
    player.health = 100;
    // RESET AMUNISI
    currentAmmo = maxAmmo;
    reserveAmmo = 60;
    isReloading = false;
    reloadTimer = 0;
    updateAmmoDisplay();
    // RESET WAVE DAN ZOMBIE
    currentWave = 1;
    zombiesKilled = 0;
    zombieSpawnTimer = 0;
    zombieSpawnInterval = 2;

    zombies = [];
    bullets = [];
    ammoBoxes = [];
    grenades = [];
    grenadeCount = 3;

    waveText.textContent = currentWave;
    // MEMUNCULKAN 5 ZOMBIE
    zombies = [];

    for (let i = 0; i < 5; i++) {
        spawnZombie();
    }

    healthText.textContent = player.health;
    scoreText.textContent = "0";
    waveText.textContent = "1";

    gameRunning = true;
    // MULAI MUSIK HOROR
    audioContext.resume().then(() => {
        console.log("Audio berhasil diaktifkan");
        playHorrorMusic();


    }).catch((error) => {
        console.error("Audio gagal:", error);
    });
    lastTime = 0;

    requestAnimationFrame(gameLoop);
});

// MENGGAMBAR ARENA
function drawArena() {
    ctx.fillStyle = "#263b32";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Pola lantai
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
    // EFEK LAYAR MERAH
    if (redFlash > 0) {
        ctx.fillStyle = `rgba(255, 0, 0, ${redFlash * 0.3})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}
// EFEK DARAH MERAH DI TEPI LAYAR
function drawLowHealthEffect() {
    if (lowHealthEffect <= 0) return;

    const gradient = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        canvas.height * 0.2,
        canvas.width / 2,
        canvas.height / 2,
        canvas.height * 0.8
    );

    gradient.addColorStop(0, "rgba(120, 0, 0, 0)");
    gradient.addColorStop(1, `rgba(180, 0, 0, ${lowHealthEffect * 0.65})`);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// MENGGAMBAR KARAKTER
function drawPlayer() {
    // Arah pandangan karakter
    const angle = Math.atan2(
        mouse.y - player.y,
        mouse.x - player.x
    );

    // Bayangan karakter
    ctx.beginPath();
    ctx.arc(player.x, player.y + 5, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fill();

    // Badan karakter
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e0f2fe";
    ctx.stroke();

    // Arah senjata
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(angle);

    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(5, -5, 25, 10);

    ctx.restore();

    // Titik tengah karakter
    ctx.beginPath();
    ctx.arc(player.x, player.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
}
// MENGGAMBAR ZOMBIE
function drawZombies() {
    zombies.forEach(function (zombie) {
        ctx.beginPath();
        ctx.arc(
            zombie.x,
            zombie.y,
            zombie.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#65a30d";
        ctx.fill();

        ctx.lineWidth = 3;
        ctx.strokeStyle = "#d9f99d";
        ctx.stroke();

        // Mata zombie
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(zombie.x - 7, zombie.y - 5, 4, 4);
        ctx.fillRect(zombie.x + 3, zombie.y - 5, 4, 4);
    });
}
// MENGGAMBAR MEDKIT
function drawMedkits() {
    medkits.forEach(function (medkit) {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(medkit.x - 10, medkit.y - 10, 20, 20);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(medkit.x - 3, medkit.y - 7, 6, 14);
        ctx.fillRect(medkit.x - 7, medkit.y - 3, 14, 6);
    });
}
// MENGGAMBAR AMMO BOX
function drawAmmoBoxes() {
    ammoBoxes.forEach(function (box) {
        ctx.fillStyle = "#eab308";
        ctx.fillRect(box.x - 11, box.y - 9, 22, 18);

        ctx.fillStyle = "#713f12";
        ctx.fillRect(box.x - 2, box.y - 9, 4, 18);
        ctx.fillRect(box.x - 11, box.y - 2, 22, 4);
    });
}
// MENGGAMBAR GRENADE
function drawGrenades() {
    grenades.forEach(function (grenade) {
        ctx.beginPath();
        ctx.arc(grenade.x, grenade.y, grenade.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#15803d";
        ctx.fill();

        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 2;
        ctx.stroke();
    });
}
// MENAMPILKAN JUMLAH GRENADE
function drawGrenadeCount() {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "left";
    ctx.fillText("GRENADE: " + grenadeCount, 20, 90);
}
// MENGGAMBAR PELURU
function drawBullets() {
    bullets.forEach(function (bullet) {
        ctx.beginPath();
        ctx.arc(
            bullet.x,
            bullet.y,
            bullet.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#facc15";
        ctx.fill();
    });
}
// MENGGAMBAR EFEK DARAH
function drawBloodEffects() {
    bloodEffects.forEach(function (effect) {
        ctx.beginPath();
        ctx.arc(
            effect.x,
            effect.y,
            effect.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "rgba(220, 38, 38, " + effect.life + ")";
        ctx.fill();
    });
}
// MENGGAMBAR PERCIKAN DARAH
function drawBloodParticles() {
    bloodParticles.forEach(function (particle) {
        ctx.beginPath();

        ctx.arc(
            particle.x,
            particle.y,
            particle.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "rgba(220, 38, 38, " + particle.life + ")";
        ctx.fill();
    });
}
// MENGGAMBAR PECAHAN ZOMBIE
function drawZombieDebris() {
    zombieDebris.forEach(function (piece) {
        ctx.beginPath();

        ctx.arc(
            piece.x,
            piece.y,
            piece.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "rgba(34, 139, 34, " + piece.life + ")";
        ctx.fill();
    });
}
// MEMPERBARUI EFEK DARAH
function updateBloodEffects(deltaTime) {
    bloodEffects.forEach(function (effect) {
        effect.radius += 10 * deltaTime;
        effect.life = (effect.life || 1) - deltaTime;
    });

    bloodEffects = bloodEffects.filter(function (effect) {
        return effect.life > 0;
    });
}
// MEMPERBARUI PERCIKAN DARAH
function updateBloodParticles(deltaTime) {
    bloodParticles.forEach(function (particle) {
        particle.x += particle.dx * particle.speed * deltaTime;
        particle.y += particle.dy * particle.speed * deltaTime;

        particle.life -= deltaTime;
    });

    bloodParticles = bloodParticles.filter(function (particle) {
        return particle.life > 0;
    });
}
// MEMPERBARUI PECAHAN ZOMBIE
function updateZombieDebris(deltaTime) {
    zombieDebris.forEach(function (piece) {
        piece.x += piece.dx * piece.speed * deltaTime;
        piece.y += piece.dy * piece.speed * deltaTime;

        piece.speed *= 0.98;
        piece.life -= deltaTime;
    });

    zombieDebris = zombieDebris.filter(function (piece) {
        return piece.life > 0;
    });
}
// MEMPERBARUI EFEK SCREEN SHAKE
function updateScreenShake(deltaTime) {
    if (screenShake > 0) {
        screenShake -= (8 / screenShakeDuration) * deltaTime;

        if (screenShake < 0) {
            screenShake = 0;
        }
    }
}
// MENGGERAKKAN PELURU
function updateBullets(deltaTime) {
    bullets.forEach(function (bullet) {
        bullet.x += bullet.dx * bullet.speed * deltaTime;
        bullet.y += bullet.dy * bullet.speed * deltaTime;
    });


    // Menghapus peluru yang keluar arena
    bullets = bullets.filter(function (bullet) {
        return (
            bullet.x >= 0 &&
            bullet.x <= canvas.width &&
            bullet.y >= 0 &&
            bullet.y <= canvas.height
        );
    });
}
// PELURU MENGENAI ZOMBIE
function checkBulletCollision() {
    bullets.forEach(function (bullet) {
        zombies.forEach(function (zombie) {
            const distance = Math.hypot(
                bullet.x - zombie.x,
                bullet.y - zombie.y
            );

            if (distance < bullet.radius + zombie.radius) {
                zombie.dead = true;
                bullet.dead = true;
                // PELUANG MEDKIT MUNCUL 30%
                if (Math.random() < 0.3) {
                    medkits.push({
                        x: zombie.x,
                        y: zombie.y,
                        radius: 12
                    });
                }
                // PELUANG AMMO BOX MUNCUL 30%
                if (Math.random() < 0.3) {
                    ammoBoxes.push({
                        x: zombie.x,
                        y: zombie.y,
                        radius: 12
                    });
                }
                // MENGAKTIFKAN SCREEN SHAKE
                screenShake = 8;
                // MEMUNCULKAN PECAHAN ZOMBIE
                for (let i = 0; i < 6; i++) {
                    let angle = Math.random() * Math.PI * 2;

                    zombieDebris.push({
                        x: zombie.x,
                        y: zombie.y,
                        dx: Math.cos(angle),
                        dy: Math.sin(angle),
                        speed: 120 + Math.random() * 180,
                        life: 0.6 + Math.random() * 0.5,
                        radius: 4 + Math.random() * 4
                    });
                }

                // MEMUNCULKAN EFEK DARAH
                bloodEffects.push({
                    x: zombie.x,
                    y: zombie.y,
                    radius: 18
                });
                // MEMUNCULKAN PERCIKAN DARAH
                for (let i = 0; i < 8; i++) {
                    let angle = Math.random() * Math.PI * 2;

                    bloodParticles.push({
                        x: zombie.x,
                        y: zombie.y,
                        dx: Math.cos(angle),
                        dy: Math.sin(angle),
                        speed: 100 + Math.random() * 150,
                        life: 0.5 + Math.random() * 0.5,
                        radius: 2 + Math.random() * 3
                    });
                }
            }
        });
    });

    const killed = zombies.filter(function (zombie) {
        return zombie.dead;
    }).length;

    if (killed > 0) {
        scoreText.textContent =
            Number(scoreText.textContent) + killed;

        zombiesKilled += killed;
    }
    // NAIKKAN WAVE SETIAP 10 ZOMBIE
    if (zombiesKilled >= currentWave * 10) {
        currentWave++;
        waveText.textContent = currentWave;

        // Zombie menjadi lebih cepat
        zombies.forEach(function (zombie) {
            zombie.speed += 10;
        });

        // Kemunculan zombie semakin cepat
        zombieSpawnInterval = Math.max(
            0.5,
            zombieSpawnInterval - 0.2
        );
    }

    zombies = zombies.filter(function (zombie) {
        return !zombie.dead;
    });

    bullets = bullets.filter(function (bullet) {
        return !bullet.dead;
    });
}

// ZOMBIE MENGEJAR PEMAIN
function updateZombies(deltaTime) {
    zombieAttackCooldown -= deltaTime;
    zombies.forEach(function (zombie) {
        const dx = player.x - zombie.x;
        const dy = player.y - zombie.y;

        const distance = Math.hypot(dx, dy);

        if (distance > 0) {
            zombie.x += (dx / distance) * zombie.speed * deltaTime;
            zombie.y += (dy / distance) * zombie.speed * deltaTime;
        }

        // Zombie menyerang pemain
        if (distance < player.radius + zombie.radius) {
            player.health -= 15 * deltaTime;
            healthText.textContent = Math.max(0, Math.ceil(player.health));

            if (zombieAttackCooldown <= 0) {
                playZombieAttackSound();
                zombieAttackCooldown = 2;
                redFlash = 1;
            }
        }

    });
    // CEK HP PEMAIN
    if (player.health <= 0) {
        player.health = 0;
        healthText.textContent = 0;
        endGame();
    }
}
// MENGAMBIL MEDKIT
function updateMedkits() {
    medkits = medkits.filter(function (medkit) {
        const distance = Math.hypot(
            player.x - medkit.x,
            player.y - medkit.y
        );

        if (distance < player.radius + medkit.radius) {
            player.health = Math.min(100, player.health + 30);
            healthText.textContent = Math.ceil(player.health);
            return false;
        }

        return true;
    });
}
// MENGAMBIL AMMO BOX
function updateAmmoBoxes() {
    ammoBoxes = ammoBoxes.filter(function (box) {
        const distance = Math.hypot(
            player.x - box.x,
            player.y - box.y
        );

        if (distance < player.radius + box.radius) {
            reserveAmmo += 24;
            updateAmmoDisplay();
            return false;
        }

        return true;
    });
}
// UPDATE GRENADE
function updateGrenades(deltaTime) {
    grenades.forEach(function (grenade) {
        const distance = Math.hypot(
            grenade.targetX - grenade.x,
            grenade.targetY - grenade.y
        );

        const moveDistance = grenade.speed * deltaTime;

        if (distance <= moveDistance) {
            grenade.x = grenade.targetX;
            grenade.y = grenade.targetY;
        } else {
            grenade.x += (grenade.targetX - grenade.x) / distance * moveDistance;
            grenade.y += (grenade.targetY - grenade.y) / distance * moveDistance;
        }
        grenade.timer -= deltaTime;

        if (grenade.timer <= 0) {
            const explosionRadius = 120;

            zombies.forEach(function (zombie) {
                const distance = Math.hypot(
                    grenade.x - zombie.x,
                    grenade.y - zombie.y
                );

                if (distance < explosionRadius + zombie.radius) {
                    zombie.dead = true;
                }
            });

            grenade.dead = true;
            screenShake = 15;
        }
    });

    grenades = grenades.filter(function (grenade) {
        return !grenade.dead;
    });
}
// GERAKAN KARAKTER
function updatePlayer(deltaTime) {
    let moveX = 0;
    let moveY = 0;

    if (keys["w"] || keys["arrowup"]) moveY -= 1;
    if (keys["s"] || keys["arrowdown"]) moveY += 1;
    if (keys["a"] || keys["arrowleft"]) moveX -= 1;
    if (keys["d"] || keys["arrowright"]) moveX += 1;

    // Agar gerakan diagonal tidak lebih cepat
    const length = Math.hypot(moveX, moveY);

    if (length > 0) {
        moveX /= length;
        moveY /= length;
    }

    player.x += moveX * player.speed * deltaTime;
    player.y += moveY * player.speed * deltaTime;

    // Batas arena
    player.x = Math.max(
        player.radius,
        Math.min(canvas.width - player.radius, player.x)
    );

    player.y = Math.max(
        player.radius,
        Math.min(canvas.height - player.radius, player.y)
    );
}
// FUNGSI GAME OVER
function endGame() {
    gameRunning = false;

    // HENTIKAN SUARA ZOMBIE UTAMA
    zombieGrowl.pause();
    zombieGrowl.currentTime = 0;

    // HENTIKAN SEMUA SUARA ZOMBIE KLONING
    activeZombieSounds.forEach(sound => {
        sound.pause();
        sound.currentTime = 0;
    });

    activeZombieSounds = [];

    // HENTIKAN MUSIK
    stopHorrorMusic();

    finalScoreText.textContent = scoreText.textContent;

    gameScreen.hidden = true;
    gameOverScreen.hidden = false;
}
// GAME LOOP
// PROSES PENGISIAN PELURU
function updateReload(deltaTime) {
    if (!isReloading) {
        return;
    }

    reloadTimer -= deltaTime;

    if (reloadTimer <= 0) {
        const neededAmmo = maxAmmo - currentAmmo;
        const ammoToLoad = Math.min(neededAmmo, reserveAmmo);

        currentAmmo += ammoToLoad;
        reserveAmmo -= ammoToLoad;

        isReloading = false;
    }
}
// UPDATE TAMPILAN JUMLAH PELURU
function updateAmmoDisplay() {
    ammoText.textContent = currentAmmo + " / " + reserveAmmo;

    if (isReloading) {
        ammoText.textContent = "RELOADING...";
    }
}
function gameLoop(timestamp) {
    if (!gameRunning) return;

    if (lastTime === 0) lastTime = timestamp;

    const deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    updatePlayer(deltaTime);
    // EFEK DARAH BERDASARKAN SISA HP
    if (player.health <= 30) {
        lowHealthEffect = Math.min(1, lowHealthEffect + deltaTime * 1.5);
    } else {
        lowHealthEffect = Math.max(0, lowHealthEffect - deltaTime * 1.5);
    }
    // DETAK JANTUNG SAAT HP RENDAH
    if (player.health <= 30 && player.health > 0) {
        console.log("HP RENDAH - DETAK JANTUNG AKTIF");
        heartbeatTimer -= deltaTime;

        if (heartbeatTimer <= 0) {
            playHeartbeatSound();

            heartbeatTimer = Math.max(0.3, (player.health / 30) * 0.7);
        }
    } else {
        heartbeatTimer = 0;
    }
    updateZombies(deltaTime);
    updateMedkits();
    updateAmmoBoxes();
    updateGrenades(deltaTime);
    // MEMUDARKAN EFEK LAYAR MERAH
    if (redFlash > 0) {
        redFlash = Math.max(0, redFlash - deltaTime * 2.5);
    }

    updateBullets(deltaTime);
    checkBulletCollision();
    updateBloodEffects(deltaTime);
    updateBloodParticles(deltaTime);
    updateZombieDebris(deltaTime);
    updateScreenShake(deltaTime);
    updateReload(deltaTime);
    updateAmmoDisplay();
    // MEMUNCULKAN ZOMBIE OTOMATIS
    zombieSpawnTimer += deltaTime;

    if (zombieSpawnTimer >= zombieSpawnInterval) {
        spawnZombie();
        zombieSpawnTimer = 0;
    }

    // MENGGAMBAR ARENA DENGAN EFEK SCREEN SHAKE
    ctx.save();

    if (screenShake > 0) {
        let shakeX = (Math.random() - 0.5) * screenShake;
        let shakeY = (Math.random() - 0.5) * screenShake;

        ctx.translate(shakeX, shakeY);
    }

    drawArena();
    drawBloodEffects();
    drawBloodParticles();
    drawZombieDebris();
    drawZombies();
    drawMedkits();
    drawAmmoBoxes();
    drawGrenades();
    drawGrenadeCount();
    drawBullets();
    drawPlayer();
    drawLowHealthEffect();

    ctx.restore();
    requestAnimationFrame(gameLoop);
}
