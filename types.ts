
export enum CallStatus {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  ACTIVE = 'ACTIVE',
  ENDED = 'ENDED',
  ERROR = 'ERROR',
}

export interface Transcript {
  id: string;
  sender: 'USER' | 'AI';
  text: string;
}
