# Testing

```
npm run check      every clip has what it needs
npm run build
npm test           the API, against a throwaway database
```

For a full click-through at phone and desktop size:

```
pip install playwright
playwright install chromium
python tests/check.py
```

It covers all signup paths, the ride, the secret, each clip's timing, Add your scene, and the dashboard. Neither test touches real signups.

## By hand before sharing

1. Real iPhone and a cheap Android: scroll the landing page, rehearse a clip, listen for the sound.
2. One real signup, then find it in `/admin`.
3. Send yourself the link on WhatsApp and look at the preview.

## Not checked yet

Real phones, a real Chromecast or AirPlay TV, YouTube clips, and the live site with its real Neon database.
