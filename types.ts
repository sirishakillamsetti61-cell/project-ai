export interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  imageData?: {
    base64: string;
    mimeType: string;
  };
  isPending?: boolean;
  error?: string;
  model?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  personaId: string;
  createdAt: string;
}

export interface Persona {
  id: string;
  name: string;
  avatar: string;
  systemInstruction: string;
  description: string;
  suggestedPrompts: string[];
}
