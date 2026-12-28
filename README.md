# Sayan’s portfolio

Start the preview with `npm run dev` and open [localhost:5173](http://127.0.0.1:5173/). The server binds to loopback. Set the `PORT` environment variable to use another port. No package installation is required. Run `npm run build` to assemble the static site in `dist/` and `npm run preview` to serve that directory. Node.js 22 or newer is required for the local commands.

## Edit the content

Update your contact details, experience, and projects in `src/portfolio.js`.

## Landscape

`src/landscape.js` mounts the figure and manages pointer interactions, shortcuts, and the animation lifecycle. `src/scene-light.js` handles WebGL lighting and localized displacement. `src/scene-life.js` draws grass and wildlife on its own canvas. The generated day, twilight, and night paintings are in `assets/` with the feather mask and gallery thumbnails.

Move across the grass or tap it for a gust. Enable environmental sound to hear the temple bell and wind chime, then tap the objects in the artwork. The pause button controls scene motion, and D and N switch between the day and night paintings. The scene follows your system’s reduced-motion preference on first load.

Both audio channels start muted. The local loops in `assets/nara-*.mp3` use original Sound recordings. Day and night ambience crossfade with each other when the theme changes, while the music keeps playing at its own level. The two interactive bells use original synthesized effects.
