# ORBIS

Your wall map lied to you. **Live:** https://orbis-atlas-six.vercel.app

- **Drag any country** and it changes to its true size as it moves. Every border point is stored as "this far, in this direction" from the middle of the country, then replayed from the new place (`src/geo.js`).
- **Dig** from your town straight through the Earth and find out where you come up.
- **Fly** and see why the ruler line on a map is the long way.
- **Night** shows who is in the dark right now.
- Below that is an atlas: 195 countries, records, the sky, the planets, the Moon and a quiz.

Borders come from Natural Earth and are simplified. `npm install && npm run dev`. Built with d3-geo, canvas and Vite, no framework.
