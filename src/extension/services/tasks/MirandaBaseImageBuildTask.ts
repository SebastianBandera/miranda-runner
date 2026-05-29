import * as path from 'path';
import { spawn, spawnSync  } from 'child_process';
import { Task } from './Task';
import { ExtensionInterface } from '../../../interface/ExtensionInterface';
import { ExtensionStatus } from '../../../interface/ExtensionStatus';

export class MirandaBaseImageBuildTask implements Task {

    private readonly extensionInterface: ExtensionInterface;
    private readonly extensionStatus: ExtensionStatus;

    constructor(extensionInterface: ExtensionInterface, extensionStatus: ExtensionStatus) {
        this.extensionInterface = extensionInterface;
        this.extensionStatus = extensionStatus;
    }

    shouldRun(): boolean {
        const result = spawnSync(
            'docker',
            [
                'image',
                'inspect',
                this.extensionStatus.imageName
            ],
            {
                stdio: 'ignore'
            }
        );

        if (result.status === 0) {
            this.extensionInterface.outputChannel.appendLine(
                `Miranda Docker image already exists: ${this.extensionStatus.imageName}`
            );

            return false;
        }

        this.extensionInterface.outputChannel.appendLine(
            `Miranda Docker image does not exist. It will be built: ${this.extensionStatus.imageName}`
        );

        return true;
    }

    run(): Promise<boolean> {
        return new Promise(
            (resolve) => {
                const dockerfileDir =
                    path.join(
                        this.extensionInterface.extensionPath,
                        'resources'
                    );

                const args = [
                    'build',
                    '--build-arg',
                    `MIRANDA_TGZ=${path.basename(this.extensionStatus.sourceTGZ)}`,
                    '-t',
                    this.extensionStatus.imageName,
                    dockerfileDir
                ];

                this.extensionInterface.outputChannel.appendLine(`Building Miranda image...`);

                this.extensionInterface.outputChannel.appendLine("> docker " + args.join(' '));

                const process =
                    spawn(
                        'docker',
                        args
                    );

                process.stdout.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(
                            data.toString()
                        );
                    }
                );

                process.stderr.on(
                    'data',
                    (data) => {
                        this.extensionInterface.outputChannel.appendLine(
                            data.toString()
                        );
                    }
                );

                process.on(
                    'close',
                    (code) => {
                        if (code !== 0) {
                            const msg = 'Failed to build Miranda Docker image.';

                            this.extensionInterface.outputChannel.appendLine(msg);
                            this.extensionInterface.window.showError(msg);

                            resolve(false);

                            return;
                        }

                        this.extensionInterface.outputChannel.appendLine('Miranda Docker image built successfully.');

                        resolve(true);
                    }
                );
            }
        );
    }
}