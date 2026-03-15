defmodule ZenyWeb.Schema.Mutations.CompanyMutations do
  @moduledoc """
  GraphQL mutation definitions for company management.

  Requirements: 10.1, 10.3, 10.5, 35.3
  """

  use Absinthe.Schema.Notation

  alias ZenyWeb.Resolvers.CompanyResolver

  object :company_mutations do
    @desc "Create a new company — the authenticated user becomes COMPANY_ADMIN"
    field :create_company, non_null(:create_company_payload) do
      arg :input, non_null(:create_company_input)
      resolve &CompanyResolver.create_company/3
    end

    @desc "Update a company's profile fields (requires COMPANY_ADMIN role)"
    field :update_company, non_null(:company) do
      arg :company_id, non_null(:id)
      arg :input, non_null(:update_company_input)
      resolve &CompanyResolver.update_company/3
    end

    @desc "Upload a company logo as base64-encoded data (requires COMPANY_ADMIN role)"
    field :upload_company_logo, non_null(:company) do
      arg :company_id, non_null(:id)
      @desc "Base64-encoded file content"
      arg :content, non_null(:string)
      @desc "MIME type: image/jpeg, image/png, image/webp, or image/svg+xml"
      arg :content_type, non_null(:string)
      resolve &CompanyResolver.upload_company_logo/3
    end
  end
end
