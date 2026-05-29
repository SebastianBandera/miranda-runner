export interface Window {

    showInfo(message: string): void;

    showWarning(message: string): void;

    showError(message: string): void;

    getActiveTextEditor(): { fileName: string, dirty: boolean };
}