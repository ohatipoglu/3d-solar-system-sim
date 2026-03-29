import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// UI Elementlerini başta bir kere seç
const DOMElements = {
    loader: document.getElementById('loader'),
    canvasContainer: document.getElementById('canvas-container'),
    uiTime: document.getElementById('ui-time'),
    uiDate: document.getElementById('ui-date'),
    uiSeason: document.getElementById('ui-season'),
    uiMoonPhase: document.getElementById('ui-moonphase'),
    uiDistSun: document.getElementById('ui-dist-sun'),
    uiDistMoon: document.getElementById('ui-dist-moon'),
    statusBadge: document.getElementById('status-badge'),
    datePicker: document.getElementById('date-picker'),
    timePicker: document.getElementById('time-picker'),
    btnNow: document.getElementById('btn-now'),
    btnPlayPause: document.getElementById('btn-playpause'),
    speedSlider: document.getElementById('speed-slider'),
    speedDisplay: document.getElementById('speed-display'),
    btnScaleMode: document.getElementById('btn-scale-mode'),
    btnGridToggle: document.getElementById('btn-grid-toggle'),
};

const CONFIG = {
    startTime: new Date('2026-03-28T13:10:24Z').getTime(),
    realPhysicalScale: false,
    gridVisible: false,
    isPaused: false,
    speedMultiplier: 1,
    axialTilt: 23.44 * (Math.PI / 180),
    
    PHYSICS: {
        earthRadius: 1,
        moonRadius: 0.272,
        sunRadius: 109.2,
        earthOrbitRadius: 23455,
        moonOrbitRadius: 60.3,
        earthOrbitPeriod: 365.25 * 24 * 3600,
        moonOrbitPeriod: 27.32 * 24 * 3600,
        earthRotationPeriod: 23.93 * 3600,
        moonRotationPeriod: 27.32 * 24 * 3600
    },
    
    VISUAL: {
        earthRadius: 2.0,
        moonRadius: 0.5,
        sunRadius: 6.0,
        earthOrbitRadius: 150.0,
        moonOrbitRadius: 12.0
    }
};

const TEX_URLS = {
    earthMap: './textures/earth-blue-marble.jpg',
    earthBump: './textures/earth-topology.png',
    earthWater: './textures/earth-water.png',
    earthClouds: './textures/2k_earth_clouds.jpg',
    moonMap: './textures/moon_1024.jpg',
    sunMap: './textures/2k_sun.jpg',
    starfield: './textures/dark-s_px.jpg'
};

let simTime = Date.now();
let lastRealTime = performance.now();
let currentTarget = 'earth';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020205);
scene.fog = new THREE.FogExp2(0x020205, 0.000001);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, logarithmicDepthBuffer: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
DOMElements.canvasContainer.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxDistance = 50000;
controls.minDistance = 2.5;

const textureLoader = new THREE.TextureLoader();
const loadTexture = (url, isColorMap = true) => {
    return textureLoader.load(url, 
        (tex) => { if(isColorMap) tex.colorSpace = THREE.SRGBColorSpace; },
        undefined,
        (err) => console.warn("Kaplama yüklenemedi (Texture load failed):", url)
    );
};

const textures = {
    earth: loadTexture(TEX_URLS.earthMap),
    bump: loadTexture(TEX_URLS.earthBump, false),
    waterMap: loadTexture(TEX_URLS.earthWater, false),
    clouds: loadTexture(TEX_URLS.earthClouds, false)
};

const solarSystem = new THREE.Group();
scene.add(solarSystem);

const sunGeo = new THREE.SphereGeometry(1, 64, 64);
const sunMat = new THREE.MeshStandardMaterial({ 
    color: 0xffaa00,
    emissive: 0xffaa00,
    emissiveIntensity: 0.8,
    map: loadTexture(TEX_URLS.sunMap),
    emissiveMap: loadTexture(TEX_URLS.sunMap)
});
const sunMesh = new THREE.Mesh(sunGeo, sunMat);
solarSystem.add(sunMesh);

const sunLight = new THREE.PointLight(0xffffee, 3, 0, 0);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 30000;
sunLight.shadow.bias = -0.0005;
sunMesh.add(sunLight);

const ambientLight = new THREE.AmbientLight(0x222233, 0.15);
scene.add(ambientLight);

