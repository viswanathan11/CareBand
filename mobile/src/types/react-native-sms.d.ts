declare module 'react-native-sms' {
  export interface SmsOptions {
    body?: string;
    recipients?: string[];
    successTypes?: Array<'sent' | 'queued' | 'all'>;
    allowAndroidSendWithoutReadPermission?: boolean;
  }

  export type SmsCallback = (
    completed: boolean,
    cancelled: boolean,
    error: boolean | string,
  ) => void;

  const SendSMS: {
    send: (options: SmsOptions, callback: SmsCallback) => void;
  };

  export default SendSMS;
}
