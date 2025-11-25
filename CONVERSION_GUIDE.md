# Converting OBJ to GLTF/GLB - Recommended Solution

## Why Convert?

OBJ files from Tinkercad can have compatibility issues with Three.js. GLTF/GLB format is:
- More reliable and widely supported
- Better for web applications
- Includes materials and textures properly
- Smaller file sizes
- Better performance

## Method 1: Online Converter (Easiest)

### Option A: glTF.report (Recommended)
1. Go to https://gltf.report/
2. Upload your `tinker.obj` file
3. Download the converted `.glb` file
4. Place it in the `models/` folder
5. Update `models-config.js` to use the `.glb` file

### Option B: AnyConv
1. Go to https://anyconv.com/obj-to-gltf-converter/
2. Upload your OBJ file
3. Download the GLTF file
4. Rename to `.glb` if needed

## Method 2: Blender (Free, Most Control)

1. **Download Blender**: https://www.blender.org/download/
2. **Import OBJ**:
   - Open Blender
   - File → Import → Wavefront (.obj)
   - Select your `tinker.obj` file
3. **Export as GLTF**:
   - File → Export → glTF 2.0 (.glb/.gltf)
   - Choose `.glb` format (binary, recommended)
   - Click "Export glTF 2.0"
4. **Place the file** in your `models/` folder
5. **Update models-config.js**:
   ```javascript
   const MODELS = [
       { name: "Tinker", path: "models/tinker.glb" },
   ];
   ```

## Method 3: Command Line (For Developers)

### Using obj2gltf (Node.js)
```bash
npm install -g obj2gltf
obj2gltf -i models/tinker.obj -o models/tinker.glb
```

### Using assimp (Cross-platform)
```bash
# Install assimp first
assimp export models/tinker.obj models/tinker.glb
```

## After Conversion

1. **Update models-config.js**:
   ```javascript
   const MODELS = [
       { name: "Tinker", path: "models/tinker.glb" },
   ];
   ```

2. **Remove or keep the OBJ file** (you can keep both)

3. **Refresh your browser** - the GLB file should load much better!

## Troubleshooting

- **If conversion fails**: Try a different converter
- **If model looks different**: Check material settings in Blender before export
- **If file is too large**: Use `.glb` format (binary) instead of `.gltf` (text)

## Quick Test

After converting, you should see:
- ✅ Model loads without errors in console
- ✅ Green bounding box around the model (for debugging)
- ✅ Model is visible and properly lit
- ✅ Explode functionality works

