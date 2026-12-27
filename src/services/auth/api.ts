import { api, parseApiResponse, wakeUpApi } from "../../lib/api";
import { saveCsrfToken } from "../../lib/csrf";
import {
  cadastroRequestSchema,
  csrfTokenResponseSchema,
  loginRequestSchema,
  usuarioResponseSchema,
  type CadastroRequest,
  type LoginRequest,
  type UsuarioResponse,
} from "./contracts";

export async function postCadastro(input: CadastroRequest): Promise<UsuarioResponse> {
  const request = cadastroRequestSchema.parse(input);

  // O cadastro não pode ser repetido com segurança; por isso, só é enviado com a API ativa.
  await wakeUpApi();

  return parseApiResponse(
    api.post("autenticacao/cadastro", {
      json: request,
      retry: { limit: 0 },
    }),
    usuarioResponseSchema,
  );
}

export async function postLogin(input: LoginRequest): Promise<void> {
  const request = loginRequestSchema.parse(input);

  const response = api.post("autenticacao/login", {
    json: request,
    // Repetir o login é seguro: ele só valida as credenciais e emite uma nova sessão.
    retry: { methods: ["post"] },
  });

  const { csrfToken } = await parseApiResponse(response, csrfTokenResponseSchema);
  saveCsrfToken(csrfToken);
}

export async function postLogout(): Promise<void> {
  await api.post("autenticacao/logout", {
    retry: { limit: 0 },
  });
}
