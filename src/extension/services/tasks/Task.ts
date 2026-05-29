export interface Task {

    shouldRun(): boolean;

    run(): Promise<boolean>;
}