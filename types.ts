
export interface DeepReport {
  title: string;
  content: string;
  timestamp: number;
  references: {
    title: string;
    url: string;
  }[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export type AppView = 'SEARCH' | 'RECORDS' | 'DATABASE';

export interface DatabaseSource {
  name: string;
  url: string;
  hostname: string;
}
