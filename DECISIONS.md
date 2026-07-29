# Decisions

> SE only. One page maximum. Delete these prompts and write concise prose.

## Architecture and retrieval

Why this agent architecture? Why keep or replace the supplied retrieval approach?

## State and customer scope

How is conversation state isolated per user? How does every CRM operation preserve the
authenticated customer boundary? Where are credentials kept out of model-visible data?

## Failure modes and production readiness

What are the main failure modes? What would have to change before production use?

## Separate service, if used

Why is a separate service justified, and how does the one-command application startup
work?
