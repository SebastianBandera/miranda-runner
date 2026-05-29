export interface Commands {

    registerCommand(command: string, callback: (...args: any[]) => any): void;
}