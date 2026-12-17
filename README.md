# 霧疫：失落邊境（Lost Frontier）

A mobile-first, landscape 3D survival-horror browser game built with Babylon.js. The project is an evolving independent game build, not a verified AAA release.

## Play
GitHub Pages target: https://junxi665.github.io/my-ai-website/

## Controls
- Touch joystick: move
- 奔跑: hold to sprint (uses stamina)
- 躲藏: toggle hiding
- 近戰: close-range melee
- 射擊: ranged attack (uses magazine rounds)
- 裝填: R / 裝填按鈕，從備彈補滿 12 發彈匣
- 拾取: collect nearby supplies
- 地圖: live tactical map
- 背包: food, water, medicine, crafting
- 暫停: resume, save, sound toggle, return to title

Keyboard: Shift sprint; E interact; Space melee; F fire; R reload; H hide; Q dodge; G flashlight; Escape pause. Movement: touch joystick or WASD / arrow keys.

## Main objective
1. Collect at least 2 food and 2 water.
2. Reach the eastern safehouse.
3. Find at least 2 batteries and 3 mechanical parts, then reach the western research station.

Enemy AI includes patrol, detection, pursuit, stagger reactions and archetype-specific attack pressure. Dynamic weather cycles through clear conditions, rain and electrical storms; lighting and fog respond to the day-night cycle. The campaign includes a functioning scavenger trading post, a resource-powered water purifier, three recoverable research records, a tactical map, an alternate story ending, skill progression, crafting and persistent local saves.

## Asset credits
- Babylon.js engine and glTF loader: Babylon.js project.
- Man with Backpack survivor: Vinish.Dev, CC BY 4.0, https://vinish.dev/free-3d-models/casual-people
- Infected Walker and Brute: Vinish.Dev, CC BY 4.0, https://vinish.dev/free-3d-models/zombies
- Bloated Infected: 3DAssets.dev, FPS Survival Forest Outpost character asset, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Modular research station walls, doors, windows and roof: 3DAssets.dev, FPS Survival Forest Outpost building kit, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Forest conifer model: 3DAssets.dev, Tall Conifer 14 m, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Safehouse environment: 3DAssets.dev, Extraction Pad Clearing, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Safehouse water purifier: 3DAssets.dev, Water Purifier Still, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Scavenger outpost environment: 3DAssets.dev, Roadside Landing and Cache, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Derelict Logging Truck: 3DAssets.dev, animated Logging Truck, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- Improvised Scrap Rifle: 3DAssets.dev, FPS Survival Forest Outpost weapon asset, CC0 1.0, https://3dassets.dev/packs/fps-survival-forest-outpost
- The 3DAssets.dev models are AI-assisted authored assets; the CC0 licence permits commercial use and modification.
- Original project assets: app icon, interface, tactical map, procedural fallback props and world-detail meshes.

## Deployment
GitHub Pages publishes the repository through the GitHub Pages Actions deployment workflow. The project workflow in .github/workflows/pages.yml independently validates JavaScript syntax and required files on every push.