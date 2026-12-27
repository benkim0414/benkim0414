# Cloudflare bootstrap for github.io

This Terraform configuration creates the one-time Cloudflare prerequisites for
the `github.io` backend Workers:

- D1 database `portfolio-data`
- KV namespace `OAUTH_KV`
- Account API token `benkim0414-backend-deploy` with Workers Scripts, D1, and
  Workers KV Storage edit permissions

It does not create the Worker scripts, the `workers.dev` subdomain, or the
GitHub OAuth app. The deploy workflow deploys the Workers from their
`wrangler.jsonc` files.

## Bootstrap once

Terraform cannot create its own first credential. In the Cloudflare dashboard,
create one temporary account API token under **Manage account → Settings →
Access management → Account API tokens**. Give it these permissions:

- Account API Tokens: Edit
- Workers Scripts: Edit
- D1: Edit
- Workers KV Storage: Edit

Use that token only for this apply, then revoke it.

## Apply

From this directory:

```bash
export CLOUDFLARE_API_TOKEN="<bootstrap-account-token>"

terraform init
terraform plan \
  -var="account_id=$CLOUDFLARE_ACCOUNT_ID" \
  -out=tfplan
terraform apply tfplan
```

If you already created the D1 database or KV namespace manually, remove its
resource from `main.tf` or import it with `terraform import` before applying.

## Use the outputs

```bash
export D1_DATABASE_ID="$(terraform output -raw d1_database_id)"
export KV_NAMESPACE_ID="$(terraform output -raw kv_namespace_id)"
export DEPLOY_TOKEN="$(terraform output -raw backend_deploy_token)"
```

Set `database_id` to `$D1_DATABASE_ID` in both `apps/api/wrangler.jsonc` and
`apps/mcp/wrangler.jsonc`. Set `kv_namespaces[0].id` to `$KV_NAMESPACE_ID` in
`apps/auth/wrangler.jsonc`.

Set the protected GitHub `production` environment secrets:

```bash
gh secret set CLOUDFLARE_API_TOKEN --env production --body "$DEPLOY_TOKEN"
gh secret set CLOUDFLARE_ACCOUNT_ID --env production --body "$CLOUDFLARE_ACCOUNT_ID"
```

Revoke the bootstrap token in the Cloudflare dashboard after the apply and
secret update succeed. Then follow `docs/runbooks/data-backend.md` for the
Worker URL variables, GitHub OAuth app, Worker secret, deploy, import, and
verification steps.

## State safety

Terraform state contains the deploy token value. The repository ignores
`.terraform/`, `*.tfstate`, `*.tfstate.*`, and `*.tfplan`. Do not commit state
or plan files. Keep the state in a local or separately protected backend.
