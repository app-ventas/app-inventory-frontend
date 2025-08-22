export interface EmailNotify {
    type: 'email';
    cc: string[];
    cco: string[];
    subject: string;
    message: string;
    status?: 'success' | 'pending' | 'error';
}