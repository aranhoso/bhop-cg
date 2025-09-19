import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

// =============================================================================
// Cena e Configuração Básica
// =============================================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Cor de céu

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game-canvas'), antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

// Luzes para a cena
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(10, 20, 5);
scene.add(directionalLight);

// =============================================================================
// Estado e Física do Jogador
// =============================================================================

const player = {
    height: 1.8,
    velocity: new THREE.Vector3(0, 0, 0),
    isOnGround: false,
    // Constantes de física ajustadas para bhop
    gravity: 20.0,
    friction: 6.0,
    jumpStrength: 8.5,
    maxSpeedGround: 7.0,
    airAcceleration: 15.0,
    maxAirSpeed: 30.0,      // Velocidade máxima que pode ser ganha por frame no ar
    stopSpeed: 1.0         // Velocidade mínima antes do atrito parar completamente
};

// Posição inicial da câmera/jogador
camera.position.y = player.height;

// =============================================================================
// UI Elements
// =============================================================================

// Criar elemento de speed display
const speedDisplay = document.createElement('div');
speedDisplay.style.position = 'absolute';
speedDisplay.style.top = '20px';
speedDisplay.style.right = '20px';
speedDisplay.style.color = 'white';
speedDisplay.style.fontFamily = 'Arial, sans-serif';
speedDisplay.style.fontSize = '18px';
speedDisplay.style.fontWeight = 'bold';
speedDisplay.style.textShadow = '2px 2px 4px rgba(0,0,0,0.8)';
speedDisplay.style.zIndex = '1000';
speedDisplay.textContent = 'Speed: 0';
document.body.appendChild(speedDisplay);

// =============================================================================
// Controles e Inputs
// =============================================================================

const controls = new PointerLockControls(camera, renderer.domElement);
const keysPressed = {};

// Trava o cursor do mouse e inicia os controles quando o usuário clica na tela
document.body.addEventListener('click', () => {
    controls.lock();
});

document.addEventListener('keydown', (event) => {
    keysPressed[event.key.toLowerCase()] = true;
    // Permite pular com a roda do mouse (clássico do bhop)
    if (event.code === 'WheelUp' || event.code === 'WheelDown') {
       keysPressed[' '] = true; 
    }
});

document.addEventListener('keyup', (event) => {
    keysPressed[event.key.toLowerCase()] = false;
    if (event.code === 'WheelUp' || event.code === 'WheelDown') {
       keysPressed[' '] = false; 
    }
});

// Para capturar o scroll do mouse para o pulo
document.body.addEventListener('wheel', (event) => {
    if (event.deltaY < 0) { // Roda para cima
        keysPressed[' '] = true;
        // Reseta o estado após um instante para não pular continuamente
        setTimeout(() => keysPressed[' '] = false, 50);
    }
});


// =============================================================================
// Mundo do Jogo (Plataformas)
// =============================================================================

const worldObjects = [];

// Chão
const groundGeometry = new THREE.BoxGeometry(200, 1, 200);
const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
const ground = new THREE.Mesh(groundGeometry, groundMaterial);
ground.position.y = -1;
scene.add(ground);
worldObjects.push(ground);

// Plataformas de exemplo para a fase
const platformsData = [
    { x: 0, y: 0, z: -15, width: 10, depth: 10 },
    { x: 15, y: 2, z: -30, width: 10, depth: 10 },
    { x: 0, y: 4, z: -45, width: 10, depth: 10 }
];

platformsData.forEach(data => {
    const platformGeo = new THREE.BoxGeometry(data.width, 1, data.depth);
    const platformMat = new THREE.MeshStandardMaterial({ color: 0x00ff88 });
    const platform = new THREE.Mesh(platformGeo, platformMat);
    platform.position.set(data.x, data.y - 0.5, data.z);
    scene.add(platform);
    worldObjects.push(platform);
});

// =============================================================================
// Lógica Principal de Atualização (Game Loop)
// =============================================================================

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const deltaTime = clock.getDelta();

    updatePlayer(deltaTime);

    renderer.render(scene, camera);
}

