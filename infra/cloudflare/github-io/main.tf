terraform {
  required_version = ">= 1.5"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }
}

provider "cloudflare" {}

variable "account_id" {
  type        = string
  description = "Cloudflare account ID"
}

data "cloudflare_account_api_token_permission_groups" "all" {
  account_id = var.account_id
}

locals {
  permission_groups_by_name = {
    for group in data.cloudflare_account_api_token_permission_groups.all.permission_groups :
    group.name => group.id
  }

  workers_scripts_permission = try(
    local.permission_groups_by_name["Workers Scripts Edit"],
    local.permission_groups_by_name["Workers Scripts Write"]
  )

  d1_permission = try(
    local.permission_groups_by_name["D1 Edit"],
    local.permission_groups_by_name["D1 Write"]
  )

  workers_kv_permission = try(
    local.permission_groups_by_name["Workers KV Storage Edit"],
    local.permission_groups_by_name["Workers KV Storage Write"]
  )
}

resource "cloudflare_d1_database" "portfolio_data" {
  account_id = var.account_id
  name       = "portfolio-data"
}

resource "cloudflare_workers_kv_namespace" "oauth_kv" {
  account_id = var.account_id
  title      = "OAUTH_KV"
}

resource "cloudflare_account_token" "backend_deploy" {
  account_id = var.account_id
  name       = "benkim0414-backend-deploy"

  policies = [{
    effect = "allow"

    permission_groups = [
      { id = local.workers_scripts_permission },
      { id = local.d1_permission },
      { id = local.workers_kv_permission },
    ]

    resources = jsonencode({
      "com.cloudflare.api.account.${var.account_id}" = "*"
    })
  }]
}

output "d1_database_id" {
  value = cloudflare_d1_database.portfolio_data.id
}

output "kv_namespace_id" {
  value = cloudflare_workers_kv_namespace.oauth_kv.id
}

output "backend_deploy_token" {
  value     = cloudflare_account_token.backend_deploy.value
  sensitive = true
}
