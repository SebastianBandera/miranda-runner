import { Task } from './Task';

import { ExtensionStatus } from '../../../interface/ExtensionStatus';

export class StatusTask implements Task {

    private readonly extensionStatus: ExtensionStatus;
    private readonly action: (status: ExtensionStatus) => void

    constructor(extensionStatus: ExtensionStatus, action: (status: ExtensionStatus) => void) {
        this.extensionStatus = extensionStatus;
        this.action = action;
    }

    shouldRun(): boolean {
        return true;
    }

    run(): Promise<boolean> {
        this.action(this.extensionStatus);

        return Promise.resolve(true);
    }
}