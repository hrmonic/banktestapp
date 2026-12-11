/** Messages publics définis localement, sans contenu de réponse ou identifiants. */
export function handleApiError(status: number): {
  message: string;
  retryable: boolean;
} {
  switch (status) {
    case 400:
      return { message: 'Requête invalide.', retryable: false };
    case 401:
      return { message: 'Veuillez vous reconnecter.', retryable: false };
    case 403:
      return { message: 'Action non autorisée.', retryable: false };
    case 404:
      return { message: 'Ressource introuvable.', retryable: false };
    case 408:
      return { message: 'Délai de réponse dépassé.', retryable: true };
    case 429:
      return {
        message: 'Trop de requêtes. Réessayez plus tard.',
        retryable: false,
      };
    default:
      return {
        message: 'Le service ne répond pas correctement.',
        retryable: status >= 500,
      };
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly retryable: boolean
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