const glowCanvas = document.createElement('canvas');
glowCanvas.width = 256; glowCanvas.height = 256;
const ctx = glowCanvas.getContext('2d');
const gradient = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
gradient.addColorStop(0, 'rgba(255, 230, 150, 1)');
gradient.addColorStop(0.2, 'rgba(255, 180, 50, 0.4)');
gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 256, 256);
const glowTex = new THREE.CanvasTexture(glowCanvas);
const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffddaa, transparent: true, blending: THREE.AdditiveBlending });
const sunCorona = new THREE.Sprite(glowMat);
sunMesh.add(sunCorona);

const earthSystem = new THREE.Group();
solarSystem.add(earthSystem);

const earthPivot = new THREE.Group();
earthPivot.rotation.z = CONFIG.axialTilt;
earthSystem.add(earthPivot);

const earthGeo = new THREE.SphereGeometry(1, 64, 64);
const earthMat = new THREE.MeshPhongMaterial({
    map: textures.earth,
    bumpMap: textures.bump,
    bumpScale: 0.02,
    specularMap: textures.waterMap,
    specular: new THREE.Color('grey'),
    shininess: 30
});
if(!earthMat.map) earthMat.color.setHex(0x2233ff);
const earthMesh = new THREE.Mesh(earthGeo, earthMat);
earthMesh.castShadow = true;
earthMesh.receiveShadow = true;
earthPivot.add(earthMesh);

const cloudGeo = new THREE.SphereGeometry(1.015, 64, 64);
const cloudMat = new THREE.MeshPhongMaterial({
    map: textures.clouds,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
});
const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
earthPivot.add(cloudMesh);

const atmosMat = new THREE.MeshBasicMaterial({ color: 0x4da8da, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, side: THREE.BackSide });
const atmosMesh = new THREE.Mesh(new THREE.SphereGeometry(1.04, 32, 32), atmosMat);
earthSystem.add(atmosMesh);

const moonSystem = new THREE.Group();
earthSystem.add(moonSystem);

const moonGeo = new THREE.SphereGeometry(1, 64, 64);
const moonMat = new THREE.MeshStandardMaterial({
    map: loadTexture(TEX_URLS.moonMap),
    roughness: 0.8,
    metalness: 0.0
});
const moonMesh = new THREE.Mesh(moonGeo, moonMat);
moonMesh.castShadow = true;
moonMesh.receiveShadow = true;
moonSystem.add(moonMesh);

const createStarfield = () => {
    const starsGeo = new THREE.BufferGeometry();
    const starsCount = 5000;
    const posArray = new Float32Array(starsCount * 3);
    const colorArray = new Float32Array(starsCount * 3);
    
    for(let i = 0; i < starsCount * 3; i+=3) {
        const r = 30000 + Math.random() * 20000;
        const theta = 2 * Math.PI * Math.random();
        const phi = Math.acos(2 * Math.random() - 1);
        
        posArray[i] = r * Math.sin(phi) * Math.cos(theta);
        posArray[i+1] = r * Math.sin(phi) * Math.sin(theta);
        posArray[i+2] = r * Math.cos(phi);
        
        const starType = Math.random();
        let c = new THREE.Color(0xffffff);
        if(starType > 0.9) c.setHex(0xaaaaff);
        else if(starType > 0.8) c.setHex(0xffddaa);
        else c.setHex(0xffffff);
        
        colorArray[i] = c.r; colorArray[i+1] = c.g; colorArray[i+2] = c.b;
    }
    starsGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    starsGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
    const starsMat = new THREE.PointsMaterial({ size: 120, vertexColors: true, transparent: true, opacity: 0.8, sizeAttenuation: true });
    const starMesh = new THREE.Points(starsGeo, starsMat);
    scene.add(starMesh);
};
createStarfield();

const gridHelper = new THREE.GridHelper(1000, 100, 0x4da8da, 0x222233);
gridHelper.material.opacity = 0.2;
gridHelper.material.transparent = true;
gridHelper.visible = CONFIG.gridVisible;
scene.add(gridHelper);

const earthOrbitCurve = new THREE.EllipseCurve(0, 0, 1, 1, 0, 2 * Math.PI, false, 0);
const earthOrbitGeo = new THREE.BufferGeometry().setFromPoints(earthOrbitCurve.getPoints(256));
earthOrbitGeo.rotateX(Math.PI / 2);
const earthOrbitMat = new THREE.LineBasicMaterial({ color: 0x4da8da, transparent: true, opacity: 0.3 });
const earthOrbitLine = new THREE.Line(earthOrbitGeo, earthOrbitMat);
scene.add(earthOrbitLine);

