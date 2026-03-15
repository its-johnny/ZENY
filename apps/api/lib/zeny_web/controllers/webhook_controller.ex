defmodule ZenyWeb.WebhookController do
  use ZenyWeb, :controller

  @moduledoc """
  Webhook endpoints for payment providers.
  Verifies signatures and enqueues jobs for async processing.
  """

  def stripe(conn, _params) do
    # TODO: Implement Stripe webhook verification and processing
    # This will be implemented in the payments phase
    conn
    |> put_status(200)
    |> json(%{received: true})
  end

  def redsys(conn, _params) do
    # TODO: Implement Redsys webhook verification and processing
    conn
    |> put_status(200)
    |> json(%{received: true})
  end

  def paypal(conn, _params) do
    # TODO: Implement PayPal webhook verification and processing
    conn
    |> put_status(200)
    |> json(%{received: true})
  end

  def revolut(conn, _params) do
    # TODO: Implement Revolut webhook verification and processing
    conn
    |> put_status(200)
    |> json(%{received: true})
  end

  def google_pay(conn, _params) do
    # TODO: Implement Google Pay webhook verification and processing
    conn
    |> put_status(200)
    |> json(%{received: true})
  end

  def apple_pay(conn, _params) do
    # TODO: Implement Apple Pay webhook verification and processing
    conn
    |> put_status(200)
    |> json(%{received: true})
  end
end
