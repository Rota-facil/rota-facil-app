interface EvaluateUserRequestDTO {
  receiverId: string;
  feedback: string;
  note: number;
}

interface EvaluateUserResponseDTO {
  senderEmail: string;
  receiverEmail: string;
  note: number;
  feedback: string;
  createdAt: string;
}

export type { EvaluateUserRequestDTO, EvaluateUserResponseDTO };
