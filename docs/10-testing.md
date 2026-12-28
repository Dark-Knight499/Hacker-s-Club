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

## The full list, 28 December

- `tests/api.test.mjs`: forms, dashboard, limits, hostile clip files, messy clip names, dares and rules
- `tests/security.test.mjs`: 21 attacks on a running copy
- `tests/check.py`: every page on phone and desktop, a simulated TV
- `tests/edge.py`: real midnight in four time zones, late arrivals, January and February, a clip or castle that won't load, no WebGL, less motion, slow internet, storage blocked, 320 px wide

It found one bug: tapping Rehearse before a slow clip had loaded did nothing. Now it waits, then starts.
