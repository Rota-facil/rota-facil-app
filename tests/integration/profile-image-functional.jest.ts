import { describe, expect, it } from "@jest/globals";
import { HttpResponse, http } from "msw";
import { ProfileImageRequest } from "@/http/request/profileImageRequest";
import { MswServer } from "../mocks/server";

const API_URL = "https://api.example.com";
const ACCESS_TOKEN = "integration-token";

describe("Foto de perfil funcional — ProfileImageRequest", () => {
  it("atualiza a foto do usuário com multipart autenticado", async () => {
    MswServer.use(
      http.post(`${API_URL}/files/users/profile-pic`, ({ request }) => {
        expect(request.headers.get("authorization")).toBe(`Bearer ${ACCESS_TOKEN}`);
        expect(request.headers.get("content-type")).toContain("multipart/form-data");
        return HttpResponse.json({
          id: "profile-image-a",
          url: "https://files.example.com/profile-a.png",
          fileName: "profile.png",
        });
      }),
    );

    await expect(
      ProfileImageRequest.uploadMine(ACCESS_TOKEN, {
        uri: "file:///tmp/profile.png",
        name: "profile.png",
        type: "image/png",
      }),
    ).resolves.toEqual({
      id: "profile-image-a",
      url: "https://files.example.com/profile-a.png",
      fileName: "profile.png",
    });
  });
});
