# Provider configuration for cross-region resources
# The DR region provider must be passed in from the root module.

terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      version               = "~> 5.40"
      configuration_aliases = [aws.dr_region]
    }
  }
}
