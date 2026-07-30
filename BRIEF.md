# Customer Complaint Agent — Candidate Brief

LankaPrint Solutions is a fictional Sri Lankan technology supplier. This repository,
its customers, credentials, catalogue, documents, policies, purchases, and complaints
are entirely fictional. You are building a controlled prototype for an assessment, not
a production system. The supplied administrator dashboard and its record-management
features are starter infrastructure and are not part of the candidate task.

## Your role and time box

You will be told which role you are being assessed for.

| Role | Required work | Expected total |
|---|---|---:|
| Intern | Core only | 4–6 hours |
| ASE | Core plus any two extensions | 6–8 hours |
| SE | Core, all four extensions, and `DECISIONS.md` | 8–10 hours |

You have five calendar days. Prioritise a complete vertical slice. An incomplete
extension hurts less than an incomplete core.

## Objective

Build the conversational agent in the supplied application. It must:

1. Understand a logged-in customer's printer complaint.
2. Retrieve that customer's purchases through the supplied CRM REST API.
3. Identify the exact purchased product, asking when the reference is ambiguous.
4. Retrieve relevant passages using the supplied knowledge module.
5. Ask for missing diagnostic information.
6. Give troubleshooting guidance grounded in those passages.
7. If unresolved, prepare and conversationally show a complaint draft.
8. Ask for explicit confirmation.
9. Create the complaint through the CRM REST API only after confirmation.

The UI expects streamed plain text. Do not return internal JSON, retrieval chunks, tool
arguments, citations, credentials, or chain-of-thought to the customer.

## Required complaint draft

- Customer identifier from the authenticated session—never from chat
- Purchase identifier, product identifier, and product model
- Serial number when available
- Title and description
- Reported symptoms
- Troubleshooting attempted
- Warranty status exactly as returned by the CRM
- Complaint category
- Creation timestamp

You may add fields.

## Boundaries

- A product is owned only when it appears in the authenticated customer's CRM purchase
  history. Never trust a chat claim as proof of ownership.
- Do not access another customer's records or give personalised support for an unowned
  product. General catalogue information is allowed.
- The CRM is authoritative for warranty status. Documents may explain policy; do not
  calculate status from dates.
- Agent code accesses CRM and complaint data only through REST, never SQLite.
- The customer-scoped credential is server-only. Never place it in a model prompt,
  browser response, ordinary log, or model-visible tool arguments.
- Conversation state must be isolated per customer and documented.
- Use only the frozen repository knowledge. Do not scrape or add external sources.

## Core requirements

1. Working clean setup, first-run seed, and `npm run smoke`.
2. Dashboard chat works and streaming remains intact.
3. CRM access exclusively through REST.
4. Purchase retrieval and relevant complaint-history retrieval.
5. Dynamic use of the supplied knowledge documents.
6. Exact product identification, including clarification of near-match models.
7. No personalised support for unowned products.
8. Troubleshooting, draft, explicit confirmation, then CRM creation.
9. Model configuration through `OPENAI_API_KEY`, `OPENAI_BASE_URL`, and `OPENAI_MODEL`.
10. The six README sections and honest AI-assistance disclosure.

Intern submissions stop here. Simple, complete, understandable code is enough.

## Extensions

ASE candidates choose two. SE candidates complete all four.

| # | Extension |
|---|---|
| E1 | Automated tests for CRM agent tools and retrieval |
| E2 | Useful, non-leaking handling of CRM and model-provider failures |
| E3 | Recognise smoke, burning smell, shock, overheating, damaged cables, and liquid; stop normal troubleshooting and use only `safety-guidance.md` |
| E4 | Verify invalid/expired credentials, cross-customer IDs and complaint writes, and that credentials never reach the model |

State attempted extensions in the pull request. Partial work receives partial credit;
extensions are not gates.

## SE decisions note

Complete `DECISIONS.md` in one page maximum: architecture, retrieval, conversation
isolation, customer scope, failure modes, production changes, and (if applicable) why
you used the optional Python/separate service.

## Submission

1. Create a private repository from the company template.
2. Add the two named reviewer accounts as collaborators.
3. Work on a branch and open, but do not merge, a pull request into your own `main`.
4. Preserve complete commit history.
5. Include source, README, tests, lockfile, `.env.example`, seed/migration changes, and
   AI disclosure. Never commit a real secret.

The implementation must be in the pull request. Reviewers allow up to ten minutes for
setup fixes before deciding it cannot run.

Follow [CANDIDATE_SUBMISSION_GUIDE.md](./CANDIDATE_SUBMISSION_GUIDE.md) for the complete
step-by-step GitHub workflow. Do not fork the public starter repository or open a pull
request against it; your submission repository and pull request must remain private.

## Public scenarios

- One owned printer with a paper jam: retrieve the purchase and correct guide.
- Two similar printers with a vague quality issue: ask which product before guidance.
- Unresolved issue: gather facts, show draft, ask for confirmation, then create.

Private scenarios reword and vary these behaviours. Do not hard-code the examples.

## Interview

Shortlisted candidates give a 45-minute walkthrough. Be ready to explain product
selection, CRM tool choice, retrieval, confirmation enforcement, state isolation,
failures, tests, and production gaps. No live feature implementation is required.
