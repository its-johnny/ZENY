defmodule Zeny.Workers.SessionCleanupWorker do
  use Oban.Worker, queue: :default, max_attempts: 3

  @moduledoc """
  Oban worker that periodically cleans up stale sessions.

  Performs two cleanup operations:
  1. Deletes sessions with `last_active_at` older than 30 days.
  2. Enforces a maximum of 10 active sessions per user by revoking the oldest
     sessions (by `last_active_at`) when a user exceeds the limit.
  """

  import Ecto.Query

  alias Zeny.Accounts.Session
  alias Zeny.Auth.RefreshToken
  alias Zeny.Repo

  @max_sessions_per_user 10
  @inactive_days 30

  @impl Oban.Worker
  @doc "Performs the session cleanup job."
  def perform(%Oban.Job{}) do
    delete_inactive_sessions()
    enforce_session_limit()
    :ok
  end

  # Deletes sessions that have been inactive for more than 30 days.
  defp delete_inactive_sessions do
    cutoff =
      DateTime.utc_now()
      |> DateTime.add(-@inactive_days * 24 * 60 * 60, :second)
      |> DateTime.truncate(:second)

    {count, _} =
      Repo.delete_all(from s in Session, where: s.last_active_at < ^cutoff)

    count
  end

  # For each user with more than @max_sessions_per_user sessions, deletes the
  # oldest sessions (by last_active_at) until only @max_sessions_per_user remain.
  defp enforce_session_limit do
    users_over_limit()
    |> Enum.each(&trim_sessions_for_user/1)
  end

  defp users_over_limit do
    from(s in Session,
      group_by: s.user_id,
      having: count(s.id) > @max_sessions_per_user,
      select: s.user_id
    )
    |> Repo.all()
  end

  defp trim_sessions_for_user(user_id) do
    # Fetch all session IDs ordered oldest-first; keep only the newest @max_sessions_per_user
    all_ids =
      from(s in Session,
        where: s.user_id == ^user_id,
        order_by: [asc: s.last_active_at],
        select: s.id
      )
      |> Repo.all()

    ids_to_delete = Enum.drop(all_ids, -@max_sessions_per_user)

    if ids_to_delete != [] do
      Repo.delete_all(from s in Session, where: s.id in ^ids_to_delete)
      Repo.delete_all(from rt in RefreshToken, where: rt.user_id == ^user_id)
    end
  end
end
