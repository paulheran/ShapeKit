# 3D Model Exploder Viewer

An interactive 3D model viewer with explosion functionality that reveals the internal structure and layout of individual objects in your 3D models.

## Features

- **Model Selection**: Choose from multiple 3D models via a dropdown menu
- **Explode Functionality**: Separate model parts to reveal internal structure
- **Interactive Controls**: 
  - Rotate: Left-click + drag
  - Pan: Right-click + drag
  - Zoom: Scroll wheel
- **Adjustable Explosion Intensity**: Control how far parts separate
- **Smooth Animations**: Animated transitions between exploded and assembled states

## Setup

1. **Add Your Models**:
   - Create a `models/` directory in the project root
   - Place your 3D model files (GLTF/GLB format recommended) in this directory
   - Update `models-config.js` with your model information:

```javascript
const MODELS = [
    { name: "My Model 1", path: "models/model1.glb" },
    { name: "My Model 2", path: "models/model2.glb" },
];
```

2. **Serve the Files**:
   Since this uses ES6 modules, you'll need to serve the files through a local server:

```bash
# Using Python 3
python -m http.server 8000

# Using Node.js (if you have http-server installed)
npx http-server -p 8000

# Using PHP
php -S localhost:8000
```

3. **Open in Browser**:
   Navigate to `http://localhost:8000`

## Supported File Formats

- **GLTF/GLB** (Recommended) - Best performance and feature support
- The viewer uses Three.js GLTFLoader with Draco decompression support

## How It Works

1. **Loading Models**: Models are loaded using Three.js GLTFLoader
2. **Explosion Algorithm**: 
   - Calculates the center of each mesh part
   - Determines direction vectors from the model center to each part
   - Displaces parts along these vectors based on explosion intensity
3. **Assembly**: Smoothly animates parts back to their original positions

## File Structure

```
CURSOR_SHAPEKIT/
├── index.html          # Main HTML file
├── viewer.js           # Core viewer logic and explosion functionality
├── styles.css          # UI styling
├── models-config.js    # Model configuration
├── README.md          # This file
└── models/            # Place your 3D models here
    ├── model1.glb
    └── model2.glb
```

## Customization

### Changing Explosion Behavior

Edit the `updateExplodePositions()` method in `viewer.js` to modify:
- Explosion direction calculation
- Distance multipliers
- Animation timing

### Styling

Modify `styles.css` to customize the appearance:
- Color scheme
- Layout dimensions
- UI component styling

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari (may have performance differences)
- Requires WebGL support

## Troubleshooting

### Models Not Loading
- Ensure models are in GLTF/GLB format
- Check that file paths in `models-config.js` are correct
- Verify the server is running and files are accessible
- Check browser console for error messages

### Explosion Not Working
- Ensure your model has multiple separate mesh objects
- Single monolithic meshes won't explode properly
- Models with nested hierarchies work best

### Performance Issues
- Reduce model polygon count
- Use compressed GLB files
- Lower explosion intensity for better performance
- Close other browser tabs to free up resources

## Notes

- The explosion works best with models that have multiple separate parts/meshes
- Models should be properly centered and scaled
- For best results, use GLB format (binary GLTF) with Draco compression