function updatePlayer(deltaTime) {
    // 1. Obter direção de movimento do input
    const wishdir = getWishDirection();
    
    // 2. Lógica de movimento separada para chão e ar
    if (player.isOnGround) {
        groundMove(wishdir, deltaTime);
    } else {
        airMove(wishdir, deltaTime);
    }

    // 3. Aplicar gravidade
    player.velocity.y -= player.gravity * deltaTime;

    // 4. Mover o jogador com base na velocidade (aplicar diretamente na posição da câmera)
    camera.position.x += player.velocity.x * deltaTime;
    camera.position.z += player.velocity.z * deltaTime;
    camera.position.y += player.velocity.y * deltaTime;

    // 5. Lógica de colisão simples (chão e teto)
    if (camera.position.y < player.height) {
        camera.position.y = player.height;
        player.velocity.y = 0;
        player.isOnGround = true;
    } else {
        player.isOnGround = false;
    }

    // 6. Lógica de pulo
    if (keysPressed[' '] && player.isOnGround) {
        player.velocity.y = player.jumpStrength;
        player.isOnGround = false;
    }

    // 7. Atualizar display de velocidade
    const horizontalSpeed = Math.sqrt(player.velocity.x * player.velocity.x + player.velocity.z * player.velocity.z);
    speedDisplay.textContent = `Speed: ${horizontalSpeed.toFixed(1)}`;
}

function getWishDirection() {
    const direction = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();

    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    
    right.crossVectors(camera.up, forward).normalize();
    

    // comandos do teclado WASD
    if (keysPressed['w']) direction.add(forward);
    if (keysPressed['a']) direction.add(right);
    if (keysPressed['s']) direction.sub(forward);
    if (keysPressed['d']) direction.sub(right);

    return direction.normalize();
}

function groundMove(wishdir, deltaTime) {
    // Aplicar atrito melhorado
    const speed = Math.sqrt(player.velocity.x * player.velocity.x + player.velocity.z * player.velocity.z);
    
    if (speed > 0) {
        const drop = Math.max(speed, player.stopSpeed) * player.friction * deltaTime;
        const newSpeed = Math.max(0, speed - drop);
        const scale = newSpeed / speed;
        
        player.velocity.x *= scale;
        player.velocity.z *= scale;
    }

    // Aceleração no chão
    if (wishdir.length() > 0) {
        const currentSpeed = player.velocity.x * wishdir.x + player.velocity.z * wishdir.z;
        const addSpeed = player.maxSpeedGround - currentSpeed;
        
        if (addSpeed > 0) {
            const accelSpeed = Math.min(addSpeed, player.airAcceleration * player.maxSpeedGround * deltaTime);
            player.velocity.x += wishdir.x * accelSpeed;
            player.velocity.z += wishdir.z * accelSpeed;
        }
    }
}

function airMove(wishdir, deltaTime) {
    // Air strafing: permite mudanças de direção no ar
    if (wishdir.length() === 0) return;
    
    // Velocidade atual no plano horizontal
    const currentSpeed = Math.sqrt(player.velocity.x * player.velocity.x + player.velocity.z * player.velocity.z);
    
    // Projeta a velocidade atual na direção desejada
    const currentSpeedInWishdir = player.velocity.x * wishdir.x + player.velocity.z * wishdir.z;
    
    // Calcula quanto de velocidade podemos adicionar na direção desejada
    const addSpeed = player.maxAirSpeed - currentSpeedInWishdir;
    
    if (addSpeed > 0) {
        // Limita a aceleração baseada no tempo
        const accelSpeed = Math.min(addSpeed, player.airAcceleration * deltaTime);
        
        // Adiciona velocidade na direção desejada
        player.velocity.x += wishdir.x * accelSpeed;
        player.velocity.z += wishdir.z * accelSpeed;
    }
}


// Ajusta a tela se a janela for redimensionada
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Inicia o jogo
animate();