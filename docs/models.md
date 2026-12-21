# Models

Data de la prova: 21 de desembre de 2026. Aquesta prova mesura els tokens per segon (incloent-hi l'espera) i els encerts sobre tres preguntes.

| Model | On s'executa | Tokens per segon | Encerts |
| --- | --- | --- | --- |
| active-model | servidor del curs | 59.3 | 3/3 |
| deepseek-flash | servidor del curs | 118.5 | 3/3 |
| lfm3:1.7b-q4_K_M | el meu ordinador | 39.8 | 3/3 |

## Conclusió

- **deepseek-flash** per a les feines llargues i repetitives (generar codi, bucles de tasques com `/run-tasks`): és el doble de ràpid que `active-model` (118,5 enfront de 59,3 tokens per segon) i ha encertat les tres preguntes.
- **active-model** per a les feines on no corre pressa i el resultat s'ha de revisar (planificar, revisar codi): és el model per defecte del curs, però aquesta prova només diu que és més lent; amb tres preguntes fàcils tots dos encerten igual.
- **lfm3:1.7b-q4_K_M** (local, en CPU) només per a proves sense connexió o amb dades que no han de sortir de l'ordinador: és el més lent (39,8 tokens per segon) i, tot i encertar les tres respostes, no segueix el format demanat (explica el càlcul en lloc de donar només el número), així que no el faria servir per programar.
