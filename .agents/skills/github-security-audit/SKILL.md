---
name: github-security-audit
description: >-
  Run a comprehensive GitHub & full-stack security audit on any repository before
  pushing or deploying (secrets, npm/pip dependency CVEs, CodeQL/SAST, CORS/CSP
  headers, database RLS, tenant isolation, and XSS checks).
---

# GitHub Security Audit Skill

Use this checklist and workflow on **every project** before releasing or pushing changes to GitHub.

## 1. Automated GitHub Checks
Ensure `.github/workflows/security-audit.yml` exists in the repository with:
- **Dependency Audit**: `npm audit --audit-level=high` (or `pip-audit` for Python).
- **CodeQL Analysis**: `github/codeql-action` with `queries: security-extended`.
- **Secret Leak Guard**: Verify `.env`, API keys, and service-role tokens are in `.gitignore` and never tracked by `git ls-files`.

## 2. Backend & API Security Checklist
1. **HTTP Security Headers**: Use `helmet()` in Express (and security headers in `vercel.json` for static frontends).
2. **CORS**: Restrict `ALLOWED_ORIGINS` to known frontend domains in production; avoid wildcard `*` when credentials or private data are involved.
3. **Rate Limiting**: Apply `express-rate-limit` on `/api/*` routes.
4. **Input Validation & Parameterized Queries**: Validate IDs/types and never interpolate raw user strings into SQL.
5. **Least Privilege & Error Handling**: Never return raw database stack traces or `SUPABASE_SERVICE_ROLE_KEY` to clients.

## 3. Database & Multi-Tenant Isolation Checklist (Supabase)
1. Enable **Row Level Security (`ENABLE ROW LEVEL SECURITY`)** on all public tables.
2. Deny direct anonymous access when mutations go through a backend API.
3. Enforce tenant/company isolation (`company_id`) and business invariants (e.g., same-profession swap rule) with database constraints or triggers.

## 4. Frontend Security Checklist
1. **XSS Prevention**: Escape all dynamic text rendered into HTML (`esc()` / `textContent` rather than raw `innerHTML` with untrusted input).
2. **Tenant Isolation**: Verify isolated company entry pages do not bundle or reference other tenants' data files.

## 5. Local Verification Command
Before every `git push`, run:
```bash
git status
cd backend && npm audit --audit-level=high || true
```
And verify no `.env` or secret keys appear in `git diff`.
