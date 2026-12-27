import ky, {
  SchemaValidationError,
  type Options,
  type ResponsePromise,
  type StandardSchemaV1,
  type StandardSchemaV1InferOutput,
} from "ky";

import { createContractApiError, normalizeKyError } from "./api-errors";
import { clearCsrfToken, getCsrfToken } from "./csrf";

const UNAUTHORIZED = 401;
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const PUBLIC_AUTHENTICATION_ENDPOINTS = [
  "/autenticacao/cadastro",
  "/autenticacao/login",
  "/autenticacao/logout",
] as const;

const PUBLIC_ROUTES = new Set(["/login", "/cadastro"]);

const GATEWAY_ERROR_STATUS_CODES = [502, 503, 504];

/**
 * A API entra em repouso quando fica ociosa, e as primeiras requisições podem falhar até ela
 * despertar. O limite de tentativas é o tempo total, e não uma quantidade.
 */
const wakeUpPolicy = {
  retry: {
    backoffLimit: 3000,
    delay: (attemptCount) => 1000 * attemptCount,
    limit: Number.POSITIVE_INFINITY,
    // POST, PUT e DELETE não são retentados: a repetição poderia duplicar dados ou gerar conflito.
    methods: ["get", "head", "options", "trace"],
    retryOnTimeout: true,
    // Sem conexão no dispositivo, insistir só atrasaria a mensagem de erro.
    shouldRetry: () => (navigator.onLine ? undefined : false),
    statusCodes: GATEWAY_ERROR_STATUS_CODES,
  },
  totalTimeout: 60_000,
} satisfies Options;

export type ApiRequestOptions = {
  signal?: AbortSignal;
};

function isPublicAuthenticationRequest(request: Request): boolean {
  const { pathname } = new URL(request.url);

  return PUBLIC_AUTHENTICATION_ENDPOINTS.some((endpoint) => pathname.endsWith(endpoint));
}

export const api = ky.create({
  ...wakeUpPolicy,
  credentials: "include",
  hooks: {
    afterResponse: [
      async ({ response }) => {
        if (response.status !== UNAUTHORIZED) {
          return;
        }

        clearCsrfToken();

        if (typeof window !== "undefined" && !PUBLIC_ROUTES.has(window.location.pathname)) {
          window.location.replace("/login");
        }
      },
    ],
    beforeError: [({ error }) => normalizeKyError(error)],
    beforeRequest: [
      ({ request }) => {
        if (!MUTATING_METHODS.has(request.method) || isPublicAuthenticationRequest(request)) {
          return;
        }

        const csrfToken = getCsrfToken();
        if (csrfToken) {
          request.headers.set("X-CSRF-Token", csrfToken);
        }
      },
    ],
  },
  prefix: import.meta.env.VITE_API_URL,
});

let pendingWakeUp: Promise<void> | undefined;

async function requestWakeUp(): Promise<void> {
  try {
    // Cliente sem os hooks de sessão e sem cookies: o 401 esperado aqui apenas comprova que a API
    // está ativa e não pode limpar o token CSRF nem redirecionar um login concluído em paralelo.
    await ky.get("contas", {
      ...wakeUpPolicy,
      credentials: "omit",
      hooks: { beforeError: [({ error }) => normalizeKyError(error)] },
      prefix: import.meta.env.VITE_API_URL,
      throwHttpErrors: (status) => GATEWAY_ERROR_STATUS_CODES.includes(status),
    });
  } finally {
    pendingWakeUp = undefined;
  }
}

/** Aguarda a API sair do repouso. Chamadas simultâneas compartilham a mesma espera. */
export function wakeUpApi(): Promise<void> {
  pendingWakeUp ??= requestWakeUp();

  return pendingWakeUp;
}

export async function parseApiResponse<Schema extends StandardSchemaV1>(
  response: ResponsePromise,
  schema: Schema,
): Promise<StandardSchemaV1InferOutput<Schema>> {
  try {
    return await response.json(schema);
  } catch (error) {
    if (error instanceof SchemaValidationError || error instanceof SyntaxError) {
      throw createContractApiError(error);
    }

    throw error;
  }
}
