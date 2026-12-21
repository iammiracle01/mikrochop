export interface SmsProvider {
    sendSms(to: string, message: string): Promise<{ success: boolean; error?: string }>;
}

export interface SmsResponse {
  success: boolean;
  error?: string;
  messageId?: string; 
}

export const SMS_PROVIDER = 'SMS_PROVIDER';