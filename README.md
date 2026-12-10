# Lliuraments

Aplicació web per fer el seguiment dels lliuraments de les pràctiques d'un curs. Està pensada per a la persona docent: hi registra les pràctiques (títol i data límit) i els alumnes (nom i grup), i marca qui ha lliurat què i quan. La taula principal mostra l'estat de cada cella —lliurat a temps, lliurat tard o pendent—, els totals per alumne i el percentatge d'alumnes que han lliurat cada pràctica.

## Requisits

- [Node.js](https://nodejs.org) (versió 18 o superior, per poder executar `node --test`).

No hi ha cap dependència externa: el servidor i les proves utilitzen només mòduls integrats de Node.js, així que no cal fer `npm install`.

## Com engegar l'aplicació

```sh
npm start
```

Després obriu <http://localhost:3000> al navegador. El port es pot canviar amb la variable d'entorn `PORT`.

## Com executar les proves

```sh
npm test
```

Executa totes les proves amb `node --test`: les proves unitàries de la lògica (`tests/lliuraments.test.mjs`) i les proves de l'API (`tests/api.test.mjs`).

## Estructura de carpetes

```
.
├── server.js              # Servidor HTTP: serveix webs/ i l'API JSON sota /api
├── webs/                  # Tot el web
│   ├── index.html         # La pàgina
│   ├── styles.css         # Els estils
│   ├── main.js            # Codi del DOM
│   └── lliuraments.js     # Lògica pura de l'aplicació (mòdul ES compartit)
├── data/
│   └── lliuraments.json   # El fitxer de dades
├── tests/                 # Les proves (lliuraments.test.mjs i api.test.mjs)
├── AGENTS.md              # Regles del projecte (vegeu la nota final)
├── PLAN.md                # Planificació de tasques
└── tasks/                 # Fitxers de tasques
```

## On es desen les dades

Totes les dades es desen a `data/lliuraments.json`. El fitxer té tres llistes: `practices`, `students` i `deliveries`. Un exemple curt:

```json
{
  "practices": [
    { "id": 1, "title": "Calculadora RPN", "dueDate": "2026-10-15" }
  ],
  "students": [
    { "id": 1, "name": "Laia Ferrer Puig", "group": "2DAM" }
  ],
  "deliveries": [
    { "studentId": 1, "practiceId": 1, "date": "2026-10-13" }
  ]
}
```

- Cada pràctica té `id`, `title` i `dueDate` (format `AAAA-MM-DD`).
- Cada alumne té `id`, `name` i `group`.
- Cada lliurament enllaça un `studentId` amb un `practiceId` i una `date`.

El servidor desa el fitxer de manera atòmica (primer un fitxer temporal, després el canvia de nom).

## Rutes de l'API

| Mètode | Ruta | Descripció |
|---|---|---|
| GET | `/api/data` | Retorna totes les dades. |
| POST | `/api/students` | Afegeix un alumne (`name`, `group`). |
| PUT | `/api/students/:id` | Actualitza el nom i el grup d'un alumne. |
| DELETE | `/api/students/:id` | Elimina un alumne i els seus lliuraments. |
| POST | `/api/practices` | Afegeix una pràctica (`title`, `dueDate`). |
| PUT | `/api/practices/:id` | Actualitza el títol i la data límit d'una pràctica. |
| DELETE | `/api/practices/:id` | Elimina una pràctica i els seus lliuraments. |
| POST | `/api/deliveries` | Marca un lliurament (`studentId`, `practiceId`, `date`). |
| DELETE | `/api/deliveries/:studentId/:practiceId` | Desmarca un lliurament. |

## Avís important

Aquesta és una eina per a **un sol usuari**, **sense login**: està pensada per executar-se a l'ordinador del docent. **No la publiqueu a internet** amb dades reals d'alumnes.

## Nota sobre el desenvolupament

Aquest projecte es desenvolupa amb agents (OpenCode). Les regles de com s'organitzen i s'executen les tasques, els agents disponibles i les convencions del codi són a [`AGENTS.md`](AGENTS.md).
