import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

class ModelExploder {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.currentModel = null;
        this.originalPositions = new Map();
        this.boundingBoxes = new Map();
        this.isExploded = false;
        this.explodeIntensity = 0.0;
        this.animationId = null;
        this.boundingBoxHelper = null;
        this.axesHelper = null;
        this.explosionCenter = new THREE.Vector3(0.032, 0.091, 0.273); // Custom explosion center (visual center of blocks)
        this.centerMarker = null; // Visual marker for the explosion center
        this.autoRotate = false; // Auto-rotation on model load
        this.autoRotateSpeed = 0.002; // Target rotation speed (radians per frame)
        this.currentRotationSpeed = 0; // Current rotation speed (for easing)
        this.rotationEasing = 0.02; // Easing factor (0-1, lower = smoother)
        
        this.init();
        this.setupEventListeners();
    }
    
    init() {
        // Create scene
        this.scene = new THREE.Scene();
        
        // Create gradient background (white to gray)
        const gradientCanvas = document.createElement('canvas');
        gradientCanvas.width = 2;
        gradientCanvas.height = 256;
        const context = gradientCanvas.getContext('2d');
        const gradient = context.createLinearGradient(0, 0, 0, 256);
        gradient.addColorStop(0, '#ffffff'); // White at top
        gradient.addColorStop(1, '#888888'); // Gray at bottom
        context.fillStyle = gradient;
        context.fillRect(0, 0, 2, 256);
        
        const gradientTexture = new THREE.CanvasTexture(gradientCanvas);
        this.scene.background = gradientTexture;
        
        // Create camera
        const container = document.getElementById('canvas').parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
        this.camera.position.set(2.5, 2.5, 2.5);
        
        // Create renderer
        const canvas = document.getElementById('canvas');
        this.renderer = new THREE.WebGLRenderer({ 
            canvas: canvas,
            antialias: true 
        });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        
        // Create controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 1;
        this.controls.maxDistance = 50;
        
        // Stop auto-rotation when user interacts with controls
        this.controls.addEventListener('start', () => {
            this.autoRotate = false;
        });
        
        // Add lights - enhanced for better reflections on black surfaces
        
        // Strong ambient light for overall illumination
        const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
        this.scene.add(ambientLight);
        
        // Hemisphere light for soft top/bottom fill lighting
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0xaaaaaa, 0.6);
        hemiLight.position.set(0, 20, 0);
        this.scene.add(hemiLight);
        
        // Main directional light (key light)
        const directionalLight1 = new THREE.DirectionalLight(0xffffff, 1.2);
        directionalLight1.position.set(10, 10, 5);
        directionalLight1.castShadow = true;
        this.scene.add(directionalLight1);
        
        // Fill light from opposite side
        const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight2.position.set(-10, 8, -5);
        this.scene.add(directionalLight2);
        
        // Back light for rim lighting/reflections
        const directionalLight3 = new THREE.DirectionalLight(0xffffff, 0.6);
        directionalLight3.position.set(0, 5, -10);
        this.scene.add(directionalLight3);
        
        // Soft side lights for more reflection variety
        const sideLight1 = new THREE.DirectionalLight(0xffffff, 0.4);
        sideLight1.position.set(15, 3, 0);
        this.scene.add(sideLight1);
        
        const sideLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
        sideLight2.position.set(-15, 3, 0);
        this.scene.add(sideLight2);
        
        // Grid and axes helpers removed for cleaner scene
        
        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());
        
        // Start animation loop
        this.animate();
    }
    
    setupEventListeners() {
        const modelList = document.getElementById('modelList');
        const explodeBtn = document.getElementById('explodeBtn');
        const explodeSlider = document.getElementById('explodeSlider');
        const sliderValue = document.getElementById('sliderValue');
        const hamburgerBtn = document.getElementById('hamburgerBtn');
        const dropdownMenu = document.getElementById('dropdownMenu');
        
        // Hamburger menu toggle
        if (hamburgerBtn && dropdownMenu) {
            hamburgerBtn.addEventListener('click', () => {
                hamburgerBtn.classList.toggle('active');
                dropdownMenu.classList.toggle('active');
            });
            
            // Close dropdown when clicking outside
            document.addEventListener('click', (e) => {
                if (!hamburgerBtn.contains(e.target) && !dropdownMenu.contains(e.target)) {
                    hamburgerBtn.classList.remove('active');
                    dropdownMenu.classList.remove('active');
                }
            });
        }
        
        // Handle model list item clicks (delegated event listener)
        if (modelList) {
            modelList.addEventListener('click', (e) => {
                const listItem = e.target.closest('.model-item');
                if (listItem) {
                    const modelPath = listItem.dataset.path;
                    if (modelPath) {
                        this.loadModel(modelPath);
                        // Close dropdown after selection
                        if (hamburgerBtn && dropdownMenu) {
                            hamburgerBtn.classList.remove('active');
                            dropdownMenu.classList.remove('active');
                        }
                    }
                }
            });
        }
        
        if (explodeBtn) {
            explodeBtn.addEventListener('click', () => {
                this.explode();
            });
        }
        
        // Slider functionality (if slider exists)
        if (explodeSlider && sliderValue) {
            explodeSlider.addEventListener('input', (e) => {
                this.explodeIntensity = parseFloat(e.target.value);
                sliderValue.textContent = this.explodeIntensity.toFixed(2);
                // Update positions whenever slider changes, regardless of explode button state
                this.updateExplodePositions();
            });
        }
        
        // Optional toggles - only add listeners if elements exist
        const wireframeToggle = document.getElementById('wireframeToggle');
        if (wireframeToggle) {
            wireframeToggle.addEventListener('change', (e) => {
                this.toggleWireframe(e.target.checked);
            });
        }
        
        const boundingBoxToggle = document.getElementById('boundingBoxToggle');
        if (boundingBoxToggle) {
            boundingBoxToggle.addEventListener('change', (e) => {
                this.toggleBoundingBox(e.target.checked);
            });
        }
        
        // Center adjustment controls
        const centerXSlider = document.getElementById('centerXSlider');
        const centerYSlider = document.getElementById('centerYSlider');
        const centerZSlider = document.getElementById('centerZSlider');
        const centerXValue = document.getElementById('centerXValue');
        const centerYValue = document.getElementById('centerYValue');
        const centerZValue = document.getElementById('centerZValue');
        const centerDisplay = document.getElementById('centerDisplay');
        const resetCenterBtn = document.getElementById('resetCenterBtn');
        const showCenterMarker = document.getElementById('showCenterMarker');
        
        if (centerXSlider) {
            centerXSlider.addEventListener('input', (e) => {
                this.explosionCenter.x = parseFloat(e.target.value);
                if (centerXValue) centerXValue.textContent = this.explosionCenter.x.toFixed(3);
                this.updateCenterDisplay();
                this.updateCenterMarker();
                if (this.isExploded) {
                    this.updateExplodePositions();
                }
            });
        }
        
        if (centerYSlider) {
            centerYSlider.addEventListener('input', (e) => {
                this.explosionCenter.y = parseFloat(e.target.value);
                if (centerYValue) centerYValue.textContent = this.explosionCenter.y.toFixed(3);
                this.updateCenterDisplay();
                this.updateCenterMarker();
                if (this.isExploded) {
                    this.updateExplodePositions();
                }
            });
        }
        
        if (centerZSlider) {
            centerZSlider.addEventListener('input', (e) => {
                this.explosionCenter.z = parseFloat(e.target.value);
                if (centerZValue) centerZValue.textContent = this.explosionCenter.z.toFixed(3);
                this.updateCenterDisplay();
                this.updateCenterMarker();
                if (this.isExploded) {
                    this.updateExplodePositions();
                }
            });
        }
        
        if (resetCenterBtn) {
            resetCenterBtn.addEventListener('click', () => {
                this.explosionCenter.set(0.032, 0.091, 0.273);
                if (centerXSlider) centerXSlider.value = 0.032;
                if (centerYSlider) centerYSlider.value = 0.091;
                if (centerZSlider) centerZSlider.value = 0.273;
                if (centerXValue) centerXValue.textContent = '0.032';
                if (centerYValue) centerYValue.textContent = '0.091';
                if (centerZValue) centerZValue.textContent = '0.273';
                this.updateCenterDisplay();
                this.updateCenterMarker();
                if (this.isExploded) {
                    this.updateExplodePositions();
                }
            });
        }
        
        if (showCenterMarker) {
            showCenterMarker.addEventListener('change', (e) => {
                if (this.centerMarker) {
                    this.centerMarker.visible = e.target.checked;
                }
            });
        }
    }
    
    createCenterMarker() {
        // Center marker removed - no longer needed
    }
    
    updateCenterMarker() {
        // Center marker removed - no longer needed
    }
    
    updateCenterDisplay() {
        const centerDisplay = document.getElementById('centerDisplay');
        if (centerDisplay) {
            centerDisplay.textContent = `X: ${this.explosionCenter.x.toFixed(3)}, Y: ${this.explosionCenter.y.toFixed(3)}, Z: ${this.explosionCenter.z.toFixed(3)}`;
        }
    }
    
    async loadModel(path) {
        const loadingElement = document.getElementById('loading');
        const errorMessage = document.getElementById('errorMessage');
        const explodeBtn = document.getElementById('explodeBtn');
        const assembleBtn = document.getElementById('assembleBtn');
        const explodeSlider = document.getElementById('explodeSlider');
        
        // Reset state - reset button text and explosion state BEFORE removing model
        this.isExploded = false;
        if (explodeBtn) {
            explodeBtn.textContent = 'Solution';
        }
        
        // Reset explosion intensity and slider display
        this.explodeIntensity = 0;
        const sliderValue = document.getElementById('sliderValue');
        if (sliderValue) {
            sliderValue.textContent = '0.0';
        }
        if (explodeSlider) {
            explodeSlider.value = 0;
        }
        
        // Try to assemble if there's a current model
        if (this.currentModel) {
            this.assemble();
            this.scene.remove(this.currentModel);
            this.currentModel = null;
        }
        if (this.boundingBoxHelper) {
            this.scene.remove(this.boundingBoxHelper);
            this.boundingBoxHelper = null;
        }
        if (this.centerMarker) {
            this.scene.remove(this.centerMarker);
            this.centerMarker = null;
        }
        this.originalPositions.clear();
        this.boundingBoxes.clear();
        
        // Reset explosion center to default visual center
        this.explosionCenter.set(0.032, 0.091, 0.273);
        const centerXSlider = document.getElementById('centerXSlider');
        const centerYSlider = document.getElementById('centerYSlider');
        const centerZSlider = document.getElementById('centerZSlider');
        if (centerXSlider) centerXSlider.value = 0.032;
        if (centerYSlider) centerYSlider.value = 0.091;
        if (centerZSlider) centerZSlider.value = 0.273;
        this.updateCenterDisplay();
        
        loadingElement.style.display = 'block';
        errorMessage.style.display = 'none';
        explodeBtn.disabled = true;
        if (assembleBtn) assembleBtn.disabled = true;
        if (explodeSlider) explodeSlider.disabled = true;
        
        // Reset wireframe toggle (if it exists)
        const wireframeToggle = document.getElementById('wireframeToggle');
        if (wireframeToggle) {
            wireframeToggle.checked = false;
        }
        
        try {
            const fileExtension = path.toLowerCase().split('.').pop();
            let model;
            
            if (fileExtension === 'obj') {
                // Load OBJ file
                const objLoader = new OBJLoader();
                
                // Try multiple MTL file name variations
                const basePath = path.substring(0, path.lastIndexOf('/') + 1);
                const fileName = path.substring(path.lastIndexOf('/') + 1, path.lastIndexOf('.'));
                const mtlVariations = [
                    basePath + fileName + '.mtl',
                    basePath + 'obj.mtl',
                    path.replace('.obj', '.mtl')
                ];
                
                let hasMaterials = false;
                let model;
                
                // Try to load MTL file
                for (const mtlPath of mtlVariations) {
                    try {
                        const mtlLoader = new MTLLoader();
                        mtlLoader.setPath(basePath);
                        const materials = await mtlLoader.loadAsync(mtlPath.split('/').pop());
                        materials.preload();
                        
                        // Force all MTL materials to be black
                        Object.keys(materials.materials).forEach(key => {
                            const mat = materials.materials[key];
                            if (mat) {
                                mat.color.setRGB(0, 0, 0); // Force black
                            }
                        });
                        
                        objLoader.setMaterials(materials);
                        model = await objLoader.loadAsync(path);
                        hasMaterials = true;
                        console.log('Loaded MTL file:', mtlPath);
                        break;
                    } catch (mtlError) {
                        // Continue to next variation
                    }
                }
                
                // If no MTL file found, load OBJ without materials
                if (!model) {
                    console.log('No MTL file found, loading OBJ with default materials');
                    model = await objLoader.loadAsync(path);
                }
                
                // Create a default material - black to match other shapes
                const defaultMaterial = new THREE.MeshStandardMaterial({
                    color: 0x000000,
                    metalness: 0.4,
                    roughness: 0.6,
                    side: THREE.DoubleSide,
                    flatShading: false
                });
                
                // Helper function to convert any material to MeshStandardMaterial
                const convertToStandardMaterial = (material) => {
                    // Always create a new MeshStandardMaterial to ensure proper settings
                    const color = material && material.color ? material.color.clone() : new THREE.Color(0x000000);
                    
                    // Convert white to black, keep black as black
                    const colorHex = color.getHex();
                    if (colorHex === 0xffffff) {
                        color.setHex(0x000000); // Convert white to black
                    } else if (colorHex === 0x000000) {
                        color.setHex(0x000000); // Keep black as black
                    } else if (!material || !material.color) {
                        // Default to black if no material color specified
                        color.setHex(0x000000);
                    }
                    
                    const newMat = new THREE.MeshStandardMaterial({
                        color: color,
                        metalness: 0.4,
                        roughness: 0.6,
                        side: THREE.DoubleSide,
                        flatShading: false,
                        wireframe: false, // Explicitly disable wireframe
                        transparent: false, // Force opaque
                        opacity: 1.0, // Force full opacity
                        depthWrite: true,
                        depthTest: true
                    });
                    
                    return newMat;
                };
                
                // Count meshes for debugging
                let meshCount = 0;
                let geometryCount = 0;
                
                // Ensure all meshes have proper materials and geometry
                model.traverse((child) => {
                    if (child.isMesh) {
                        meshCount++;
                        
                        // Always ensure wireframe is off initially
                        let materialNeedsUpdate = false;
                        
                        // Handle material arrays or single materials
                        if (Array.isArray(child.material)) {
                            if (child.material.length === 0) {
                                child.material = defaultMaterial.clone();
                                materialNeedsUpdate = true;
                            } else {
                                // Convert all materials to MeshStandardMaterial
                                child.material = child.material.map(mat => {
                                    const newMat = convertToStandardMaterial(mat);
                                    // Force all settings
                                    newMat.wireframe = false;
                                    newMat.transparent = false;
                                    newMat.opacity = 1.0;
                                    return newMat;
                                });
                                materialNeedsUpdate = true;
                            }
                        } else {
                            // Single material - always convert to MeshStandardMaterial for OBJ files
                            // OBJLoader often creates MeshBasicMaterial which doesn't respond to lighting
                            const oldMat = child.material;
                            child.material = convertToStandardMaterial(child.material) || defaultMaterial.clone();
                            
                            // Force all settings explicitly
                            child.material.wireframe = false;
                            child.material.transparent = false;
                            child.material.opacity = 1.0;
                            child.material.depthWrite = true;
                            child.material.depthTest = true;
                            
                            // Log material conversion
                            if (oldMat !== child.material) {
                                console.log(`Converted material for mesh ${child.name || child.uuid}:`, {
                                    old: oldMat ? oldMat.type : 'none',
                                    new: child.material.type,
                                    color: child.material.color.getHexString()
                                });
                            }
                            
                            materialNeedsUpdate = true;
                        }
                        
                        // Ensure geometry is properly set up
                        if (child.geometry) {
                            geometryCount++;
                            
                            // Always compute normals for OBJ files (they often have issues)
                            if (!child.geometry.attributes.normal || 
                                child.geometry.attributes.normal.count === 0) {
                                child.geometry.computeVertexNormals();
                                console.log('✓ Computed normals for mesh:', child.name || child.uuid);
                            }
                            
                            // Ensure faces are defined correctly
                            if (child.geometry.attributes.position) {
                                const positionCount = child.geometry.attributes.position.count;
                                console.log(`Mesh ${child.name || child.uuid}: ${positionCount} vertices`);
                                
                                if (positionCount === 0) {
                                    console.warn('⚠ Mesh has empty geometry:', child.name || child.uuid);
                                }
                            }
                            
                            // Try to ensure geometry is indexed (better rendering)
                            if (!child.geometry.index && child.geometry.attributes.position) {
                                // Geometry is not indexed - that's okay for OBJ files
                                console.log('Geometry not indexed (non-indexed geometry):', child.name || child.uuid);
                            }
                        }
                        
                        // Enable shadows and make sure it's visible
                        child.castShadow = true;
                        child.receiveShadow = true;
                        child.visible = true;
                        
                        // Ensure material is not wireframe (check wireframe toggle state)
                        const wireframeToggle = document.getElementById('wireframeToggle');
                        if (wireframeToggle && !wireframeToggle.checked) {
                            if (Array.isArray(child.material)) {
                                child.material.forEach(mat => mat.wireframe = false);
                            } else {
                                child.material.wireframe = false;
                            }
                        }
                        
                        // Update matrix if material changed
                        if (materialNeedsUpdate) {
                            child.updateMatrix();
                        }
                    }
                });
                
                // Force update all materials to ensure they render properly
                // Also force all materials to be black to match other shapes
                model.traverse((child) => {
                    if (child.isMesh) {
                        // Force black color on all materials
                        if (Array.isArray(child.material)) {
                            child.material.forEach(mat => {
                                mat.color.setHex(0x000000); // Force black
                                mat.needsUpdate = true;
                            });
                        } else {
                            child.material.color.setHex(0x000000); // Force black
                            child.material.needsUpdate = true;
                        }
                    }
                });
                
                console.log(`OBJ loaded: ${meshCount} meshes, ${geometryCount} geometries`);
                console.log(`OBJ model children: ${model.children.length}`);
                
                // OBJ files can have separate objects (o obj_0, o obj_1, etc.)
                // Check if they're loaded as separate meshes or groups
                let objectCount = 0;
                model.traverse((child) => {
                    if (child.type === 'Group' || child.type === 'Object3D') {
                        objectCount++;
                        console.log(`Found ${child.type}: ${child.name || child.uuid} with ${child.children.length} children`);
                    }
                });
                
                // If OBJ has multiple objects but they're combined into one mesh,
                // we need to split them. But typically OBJLoader creates separate meshes for each 'o' object.
                console.log(`Total objects/groups found: ${objectCount}`);
                
                // If model is a group, ensure it's properly structured
                if (model.children.length === 0 && meshCount === 0) {
                    console.error('Model appears to have no meshes!');
                }
                
                this.currentModel = model;
            } else {
                // Load GLTF/GLB file
                const loader = new GLTFLoader();
                const dracoLoader = new DRACOLoader();
                dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
                loader.setDRACOLoader(dracoLoader);
                
                const gltf = await loader.loadAsync(path);
                this.currentModel = gltf.scene;
            }
            
            // Update matrices before calculating bounding box
            this.currentModel.updateMatrixWorld(true);
            
            // Calculate bounding box
            const box = new THREE.Box3().setFromObject(this.currentModel);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            
            // Log model info for debugging
            let meshCount = 0;
            this.currentModel.traverse((child) => {
                if (child.isMesh) meshCount++;
            });
            
            console.log('Model loaded:', {
                center: { x: center.x.toFixed(2), y: center.y.toFixed(2), z: center.z.toFixed(2) },
                size: { x: size.x.toFixed(2), y: size.y.toFixed(2), z: size.z.toFixed(2) },
                maxDimension: maxDim.toFixed(2),
                children: this.currentModel.children.length,
                totalMeshes: meshCount
            });
            
            // Remove old bounding box helper if it exists
            if (this.boundingBoxHelper) {
                this.scene.remove(this.boundingBoxHelper);
                this.boundingBoxHelper = null;
            }
            
            // Scale down the model FIRST (adjust scale factor as needed)
            // Use smaller scale on mobile devices
            const isMobile = window.innerWidth <= 480;
            const baseScaleFactor = 0.01; // Base scale down to 1% of original size
            const mobileScaleFactor = 0.005; // Even smaller for mobile (0.5% of original)
            const scaleFactor = isMobile ? mobileScaleFactor : baseScaleFactor;
            this.currentModel.scale.set(scaleFactor, scaleFactor, scaleFactor);
            console.log(`Model scaled by factor: ${scaleFactor} (${(scaleFactor * 100).toFixed(1)}% of original size) - Mobile: ${isMobile}`);
            
            // Recalculate bounding box after scaling
            this.currentModel.updateMatrixWorld(true);
            const scaledBox = new THREE.Box3().setFromObject(this.currentModel);
            const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
            const scaledSize = scaledBox.getSize(new THREE.Vector3());
            const scaledMaxDim = Math.max(scaledSize.x, scaledSize.y, scaledSize.z);
            
            // Center the model AFTER scaling (using scaled center)
            console.log(`Centering model: scaledCenter = (${scaledCenter.x.toFixed(3)}, ${scaledCenter.y.toFixed(3)}, ${scaledCenter.z.toFixed(3)})`);
            console.log(`Model position BEFORE centering: (${this.currentModel.position.x.toFixed(3)}, ${this.currentModel.position.y.toFixed(3)}, ${this.currentModel.position.z.toFixed(3)})`);
            this.currentModel.position.sub(scaledCenter);
            console.log(`Model position AFTER centering: (${this.currentModel.position.x.toFixed(3)}, ${this.currentModel.position.y.toFixed(3)}, ${this.currentModel.position.z.toFixed(3)})`);
            
            // Fit camera to model (using scaled dimensions)
            this.fitCameraToModel();
            
            // Log scaled dimensions
            console.log('Scaled model dimensions:', {
                size: { x: scaledSize.x.toFixed(2), y: scaledSize.y.toFixed(2), z: scaledSize.z.toFixed(2) },
                maxDimension: scaledMaxDim.toFixed(2)
            });
            
            // Enable shadows
            this.currentModel.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            
            this.scene.add(this.currentModel);
            
            // CRITICAL: Update world matrices after adding to scene
            this.currentModel.updateMatrixWorld(true);
            
            // Double-check centering: recalculate bounding box and verify it's at origin
            const finalBox = new THREE.Box3().setFromObject(this.currentModel);
            const finalCenter = finalBox.getCenter(new THREE.Vector3());
            console.log(`Final bounding box center after adding to scene: (${finalCenter.x.toFixed(3)}, ${finalCenter.y.toFixed(3)}, ${finalCenter.z.toFixed(3)})`);
            
            // If not perfectly centered, adjust again
            if (finalCenter.length() > 0.001) {
                console.log(`Model not perfectly centered, adjusting by (${(-finalCenter.x).toFixed(3)}, ${(-finalCenter.y).toFixed(3)}, ${(-finalCenter.z).toFixed(3)})`);
                this.currentModel.position.sub(finalCenter);
                this.currentModel.updateMatrixWorld(true);
                
                // Verify final position
                const verifyBox = new THREE.Box3().setFromObject(this.currentModel);
                const verifyCenter = verifyBox.getCenter(new THREE.Vector3());
                console.log(`After adjustment, center is now at: (${verifyCenter.x.toFixed(3)}, ${verifyCenter.y.toFixed(3)}, ${verifyCenter.z.toFixed(3)})`);
            }
            
            // Bounding box helper removed for cleaner scene
            
            // Center marker removed
            
            // Store original positions and calculate bounding boxes AFTER final centering
            // This will also split meshes by material groups if needed
            // Important: store positions after scaling so explode works correctly
            const beforeCount = this.originalPositions.size;
            this.storeOriginalPositions(this.currentModel);
            const afterCount = this.originalPositions.size;
            
            if (afterCount > beforeCount) {
                console.log(`Split mesh by materials: ${beforeCount} -> ${afterCount} parts`);
            }
            
            // CRITICAL: Ensure model is in assembled state (all pieces at original positions)
            // This guarantees the model always loads in its original, non-exploded form
            this.explodeIntensity = 0;
            this.updateExplodePositions();
            
            // Update UI
            const partCount = this.originalPositions.size;
            let warningMessage = '';
            if (partCount === 1) {
                warningMessage = '<p style="color: #ffaa00; margin-top: 10px;"><strong>⚠️ Warning:</strong> Model has only 1 part. Explode requires multiple separate meshes. See EXPLODE_EXPLANATION.md for details.</p>';
                explodeBtn.disabled = true;
                explodeBtn.title = 'Model needs multiple parts to explode';
            } else {
                explodeBtn.disabled = false;
                if (explodeSlider) explodeSlider.disabled = false;
            }
            
            
            if (partCount > 1) {
                if (explodeSlider) explodeSlider.disabled = false;
            }
            
            // Start subtle auto-rotation (will ease in from 0)
            this.currentRotationSpeed = 0; // Reset speed for smooth ease-in
            this.autoRotate = true;
            
        } catch (error) {
            console.error('Error loading model:', error);
            errorMessage.textContent = `Error loading model: ${error.message}`;
            errorMessage.style.display = 'block';
        } finally {
            loadingElement.style.display = 'none';
        }
    }
    
    splitMeshByMaterials(mesh) {
        // If mesh has only one material, can't split it
        if (!Array.isArray(mesh.material) || mesh.material.length <= 1) {
            return [mesh];
        }
        
        const splitMeshes = [];
        const geometry = mesh.geometry;
        
        // Get groups from geometry (material indices)
        if (!geometry.groups || geometry.groups.length === 0) {
            // Try to create groups from material indices
            if (geometry.attributes.position) {
                const positions = geometry.attributes.position;
                const materialCount = mesh.material.length;
                const verticesPerGroup = Math.floor(positions.count / materialCount);
                
                for (let i = 0; i < materialCount; i++) {
                    const start = i * verticesPerGroup;
                    const count = (i === materialCount - 1) 
                        ? positions.count - start 
                        : verticesPerGroup;
                    
                    if (count > 0) {
                        geometry.addGroup(start, count, i);
                    }
                }
            }
        }
        
        // Split by groups
        if (geometry.groups && geometry.groups.length > 0) {
            geometry.groups.forEach((group, index) => {
                const materialIndex = group.materialIndex;
                if (materialIndex < mesh.material.length) {
                    // Create new geometry for this group
                    const newGeometry = new THREE.BufferGeometry();
                    
                    // Copy attributes but only for this group's range
                    const start = group.start;
                    const count = group.count;
                    
                    // For indexed geometry
                    if (geometry.index) {
                        const indices = geometry.index.array;
                        const groupIndices = [];
                        const indexMap = new Map();
                        let newIndex = 0;
                        
                        // Collect indices for this group
                        for (let i = start; i < start + count; i++) {
                            const idx = indices[i];
                            if (!indexMap.has(idx)) {
                                indexMap.set(idx, newIndex++);
                            }
                            groupIndices.push(indexMap.get(idx));
                        }
                        
                        // Copy attributes for this group's vertices
                        const attributes = ['position', 'normal', 'uv', 'color'];
                        attributes.forEach(attrName => {
                            if (geometry.attributes[attrName]) {
                                const attr = geometry.attributes[attrName];
                                const itemSize = attr.itemSize;
                                const newArray = new Float32Array(indexMap.size * itemSize);
                                
                                indexMap.forEach((newIdx, oldIdx) => {
                                    for (let s = 0; s < itemSize; s++) {
                                        newArray[newIdx * itemSize + s] = attr.array[oldIdx * itemSize + s];
                                    }
                                });
                                
                                newGeometry.setAttribute(attrName, new THREE.BufferAttribute(newArray, itemSize));
                            }
                        });
                        
                        newGeometry.setIndex(groupIndices);
                    } else {
                        // Non-indexed geometry - extract by vertex range
                        const attributes = ['position', 'normal', 'uv', 'color'];
                        attributes.forEach(attrName => {
                            if (geometry.attributes[attrName]) {
                                const attr = geometry.attributes[attrName];
                                const itemSize = attr.itemSize;
                                const array = attr.array;
                                const startIdx = start * itemSize;
                                const countIdx = count * itemSize;
                                const newArray = new Float32Array(countIdx);
                                
                                for (let i = 0; i < countIdx; i++) {
                                    newArray[i] = array[startIdx + i];
                                }
                                
                                newGeometry.setAttribute(attrName, new THREE.BufferAttribute(newArray, itemSize));
                            }
                        });
                    }
                    
                    // Create new mesh with this material
                    const newMesh = new THREE.Mesh(
                        newGeometry,
                        mesh.material[materialIndex] || mesh.material[0]
                    );
                    
                    // Copy properties
                    newMesh.position.copy(mesh.position);
                    newMesh.rotation.copy(mesh.rotation);
                    newMesh.scale.copy(mesh.scale);
                    newMesh.name = mesh.name + `_part_${index}`;
                    newMesh.castShadow = mesh.castShadow;
                    newMesh.receiveShadow = mesh.receiveShadow;
                    
                    splitMeshes.push(newMesh);
                }
            });
        }
        
        return splitMeshes.length > 0 ? splitMeshes : [mesh];
    }
    
    storeOriginalPositions(object) {
        // CRITICAL: Update world matrices AFTER the model has been positioned and added to scene
        // This ensures we capture the correct world-space positions after centering
        object.updateMatrixWorld(true);
        
        // First pass: collect all meshes and check what needs splitting
        const meshesToSplit = [];
        const allMeshes = [];
        const allGroups = [];
        
        // Check structure - OBJLoader might create groups or meshes
        object.traverse((child) => {
            if (child.isMesh) {
                allMeshes.push(child);
                const hasMultipleMaterials = Array.isArray(child.material) && child.material.length > 1;
                const hasGroups = child.geometry.groups && child.geometry.groups.length > 1;
                
                // Log mesh info for debugging
                console.log(`Mesh: ${child.name || child.uuid}, parent: ${child.parent?.type || 'none'}, materials: ${Array.isArray(child.material) ? child.material.length : 1}, groups: ${child.geometry.groups ? child.geometry.groups.length : 0}`);
                
                if (hasMultipleMaterials && hasGroups) {
                    console.log(`Found mesh with ${child.material.length} materials and ${child.geometry.groups.length} groups:`, child.name);
                    meshesToSplit.push({ mesh: child, hasMultipleMaterials, hasGroups });
                } else {
                    // Store regular mesh immediately
                    this.storeMeshPositions(child);
                }
            }
            
            // Also track groups in case OBJLoader creates them
            if (child.type === 'Group' && child.children.length > 0) {
                allGroups.push(child);
                console.log(`Group found: ${child.name || child.uuid} with ${child.children.length} children`);
            }
        });
        
        console.log(`Total meshes found: ${allMeshes.length}`);
        console.log(`Total groups found: ${allGroups.length}`);
        
        // Second pass: split meshes that need it (for GLTF/GLB files with material groups)
        meshesToSplit.forEach(({ mesh, hasMultipleMaterials, hasGroups }) => {
            if (hasMultipleMaterials && hasGroups) {
                const splitMeshes = this.splitMeshByMaterials(mesh);
                
                // Replace the original mesh with split meshes
                if (splitMeshes.length > 1) {
                    console.log(`Split mesh into ${splitMeshes.length} parts`);
                    const parent = mesh.parent;
                    
                    // Remove original mesh
                    if (parent) {
                        parent.remove(mesh);
                        
                        // Add split meshes
                        splitMeshes.forEach(splitMesh => {
                            parent.add(splitMesh);
                            // Store positions for split meshes
                            this.storeMeshPositions(splitMesh);
                        });
                    }
                } else {
                    // Couldn't split, store as regular mesh
                    this.storeMeshPositions(mesh);
                }
            } else {
                // Store as regular mesh
                this.storeMeshPositions(mesh);
            }
        });
        
        // Log summary
        console.log(`✓ Stored positions for ${this.originalPositions.size} meshes`);
        console.log(`✓ Stored bounding boxes for ${this.boundingBoxes.size} meshes`);
        
        // Calculate and log the center of all stored positions
        const avgCenter = new THREE.Vector3();
        this.originalPositions.forEach((data) => {
            avgCenter.add(data.worldPosition);
        });
        avgCenter.divideScalar(this.originalPositions.size);
        console.log(`✓ Average center of all parts: (${avgCenter.x.toFixed(3)}, ${avgCenter.y.toFixed(3)}, ${avgCenter.z.toFixed(3)})`);
        console.log(`✓ Model position: (${object.position.x.toFixed(3)}, ${object.position.y.toFixed(3)}, ${object.position.z.toFixed(3)})`);
        
        // NOTE: We keep the bounding box centered at (0,0,0) for the axes
        // The explosion will use the geometric center (avgCenter) instead
        
        // For OBJ files, each 'o obj_X' should already be a separate mesh
        // If we have multiple meshes, explode should work
        if (allMeshes.length > 1) {
            console.log(`✓ OBJ file has ${allMeshes.length} separate meshes - explode should work!`);
        } else if (allMeshes.length === 1 && allGroups.length > 0) {
            console.log(`⚠ OBJ file has 1 mesh but ${allGroups.length} groups - might need to split by groups`);
        }
    }
    
    storeMeshPositions(mesh) {
        // Store local position relative to parent (this is what we'll use for explode)
        const localPos = mesh.position.clone();
        
        // Store parent reference
        const parent = mesh.parent;
        
        // Calculate bounding box center in TRUE LOCAL space from geometry
        const geometry = mesh.geometry;
        geometry.computeBoundingBox();
        const localCenter = new THREE.Vector3();
        geometry.boundingBox.getCenter(localCenter);
        
        // Get the actual mesh world position (not bounding box center)
        mesh.updateMatrixWorld(true);
        const actualWorldPos = new THREE.Vector3();
        mesh.getWorldPosition(actualWorldPos);
        
        // Also calculate bounding box center in world space for direction calculations
        const worldCenter = localCenter.clone();
        worldCenter.applyMatrix4(mesh.matrixWorld);
        
        this.originalPositions.set(mesh.uuid, {
            worldPosition: actualWorldPos.clone(), // Store actual mesh world position
            worldCenter: worldCenter.clone(), // Store bounding box center for direction calculations
            localPosition: localPos.clone(),
            localCenter: localCenter.clone(), // Store local center for reference
            parent: parent
        });
        
        // Store bounding box center in LOCAL space (we'll convert to world space when needed)
        // This is relative to the mesh's local coordinate system
        this.boundingBoxes.set(mesh.uuid, localCenter.clone());
    }
    
    explode() {
        if (!this.currentModel) {
            console.warn('Cannot explode: no model loaded');
            return;
        }
        
        // If already exploded, assemble it back
        if (this.isExploded) {
            this.assemble();
            return;
        }
        
        if (this.originalPositions.size === 0) {
            console.error('Cannot explode: no meshes found');
            return;
        }
        
        console.log(`Exploding model with ${this.originalPositions.size} parts`);
        
        // CRITICAL: Reset intensity to 0 and restore original positions BEFORE starting animation
        this.explodeIntensity = 0;
        const explodeSlider = document.getElementById('explodeSlider');
        const sliderValue = document.getElementById('sliderValue');
        if (explodeSlider) explodeSlider.value = 0;
        if (sliderValue) sliderValue.textContent = '0.0';
        
        // Ensure all pieces are at their original positions before animation starts
        this.updateExplodePositions();
        
        this.isExploded = true;
        const explodeBtn = document.getElementById('explodeBtn');
        
        // Keep button enabled so it can be clicked again to assemble
        if (explodeBtn) {
            explodeBtn.disabled = false;
        }
        
        // Wait one frame to ensure positions are fully updated before starting animation
        requestAnimationFrame(() => {
            // Animate explosion from 0 to 1.0 (always start from 0)
            const startIntensity = 0;
            const targetIntensity = 1.0;
            const duration = 2000; // 2 seconds for smooth, slow animation
            const startTime = Date.now();
            
            const animateExplosion = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1.0);
                
                // Use ease-out curve for smooth deceleration
                const easeProgress = 1 - Math.pow(1 - progress, 3);
                
                this.explodeIntensity = startIntensity + (targetIntensity - startIntensity) * easeProgress;
                
                if (explodeSlider) explodeSlider.value = this.explodeIntensity;
                if (sliderValue) sliderValue.textContent = this.explodeIntensity.toFixed(2);
                
                this.updateExplodePositions();
                
                if (progress < 1.0) {
                    requestAnimationFrame(animateExplosion);
                } else {
                    // Animation complete - change button text to "Assemble"
                    if (explodeBtn) {
                        explodeBtn.textContent = 'Assemble';
                    }
                }
            };
            
            animateExplosion();
        });
    }
    
    assemble() {
        if (!this.currentModel || !this.isExploded) return;
        
        this.isExploded = false;
        const explodeBtn = document.getElementById('explodeBtn');
        const explodeSlider = document.getElementById('explodeSlider');
        const sliderValue = document.getElementById('sliderValue');
        
        if (explodeBtn) {
            explodeBtn.disabled = false;
        }
        
        // Reset slider to 0
        this.explodeIntensity = 0;
        if (explodeSlider) explodeSlider.value = 0;
        if (sliderValue) sliderValue.textContent = '0.0';
        
        // Animate back to original positions
        this.animateToOriginalPositions();
    }
    
    updateExplodePositions() {
        if (!this.currentModel) {
            console.error('Cannot update explode positions: no model');
            return;
        }
        
        // If intensity is 0, restore original positions exactly
        if (this.explodeIntensity <= 0) {
            this.currentModel.traverse((child) => {
                if (child.isMesh && this.originalPositions.has(child.uuid)) {
                    const originalData = this.originalPositions.get(child.uuid);
                    child.position.copy(originalData.localPosition);
                    child.updateMatrix();
                }
            });
            this.currentModel.updateMatrixWorld(true);
            this.updateBoundingBoxHelper();
            return;
        }
        
        // Reset all meshes to original positions first
        this.currentModel.traverse((child) => {
            if (child.isMesh && this.originalPositions.has(child.uuid)) {
                const originalData = this.originalPositions.get(child.uuid);
                child.position.copy(originalData.localPosition);
                child.updateMatrix();
            }
        });
        this.currentModel.updateMatrixWorld(true);
        
        // Get explosion center
        const explosionCenter = this.explosionCenter.clone();
        
        // Normalize intensity to 0-1 range (slider goes 0-2)
        // This will be used as the lerp factor (0 = original position, 1 = fully exploded)
        const lerpFactor = Math.min(this.explodeIntensity / 2.0, 1.0);
        
        // Update each piece using lerp approach (like reference code)
        this.currentModel.traverse((child) => {
            if (child.isMesh && this.originalPositions.has(child.uuid)) {
                const originalData = this.originalPositions.get(child.uuid);
                
                // Use the stored original world position (actual mesh position)
                const originalWorldPos = originalData.worldPosition.clone();
                
                // Use world center for direction calculation (geometric center of the piece)
                const pieceWorldCenter = originalData.worldCenter.clone();
                
                // Direction from explosion center to piece's geometric center
                const direction = new THREE.Vector3().subVectors(pieceWorldCenter, explosionCenter);
                const distance = direction.length();
                
                // Normalize direction
                if (distance > 0.001) {
                    direction.normalize();
                } else {
                    // If piece is at center, use random direction
                    direction.set(
                        Math.random() - 0.5,
                        Math.random() - 0.5,
                        Math.random() - 0.5
                    ).normalize();
                }
                
                // Calculate target position in world space
                // Doubled to 1.2 so: slider 1.0 = 4x distance, slider 2.0 = 8x distance
                const maxDistance = distance * 1.2;
                const targetWorldPos = originalWorldPos.clone().add(
                    direction.clone().multiplyScalar(maxDistance)
                );
                
                // Lerp between original and target in world space
                const newWorldPos = new THREE.Vector3().lerpVectors(
                    originalWorldPos,
                    targetWorldPos,
                    lerpFactor
                );
                
                // Convert back to local space and set position
                const parent = originalData.parent;
                if (parent) {
                    parent.updateMatrixWorld(true);
                    const inverseMatrix = new THREE.Matrix4().copy(parent.matrixWorld).invert();
                    const newLocalPos = newWorldPos.clone().applyMatrix4(inverseMatrix);
                    child.position.copy(newLocalPos);
                } else {
                    child.position.copy(newWorldPos);
                }
                
                child.updateMatrix();
            }
        });
        
        this.currentModel.updateMatrixWorld(true);
        this.updateBoundingBoxHelper();
    }
    
    animateToOriginalPositions() {
        const duration = 1000; // 1 second
        const startTime = Date.now();
        
        // Store starting positions
        const startPositions = new Map();
        this.currentModel.traverse((child) => {
            if (child.isMesh && this.originalPositions.has(child.uuid)) {
                const worldPos = new THREE.Vector3();
                child.getWorldPosition(worldPos);
                startPositions.set(child.uuid, worldPos.clone());
            }
        });
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out)
            const eased = 1 - Math.pow(1 - progress, 3);
            
            // Update world matrices first
            this.currentModel.updateMatrixWorld(true);
            
            this.currentModel.traverse((child) => {
                if (child.isMesh && this.originalPositions.has(child.uuid)) {
                    const originalData = this.originalPositions.get(child.uuid);
                    const originalWorldPos = originalData.worldPosition;
                    const startPos = startPositions.get(child.uuid);
                    
                    // Interpolate in world space
                    const newWorldPos = new THREE.Vector3().lerpVectors(
                        startPos,
                        originalWorldPos,
                        eased
                    );
                    
                    // Convert to local space
                    const parent = originalData.parent;
                    if (parent) {
                        parent.updateMatrixWorld(true);
                        const inverseMatrix = new THREE.Matrix4().copy(parent.matrixWorld).invert();
                        const localPos = newWorldPos.clone().applyMatrix4(inverseMatrix);
                        child.position.copy(localPos);
                    } else {
                        child.position.copy(newWorldPos);
                    }
                    
                    child.updateMatrix();
                }
            });
            
            // Update matrices after position changes
            this.currentModel.updateMatrixWorld(true);
            
            // Update bounding box helper smoothly during animation
            this.updateBoundingBoxHelper();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                // Ensure exact original positions
                this.currentModel.traverse((child) => {
                    if (child.isMesh && this.originalPositions.has(child.uuid)) {
                        const originalData = this.originalPositions.get(child.uuid);
                        child.position.copy(originalData.localPosition);
                        child.updateMatrix();
                    }
                });
                
                // Animation complete - change button text back to "Solution"
                const explodeBtn = document.getElementById('explodeBtn');
                if (explodeBtn) {
                    explodeBtn.textContent = 'Solution';
                }
                this.currentModel.updateMatrixWorld(true);
                
                // Update bounding box helper after reassembly
                this.updateBoundingBoxHelper();
            }
        };
        
        animate();
    }
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        // Handle auto-rotation with easing
        if (this.currentModel) {
            // Determine target speed (ease in when autoRotate is true, ease out when false)
            const targetSpeed = this.autoRotate ? this.autoRotateSpeed : 0;
            
            // Smoothly interpolate current speed towards target speed
            this.currentRotationSpeed += (targetSpeed - this.currentRotationSpeed) * this.rotationEasing;
            
            // Apply rotation if speed is significant
            if (Math.abs(this.currentRotationSpeed) > 0.00001) {
                const angle = this.currentRotationSpeed;
                
                // Rotate camera position around Y axis
                const x = this.camera.position.x;
                const z = this.camera.position.z;
                this.camera.position.x = x * Math.cos(angle) + z * Math.sin(angle);
                this.camera.position.z = z * Math.cos(angle) - x * Math.sin(angle);
                
                // Make camera look at center
                this.camera.lookAt(0, 0, 0);
            } else if (!this.autoRotate) {
                // Fully stop when speed is negligible and autoRotate is off
                this.currentRotationSpeed = 0;
            }
        }
        
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
    
    // Get current breakpoint based on window width
    getBreakpoint() {
        const width = window.innerWidth;
        if (width <= 480) return 'mobile';      // Mobile phones
        if (width <= 768) return 'tablet';      // Tablets
        if (width <= 1024) return 'small-desktop'; // Small laptops
        return 'desktop';                       // Large screens
    }
    
    // Recalculate camera position to fit model in viewport
    fitCameraToModel() {
        if (!this.currentModel) return;
        
        // Recalculate bounding box
        this.currentModel.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(this.currentModel);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        
        // Handle very small or zero-sized models
        if (maxDim < 0.001) {
            console.warn('Model appears to have zero size, using default camera position');
            this.camera.position.set(2.5, 2.5, 2.5);
            this.controls.target.set(0, 0, 0);
            this.controls.update();
            return;
        }
        
        // Get current viewport dimensions
        const container = document.getElementById('canvas').parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        // Calculate camera distance to fit model in viewport
        const fov = this.camera.fov * (Math.PI / 180);
        const aspect = width / height;
        
        // Calculate distance needed to fit the model
        // Use the larger dimension (width or height) to ensure model fits
        const distanceToFit = Math.max(
            maxDim / (2 * Math.tan(fov / 2)),           // Height-based
            maxDim / (2 * Math.tan(fov / 2) * aspect)   // Width-based
        );
        
        // Add padding (120% margin to make object smaller in frame)
        // This ensures consistent appearance across all shapes
        let cameraZ = distanceToFit * 2.2;
        
        // Ensure minimum distance
        cameraZ = Math.max(cameraZ, 1);
        
        // Apply distance multiplier (0.8 to make object appear smaller at default)
        // This moves camera back further for all shapes
        cameraZ *= 0.8;
        
        // Store current camera position and direction
        const currentPos = this.camera.position.clone();
        const currentDistance = currentPos.length();
        const hasValidPosition = currentDistance > 0.001;
        
        // Update camera aspect ratio first (in case it changed)
        this.camera.aspect = aspect;
        this.camera.updateProjectionMatrix();
        
        // Maintain camera angle but adjust distance to fit model
        if (hasValidPosition) {
            // Scale the distance while maintaining direction
            const direction = currentPos.normalize();
            this.camera.position.copy(direction.multiplyScalar(cameraZ));
        } else {
            // Default angle for initial load
            this.camera.position.set(cameraZ, cameraZ * 0.8, cameraZ);
        }
        
        // Update controls target
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }
    
    onWindowResize() {
        const container = document.getElementById('canvas').parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        
        // Recalculate camera position to fit model in new viewport
        if (this.currentModel) {
            this.fitCameraToModel();
        }
    }
    
    toggleWireframe(enabled) {
        if (!this.currentModel) return;
        
        this.currentModel.traverse((child) => {
            if (child.isMesh) {
                if (Array.isArray(child.material)) {
                    child.material.forEach(mat => {
                        if (mat) mat.wireframe = enabled;
                    });
                } else if (child.material) {
                    child.material.wireframe = enabled;
                }
            }
        });
    }
    
    toggleBoundingBox(enabled) {
        if (this.boundingBoxHelper) {
            this.boundingBoxHelper.visible = enabled;
        }
    }
    
    updateBoundingBoxHelper() {
        // Bounding box helper removed - no longer needed
    }
    
    // Public method to add models to the list (kept for compatibility)
    addModel(name, path) {
        const modelList = document.getElementById('modelList');
        if (modelList) {
            const listItem = document.createElement('li');
            listItem.className = 'model-item';
            listItem.dataset.path = path;
            listItem.textContent = name;
            modelList.appendChild(listItem);
        }
    }
}

// Initialize the viewer
const viewer = new ModelExploder();

// Export for use in other scripts if needed
window.ModelExploder = ModelExploder;
window.viewer = viewer;

// Dispatch viewerReady event
window.dispatchEvent(new Event('viewerReady'));

