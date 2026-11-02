# 3D assets: sources and licences

Used by the home page section "What's in the bag" (`src/components/site/bag/`).

| File | What | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| `public/3d/sack.glb` | Sack mesh (geometry only; re-skinned as jute, Eset stencil added in code) | [Poly Haven: Cement Bag](https://polyhaven.com/a/cement_bag) | PierreB3D | CC0 1.0 |
| `public/3d/sack-normal.webp` | The sack's normal map (folds, seams), also reused as the liner's crinkle | [Poly Haven: Cement Bag](https://polyhaven.com/a/cement_bag) | PierreB3D | CC0 1.0 |
| `public/3d/jute-color.webp`, `public/3d/jute-normal.webp` | Woven jute (hessian) colour and normal, resized to 512 px | [Poly Haven: Hessian 230](https://polyhaven.com/a/hessian_230) | colormass (photography), Rico Cilliers (processing) | CC0 1.0 |

CC0 needs no attribution; it is recorded here so the origin is clear.

Built in code (no third-party asset): the retail pouch, the GrainPro-style liner,
the coffee beans, the ground coffee and the pouch label (drawn from
`public/brand/eset-mark.png` and the site fonts; the owner's real artwork
replaces it through the media slots `home.bagLabelFront` / `home.bagLabelBack`).
