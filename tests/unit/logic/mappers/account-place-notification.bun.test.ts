import { describe, expect, it } from "bun:test";
import { notificationMapper } from "@/core/mappers/notificationMapper";
import { placeMapper } from "@/core/mappers/placeMapper";
import { prefectureMapper } from "@/core/mappers/prefectureMapper";
import { userMapper } from "@/core/mappers/userMapper";
import { HttpClientError } from "@/errors/errors";
import type { NotificationPageResponseDTO } from "@/http/dto/notificationDTO";
import type { PlacePageDTO } from "@/http/dto/placeDTO";
import type { UserDTO } from "@/http/dto/UserDTO";

const prefecture = {
  id: "prefecture-1",
  name: "Fortaleza",
  region: "CE",
};

const user: UserDTO = {
  active: true,
  completedTrips: 3,
  cpf: "12345678901",
  createdAt: "2026-12-08T10:00:00Z",
  email: "aluno@example.com",
  id: "user-1",
  name: "Aluno Teste",
  prefecture,
  role: "STUDENT",
  score: 4.5,
  status: "AVAILABLE",
  trips: 5,
};

const page: PlacePageDTO = {
  number: 1,
  size: 10,
  totalElements: 11,
  totalPages: 2,
};

const notificationPage: NotificationPageResponseDTO = {
  content: [
    {
      createdAt: "2026-12-08T10:00:00Z",
      id: "notification-1",
      message: "A viagem foi iniciada.",
      notificationType: "TRIP_STARTED",
      priority: "HIGH",
      read: false,
      recipientId: "user-1",
      recipientType: "STUDENT",
      targetId: "trip-1",
      targetType: "TRIP",
      title: "Viagem iniciada",
    },
  ],
  page: {
    number: 0,
    size: 10,
    totalElements: 1,
    totalPages: 1,
  },
};

describe("Mapeamento de usuários e prefeituras", () => {
  it("converte usuário e prefeitura para entidades internas", () => {
    expect(userMapper.toEntity(user)).toEqual({
      active: true,
      completedTrips: 3,
      cpf: "12345678901",
      createdAt: "2026-12-08T10:00:00Z",
      email: "aluno@example.com",
      id: "user-1",
      name: "Aluno Teste",
      prefecture: {
        id: "prefecture-1",
        name: "Fortaleza",
        region: "ce",
      },
      role: "STUDENT",
      score: 4.5,
    });
    expect(userMapper.toEntityList([user])).toHaveLength(1);
  });

  it("rejeita prefeitura sem região válida", () => {
    expect(() => prefectureMapper.toEntity({ ...prefecture, region: "" })).toThrow(HttpClientError);
    expect(() => prefectureMapper.toEntity({ ...prefecture, region: "" })).toThrow(
      "campo [region] ausente ou vazio",
    );
  });
});

describe("Mapeamento de locais paginados", () => {
  it("converte pontos de embarque, instituições e paginação", () => {
    const boardPoint = {
      createdAt: "2026-12-08T10:00:00Z",
      id: "board-point-1",
      latitude: -3.73,
      longitude: -38.52,
      name: "Parada Central",
    };
    const institution = { ...boardPoint, id: "institution-1", name: "Escola Central" };

    expect(placeMapper.toBoardPointPageEntity({ content: [boardPoint], page })).toEqual({
      content: [boardPoint],
      page,
    });
    expect(placeMapper.toInstitutionPageEntity({ content: [institution], page })).toEqual({
      content: [institution],
      page,
    });
  });
});

describe("Mapeamento de notificações paginadas", () => {
  it("converte conteúdo e metadados da página", () => {
    expect(notificationMapper.toPageEntity(notificationPage)).toEqual({
      content: notificationPage.content,
      page: notificationPage.page,
    });
    expect(notificationMapper.toPageInfoEntity(notificationPage)).toEqual(notificationPage.page);
  });
});
