import { Task } from './Task';

import { ContainerService } from '../ContainerService';

export class MirandaContainerStartTask implements Task {

    private readonly containerService: ContainerService;

    constructor(containerService: ContainerService) {
        this.containerService = containerService;
    }

    shouldRun(): boolean {
        return true;
    }

    run(): Promise<boolean> {
        return this.containerService.start();
    }
}