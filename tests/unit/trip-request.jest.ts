import { describe, expect, it } from "@jest/globals";
import { httpClient } from "@/http/httpClient/httpClient";
import { TripRequest } from "@/http/request/tripRequest";

describe("TripRequest.getTrips", () => {
  it("lista as viagens do dia com paginação, ordenação e Bearer", async () => {
    const accessToken = "token-de-teste";
    const getRequest = jest.spyOn(httpClient, "get").mockResolvedValue({
      content: [],
      page: {
        size: 10,
        number: 1,
        totalElements: 0,
        totalPages: 0,
      },
    });

    await TripRequest.getTrips(accessToken, {
      page: 1,
      size: 10,
      sort: ["createdAt,desc", "name,asc"],
    });

    expect(getRequest).toHaveBeenCalledWith(
      "/trips/today?page=1&size=10&sort=createdAt%2Cdesc&sort=name%2Casc",
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    getRequest.mockRestore();
  });
});
