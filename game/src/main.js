// Flipfall Isles — bootstrap: renderer, sky, lights, the game, and the frame
// loop. `?shot=start|play|flip|win&seed=N` stages a screenshot scene instead
// of the title screen and sets window.__shotReady once it has rendered.
import { WORLD } from './config.js';
import { Game } from './game.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? WORLD.seed) || WORLD.seed;
const shot = params.get('shot');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.domElement.id = 'game';
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87bfe8);
scene.fog = new THREE.Fog(0x87bfe8, 70, 180);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 400);

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a7a45, 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2cf, 1.6);
sun.position.set(40, 70, 25);
scene.add(sun);
// A warm fill from below, so the sky isle's underside — where the player
// stands when gravity is flipped — is readable, not a mud flat.
const underglow = new THREE.DirectionalLight(0xffd9a0, 0.5);
underglow.position.set(10, -60, 10);
scene.add(underglow);

const game = new Game(renderer, scene, camera);
window.__game = game;

if (shot) {
  stageShot(shot, game);
  game.updateCamera();
  // Render a few frames so textures, sprites and the HUD settle, then signal.
  let frames = 0;
  const renderShots = () => {
    game.step(1 / 60);
    game.updateCamera();
    renderer.render(scene, camera);
    frames += 1;
    if (frames < 5) requestAnimationFrame(renderShots);
    else window.__shotReady = true;
  };
  requestAnimationFrame(renderShots);
} else {
  const clock = new THREE.Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    game.step(dt);
    game.updateCamera();
    renderer.render(scene, camera);
  };
  loop();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById('btn-start').addEventListener('click', () => game.start());
document.getElementById('btn-again').addEventListener('click', () => game.restart());
document.getElementById('btn-retry').addEventListener('click', () => game.restart());
