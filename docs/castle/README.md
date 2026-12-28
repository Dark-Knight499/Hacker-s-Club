# The castle

Modelled and lit in [Blender](https://www.blender.org) by `build.py` (`pip install bpy`), then rendered with Cycles. The website never loads Blender, only the finished pictures in `public/castle/`:

- `castle.webp`, `castle-small.webp`: the castle at night (the small one is for phones)
- `light.webp`: the same castle lit from the left (red), above (green) and right (blue). `public/castle.js` tints these with each firework, so every burst lights the walls
- `tv.jpg`, `story.jpg`, `share.jpg`: the TV ending, the picture people share, and the link preview

Render: `python3 build.py base 2600 2132 80 base.png`, then `L`, `C` and `R` at 1300 x 1066.

**Credits.** Stone, slate and rock come from [Poly Haven](https://polyhaven.com) scans (medieval_blocks_03, roof_slates_02, rock_face_03, stone_pathway, sandstone_cracks; CC0), taken from the npm package `@zaisma/materials-realistic` ([PolyForm Shield 1.0.0](https://polyformproject.org/licenses/shield/1.0.0)). The texture files themselves are not in this repo. To be free of that licence, download the same five from Poly Haven and render again.
