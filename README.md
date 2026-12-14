# Novi

Novi is a customizable browser desktop starter: a welcome screen, app dock, movable windows, built-in tools, wallpaper themes, and saved local preferences.

## Run it

Open `index.html` in a modern browser, or serve this folder with any static web server. No build step or dependencies are required.

## Publish with GitHub Pages

This repository includes a GitHub Actions workflow that publishes the site when changes are pushed to `main`. In **Settings → Pages**, choose **GitHub Actions** as the build and deployment source. The site will then be available at `https://timertrrn.github.io/Novi/`.

## Make it yours

- Open **Settings** to rename Novi, choose a wallpaper, and toggle interface sounds.
- Upload a custom wallpaper image from Settings; images are kept in this browser.
- Use **Add a link** in Settings to add your own website shortcuts to the desktop and launcher.
- To make a website app by editing code, add an entry to `siteApps` near the top of `app.js`. Change its `name`, `icon`, `color`, and `href` to control its label, icon, and destination:

  ```js
  { id: 'my-site', name: 'My Site', icon: '🌐', color: '#a6e7c7', href: 'https://example.com' }
  ```

  The starter shows fifteen `WIP` tiles with blank white icons: five built-in tools and ten website placeholders. Replace or remove the `siteApps` entries as you add your own sites. Edit `appCatalog` in the same file to rename or change the icons/colors of the built-in apps.
- The small FPS readout shows the browser's page animation frame rate, not game or GPU FPS.
- The Notes app and your preferences are saved in this browser on this device.
- Built-in apps include Links, Notes, Calculator, Clock, and Settings.

This starter stores data locally in the browser; it does not yet provide sign-in or cloud sync. A real account system needs an authentication provider and a backend for securely syncing data across devices. Website shortcuts open in a new tab because many websites block being embedded inside another site.
