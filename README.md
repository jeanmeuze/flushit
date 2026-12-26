# Flush it! · Riool Rodeo

Raas op een vliegende wc door de buis, spring over ratten en koper, ontwijk vetbergen en spoel door.
Overgezet van het spel Riool Rodeo uit de Loodgieters Arcade.

## Lokaal spelen

```
npm install
npm run dev
```

Open http://localhost:3000. Lokaal draait een tijdelijke database in het geheugen; scores verdwijnen als je stopt.
`npm test` test de API.

## Hoe het werkt

- `public/`: het spel (three.js via jsDelivr, geen buildstap).
- `api/player.js`: bij het eerste bezoek kiest de speler een naam. Een willekeurige sleutel in een HttpOnly-cookie herkent de browser daarna; de database bewaart alleen de hash. Er is geen wachtwoord: een andere browser is een andere speler.
- `api/scores.js`: de 10 beste scores ooit. Elke gespeelde score telt, dus een speler kan er meermaals in staan.
- `scripts/migrate.mjs`: maakt bij elke build de tabellen aan in Neon en werkt ze bij.

## Hosting

Vercel deployt elke push naar `main`. De Neon-integratie zet `DATABASE_URL`.

## Beperking

De score wordt in de browser berekend en is dus niet fraudebestendig.
