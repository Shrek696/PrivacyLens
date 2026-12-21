<p align="center">
  <img src="public/duck.png" width="92" alt="DuckGuard Security duck wearing sunglasses">
</p>

# PrivacyLens

**[Open PrivacyLens in your desktop browser](https://shrek696.github.io/PrivacyLens/)**

**What can websites see?** PrivacyLens shows what your desktop browser reveals and which permissions this site has. It runs in your browser, costs nothing and needs no account.

![PrivacyLens dashboard with browser information on the left and site permissions on the right](docs/overview.png)

*Example from a fresh desktop test profile. Your browser, settings and results may differ.*

## Read your results

**Click a row** to see what it means. For example, your time zone can suggest a region even when you block access to your location.

<img src="docs/explanation.png" width="520" alt="The Time zone row opens a short explanation of what UTC reveals">

**Open More details** to see cookie support, local storage, CPU threads, approximate memory, screen color depth and Global Privacy Control. Your browser may round values or leave them out.

## Check who has access

**Privacy Permissions** shows the current site's permissions for the camera, microphone, location and notifications. Other sites have their own settings.

| Status | What it means |
| --- | --- |
| **Allowed** | The site has permission. This alone does not mean a device is in use. |
| **Blocked** | The browser currently prevents access. |
| **Ask First** | The browser may ask before allowing access. |
| **Unavailable** | The browser did not provide a reliable answer. |

Select **Protect your privacy** for advice based on the permissions shown. To change one, open the site controls beside your browser's address bar. Then choose **Refresh analysis** to check again.

<img src="docs/advice.png" width="580" alt="Advice for a browser that asks before allowing access to all four features">

## Change the language or theme

Use the **globe** to search the 20 languages by name or code. Try typing `sve` for Svenska. Arabic, Persian and Urdu use a right-to-left layout. The sun and moon switch between light and dark mode. Reloading returns to English and dark mode.

<img src="docs/language.png" width="390" alt="Searching for sve in light mode finds Svenska, the Swedish translation">

## What stays private

PrivacyLens reads values the browser makes available. It never requests device access, changes permissions, looks up your IP address or sends your results anywhere. It does not create a fingerprint, assign a privacy score, use analytics or save a history.

A **browser fingerprint** is a combination of details that can help a website recognize a browser again. The same browser can share different details depending on its settings. Even the reported name or version can be masked.

<details>
<summary><strong>How the checks work</strong></summary>

- The browser name, version and operating system come from the user agent and available low-entropy browser hints. Screen size uses CSS pixels. Language and time zone come from the browser and its internationalization settings.
- The Permissions API checks existing decisions. If it cannot report notification access, PrivacyLens also checks the browser's read-only notification status.
- Cookie support reflects the browser's general setting. The storage check looks for access to the local storage API without reading or writing entries. It does not test quota or write access.
- Global Privacy Control reports a preference about data sharing when the browser exposes that signal. A website's response to it is outside the scope of this check.
- Fonts, icons and translations are served with the app. A static host can see normal requests for page files. The production Content Security Policy blocks outgoing data connections. The development server uses a local connection for live updates.

</details>

## Run locally

Install Node.js 22.13 or newer with npm. From the project folder, run the following commands and open the local address printed by Vite.

```sh
npm ci
npm run dev
```

<details>
<summary><strong>Build, test and host</strong></summary>

The app uses HTML, CSS, TypeScript and Vite. It needs no application server or API keys.

| Command | Purpose |
| --- | --- |
| `npm run check` | Type-check the app |
| `npm test` | Test browser detection, permissions, privacy safeguards and translations |
| `npm run build` | Type-check and create the static site in `dist/` |
| `npm run preview` | Preview the production build on localhost |
| `npm run test:desktop` | Exercise the build in installed desktop browsers with temporary profiles |

Run the build before the desktop tests. The browser suite looks in standard Windows installation folders. To choose another installation, set `CHROME_BIN`, `EDGE_BIN`, `BRAVE_BIN` or `FIREFOX_BIN` to an executable path. The suite uses a temporary loopback server and checks requests, permission states, storage, language switching and the interface.

The [GitHub Pages workflow](.github/workflows/pages.yml) runs the tests and builds the site on each push to `main`. It publishes only the contents of `dist/`. Vite uses relative asset paths so the site works under a repository subpath. Use HTTPS or localhost for browser APIs that require a secure context.

</details>

## Credits

PrivacyLens is a DuckGuard Security project by [Shrek696](https://github.com/Shrek696). The [MIT license](LICENSE) covers the original code. The supplied duck artwork and favicon are separate from the code license. The bundled fonts use the SIL Open Font License, included for [Figtree](public/Figtree-LICENSE.txt) and [Montserrat](public/Montserrat-LICENSE.txt).
