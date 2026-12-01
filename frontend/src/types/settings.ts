export interface TelegramConfig {
  chat_id: string
  configured: boolean
  token_hint: string
}

export interface TelegramErrors {
  chat_id?: string
  token?: string
}

export interface TelegramInput {
  chat_id: string
  token: string
}
