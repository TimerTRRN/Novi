# Novi

A static, customizable browser desktop for GitHub Pages. No build step or external packages are required.

## Run and publish

Open `index.html` in a browser or serve this folder locally. The GitHub Actions workflow deploys commits pushed to `main` to `https://timertrrn.github.io/Novi/`.

## Customize the apps and images

Edit `siteApps` near the top of `app.js`. Each WIP tile is an object with its own `name`, `icon`, `image`, `href`, `group`, and `showOnHome` values:

```js
{ id: 'site-1', name: 'My Site', icon: '', image: 'images/my-site.png', color: '#ffffff', href: 'https://example.com', group: 'Games', showOnHome: true }
```

Set `href` to an HTTP(S) URL to open that site in its own draggable Novi window. Some websites block embedding in iframes; Novi cannot bypass that restriction. Set `showOnHome: false` to leave an app in the launcher but off the desktop.

Open **Settings** from the dock to change the desktop name, wallpaper, sound, and taskbar auto-hide behavior. You can show or hide apps and create or assign groups there. Right-click any app for quick actions. Drag desktop apps onto each other to group them, drag onto a group to move them, and drag an app from the launcher onto the desktop to add it. These choices are saved in the current browser.

Change `uiImages.brand`, `uiImages.launcher`, or `uiImages.wallpapers` in `app.js` to use your own image files. Set an app's `image` field to replace its icon. The provided cropped Novi mark is used on the welcome screen and as the browser-tab icon. You can also replace `assets/novi-mark.png`. Novi bundles the Manrope variable font under the SIL Open Font License; see `assets/fonts/OFL.txt`.

Press **Tab** to show or hide the animated dock; moving the pointer to the bottom edge reveals it when auto-hide is on. The date and time stay at the top-right; the FPS readout is the browser's page animation rate, not game or GPU FPS.
