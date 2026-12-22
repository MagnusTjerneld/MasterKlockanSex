# Master klockan sex

Teknikövning: ett rum i ett peka-och-klicka-äventyr, från prompt till spelbart i mobilen.

- `game/` är hela spelet, statiska filer utan byggsteg. Publiceras till GitHub Pages av `.github/workflows/pages.yml` vid push till main.
- `game/js/room.js` är innehållet: repliker, föremål, klickytor, regler och tips.
- `game/js/main.js` är motorn (Phaser 4.3.0, medföljer lokalt).
- `raw/` är originalen från ElevenLabs (bilder: gpt-image-2.6-sunburst, röster: eleven_v4, musik: eleven_music_v2_5).
- `tools/fetch.py` hämtar genereringar, `tools/names.json` kopplar id till filnamn.
- `tools/build.py` skär sprites, gör musikloopen och skriver `game/js/meta.js`.
- `tools/ui.py` gör knappark och appikoner.
- `tools/og.py` gör länkbilden för Facebook med flera.
- `tools/stamp.py` ger service workern version och fillista vid publicering.
- `tools/test_pwa.py` testar telefonläge, fullskärm och offline.
- `tools/play.py` spelar igenom hela pusslet i Chrome, liggande och stående.

Provkör lokalt: `python3 -m http.server -d game`

## Regelspråket i room.js

`do` är en lista steg: `say:replik`, `face:left|right`, `give:föremål`, `take:föremål`, `set:flagga`, `sfx:ljud`, `wait:ms`, `end`.
`if` är en lista villkor: `flagga`, `has:föremål`, `!flagga`. Första regel som stämmer körs.

## Kända begränsningar

- Golvet måste vara konvext, det finns ingen vägsökning runt hinder.
- Fullskärm med låst liggande läge kräver Android. På iPhone får man vända telefonen själv.
- Vera har bara sidoprofil, så hon går i profil även inåt och utåt i bild.
- Munnen växlar mellan öppen och stängd, det är ingen riktig läppsynk.
