import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { SourceMovement } from './physics/source_movement.js';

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

// Replace the old player object with the new Source movement system
const sourceMovement = new SourceMovement(camera);

// Posição inicial da câmera/jogador
camera.position.y = 1.8;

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

    // Use the new Source movement system
    sourceMovement.update(deltaTime, keysPressed);

    // Update speed display
    const horizontalSpeed = sourceMovement.getHorizontalSpeed();
    speedDisplay.textContent = `Speed: ${horizontalSpeed.toFixed(1)}`;

    renderer.render(scene, camera);
}

// Ajusta a tela se a janela for redimensionada
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Inicia o jogo
animate();