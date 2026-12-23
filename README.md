# afterimage.thirds

The site for a three person photography collective I'm part of. Each of us has a page, and the photos and videos come straight from our own Google Drive folders, so adding a picture to a folder puts it on the site within about 5 minutes with no redeploy.

**Live:** https://afterimagethirds.netlify.app

## How it works

- Next.js pages read the Drive folders on the server and refresh every 5 minutes
- An image route fetches each photo from Drive, so the API key never reaches the browser
- The home page scatters a random set of frames, with at least one from each of us
- The contact form sends through Web3Forms
- Security headers are set in the Next.js config

## Run it

```bash
npm install
npm run dev
```

The galleries need a Google Drive API key in `.env.local`. [SETUP-DRIVE.md](SETUP-DRIVE.md) walks through it. Names, handles and folder ids are in `src/lib/site.ts`.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Google Drive API, Netlify
