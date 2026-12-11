---
title: LedgerLens
summary: A fast, accessible EVM wallet explorer for balances and transactions across four chains.
order: 1
poster: ledger
color: blue
caption: L E D G E R
stack: [Next.js, TypeScript, wagmi + viem, TanStack Query, Tailwind + shadcn/ui, Vitest, Playwright]
repo: https://github.com/kevinjanada/ledgerlens
year: 2026
role: Solo — design and build
---

<!-- draft: Kevin to edit -->

Type a wallet address or an ENS name and LedgerLens shows its native balances on Ethereum, Base, Optimism and Arbitrum, plus its latest transactions. I built it to show how I handle the hard parts of a data-heavy frontend: slow networks, partial failures and big numbers.

## What it does

Balances for all four chains load in parallel. Each chain has its own timeout and retry, so one dead RPC shows a retry button for that chain instead of breaking the page. Transaction history comes from Blockscout in a server component behind `<Suspense>`, so balances appear first and history streams in when the indexer answers.

## What was hard

Money must never be shown wrong. Amounts stay as `bigint` until the moment they are displayed and always round down, so the app never overstates what a wallet holds. Timestamps are rendered as fixed UTC strings so the server and the browser produce the same HTML and React never hits a hydration mismatch.

## What I learned

Designing loading states as carefully as the final UI pays off: the skeletons match the real layout, so nothing jumps when data arrives. Next on the roadmap are infinite scroll with a virtualized list, sending ETH and USDC on Base Sepolia, and ERC-20 balances.
