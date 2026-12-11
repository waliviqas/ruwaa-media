# Ruwaa Media website

Draft designs for the Ruwaa Media photography site. Open `index.html` to pick a direction.

Each direction has three pages:

- **Home**: the logo and name, then the photo roulette (it spins, pauses on hover, can be stopped, dragged and clicked), the mission, what we capture, how booking works, and the team.
- **Galleries**: Weddings, Events, Sports and Photo Shoots, in mixed photo sizes. Click any photo to see it full screen.
- **Booking**: a request form. Every field is required. Nothing is booked automatically, and every request arrives as "pending".

## Run it

It's plain HTML, CSS and JavaScript with no build step:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What to fill in

| What | Where |
| --- | --- |
| Booking email, Instagram, Facebook, TikTok | `shared/js/config.js` |
| Form service (so requests arrive without opening the visitor's email app) | `formEndpoint` in `shared/js/config.js` |
| Real photos for each gallery | `shared/js/gallery-data.js` (put the files in `images/<category>/`) |
| Mission statement, team names and bios | the Home page of the chosen direction |
| Clear-background logo files | `assets/logo/` |

Until `formEndpoint` is set, sending the form opens the visitor's email app with every detail filled in, addressed to the booking email. A free form service such as Formspree gives you a URL to put there, and requests then go straight to the inbox.

## Logo files

`assets/logo/logo-gold.png` and `logo-ivory.png` were made from the Instagram logo for dark backgrounds. `logo-original.png` is the same logo with the gray background removed. Replace them with the official clear-background files when they arrive.
