# Candidate submission guide

Follow these steps to keep your work private and make it accessible to the reviewers.
Do not fork the starter repository and do not open a pull request against the company
repository.

## 1. Create your private repository

1. Sign in to the GitHub account you will use for the assessment.
2. Open the LankaPrint Solutions starter repository linked in your invitation.
3. Select **Use this template**, then **Create a new repository**.
4. Choose your personal GitHub account as the repository owner.
5. Give the repository a clear name, such as
   `customer-complaint-agent-<your-github-username>`.
6. Set **Visibility** to **Private**.
7. Leave **Include all branches** unselected.
8. Select **Create repository**.
9. On the new repository page, confirm that the repository name has a **Private**
   badge.

If the repository is public, change it to private before making any assessment commits.
Do not continue in a public repository.

## 2. Add the reviewers

The invitation email identifies the two GitHub reviewer accounts.

1. In your private repository, open **Settings**.
2. Select **Collaborators** or **Collaborators and teams**.
3. Select **Add people**.
4. Add both reviewer usernames from the invitation.
5. Confirm that both invitations appear in the repository access list.

Do not add other candidates as collaborators. If a reviewer invitation is still
pending when you submit, that is acceptable as long as it was sent to the correct
username.

## 3. Clone and prepare the project

Clone your new private repository, not the company starter repository:

```bash
git clone git@github.com:<your-github-username>/<your-repository-name>.git
cd <your-repository-name>
npm ci
cp .env.example .env
```

Add your development model credentials to `.env`. Never put a real API key in
`.env.example`, source code, a commit, a screenshot, a pull-request description, or an
ordinary application log.

Run the supplied baseline before changing the implementation:

```bash
npm run smoke
```

If the untouched baseline does not run, record the error and contact the person named
in your invitation.

## 4. Create a working branch

Create a branch before implementing your solution:

```bash
git switch -c candidate/<your-github-username>
```

Make focused commits as you work. Keep the complete commit history available; do not
squash or rewrite all work into a single final commit.

Example:

```bash
git add <files-you-changed>
git commit -m "Implement purchase lookup tools"
git push -u origin candidate/<your-github-username>
```

Review what you stage before each commit. In particular, do not use `git add .` without
checking that it will not include `.env`, credentials, database files, generated
artifacts, or unrelated local files.

## 5. Complete the candidate documentation

Before submitting:

1. Complete all six required sections in `README.md`.
2. Document your agent architecture, CRM tools, retrieval approach, conversation-state
   isolation, and where explicit complaint confirmation is enforced.
3. State known limitations honestly.
4. Disclose AI-assisted development: tools used, purpose, substantially generated
   areas, and how you verified the result.
5. If you are an SE candidate, complete `DECISIONS.md` in one page maximum.
6. Ensure `.env.example` contains names and safe example values only.

## 6. Run the final checks

Run the documented checks from your working branch:

```bash
npm test
npm run typecheck
npm run build
npm run smoke
git status --short
git log --oneline --decorate -10
```

Confirm that:

- the application starts from the documented process;
- `npm run smoke` passes;
- the customer chat still streams;
- no real secret or local `.env` file is committed;
- your implementation and tests are committed and pushed;
- your repository is still private;
- both reviewer accounts have access.

## 7. Open the submission pull request

Open the pull request **inside your private repository**:

1. Open your private repository on GitHub.
2. Select **Pull requests**, then **New pull request**.
3. Set the base repository to your repository and the base branch to `main`.
4. Set the compare branch to `candidate/<your-github-username>`.
5. Select **Create pull request**.
6. Complete every section of the supplied pull-request template.
7. Under **Extensions attempted**, write:
   - Intern: `Core only`
   - ASE: the two extension identifiers you attempted
   - SE: confirm E1, E2, E3, and E4
8. Create the pull request as ready for review, not as a draft.
9. Leave the pull request open. **Do not merge it.**

The pull request's base must be your own `main`. If GitHub shows
`geminate-ai/crm-interview-ad` as the base repository, stop: you are attempting to
submit to the public starter repository.

## 8. Send the submission link

Copy the URL of the open pull request in your private repository and send it through
the submission channel named in your invitation. Send the pull-request URL, not only
the repository URL.

Keep the repository private, keep both reviewers as collaborators, and do not merge or
delete the pull request until the assessment process is complete.

## Final checklist

- [ ] Repository was created with **Use this template**, not **Fork**
- [ ] Repository visibility is **Private**
- [ ] Both named reviewer accounts were invited
- [ ] Work is on a branch with meaningful commit history
- [ ] README and AI-assisted development disclosure are complete
- [ ] Required role extensions are identified in the pull request
- [ ] `npm test`, `npm run typecheck`, `npm run build`, and `npm run smoke` pass
- [ ] No real credentials or local `.env` file are committed
- [ ] Pull request targets your own `main`
- [ ] Pull request is open, ready for review, and not merged
- [ ] Pull-request URL was sent through the stated submission channel
