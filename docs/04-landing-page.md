# Landing page

File: `site/home.html`. One file with its own styles and scripts. `app/route.js` serves it at `/`.

## The journey

1. **Opening.** Black hole, "Hackers Club" in huge type, "We show what's possible with tech.", and a lime ring: "Scroll to cross over".
2. **Falling.** The name and line fade. In the dark: "Most people stop at the horizon."
3. **Crossing.** A lime circle opens from the centre and fills the screen.
4. **"This is the other side."** The headset pawn on a chessboard, beside the signup form.
5. **"Half-finished is welcome. Pretending isn't."** Navy band.
6. **"Home for the outliers."** A crowd of identical dots, and one blue pawn far away: "You".
7. **"Bring the crazy idea. Leave with the people to build it."** Meet your kind of crazy, find your people, make it real, send it out into the world.
8. **House rules.** Bring a project, a question or a bad idea. Anyone can speak. Tech or not, you belong here. If you learn something, pass it on. We meet every month, even if only five people come.
9. **The motto,** with Join the club and a link to the New Year page.
10. **Footer.** "Want to reach out? Write to the first outlier." with the email.

## The black hole

- A WebGL shader follows light as it bends around the hole, 130 steps per pixel. Nothing is a video or an image.
- Scrolling moves the camera from 13.5 to 1.6 units away (the edge of the hole is at 1).
- The section is 340% of the screen height. Text fades between 6% and 30% of it, the horizon line shows from about 36% to 78%, and the lime opens from 76% to 98%.
- It draws fewer pixels on phones, and lowers its own quality if frames get slow.
- It stops drawing when it's off screen.
- Without WebGL, a plain glow shows instead. With reduced motion on, it's a still picture and the ride is skipped.

**Change the colours:** in the shader, `disk()` holds the gas colours from outer to inner.

## The ring

Tapping it rides through in 6 seconds and lands on the form. Any scroll, touch or key hands control back.

## Secrets (don't announce them)

- Tap the pawn five times. It hops, a crown drops, and a note says: *A pawn that makes it all the way across becomes a queen. You found it. Say "promotion" at the next meetup.*
- The browser console greets whoever opens it, and hints at the pawn.
- Give a small reward when someone says "promotion": a sticker, or the first demo slot.
- If nobody finds it in a couple of weeks, post the crowned pawn with no caption.

## LinkedIn

There's a hidden LinkedIn slot: `LINKEDIN` near the form script. It's empty on purpose, because it would reveal the founder's name.
