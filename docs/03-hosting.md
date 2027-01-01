# Putting Seven Seeds on a server

`npm run build` writes the whole game to `game/dist`: static files, no server code, no data leaves the browser.
Ship only that folder. Do not ship `npx vite build --mode test`: it keeps the test switches.

- Serve it over https (WebGPU needs it) on a host name of its own. Pages on the same origin, such as other
  projects under one `name.github.io`, can read and change the save.
- The page carries its own Content-Security-Policy. Send these headers as well; a meta tag cannot do what they do:

      Content-Security-Policy: frame-ancestors 'none'
      X-Content-Type-Options: nosniff
      Referrer-Policy: no-referrer
      Cross-Origin-Opener-Policy: same-origin
      Cross-Origin-Resource-Policy: same-origin
      Cross-Origin-Embedder-Policy: require-corp
      Permissions-Policy: autoplay=(self), gamepad=(self), fullscreen=(self), keyboard-map=(self), camera=(), microphone=(), geolocation=(), display-capture=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), payment=(), local-fonts=(), xr-spatial-tracking=()
      Strict-Transport-Security: max-age=31536000

- Types: `.js` text/javascript, `.wasm` application/wasm. With `nosniff` a wrong type for `.js` stops the game.
- On a site that shows games in a frame (itch.io), name that site in `frame-ancestors`, leave out
  Cross-Origin-Resource-Policy and Cross-Origin-Embedder-Policy, and check that its frame allows pointer lock.
- From a folder on a PC: `npx vite preview`, or `python -m http.server --bind 127.0.0.1`. Without `--bind` Python
  shows the folder to the whole network. Opening `index.html` by double click does not work.