const moonOrbitCurve = new THREE.EllipseCurve(0, 0, 1, 1, 0, 2 * Math.PI, false, 0);
const moonOrbitGeo = new THREE.BufferGeometry().setFromPoints(moonOrbitCurve.getPoints(128));
moonOrbitGeo.rotateX(Math.PI / 2);
const moonOrbitMat = new THREE.LineBasicMaterial({ color: 0xaaaaaa, transparent: true, opacity: 0.3 });
const moonOrbitLine = new THREE.Line(moonOrbitGeo, moonOrbitMat);
earthSystem.add(moonOrbitLine);

function updateScales() {
    const S = CONFIG.realPhysicalScale ? CONFIG.PHYSICS : CONFIG.VISUAL;
    
    sunMesh.scale.setScalar(S.sunRadius);
    sunCorona.scale.setScalar(S.sunRadius * 2.2);
    earthMesh.scale.setScalar(S.earthRadius);
    cloudMesh.scale.setScalar(S.earthRadius * 1.015);
    atmosMesh.scale.setScalar(S.earthRadius * 1.04);
    moonMesh.scale.setScalar(S.moonRadius);
    
    earthOrbitLine.scale.set(S.earthOrbitRadius, 1, S.earthOrbitRadius);
    moonOrbitLine.scale.set(S.moonOrbitRadius, 1, S.moonOrbitRadius);
    moonOrbitLine.rotation.z = 5.14 * (Math.PI / 180);

    if(CONFIG.realPhysicalScale) {
        controls.minDistance = S.earthRadius * 1.5;
        camera.far = 1000000;
    } else {
        controls.minDistance = S.earthRadius * 1.5;
        camera.far = 20000;
    }
    camera.updateProjectionMatrix();
}

function calculatePositions(timeSec) {
    const S = CONFIG.realPhysicalScale ? CONFIG.PHYSICS : CONFIG.VISUAL;
    
    const earthAngle = (timeSec / CONFIG.PHYSICS.earthOrbitPeriod) * Math.PI * 2;
    earthSystem.position.x = Math.cos(earthAngle) * S.earthOrbitRadius;
    earthSystem.position.z = Math.sin(earthAngle) * S.earthOrbitRadius;
    
    const earthRotAngle = (timeSec / CONFIG.PHYSICS.earthRotationPeriod) * Math.PI * 2;
    earthMesh.rotation.y = earthRotAngle;
    cloudMesh.rotation.y = earthRotAngle * 1.1;
    
    const moonAngle = (timeSec / CONFIG.PHYSICS.moonOrbitPeriod) * Math.PI * 2;
    const moonInc = 5.14 * (Math.PI / 180);
    moonSystem.position.x = Math.cos(moonAngle) * S.moonOrbitRadius;
    moonSystem.position.y = Math.sin(moonAngle) * Math.sin(moonInc) * S.moonOrbitRadius;
    moonSystem.position.z = Math.sin(moonAngle) * Math.cos(moonInc) * S.moonOrbitRadius;
    
    moonMesh.rotation.y = moonAngle + Math.PI;
    
    return { earthAngle, moonAngle };
}

