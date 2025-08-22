
export interface AgendaParam {
    cc: string;
    cco: string;
    auto: boolean;
    durationUnit: number;
    time?: number;
    scheduledOffset?: number;
    message: string;
    reminderType: string;
    reminderList?: string;
    reminderDefault?: number;
}

export const reminderOptions = [
    { label: '5 minutos antes', value: 5 },
    { label: '10 minutos antes', value: 10 },
    { label: '15 minutos antes', value: 15 },
    { label: '30 minutos antes', value: 30 },
    { label: '1 hora antes', value: 60 },
    { label: '1 día antes', value: 1440 }
];

export const durationOptions = [
    { label: '15 Minutos', value: 15 },
    { label: '20 Minutos', value: 20 },
    { label: '30 Minutos', value: 30 },
    { label: '45 Minutos', value: 45 },
    { label: '1 Hora', value: 60 },
    { label: '1 Hora 15 minutos', value: 75 },
    { label: '1 Hora 35 minutos', value: 95 },
    { label: '2 Horas', value: 120 },
    { label: '3 Horas', value: 180 },
];

export function getReadableDuration(minutes: number): string {
    if (minutes < 60) {
        return minutes + ' Minutos';
    }

    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    let result = hours + ' Hora' + (hours > 1 ? 's' : '');
    if (mins) {
        result += ' ' + mins + ' minutos';
    }

    return result;
}

