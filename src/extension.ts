import * as vscode from 'vscode';
import { CalculatorPanel } from './CalculatorPanel';

export function activate(context: vscode.ExtensionContext) {

    // Register Command
    context.subscriptions.push(
        vscode.commands.registerCommand('mm-calc.open', () => {
            CalculatorPanel.createOrShow(context.extensionUri);
        })
    );

    // Listen to configuration changes (Settings.json)
    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration('mmCalculator.customDevices')) {
                if (CalculatorPanel.currentPanel) {
                    CalculatorPanel.currentPanel.updateSettings();
                }
            }
        })
    );
}

export function deactivate() { }
