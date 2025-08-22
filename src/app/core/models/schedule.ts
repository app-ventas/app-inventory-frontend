export interface Schedule {
    id: number;
    title: string;
    date: string; // ISO Date
    time: string; // e.g., "10:00 AM"
    location: string;
    participants: number[]; // Array of User IDs
    caseId: number; // Reference to Case
    notificationId?: number; // Optional Reference to Notification
  }