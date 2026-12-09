import { describe, expect, it } from "bun:test";
import { googleCompleteRegistrationSchema } from "@/presentation/shared/schemas/googleCompleteRegistrationSchema";
import { loginSchema } from "@/presentation/shared/schemas/loginSchema";
import { registerSchema } from "@/presentation/shared/schemas/registerSchema";
import { formatCpf, onlyCpfDigits } from "@/presentation/shared/utils/cpf";
import {
  evaluateTripDriverSchema,
  joinTripSchema,
} from "@/presentation/student/schemas/tripDetailsSchema";

describe("Validação dos formulários de autenticação", () => {
  it("aceita login com credenciais válidas", () => {
    expect(
      loginSchema.safeParse({ email: "aluno@example.com", password: "senha-segura" }).success,
    ).toBe(true);
  });

  it("rejeita e-mail inválido e senha abaixo do limite", () => {
    const result = loginSchema.safeParse({ email: "aluno", password: "1234567" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toEqual([
        "E-mail inválido",
        "A senha deve possuir ao menos 8 caracteres",
      ]);
    }
  });

  it("exige os campos de cadastro e valida o CPF sem pontuação", () => {
    const result = registerSchema.safeParse({
      cpf: "123.456.789-01",
      email: "aluno@example.com",
      name: "Aluno Teste",
      password: "senha-segura",
      prefectureId: "prefecture-1",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Informe apenas os 11 números do CPF");
    }
  });

  it("valida a conclusão do cadastro Google", () => {
    expect(
      googleCompleteRegistrationSchema.safeParse({
        cpf: "12345678901",
        prefectureId: "prefecture-1",
      }).success,
    ).toBe(true);
    expect(
      googleCompleteRegistrationSchema.safeParse({
        cpf: "12345678901",
        prefectureId: "",
      }).success,
    ).toBe(false);
  });
});

describe("Validação das ações de viagem", () => {
  it("exige ponto e instituição para entrar na viagem", () => {
    expect(
      joinTripSchema.safeParse({ boardPointId: "board-point-1", institutionId: "institution-1" })
        .success,
    ).toBe(true);
    expect(joinTripSchema.safeParse({ boardPointId: "", institutionId: "" }).success).toBe(false);
  });

  it("aceita nota entre um e cinco e limita o feedback", () => {
    const result = evaluateTripDriverSchema.safeParse({
      feedback: "  Motorista atencioso  ",
      note: 5,
    });

    expect(result).toEqual({
      success: true,
      data: { feedback: "Motorista atencioso", note: 5 },
    });
    expect(evaluateTripDriverSchema.safeParse({ note: 0 }).success).toBe(false);
    expect(evaluateTripDriverSchema.safeParse({ note: 6 }).success).toBe(false);
  });
});

describe("Formatação de CPF", () => {
  it("remove caracteres não numéricos e limita a onze dígitos", () => {
    expect(onlyCpfDigits("123.456.789-01 extra")).toBe("12345678901");
    expect(formatCpf("123")).toBe("123");
    expect(formatCpf("123456")).toBe("123.456");
    expect(formatCpf("123456789")).toBe("123.456.789");
    expect(formatCpf("12345678901")).toBe("123.456.789-01");
  });
});
