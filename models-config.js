// Configuration file for 3D models
// Add your models here in the following format:
// { name: "Display Name", path: "path/to/model.glb" }

const MODELS = [
    { name: "Shape 1", path: "models/shape1_3/tinker.obj" },
    { name: "Shape 2", path: "models/shape2_4/tinker.obj" },
    { name: "Shape 3", path: "models/shape3_1/tinker.obj" },
    { name: "Shape 4", path: "models/shape4_3/tinker.obj" },
    { name: "Shape 5", path: "models/shape5/tinker.obj" },
    { name: "Shape 6", path: "models/shape6_3/tinker.obj" },
    { name: "Shape 7", path: "models/shape7_3/tinker.obj" },
    { name: "Shape 8", path: "models/shape8/tinker.obj" },
    { name: "Shape 9", path: "models/shape9/tinker.obj" },
    { name: "Shape 10", path: "models/shape10_2/tinker.obj" },
    { name: "Shape 11", path: "models/shape11/tinker.obj" },
    { name: "Shape 12", path: "models/shape12_4/tinker.obj" },
    { name: "Shape 13", path: "models/shape13/tinker.obj" },
    { name: "Shape 14", path: "models/shape14/tinker.obj" },
    { name: "Shape 15", path: "models/shape15/tinker.obj" },
    { name: "Shape 16", path: "models/shape16/tinker.obj" },
];

// Initialize models - add to list immediately
function addModelsToDropdown() {
    const modelList = document.getElementById('modelList');
    if (!modelList) {
        console.warn('Model list element not found, retrying...');
        setTimeout(addModelsToDropdown, 100);
        return;
    }
    
    // Clear existing items
    modelList.innerHTML = '';
    
    // Add models as list items
    MODELS.forEach(model => {
        const listItem = document.createElement('li');
        listItem.className = 'model-item';
        listItem.dataset.path = model.path;
        listItem.textContent = model.name;
        modelList.appendChild(listItem);
    });
    
    console.log(`✓ Loaded ${MODELS.length} models into list:`, MODELS.map(m => m.name));
}

// Auto-load first model when viewer is ready
function autoLoadFirstModel() {
    if (MODELS.length === 0) return;
    
    if (window.viewer && typeof window.viewer.loadModel === 'function') {
        console.log('Auto-loading first model:', MODELS[0].name);
        setTimeout(() => {
            window.viewer.loadModel(MODELS[0].path);
        }, 200);
    } else {
        // Wait for viewer to be ready
        setTimeout(autoLoadFirstModel, 100);
    }
}

// Add models to dropdown immediately when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        addModelsToDropdown();
        autoLoadFirstModel();
    });
} else {
    // DOM already loaded
    addModelsToDropdown();
    autoLoadFirstModel();
}

// Also listen for viewerReady event as backup
window.addEventListener('viewerReady', () => {
    console.log('Received viewerReady event');
    addModelsToDropdown();
    autoLoadFirstModel();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MODELS };
}