function updateUI(dateObj, angles) {
    const utcString = dateObj.toUTCString().replace('GMT', 'UTC');
    const localString = dateObj.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'long', timeStyle: 'medium' }) + ' (TSİ)';
    DOMElements.uiTime.textContent = localString;
    DOMElements.uiDate.textContent = utcString;
    
    let normalizedAngle = (angles.earthAngle % (Math.PI * 2));
    if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;
    const deg = normalizedAngle * (180 / Math.PI);
    
    let season = "Kış"; let seasonEmoji = "❄️";
    if (deg >= 0 && deg < 90) { season = "İlkbahar"; seasonEmoji = "🌸"; }
    else if (deg >= 90 && deg < 180) { season = "Yaz"; seasonEmoji = "☀️"; }
    else if (deg >= 180 && deg < 270) { season = "Sonbahar"; seasonEmoji = "🍂"; }
    
    DOMElements.uiSeason.innerHTML = `${seasonEmoji} ${season}`;
    
    let phaseAngle = (angles.moonAngle - angles.earthAngle) % (Math.PI * 2);
    if (phaseAngle < 0) phaseAngle += Math.PI * 2;
    const phaseDeg = phaseAngle * (180 / Math.PI);
    
    let phaseName = ""; let phaseEmoji = "";
    if (phaseDeg < 22.5 || phaseDeg >= 337.5) { phaseName = "Yeni Ay"; phaseEmoji = "🌑"; }
    else if (phaseDeg < 67.5) { phaseName = "Hilal"; phaseEmoji = "🌒"; }
    else if (phaseDeg < 112.5) { phaseName = "İlk Dördün"; phaseEmoji = "🌓"; }
    else if (phaseDeg < 157.5) { phaseName = "Şişkin Ay"; phaseEmoji = "🌔"; }
    else if (phaseDeg < 202.5) { phaseName = "Dolunay"; phaseEmoji = "🌕"; }
    else if (phaseDeg < 247.5) { phaseName = "Şişkin Ay (Küçülen)"; phaseEmoji = "🌖"; }
    else if (phaseDeg < 292.5) { phaseName = "Son Dördün"; phaseEmoji = "🌗"; }
    else { phaseName = "Balzamik Ay"; phaseEmoji = "🌘"; }
    
    DOMElements.uiMoonPhase.innerHTML = `${phaseEmoji} ${phaseName}`;
    
    const eDist = 149597870 + Math.sin(angles.earthAngle) * 2500000;
    const mDist = 384400 + Math.cos(angles.moonAngle) * 20000;
    DOMElements.uiDistSun.textContent = `${Math.round(eDist).toLocaleString('tr-TR')} km`;
    DOMElements.uiDistMoon.textContent = `${Math.round(mDist).toLocaleString('tr-TR')} km`;

    const badge = DOMElements.statusBadge;
    if(CONFIG.isPaused) {
        badge.textContent = "DURAKLATILDI";
        badge.className = "status-indicator";
    } else if(CONFIG.speedMultiplier === 1) {
        badge.textContent = "GERÇEK ZAMANLI";
        badge.className = "status-indicator realtime";
    } else {
        badge.textContent = `SİMÜLASYON: ${formatSpeed(CONFIG.speedMultiplier)}`;
        badge.className = "status-indicator";
    }
}

function formatSpeed(val) {
    if(val >= 1000000) return (val/1000000).toFixed(0) + 'M x';
    if(val >= 1000) return (val/1000).toFixed(0) + 'K x';
    return val + 'x';
}

function setSpeed(val) {
    CONFIG.speedMultiplier = val;
    DOMElements.speedDisplay.textContent = formatSpeed(val);
    const sliderVal = Math.pow(val / 1000000, 1/4) * 100;
    DOMElements.speedSlider.value = sliderVal;
    
    document.querySelectorAll('.speed-preset').forEach(btn => {
        if(parseFloat(btn.dataset.speed) === val) btn.classList.add('active');
        else btn.classList.remove('active');
    });
}

function syncUIInputs(dateObj) {
    const pad = (n) => n.toString().padStart(2, '0');
    DOMElements.datePicker.value = `${dateObj.getFullYear()}-${pad(dateObj.getMonth()+1)}-${pad(dateObj.getDate())}`;
    DOMElements.timePicker.value = `${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}:${pad(dateObj.getSeconds())}`;
}

DOMElements.speedSlider.addEventListener('input', (e) => {
    const v = e.target.value / 100;
    const rawVal = Math.pow(v, 4) * 1000000;
    let finalVal = 1;
    if(rawVal < 1) finalVal = 0.1;
    else if(rawVal < 10) finalVal = Math.round(rawVal);
    else if(rawVal < 100) finalVal = Math.round(rawVal/10)*10;
    else if(rawVal < 1000) finalVal = Math.round(rawVal/100)*100;
    else finalVal = Math.round(rawVal/1000)*1000;
    setSpeed(finalVal);
});

document.querySelectorAll('.speed-preset').forEach(btn => {
    btn.addEventListener('click', (e) => setSpeed(parseFloat(e.target.dataset.speed)));
});

const togglePlay = () => {
    CONFIG.isPaused = !CONFIG.isPaused;
    DOMElements.btnPlayPause.textContent = CONFIG.isPaused ? '▶️ Başlat' : '⏸️ Duraklat';
    DOMElements.btnPlayPause.classList.toggle('active', CONFIG.isPaused);
};
DOMElements.btnPlayPause.addEventListener('click', togglePlay);

DOMElements.btnNow.addEventListener('click', () => {
    simTime = Date.now();
    setSpeed(1);
    CONFIG.isPaused = false;
    DOMElements.btnPlayPause.textContent = '⏸️ Duraklat';
    DOMElements.btnPlayPause.classList.remove('active');
    syncUIInputs(new Date(simTime));
});

DOMElements.datePicker.addEventListener('change', (e) => {
    const t = DOMElements.timePicker.value || "12:00:00";
    simTime = new Date(`${e.target.value}T${t}`).getTime();
});

