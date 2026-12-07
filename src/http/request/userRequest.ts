import type { EvaluateUserRequestDTO, EvaluateUserResponseDTO } from "../dto/evaluationDTO";
import type { UpdateAccountRequestDTO, UserDTO } from "../dto/UserDTO";
import { httpClient } from "../httpClient/httpClient";

/**
 * Service responsável por gerenciar o crud do usuário.
 */
export const UserRequest = {
  async me(accessToken: string): Promise<UserDTO> {
    return httpClient.get<UserDTO>("/users/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async update(accessToken: string, payload: UpdateAccountRequestDTO): Promise<UserDTO> {
    return httpClient.put<UserDTO>("/users/update", payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async deleteAccount(accessToken: string): Promise<void> {
    return httpClient.delete<void>("/auth/deactivate", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async evaluateUser(
    accessToken: string,
    payload: EvaluateUserRequestDTO,
  ): Promise<EvaluateUserResponseDTO> {
    validateEvaluationPayload(payload);

    return httpClient.post<EvaluateUserResponseDTO>("/feedbacks", payload, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};

function validateEvaluationPayload(payload: EvaluateUserRequestDTO): void {
  if (!payload.receiverId.trim()) {
    throw new Error("O usuário avaliado é obrigatório.");
  }

  if (!Number.isInteger(payload.note) || payload.note < 1 || payload.note > 5) {
    throw new Error("A nota deve ser um número inteiro entre 1 e 5.");
  }

  if (payload.feedback.trim().length > 600) {
    throw new Error("A avaliação deve ter no máximo 600 caracteres.");
  }
}
