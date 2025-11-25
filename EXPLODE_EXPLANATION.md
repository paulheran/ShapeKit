# Why Explode Didn't Work - Explanation

## The Problem

The explode functionality works by **separating individual mesh objects** within your 3D model. If your GLB file contains only **one single mesh** (all parts combined), there's nothing to separate - it's like trying to explode a solid block of stone.

## How Explode Works

1. **Finds all separate meshes**: The viewer traverses your model and identifies each `THREE.Mesh` object
2. **Stores original positions**: Each mesh's position is saved
3. **Calculates explosion direction**: Each part moves outward from the model's center
4. **Separates the parts**: Each mesh moves independently

**If there's only 1 mesh = nothing to separate!**

## Solutions

### Option 1: Export with Separate Parts (Recommended)

When exporting from your 3D software (Tinkercad, Blender, etc.), make sure each part is a **separate object/group**:

#### In Tinkercad:
- Each colored/shaped part should be a separate group
- Don't combine all parts into one object
- Export as GLB (it should preserve separate groups)

#### In Blender:
- Each part should be a separate object in the scene
- Don't join all meshes together
- File → Export → glTF 2.0 (.glb)
- Make sure "Selected Objects Only" is unchecked if you want all parts

#### In Other Software:
- Keep parts as separate objects/groups
- Don't merge or combine them
- Export as GLB format

### Option 2: Split Mesh by Materials (Advanced)

If your model has different materials on different parts, we could add functionality to split the mesh by material groups. This would require code changes.

### Option 3: Manual Splitting in Blender

1. Import your GLB into Blender
2. Select the mesh
3. Go into Edit mode (Tab)
4. Select faces that belong to one part
5. Press `P` → "Selection" to separate
6. Repeat for each part
7. Export as GLB

## How to Check Your Model

Open the browser console (F12) and look for the log message when loading:
```
Model loaded: { totalMeshes: X, ... }
```

- **If totalMeshes = 1**: Your model is one solid piece (explode won't work)
- **If totalMeshes > 1**: Your model has multiple parts (explode will work!)

## Quick Test

After re-exporting with separate parts:
1. Load the model
2. Check console for mesh count
3. If it shows multiple meshes, explode should work!

