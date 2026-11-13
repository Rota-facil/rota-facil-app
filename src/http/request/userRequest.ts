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
    return httpClient.patch<void>("/users/deactivate", undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },

  async evaluateUser(
    accessToken: string,
    userId: string,
    payload: EvaluateUserRequestDTO,
  ): Promise<EvaluateUserResponseDTO> {
    return httpClient.post<EvaluateUserResponseDTO>(
      `/transports/feedbacks/${userId}/evaluate`,
      payload,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
  },
};
