# Exemple d'ús de l'eina `cli/`

Execució real amb el servidor del curs (`OPENAI_MODEL="active-model"`), des de `lliuraments/cli`, amb les dades de `data/lliuraments.json`.

## Pregunta 1: dues voltes

```bash
npm start -- "Quantes pràctiques té pendents la Laia?"
```

**Resposta del model** (`FINAL MODEL RESPONSE`):

> La Laia Ferrer Puig (grup 2DAM) té **1 pràctica pendent**:
>
> - **Gestor de fitxers amb CLI** — data límit: 12/12/2026

**Crides a funcions** (resum dels logs; 3 crides al model):

| Volta | `FINISH REASON` | `TOOL CALL DETECTED` | `FUNCTION EXECUTED` |
|---|---|---|---|
| 1 | `tool_calls` | `get_student_by_name` `{"name":"Laia"}` | `{ "id": 1, "name": "Laia Ferrer Puig", "group": "2DAM" }` |
| 2 | `tool_calls` | `get_pending_practices` `{"studentId":1}` | `{ "studentId": 1, "practices": [{ "id": 3, "title": "Gestor de fitxers amb CLI", "dueDate": "2026-12-12" }] }` |
| 3 | `stop` | — | Resposta final amb text |

Fragment dels logs de la primera volta:

```text
USER MESSAGE
Quantes pràctiques té pendents la Laia?
MODEL RESPONSE
{
  "role": "assistant",
  "content": null,
  "tool_calls": [
    {
      "id": "call_e8b1ea3f192c6f081b1470a4",
      "type": "function",
      "function": {
        "name": "get_student_by_name",
        "arguments": "{\"name\":\"Laia\"}"
      }
    }
  ]
}
FINISH REASON
tool_calls

TOOL CALL DETECTED
get_student_by_name
{"name":"Laia"}

FUNCTION EXECUTED
{
  "id": 1,
  "name": "Laia Ferrer Puig",
  "group": "2DAM"
}

TOOL RESULT SENT BACK TO MODEL
```

El model no sap l'`id` de la Laia: primer el demana amb `get_student_by_name` i, amb el resultat, crida `get_pending_practices({ studentId: 1 })`. És el que diuen les `description` de `TOOL_DEFINITIONS`.

## Pregunta 2: dues crides a la mateixa resposta

```bash
npm start -- "Quines pràctiques els falten a la Laia i al Marc?"
```

**Resposta del model:**

> **Laia Ferrer Puig (2DAM)**
> - *Gestor de fitxers amb CLI* — 12/12/2026
>
> **Marc Solé Rovira (2DAM)**
> - *Gestor de fitxers amb CLI* — 12/12/2026
>
> Els dos tenen la mateixa pràctica pendent.

**Crides a funcions** (3 crides al model):

| Volta | `TOOL CALL DETECTED` |
|---|---|
| 1 | `get_student_by_name` `{"name":"Laia"}` i `get_student_by_name` `{"name":"Marc"}` (dues crides a la mateixa resposta) |
| 2 | `get_pending_practices` `{"studentId":1}` i `get_pending_practices` `{"studentId":2}` |
| 3 | Resposta final amb text |

A cada volta, el missatge `assistant` s'afegeix una sola vegada a `messages`, seguit d'un missatge `tool` per cada crida, amb el seu `tool_call_id`.

## Comprovació amb les dades

A `data/lliuraments.json`, la Laia (id 1) i el Marc (id 2) han lliurat les pràctiques 1 i 2 i no tenen cap lliurament de la pràctica 3, «Gestor de fitxers amb CLI» (data límit 2026-12-12). Les respostes coincideixen amb el fitxer i el model no s'ha inventat cap dada.

## Model local (pas 9)

No l'he fet: és opcional i en aquest ordinador no hi ha Ollama instal·lat.
