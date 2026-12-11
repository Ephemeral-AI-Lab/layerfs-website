# Benchmarks card: data behind `drawBench()` (src/art.js)

The card redraws the LayerFS website's benchmark index ("figure 3"): the five cards of
`~/Ephemeral-AI-Lab/layerfs-website/src/components/benchmarks/BenchmarksPage.astro`.
Every number below is real. They were computed by running the website's own loaders (through
Vite's `ssrLoadModule`, with the page's formulas copied as written) over the vendored reports:

- Page: `layerfs-website/src/components/benchmarks/BenchmarksPage.astro`
- Loaders: `layerfs-website/src/components/benchmarks/{storage,workspace,storeCalls,fio,mdtest,smallfile,report}.ts`
- Data: `layerfs-website/data/bench/2.0.0/{sqlite,postgresql}/<suite>/report.md`, provenance in
  `layerfs-website/data/bench/2.0.0/source.json`: layerfs-benchmark @ `adfa4f402`, LayerFS
  `c85cef5569` (pre-release build), SQLite batch 2026-12-02, PostgreSQL 17.12 batch 2026-12-03
  (`synchronous_commit=local`), one sample per row, failures and timeouts kept as recorded.

No panel is a placeholder.

**What LayerFS is compared against:** Storage compares the LayerFS Store with a whole-file copy
(each file version kept whole, SQLite backend). The other four panels compare LayerFS 2.0 on its
two Store backends, **SQLite vs PostgreSQL** (the same build, same cases). On the card SQLite is
blue, PostgreSQL warm grey, timeouts hatched coral, as on the website.

## 1 · Storage (fs-storage, 5 suites, 16 cases), vs whole-file copy

Headline as on the website: dedupe case M09-10p (10 projects' node_modules): Store **165.56 MB** vs
whole-file copy **4,981 MB (4.98 GB)** → **30.1× smaller** (printed `30.1× smaller`).

Bars: Store size as % of a whole-file copy, cases summed per suite (SQLite):

| suite | Store MB | copy MB | Store / copy |
|---|---|---|---|
| dedupe (3 cases) | 380.71 | 6,029.12 | 6.3 % |
| deltas (5) | 113.60 | 1,075.77 | 11 % (10.6) |
| compression (3), printed `compress` | 228.28 | 453.11 | 50 % (50.4) |
| history-growth (3), printed `history` | 35.12 | 207.49 | 17 % (16.9) |
| compact (2) | 19.95 | 136.00 | 15 % (14.7) |

Across all 16 cases: 3.3 % of a copy at best, 58 % at worst.

## 2 · Lifecycle (fs-workspace-lifecycle), SQLite vs PostgreSQL

Mount time as the Branch count grows (branch-count, case B2), ms:

| Branches | SQLite | PostgreSQL |
|---|---|---|
| 1 | 31.0 | 107.5 |
| 100 | 49.7 | 132.2 |
| 1,000 | 51.1 | 135.2 |

Headline (the website's verdict): 1,000× the Branches, at most **1.6×** the mount time on either
backend (SQLite 51.1 / 31.0 = 1.65; PostgreSQL 1.26), printed `≤1.6× mount time`. (The website's
versus line: SQLite 51.1 ms vs PostgreSQL 135 ms at 1,000 Branches, 2.65× faster.)

## 3 · One-shot (fs-workspace-one-shot, 5 suites), SQLite vs PostgreSQL

Total of mount + exec + commit + unmount, ms, largest size per case, log scale on the card:

| group | case (size) | SQLite | PostgreSQL |
|---|---|---|---|
| big file | E1–E5 (100 MiB) | 70.4 · 67.1 · 2,452 · 2,276.6 · 73.5 | 142.4 · 159.8 · 2,740.9 · 2,734.4 · 277.5 |
| read | T1–T3 (100k files) | 7,741.9 · 23,832.6 · 7,688.2 | 9,052.2 · **timeout** · 10,408.5 |
| write | T4 (100k) · T5 (10k) · T6 (100k) | 70.5 · 4,643.6 · 29,560.4 | 252.5 · 4,291.9 · 29,596.8 |
| git | T7 (100k) | **timeout** | **timeout** |
| dirs | N1, N2 (10k files) · N3 (50 levels) | 60.6 · 2,898.1 · 84.9 | 193.5 · 2,690.4 · 199.3 |

Sum over the 31 runs both backends finished: SQLite **71.15 s**, PostgreSQL **81.64 s** →
**1.15× less time** (printed `1.15× less time`); SQLite faster in 28 of 31.

## 4 · Store calls (fs-store-calls, 4 suites), SQLite vs PostgreSQL

One call, no mount, ms, largest size per call, log scale on the card:

| group | calls | SQLite | PostgreSQL |
|---|---|---|---|
| Branch (N=1000) | B1 fork · B3 publish · B5 list · B6 remove · B7 get | 7.5 · 7.7 · 65.3 · 10.1 · 4.2 | 71.2 · 97.7 · 926.7 · 73.1 · 76.3 |
| history (D=1000) | H3 commit list · H4 diff · H5 file history · H6 read --at · H7 commit get · H8 blame | 48.9 · 202.6 · 453.8 · 4.4 · 3.9 · 442.7 | 1,187.6 · 7,150.1 · 773.4 · 26.5 · 64.7 · 471.4 |
| file write (10k) | FW1 write · FW2 edit · FW3 edit big · FW4 rm · FW5 rm -r · FW6 mkdir · FW7 mv · FW8 mv dir · FW9 cp · FW10 apply | 25.9 · 17 · 1,569.6 · 20.9 · 182.4 · 40.5 · 14.9 · 15.5 · 214.7 · 82.8 | 183.6 · 136.8 · 5,637.1 · 105.2 · 250.9 · 100.5 · 89.8 · 93.6 · 1,048.3 · 139.6 |
| file read | FR1 read · FR2 read big · FR3 stat · FR4 list (10k) · FR5 glob · FR6 grep (100k) | 15.9 · 12.5 · 7.4 · 11.3 · **timeout** · **timeout** | 25.4 · 45.1 · 25.4 · 26.4 · **timeout** · **timeout** |

Sum over the 50 calls both backends finished: SQLite **5.88 s**, PostgreSQL **26.49 s** →
**4.51× less time** (printed `4.51× less time`); SQLite faster in 50 of 50.

## 5 · Standard tools (fs-basic), SQLite vs PostgreSQL, higher is better

| tool | unit | cases: SQLite / PostgreSQL |
|---|---|---|
| fio | MiB/s | 1M write 421.1 / 335.1 · 1M read 279.5 / 130.6 · 4k randwrite 46.2 / 50.6 · 4k randread 62.5 / 35.7 |
| mdtest | ops/s | file create 4,490 / 5,290 · file stat 1,245,640 / 1,418,417 · file remove 7,718 / 7,310 · dir create 4,010 / 6,487 · dir stat 1,012,009 / 1,329,711 · dir remove 5,017 / 8,464 |
| smallfile | files/s | create 6,785 / 5,998 · read 8,740 / 6,416 · stat 26,840 / 16,440 · rename 5,055 / 3,426 · delete 6,278 / 6,585 |

The printed pair per tool is its first case (fio 1M write `421 · 335`, mdtest file create
`4,490 · 5,290`, smallfile create `6,785 · 5,998`); the mini bars show every case, each pair
scaled to its larger side. SQLite leads on 8 of the 15 rates, PostgreSQL on 7.
