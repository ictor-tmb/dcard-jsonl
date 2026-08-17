# dcard-jsonl

`dcard` turns a JSONL dataset into a Markdown dataset card: record count, label distribution, and field coverage. Everything runs on Node built-ins, so there is nothing to install beyond Node 22.

## Quick start

```sh
git clone https://github.com/ictor-tmb/dcard-jsonl
cd dcard-jsonl
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Example input (`data.jsonl`, DNS query records):

```json
{"qname":"a.example","rtype":"A","ttl":300}
{"qname":"b.example","rtype":"AAAA","ttl":600}
{"qname":"c.example","rtype":"A"}
{"qname":"d.example","rtype":"TXT","ttl":60}
```

The generated `CARD.md` starts like this:

```md
# DNS queries

Input file: `data.jsonl`

## Summary

- Records: 4
- Invalid lines: 0
- Blank lines: 0
- Label field: `rtype`
- Distinct labels: 3
```

## Flags

| Flag | Default | Meaning |
| --- | --- | --- |
| `--out <path>` | `CARD.md` | file the card is written to |
| `--label <field>` | `rtype` | field used for the label table |
| `--title <text>` | input file name | heading of the card |
| `--limit <n>` | `10` | rows shown per table |
| `-h`, `--help` | | print usage and exit |

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | card written |
| `2` | bad arguments or unknown flag |
| `3` | input file could not be read |

## Counting rules

- Blank lines are skipped and counted in the summary.
- Lines that are not JSON objects are counted as invalid and skipped.
- Records without the label field are grouped under `(missing)`.
- Coverage is `present / rows` and is shown with one decimal.

## Tests

```sh
node --experimental-strip-types --test tests/
```
