terraform {
  required_version = ">= 1.9"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.0"
    }
  }

  backend "azurerm" {}
}

provider "azurerm" {
  features {}
  use_oidc = true
}

variable "resource_group_name" {
  type = string
}

variable "app_name" {
  type = string
}

resource "azurerm_static_web_app" "ui" {
  name                = var.app_name
  resource_group_name = var.resource_group_name
  location            = "centralus"
  sku_tier            = "Free"
  sku_size            = "Free"
}
