# One Bag 2027

A small tracker for living from one 8.5-litre backpack: what is worn, what is in the bag, what is strapped outside and what waits in the base cupboard. It starts on 1 January 2027 and keeps working for as many years as you continue.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

To use it on a phone, serve the folder (`python3 -m http.server 8080`) and open the address from the phone on the same Wi-Fi, or host the folder on any static host. On iPhone, Share → Add to Home Screen.

## Put it online with GitHub Pages

The app is plain files with relative paths, so it runs from any folder, including `https://<user>.github.io/<repo>/`.

1. Push this folder to a GitHub repository.
2. In the repository: Settings → Pages → Build and deployment → Source: "Deploy from a branch", Branch: `main`, folder `/ (root)`.
3. Open the address GitHub shows after a minute or two. On the iPhone, Share → Add to Home Screen.

After a later push, the app shows the new version the second time it is opened: the first visit refreshes the stored copy in the background.

Everything in the repository is public, including `data.js` (the list of what I own) and `img/` (the pictures).

## What it does

- **Kit:** hold and drag an item to another place (worn, bag, outside, base), with Undo after each move. Tap an item to add your own photo, replace it or let it go, each with a reason.
- **Consumables:** toothpaste, tissues, soap and the like are kept in a place like anything else, but have their own overview with a one-tap restock, and are not counted as possessions.
- **Trips:** log a trip with everything that came along. Each item shows how many trips it has been on.
- **Timeline:** one row per kind of item, one column per year or per month, filled only where something changed, with the reason.
- **Log:** every move, swap, pack test and trip, newest first. Tap an entry to correct its date, reason or price, or to bring back something let go by mistake.
- **Progress:** badges, the monthly pack test, a 30-day wish list, spending, a Markdown export for writing it up, and backup export and import.
- **Offline:** once opened from a web address, the app is kept on the device and opens with no signal.

## Your data

Everything is stored in the browser on the device (local storage). Nothing is sent anywhere. Use Progress → Export backup to save a copy or move to another device.

## Files

| File | Purpose |
|---|---|
| `data.js` | The starting list. Edit names, litres and icons here before first use. |
| `logic.js` | All rules: bag limit, outside slots, timeline, trips, badges. No DOM. |
| `app.js` | Rendering, events, storage. |
| `test.mjs` | Checks for the rules: `node test.mjs`. |
| `test-ui.mjs` | Drives every screen without a browser: `node test-ui.mjs`. |
| `test-offline.mjs` | Loads the app in a real browser, cuts the network and reloads: `node test-offline.mjs`. |
| `sw.js` | Service worker that keeps the app on the device for offline use. |
| `img/` | Product photos shown until you add your own. |
| `icon.svg`, `icon-*.png`, `apple-touch-icon.png`, `manifest.webmanifest` | App icon and home-screen setup. |

## Photo credits

Product photos in `img/` are for personal use in this app and should not be republished.

- `aer.jpg`: manufacturer product photo (Aer).
- `darntough.jpg`: shop product photo of the Darn Tough Hiker Quarter sock.
- `watch.jpg`, `wallet.jpg`, `torch.jpg`: my own photos.
- `compass.jpg`, `ugreen.jpg`, `adapter.jpg`, `tshirt.jpg`, `boxers.jpg`, `belt.jpg`, `shirt.jpg`, `baselayer.jpg`, `beanie.jpg`, `gloves.jpg`, `buff.jpg`: shop product photos I saved for my own items.
- `shorts.jpg`: Decathlon product photo.
- `uniqlo-leggings.jpg`: Uniqlo product photo.
- `hoodie.jpg`, `flannel.jpg`, `jeans.jpg`: shop product photos I saved for my own items.
- `passport.jpg`: a stock photo of a German passport cover that I supplied.
- `powerbank.jpg`, `toothpaste.jpg`: manufacturer product photos (NeoSeek, Natch).
- `mug.jpg`, `pan.jpg`, `pot.jpg`: IKEA product photos, used as stand-ins for generic items.
- `towel-grey.jpg`, `towel-blue.jpg`: shop product photos I saved for my own towels.
- `razor.jpg`: dm product photo (Wilkinson Sword).
- `jacket-*.jpg`, `shoes-*.jpg`, `clippers.jpg`, `scissors.jpg`: shop product photos I saved for my own items.
- `floss.jpg`: "Dental floss.png", Wikimedia Commons, CC BY-SA 4.0.
- `toothbrush.jpg`: "Toothbrush 20050716 004", Wikimedia Commons, public domain.
- `iphone.jpg`, `airpods.jpg`, `macbook.jpg`, `cable.jpg`: Apple product photos.
