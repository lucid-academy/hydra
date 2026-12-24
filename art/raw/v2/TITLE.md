# Title illustration and background

[Piotr's illustration](../../../public/images/title_illustration.png) supplies all eight moving heads and necks. Since 2026-12-23 that copy has the second neck behind the long-tongued head painted out with the sky plate ([untouched original](../../archive/2026-12-23-title/public/title_illustration.png)). The built-in OpenAI ImageGen tool filled in the scenery behind the Hydra in [key_art_title_sky.png](key_art_title_sky.png). The game uses a [WebP copy](../../../public/images/title_sky.webp) for the sky between the necks and the spaces exposed by motion.

The still and animated covers use the same eight silhouettes. Each one follows a single continuous mesh from the fixed shoulder up to the moving skull. The bend spreads over several rows of scales, while the jaw, eye and tongue move together. The game samples nearby brushwork once to restore the missing spines and the scales behind overlapping heads. Reduced motion keeps the meshes in their resting pose.

Regenerate the WebP from the repository root with

```sh
node -e "require('sharp')('art/raw/v2/key_art_title_sky.png').webp({quality:86}).toFile('public/images/title_sky.webp').then(console.log)"
```

## Background edit prompt

Use case: precise object removal for a layered animated videogame title. Create ONLY a background clean plate from the provided 16:9 image of a hydra emerging from a swamp, same crop, composition, landscape proportions. Remove ALL the heads, tongues, and long raised necks of the hydra from the left 58 percent of the frame. Paint in exactly what is behind them: the same dark, desaturated green slate teal storm clouds in the top left, and a misty dark reed swamp receding into a forest of thin, bare, broken black sticks low below the horizon. Preserve the silhouettes of all the existing trees. Keep the swamp extremely dark and muted. COMPOSITION MATTERS. Keep the hydra's heavy bronze coiled body in the water very low in the frame and precisely in place in the bottom third, starting below y=60% of the height, but that is ALL that should be visible of the hydra. There must be no remaining necks, snakeheads, eyes, sharp teeth, dragon parts or tongues up against the sky. Careful inpainting, matching the brushwork and lighting in this exact painting. It will go behind the moving necks in an animation, most of this space will be obscured. Everything except the erased necks stays in the same position. Keep the sun on the right, the castle, tiny riders, sunset, cloud positions and foreground edges identical. No text, no graphics, no other additions.
