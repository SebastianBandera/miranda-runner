import { exec } from 'child_process';

import { Task } from './Task';
import { ExtensionInterface } from '../../../interface/ExtensionInterface';

export class DockerCheckTask implements Task {

    private readonly extensionInterface: ExtensionInterface;

    constructor(extensionInterface: ExtensionInterface) {
        this.extensionInterface = extensionInterface;
    }

    shouldRun(): boolean {
        return true;
    }

    run(): Promise<boolean> {
        return new Promise(
            (resolve) => {

                exec(
                    'docker info',
                    (
                        error,
                        stdout,
                        stderr
                    ) => {
                        if (error) {
                            const msg = 'Docker is not installed or permission denied. Docker is required.';
                            this.extensionInterface.outputChannel.appendLine(msg);
                            this.extensionInterface.window.showError(msg);

                            resolve(false);

                            return;
                        }

                        this.extensionInterface.outputChannel.appendLine('Docker detected successfully');

                        resolve(true);
                    }
                );
            }
        );
    }
}