DOMElements.timePicker.addEventListener('change', (e) => {
    const d = DOMElements.datePicker.value || new Date().toISOString().split('T')[0];
    simTime = new Date(`${d}T${e.target.value}`).getTime();
});

DOMElements.btnScaleMode.addEventListener('click', (e) => {
    CONFIG.realPhysicalScale = !CONFIG.realPhysicalScale;
    e.target.textContent = CONFIG.realPhysicalScale ? 'Ölçek: Gerçek Fiziksel' : 'Ölçek: Görsel / Eğitici';
    e.target.classList.toggle('active', CONFIG.realPhysicalScale);
    updateScales();
    
    const S = CONFIG.realPhysicalScale ? CONFIG.PHYSICS : CONFIG.VISUAL;
    const targetRad = currentTarget === 'sun' ? S.sunRadius : (currentTarget === 'earth' ? S.earthRadius : S.moonRadius);
    camera.position.setLength(targetRad * 4);
});

DOMElements.btnGridToggle.addEventListener('click', (e) => {
    CONFIG.gridVisible = !CONFIG.gridVisible;
    gridHelper.visible = CONFIG.gridVisible;
    e.target.textContent = `Eklitik Düzlem: ${CONFIG.gridVisible ? 'AÇIK' : 'KAPALI'}`;
    e.target.classList.toggle('active', CONFIG.gridVisible);
});

document.querySelectorAll('.target-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        currentTarget = e.currentTarget.dataset.target;
        document.querySelectorAll('.target-btn').forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
    });
});

window.addEventListener('keydown', (e) => {
    if(e.target.tagName === 'INPUT') return; 
    switch(e.key.toLowerCase()) {
        case ' ': togglePlay(); e.preventDefault(); break;
        case 'r': DOMElements.btnNow.click(); break;
        case 'c':
            const targets = ['earth', 'moon', 'sun', 'free'];
            const nextIdx = (targets.indexOf(currentTarget) + 1) % targets.length;
            document.querySelector(`.target-btn[data-target="${targets[nextIdx]}"]`).click();
            break;
        case '1': setSpeed(1); break;
        case '2': setSpeed(10); break;
        case '3': setSpeed(100); break;
    }
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function init() {
    simTime = CONFIG.startTime;
    setSpeed(1);
    updateScales();
    
    calculatePositions(simTime / 1000);
    
    const S = CONFIG.realPhysicalScale ? CONFIG.PHYSICS : CONFIG.VISUAL;
    const earthWPos = new THREE.Vector3();
    earthSystem.getWorldPosition(earthWPos);
    camera.position.copy(earthWPos).add(new THREE.Vector3(S.earthRadius * 15, S.earthRadius * 10, S.earthRadius * 25));
    controls.target.copy(earthWPos);
    
    syncUIInputs(new Date(simTime));

    setTimeout(() => {
        DOMElements.loader.style.opacity = '0';
        setTimeout(() => DOMElements.loader.style.display = 'none', 500);
    }, 1000);

    lastRealTime = performance.now();
    requestAnimationFrame(animate);
}

const targetVector = new THREE.Vector3();

function animate(timestamp) {
    requestAnimationFrame(animate);

    const deltaTimeMs = timestamp - lastRealTime;
    lastRealTime = timestamp;

    if (!CONFIG.isPaused) {
        const safeDelta = Math.min(deltaTimeMs, 100); 
        simTime += safeDelta * CONFIG.speedMultiplier;
    }

    const simTimeSec = simTime / 1000;
    const simDate = new Date(simTime);

    const angles = calculatePositions(simTimeSec);
    
    if(CONFIG.speedMultiplier > 10000) {
        earthMesh.rotation.y = 0; 
        cloudMesh.rotation.y = 0;
    }

    if (currentTarget !== 'free') {
        if (currentTarget === 'earth') earthSystem.getWorldPosition(targetVector);
        else if (currentTarget === 'moon') moonSystem.getWorldPosition(targetVector);
        else if (currentTarget === 'sun') sunMesh.getWorldPosition(targetVector);

        controls.target.lerp(targetVector, 0.1);
        
        const offset = camera.position.clone().sub(controls.target);
        camera.position.copy(targetVector).add(offset);
    }

    // Throttle UI updates
    if (Math.floor(timestamp) % 3 === 0) {
        updateUI(simDate, angles);
        if(timestamp % 2000 < 16 && document.activeElement.tagName !== "INPUT") {
            syncUIInputs(simDate);
        }
    }

    controls.update();
    renderer.render(scene, camera);
}

init();
