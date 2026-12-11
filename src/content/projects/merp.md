---
title: merp
summary: A mini ERP for small businesses — stock, products, orders and a WhatsApp assistant.
order: 3
poster: blocks
color: mustard
caption: S T O C K
stack: [FastAPI, PostgreSQL, SQLAlchemy, Celery + Redis, Next.js, Baileys (WhatsApp)]
repo: https://github.com/kevinjanada/merp
year: 2026
role: Solo — full stack
---

<!-- draft: Kevin to edit -->

Big ERP software is too large, too costly or too slow to set up for a small coffee roaster or a family shop. merp is a mini ERP built for them: just the parts a small business uses every day.

## What it does

It tracks materials and stock with a full history and weighted average cost, and warns when stock runs low. Products are built from materials, so their cost and margin are worked out automatically. Creating an order deducts its materials from stock, and invoices download as PDFs. A WhatsApp assistant answers questions like "stock arabica" or "margin house blend" straight from your phone.

## What was hard

Every company's data has to stay separate. merp is multi-tenant, and the separation is enforced in the database with PostgreSQL row-level security rather than only in application code, so a missing filter in a query can't leak another company's data.

## What's next

merp is in early development. Purchasing, simple accounting and custom workflows ("when X happens, do Y") come after the v1 scope.
