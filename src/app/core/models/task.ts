export interface Task {
  id: number;
  title: string;
  comments: string;
  status: string;
  startDate: string;
  legalCaseId?: number;
  dueDate?: string; // ISO Date
  responsibleId?: number; // User ID
  caseId?: number; // Reference to Case
  notificationId?: number; // Optional Reference to Notification
}