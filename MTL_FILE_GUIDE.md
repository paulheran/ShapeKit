# MTL File Setup Guide

## File Naming

Your OBJ file (`tinker.obj`) references: `mtllib obj.mtl`

So the MTL file should be named: **`obj.mtl`**

Place it in the same folder as the OBJ file: `models/obj.mtl`

## MTL File Format

The MTL file should define materials that match the material names in your OBJ file:
- `color_16448250`
- `color_16768282`
- `color_4634441`
- `color_3888547`
- `color_8273816`
- `color_15277357`
- `color_2829873`

## Example MTL File Structure

```mtl
# Material definitions for tinker.obj

newmtl color_16448250
Ka 0.2 0.2 0.2
Kd 0.8 0.8 0.8
Ks 0.0 0.0 0.0
d 1.0
Ns 0.0

newmtl color_16768282
Ka 0.2 0.2 0.2
Kd 0.8 0.8 0.8
Ks 0.0 0.0 0.0
d 1.0
Ns 0.0

# ... repeat for all 7 materials
```

## Quick Check

To verify your MTL file is correct:

1. **File name**: Should be `obj.mtl` in the `models/` folder
2. **File location**: `models/obj.mtl`
3. **Material names**: Should match the `usemtl` commands in the OBJ file

## What the Viewer Will Do

The viewer automatically tries to load the MTL file in this order:
1. `models/obj.mtl` ✓ (what your OBJ references)
2. `models/tinker.mtl` (alternative)
3. If neither found, uses default materials (light gray)

## After Adding MTL File

Once you've added `obj.mtl` to the `models/` folder:
1. Refresh your browser (hard refresh: Cmd+Shift+R)
2. Load the model
3. Check console for: `Loaded MTL file: models/obj.mtl`
4. Your model should now have the original colors!

## Troubleshooting

If MTL file still doesn't load:
- Check file name exactly matches: `obj.mtl` (case-sensitive)
- Check file is in `models/` folder (same as OBJ file)
- Check browser console for errors
- Verify MTL file format is correct (starts with `newmtl` commands)

