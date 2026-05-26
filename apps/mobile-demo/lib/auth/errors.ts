export function formatAuthError(error: unknown): string {
  if (error && typeof error === 'object') {
    const graphQLErrors = (error as { graphQLErrors?: Array<{ message?: string }> }).graphQLErrors;
    if (graphQLErrors?.length) {
      return graphQLErrors.map((entry) => entry.message).filter(Boolean).join('\n');
    }

    const networkError = (error as { networkError?: Error }).networkError;
    if (networkError?.message) {
      return networkError.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Error desconocido';
}
