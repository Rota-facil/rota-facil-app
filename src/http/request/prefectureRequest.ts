import type { PrefectureResponseDTO } from "../dto/prefectureDTO";
import { httpClient } from "../httpClient/httpClient";

/**
 * Service responsável por gerenciar as requisições das prefeituras.
 */
const PrefectureRequest = {
  async getPrefectures(): Promise<PrefectureResponseDTO[]> {
    return httpClient.get<PrefectureResponseDTO[]>("/prefectures");
  },

  async getPrefecture(prefectureId: string): Promise<PrefectureResponseDTO> {
    return httpClient.get<PrefectureResponseDTO>(`/prefectures/${prefectureId}`);
  },

  async changeUserPrefecture(accessToken: string, prefectureId: string): Promise<void> {
    return httpClient.patch<void>(`/users/${encodeURIComponent(prefectureId)}/change`, undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  },
};

export { PrefectureRequest };
