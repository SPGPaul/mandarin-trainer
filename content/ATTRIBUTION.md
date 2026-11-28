# Attribution

The Course content in this folder (`content/`) is licensed under [CC BY-SA 4.0](LICENSE). It is adapted from the sources below. Each Item records the source it was taken from or checked against in its `source` field (`handedict`, `cc-cedict`, `wikivoyage`, `tatoeba:#<id>`, or `ai` for text written fresh).

All of these sources have been **modified**: entries were selected, shortened, re-worded for travel use and combined with new text.

| Source | Used for | Licence |
|---|---|---|
| [HanDeDict](https://handedict.zydeo.net/), published by Gábor L Ugray; originally created with the support of the Chinesisch-Deutsche Gesellschaft e.V. Hamburg | German glosses; every Word must be an entry | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.de) (file header), [CC BY-SA 2.0 DE](https://creativecommons.org/licenses/by-sa/2.0/de/) (website). Both allow adaptations under CC BY-SA 4.0. |
| [CC-CEDICT](https://cc-cedict.org/wiki/), published by [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | Pinyin reference, English cross-check of meanings | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| HSK 3.0 word list (GF 0025-2021) via [ivankra/hsk30](https://github.com/ivankra/hsk30) | The `level` of each Item | Repository MIT; the list itself is a PRC Ministry of Education standard |
| [Wikivoyage: Sprachführer Mandarin](https://de.wikivoyage.org/wiki/Sprachf%C3%BChrer_Mandarin) and [Chinese phrasebook](https://en.wikivoyage.org/wiki/Chinese_phrasebook) | Per-Unit coverage checklists | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Tatoeba](https://tatoeba.org/) (cmn–deu sentence pairs) | Optional example sentences, cited per sentence as `tatoeba:#<id>` | [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/) |

## Dictionary extracts

`dictionaries/cc-cedict.u8` and `dictionaries/handedict.u8` are extracts of CC-CEDICT and HanDeDict, keeping each file's original header and only the entries whose headword occurs in this content. The build validates the content against them offline. They are written by `npm run content:dicts`, which downloads the full dictionaries into the gitignored `.cache/dictionaries/`. The full dictionaries are not committed.
