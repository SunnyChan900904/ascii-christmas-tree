# Hand-grown ASCII Christmas tree

**Live: https://sunnychan900904.github.io/ascii-christmas-tree/**

Grow a Christmas tree with hand gestures through your webcam, in English or 繁體中文. Inspired by [a reel by lilian.chiuuu](https://www.instagram.com/reel/Df83WTfBx9T/).

To run it locally: `python3 -m http.server 5178` in this folder, then open http://localhost:5178

| Gesture | Result |
|---|---|
| Open palm | Ground pattern ripples out |
| Point and draw circles | Tree grows under the halo |
| Pinch | Star lights |
| Point and draw circles | Lights wind down the tree |
| Both palms open | Presents drop |
| Heart with both hands | Reindeer appears |
| Bunched fingertips | Snow falls |
| Two fists for 1.2 s | Start again |

- `i18n.js`: all on-screen text, English and Traditional Chinese. Switch with the tab at the bottom left, or press `L`.
- `gestures.js`: hand landmarks to gestures. Thresholds live here.
- `main.js`: step order (`STEPS`), animation timing, camera.
- `scene.js`: particles, low-resolution render, character pass. `ROWS` sets character size.

Hand tracking (MediaPipe) and its model load from the internet when the camera starts.
