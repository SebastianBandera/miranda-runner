## Requirements

- Node.js
- npm
- Visual Studio Code
- VS Code Extension Development Host
- Git


## Installation

```bash
npm install
```

## Build

```bash
npm run compile
```

## Watch

```bash
npm run watch
```

## Run

1. Open the project folder in VS Code
2. Select "Run Miranda Runner" in Run and Debug, and press F5
3. An Extension Development Host window will open.


## Architecture Overview

This project is intentionally designed to avoid tight coupling with the VS Code API.

The extension core does not depend directly on `vscode`. Instead, the project defines abstraction interfaces inside the `interface` folder. These interfaces describe the capabilities required by the extension, such as commands, window interactions, and output channels.

The VS Code-specific implementations are created in `extension.js`. After that, `ExtensionMain` works only through the injected implementations and does not access the VS Code API directly.

This separation allows the main extension logic to remain less dependent on VS Code-specific runtime details.

## Startup Tasks and Commands

Initial preparation tasks are registered in the `initTasks()` method inside `ExtensionMain`. Review this method to understand which startup tasks are executed when the extension is activated.

Command registration is handled in the `registerCommands()` method inside `ExtensionMain`. Review this method to see which extension commands are exposed and how they are connected to the internal extension logic.