// Rummet som ren data. Ett nytt rum = en ny fil som denna; motorn (main.js) rörs inte.
// Koordinater i bakgrundens pixlar (1280 x 720). "stand" = var Vera ställer sig.
window.LINES = {
  v_intro:   ['vera', 'Tio över tre på natten. Skivbolaget vill ha mastern klockan sex, och bandspelaren är stendöd.'],
  v_tape:    ['vera', 'Säkringen är borta. Inte trasig. Borta.'],
  v_mug:     ['vera', 'Gårdagens kaffe. Iskallt. Möjligen förrgårdagens.'],
  v_rack:    ['vera', 'Rörkompressorerna. Varma nog att steka ägg på.'],
  v_heat:    ['vera', 'Rörvärmt kaffe. Rundare i botten, mjukare i toppen.'],
  v_ask:     ['vera', 'Tord. Var är säkringen?'],
  v_fuse:    ['vera', 'Kom igen nu, gamla vän.'],
  v_win:     ['vera', 'Den lever! Tord, vi hinner!'],
  v_guitars: ['vera', 'Tre gitarrer, och ingen av dem är stämd.'],
  v_sofa:    ['vera', 'Om jag sätter mig där vaknar jag på torsdag.'],
  v_desk:    ['vera', 'Fyrtioåtta kanaler, och felet sitter alltid i den fyrtionionde.'],
  v_nope:    ['vera', 'Nej. Det där hjälper inte.'],
  t_deny:    ['tord', 'Vilken säkring? Jag vet ingenting om nån säkring. Jag tänker bättre med varmt kaffe.'],
  t_cold:    ['tord', 'Kallt kaffe? Det är ett brott, Vera.'],
  t_confess: ['tord', 'Okej. Det var jag. Jag lånade säkringen till brödrosten. Här, ta den.'],
  t_end:     ['tord', 'Det blir ingen macka i natt, alltså.']
};

window.ITEMS = {
  cold: { name: 'Kallt kaffe', frame: 0 },
  hot:  { name: 'Varmt kaffe', frame: 1 },
  fuse: { name: 'Säkring',     frame: 2 }
};

window.ROOM = {
  start: { x: 470, y: 600 },
  // Konvex golvyta: raka gångvägar räcker, ingen vägsökning behövs
  floor: [[200, 505], [1000, 495], [1015, 560], [1000, 690], [290, 690], [262, 600]],
  // Figurhöjd i pixlar vid två djup
  depth: { y0: 495, h0: 315, y1: 690, h1: 425 },
  npc: { x: 688, y: 494 },

  // Först i listan vinner när ytor överlappar. "if" läser flaggor och föremål ("!" = inte).
  // Första regel vars villkor stämmer körs. "use" gäller när spelaren valt ett föremål.
  spots: [
    { id: 'mug', name: 'Kaffemugg', rect: [282, 296, 66, 58], stand: [335, 508], gone: 'tookMug',
      look: [{ do: ['face:left', 'say:v_mug', 'sfx:mug', 'set:tookMug', 'give:cold'] }] },

    { id: 'tord', name: 'Tord', rect: 'npc', stand: [585, 520],
      look: [
        { if: ['won'], do: ['face:right', 'say:t_end'] },
        { if: ['gotFuse'], do: ['face:right', 'say:t_end'] },
        { do: ['face:right', 'say:v_ask', 'say:t_deny', 'set:asked'] }
      ],
      use: {
        cold: [{ do: ['face:right', 'say:t_cold'] }],
        hot:  [{ do: ['face:right', 'take:hot', 'sfx:mug', 'say:t_confess', 'give:fuse', 'set:gotFuse'] }]
      } },

    { id: 'tape', name: 'Bandspelare', rect: [872, 136, 162, 156], stand: [905, 512],
      look: [
        { if: ['won'], do: ['face:right', 'say:v_win'] },
        { do: ['face:right', 'say:v_tape', 'set:sawTape'] }
      ],
      use: { fuse: [{ do: ['face:right', 'say:v_fuse', 'take:fuse', 'sfx:tape', 'set:won', 'wait:1400', 'say:v_win', 'say:t_end', 'end'] }] } },

    { id: 'rack', name: 'Rörkompressorer', rect: [735, 300, 104, 134], stand: [815, 512],
      look: [{ do: ['face:left', 'say:v_rack'] }],
      use: { cold: [{ do: ['face:left', 'take:cold', 'sfx:mug', 'wait:500', 'give:hot', 'say:v_heat'] }] } },

    { id: 'guitars', name: 'Gitarrer', rect: [18, 212, 200, 280], stand: [235, 540],
      look: [{ do: ['face:left', 'say:v_guitars'] }] },
    { id: 'sofa', name: 'Soffa', rect: [1022, 295, 258, 195], stand: [990, 540],
      look: [{ do: ['face:right', 'say:v_sofa'] }] },
    { id: 'desk', name: 'Mixerbord', rect: [300, 255, 400, 120], stand: [450, 515],
      look: [{ do: ['face:right', 'say:v_desk'] }] }
  ],

  // Ledtrådar i ordning: första vars villkor stämmer visas
  hints: [
    { if: ['won'], text: 'Klart! Mastern är räddad.' },
    { if: ['has:fuse'], text: 'Välj säkringen och tryck på bandspelaren.' },
    { if: ['has:hot'], text: 'Någon här inne tänker bättre med varmt kaffe.' },
    { if: ['has:cold', 'asked'], text: 'Kaffet är kallt. Finns det något varmt i rummet?' },
    { if: ['asked'], text: 'Tord vill ha kaffe. Titta på bordet till vänster.' },
    { if: ['sawTape'], text: 'Tord ser skyldig ut. Prata med honom.' },
    { text: 'Börja med att titta på bandspelaren.' }
  ]
};
