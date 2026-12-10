Spinner: the site's loader, 16 square mint dots on a ring with an 8-dot arc rotating once per second.

```jsx
<div style={{ position: "relative", height: 200, background: "#000" }}><Spinner size="small" /></div>
```

- Shown while pages and images load.
- Square dots match the terminal look; no rounded spinner.

Sizes (from Loader.module.css):
- page: a 100×100 box whose ring spans 70px (16 dots of 10px on a 60px ring), centered in 80vh. Shown while a route loads.
- small: the same ring scaled to 40%, about 28px across, centered in whatever it covers. ShowImage and LoadingImage put it over a black box the size of the image until the image loads.
- Centered exactly: the 10px dot is offset by -5px. The site's old Loader sat 5px right and down; REP-242 replaced it with this Spinner (`app/layout.tsx` and HubSpotForm's Suspense fallbacks, ShowImage and LoadingImage).
